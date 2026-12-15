import test from "node:test";
import assert from "node:assert/strict";
import {
  AssistantRequestSchema,
  generateAssistantCompletion,
} from "./ai-assistant.ts";

const TEN_TEST_PROMPTS = [
  "Hello, how are you?",
  "Explain Java OOP concepts.",
  "What is the difference between AI and machine learning?",
  "Suggest affordable Indian vegetarian food.",
  "My college timetable is changing next week. Help me organize it.",
  "Tell me something interesting.",
  "Can you compare two career options?",
  "Explain this topic in simple language.",
  "Give me a weekly hostel routine.",
  "Why do stars twinkle at night while planets usually shine steadily?",
];

for (const [idx, prompt] of TEN_TEST_PROMPTS.entries()) {
  test(`Prompt #${idx + 1} reaches intended model without keyword restrictions: "${prompt}"`, async () => {
    let capturedModel = "";
    let capturedMessages: Array<{ role: string; content: string }> = [];

    const mockOpenAI = {
      chat: {
        completions: {
          create: async (params: {
            model: string;
            messages: Array<{ role: string; content: string }>;
          }) => {
            capturedModel = params.model;
            capturedMessages = params.messages;
            return {
              choices: [
                {
                  message: {
                    content: `Relevant LLM answer for: ${params.messages.at(-1)?.content}`,
                  },
                },
              ],
            };
          },
        },
      },
    };

    const history =
      prompt === "Explain this topic in simple language."
        ? [
            { role: "user" as const, content: "Explain Java OOP concepts." },
            {
              role: "assistant" as const,
              content:
                "Java OOP uses classes, objects, encapsulation, inheritance, polymorphism, and abstraction.",
            },
          ]
        : [];

    const payload = AssistantRequestSchema.parse({
      message: prompt,
      history,
      context: {
        user: {
          ageRange: "18_21",
          dietaryPreference: "vegetarian",
          allergies: ["Peanuts"],
        },
      },
    });

    const result = await generateAssistantCompletion(
      payload,
      mockOpenAI as never
    );

    assert.equal(capturedModel, process.env.OPENAI_MODEL || "gpt-4o-mini");
    assert.equal(result.model, capturedModel);
    assert.equal(result.source, "openai");
    assert.equal(result.providerUnavailable, false);
    assert.equal(capturedMessages[0].role, "system");
    assert.match(
      capturedMessages[0].content,
      /You are not restricted to hostel food or fitness topics/i
    );
    assert.equal(capturedMessages.at(-1)?.content, prompt);
    assert.match(result.reply, new RegExp(prompt.slice(0, 12).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));

    if (history.length > 0) {
      assert.equal(capturedMessages[1].content, "Explain Java OOP concepts.");
      assert.match(capturedMessages[2].content, /encapsulation/i);
    }
  });
}

test("Follow-up conversation retains multi-turn context across 3 turns", async () => {
  let capturedMessages: Array<{ role: string; content: string }> = [];
  const mockOpenAI = {
    chat: {
      completions: {
        create: async (params: {
          messages: Array<{ role: string; content: string }>;
        }) => {
          capturedMessages = params.messages;
          return {
            choices: [
              {
                message: {
                  content: "Comparing Software Engineering vs Data Science...",
                },
              },
            ],
          };
        },
      },
    },
  };

  const payload = AssistantRequestSchema.parse({
    message: "Which of those two has better entry-level internships?",
    history: [
      { role: "user", content: "Can you compare two career options?" },
      {
        role: "assistant",
        content: "1. Software Engineering  2. Data Science",
      },
    ],
  });

  const res = await generateAssistantCompletion(payload, mockOpenAI as never);
  assert.equal(res.source, "openai");
  assert.equal(capturedMessages.length, 4); // system + 2 history + current user
  assert.equal(
    capturedMessages[1].content,
    "Can you compare two career options?"
  );
});

test("Provider error returns explicit error message and honest fallback", async () => {
  const errorClient = {
    chat: {
      completions: {
        create: async () => {
          throw new Error("429 Quota exceeded on OpenAI");
        },
      },
    },
  };

  const payload = AssistantRequestSchema.parse({
    message: "Explain Java OOP concepts.",
  });

  const res = await generateAssistantCompletion(payload, errorClient as never);
  assert.equal(res.source, "fallback");
  assert.equal(res.providerUnavailable, true);
  assert.match(res.error || "", /429 Quota exceeded/i);
  assert.match(res.reply, /Live AI Temporarily Unavailable/i);
});
