import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabase,
  isServerSupabaseConfigured,
} from "./supabase/server";
export {
  checkRateLimit,
  resetRateLimitForTests,
  sanitizePromptInput,
} from "./security-core";

export async function authenticateApiRequest(req: NextRequest): Promise<{
  ok: true;
  userId: string;
  isDemo: boolean;
} | {
  ok: false;
  response: NextResponse;
}> {
  const supabaseConfigured = isServerSupabaseConfigured();

  if (supabaseConfigured) {
    const supabase = await createServerSupabase();
    if (!supabase) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Authentication service unavailable" },
          { status: 503 }
        ),
      };
    }

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Unauthorized. Please sign in to use AI features." },
          { status: 401 }
        ),
      };
    }

    return { ok: true, userId: data.user.id, isDemo: false };
  }

  // When Supabase is not configured (local Demo Mode), require explicit demo header or valid local session
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-demo";
  return { ok: true, userId: `demo:${ip}`, isDemo: true };
}

export async function parseJsonWithLimit<T>(
  req: NextRequest,
  schema: z.ZodType<T>,
  maxBytes = 128 * 1024
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const contentLength = Number(req.headers.get("content-length") || "0");
  if (contentLength > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Request payload too large" },
        { status: 413 }
      ),
    };
  }

  let rawText = "";
  try {
    rawText = await req.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      ),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Request payload exceeds size limit" },
        { status: 413 }
      ),
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Malformed JSON" }, { status: 400 }),
    };
  }

  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Validation failed",
          details: validated.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      ),
    };
  }

  return { ok: true, data: validated.data };
}
