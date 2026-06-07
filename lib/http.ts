import { NextResponse } from "next/server";
import type { ZodType } from "zod";

/** An error carrying an HTTP status, thrown inside route handlers. */
export class HttpError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Convert a thrown value into a JSON error response. */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof HttpError) {
    return NextResponse.json(
      { error: err.message, details: err.details ?? null },
      { status: err.status }
    );
  }
  console.error("[api] Unhandled error:", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

/** Parse + validate a JSON request body, throwing HttpError(400) on failure. */
export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new HttpError(400, "Validation failed", result.error.issues);
  }
  return result.data;
}

/** Map a Supabase error to an HttpError and throw (PGRST116 => 404). */
export function fromSupabase(
  error: { code?: string; message: string },
  notFoundMessage = "Not found"
): never {
  if (error.code === "PGRST116") throw new HttpError(404, notFoundMessage);
  throw new HttpError(500, error.message);
}

/** Return a copy of obj with only the keys whose value is defined. */
export function definedOnly<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const k in obj) {
    if (obj[k] !== undefined) out[k] = obj[k];
  }
  return out;
}
