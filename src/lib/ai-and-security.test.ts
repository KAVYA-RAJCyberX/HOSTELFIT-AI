import test from "node:test";
import assert from "node:assert/strict";
import {
  AssistantRequestSchema,
  buildSystemPrompt,
  generateAssistantCompletion,
} from "./ai-assistant.ts";
import {
  checkRateLimit,
  resetRateLimitForTests,
  sanitizePromptInput,
} from "./security-core.ts";
import {
  clearUserScopedState,
  loadUserScopedState,
  saveUserScopedState,
  type StorageLike,
} from "./storage-isolation.ts";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test("Assistant schema rejects empty or whitespace-only messages", () => {
  const res1 = AssistantRequestSchema.safeParse({ message: "" });
  const res2 = AssistantRequestSchema.safeParse({ message: "    " });
  assert.equal(res1.success, false);
  assert.equal(res2.success, false);
});

test("Assistant handles general, custom, follow-up, and multi-part questions via mocked OpenAI", async () => {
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
                  content:
                    "Carbohydrates are your body's primary quick energy source, while protein repairs muscles and keeps you full.",
                },
              },
            ],
          };
        },
      },
    },
  };

  const payload = AssistantRequestSchema.parse({
    message:
      "Explain the difference between carbohydrates and protein, and also tell me how to prep for a viva.",
    history: [
      { role: "user", content: "I have exams this week." },
      { role: "assistant", content: "Let's keep your routine steady." },
    ],
    context: {
      user: { ageRange: "18_21", dietaryPreference: "vegetarian", allergies: ["Peanuts"] },
    },
  });

  const result = await generateAssistantCompletion(
    payload,
    mockOpenAI as never
  );

  assert.equal(result.source, "openai");
  assert.equal(result.providerUnavailable, false);
  assert.match(result.reply, /Carbohydrates/i);
  assert.equal(capturedMessages[0].role, "system");
  assert.match(
    capturedMessages[0].content,
    /You are not restricted to hostel food or fitness topics/i
  );
  assert.equal(capturedMessages[1].content, "I have exams this week.");
  assert.equal(capturedMessages.at(-1)?.role, "user");
});

test("Under-18 accounts include strict age-appropriate guardrails in system prompt", () => {
  const payload = AssistantRequestSchema.parse({
    message: "What should I eat before college?",
    context: {
      user: { age: 16, ageRange: "under_18", dietaryPreference: "vegetarian" },
    },
  });
  const prompt = buildSystemPrompt(payload);
  assert.match(prompt, /under 18/i);
  assert.match(prompt, /Never recommend restrictive diets/i);
});

test("Assistant returns honest fallback when AI provider throws or returns empty output", async () => {
  const failingOpenAI = {
    chat: {
      completions: {
        create: async () => {
          throw new Error("503 Service Unavailable");
        },
      },
    },
  };

  const payload = AssistantRequestSchema.parse({
    message: "I am travelling tomorrow. How should I manage my routine?",
  });

  const res = await generateAssistantCompletion(
    payload,
    failingOpenAI as never
  );
  assert.equal(res.source, "fallback");
  assert.equal(res.providerUnavailable, true);
  assert.match(res.reply, /Temporarily Unavailable/i);

  const emptyOpenAI = {
    chat: {
      completions: {
        create: async () => ({ choices: [{ message: { content: "" } }] }),
      },
    },
  };
  const res2 = await generateAssistantCompletion(
    payload,
    emptyOpenAI as never
  );
  assert.equal(res2.source, "fallback");
  assert.equal(res2.providerUnavailable, true);
});

test("Rate limiter blocks requests exceeding threshold and resets cleanly", () => {
  resetRateLimitForTests();
  const key = "test-user-rate";
  for (let i = 0; i < 3; i++) {
    assert.equal(checkRateLimit(key, 3, 60_000).allowed, true);
  }
  const blocked = checkRateLimit(key, 3, 60_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test("Prompt sanitizer strips control chars and truncates long input", () => {
  const dirty = "Hello\u0000\u0007 world" + "a".repeat(5000);
  const clean = sanitizePromptInput(dirty, 100);
  assert.equal(clean.length, 100);
  assert.equal(clean.includes("\u0000"), false);
});

test("User-scoped storage isolates accounts and clears private data on logout", () => {
  const storage = createMemoryStorage();

  saveUserScopedState(storage, "user-a", {
    user: { id: "user-a", fullName: "Alice" },
    chatMessages: [{ id: "1", content: "Alice secret chat" }],
  });
  saveUserScopedState(storage, "user-b", {
    user: { id: "user-b", fullName: "Bob" },
    chatMessages: [{ id: "2", content: "Bob secret chat" }],
  });

  const loadedA = loadUserScopedState<{ user: { fullName: string } }>(
    storage,
    "user-a"
  );
  const loadedB = loadUserScopedState<{ user: { fullName: string } }>(
    storage,
    "user-b"
  );

  assert.equal(loadedA?.user.fullName, "Alice");
  assert.equal(loadedB?.user.fullName, "Bob");

  clearUserScopedState(storage, "user-a");
  assert.equal(loadUserScopedState(storage, "user-a"), null);
  assert.equal(
    loadUserScopedState<{ user: { fullName: string } }>(storage, "user-b")?.user
      .fullName,
    "Bob"
  );
});
