import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import {
  AssistantRequestSchema,
  buildHonestFallbackReply,
  buildSystemPrompt,
  generateAssistantCompletion,
} from "@/lib/ai-assistant";
import {
  authenticateApiRequest,
  checkRateLimit,
  parseJsonWithLimit,
  sanitizePromptInput,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (!auth.ok) return auth.response;

  const rate = checkRateLimit(`assistant:${auth.userId}`, 25, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many AI requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  const parsed = await parseJsonWithLimit(req, AssistantRequestSchema, 64 * 1024);
  if (!parsed.ok) return parsed.response;

  const payload = parsed.data;

  // Non-streaming JSON response
  if (!payload.stream) {
    const result = await generateAssistantCompletion(payload);
    return NextResponse.json(result);
  }

  // Streaming SSE response
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const apiKey = process.env.OPENAI_API_KEY;
  const hasKey = Boolean(
    apiKey && !apiKey.includes("your-openai-api-key") && apiKey.trim().length > 10
  );

  const encoder = new TextEncoder();

  if (!hasKey) {
    const fallbackText = buildHonestFallbackReply(payload, "no_key");
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              delta: fallbackText,
              model,
              source: "fallback",
              providerUnavailable: true,
              error: "OPENAI_API_KEY is not configured on the server.",
            })}\n\n`
          )
        );
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              done: true,
              model,
              source: "fallback",
              providerUnavailable: true,
            })}\n\n`
          )
        );
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const openai = new OpenAI({ apiKey });
  const systemPrompt = buildSystemPrompt(payload);
  const windowHistory = payload.history.slice(-12).map((m) => ({
    role: m.role,
    content: sanitizePromptInput(m.content, 2000),
  }));

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const completionStream = await openai.chat.completions.create({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            ...windowHistory,
            { role: "user", content: sanitizePromptInput(payload.message, 4000) },
          ],
          temperature: 0.7,
          max_tokens: 900,
          stream: true,
        });

        let sentAny = false;
        for await (const chunk of completionStream) {
          const delta = chunk.choices?.[0]?.delta?.content;
          if (delta) {
            sentAny = true;
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  delta,
                  model,
                  source: "openai",
                  providerUnavailable: false,
                })}\n\n`
              )
            );
          }
        }

        if (!sentAny) {
          const fb = buildHonestFallbackReply(payload, "provider_error");
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                delta: fb,
                model,
                source: "fallback",
                providerUnavailable: true,
                error: "AI provider returned an empty stream.",
              })}\n\n`
            )
          );
        }

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ done: true, model })}\n\n`)
        );
      } catch (err) {
        const safeErr =
          err instanceof Error ? err.message.slice(0, 160) : "AI provider error";
        const fb = buildHonestFallbackReply(payload, "provider_error");
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              delta: fb,
              model,
              source: "fallback",
              providerUnavailable: true,
              error: safeErr,
              done: true,
            })}\n\n`
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
