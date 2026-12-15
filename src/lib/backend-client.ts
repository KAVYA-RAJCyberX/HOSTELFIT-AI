import { createClient, isSupabaseConfigured } from "./supabase/client";

export function getBackendBaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!url) return null;
  return url.replace(/\/+$/, "");
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/**
 * Calls the Spring Boot REST API (/api/v1/...) with the verified Supabase JWT
 * when NEXT_PUBLIC_API_BASE_URL is configured. Returns null if backend URL
 * or session token is unavailable so Demo Mode / local compatibility routes work cleanly.
 */
export async function callSpringBackend<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string } | null> {
  const baseUrl = getBackendBaseUrl();
  if (!baseUrl) return null;

  const token = await getSupabaseAccessToken();
  if (!token) return null;

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return {
        ok: false,
        status: res.status,
        error: err.message || err.error || `Backend error (${res.status})`,
      };
    }
    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch {
    return { ok: false, status: 503, error: "Spring Boot backend unreachable" };
  }
}
