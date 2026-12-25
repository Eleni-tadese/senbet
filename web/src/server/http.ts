// Small helpers so every API route answers in the same shapes the screens expect.

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

/** One message for the whole request, e.g. { detail: "Not found." } */
export function detail(message: string, status: number, code?: string): Response {
  return json(code ? { detail: message, code } : { detail: message }, status);
}

/** Problems per field, e.g. { email: ["This field is required."] } */
export function fieldErrors(errors: Record<string, string[]>): Response {
  return json(errors, 400);
}

/** The JSON body of a request as an object ({} when it is missing or not an object). */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** A text value from the body, trimmed ("" when absent or not text). */
export function text(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === "string" ? value.trim() : "";
}

/**
 * The fields and the files of a request, whether it was sent as JSON or as a form
 * (the profile page sends a form, because a form can carry a photo).
 */
export async function readForm(request: Request): Promise<{ fields: Record<string, unknown>; files: Record<string, File> }> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("multipart/form-data") || type.includes("application/x-www-form-urlencoded")) {
    const fields: Record<string, unknown> = {};
    const files: Record<string, File> = {};
    try {
      for (const [key, value] of (await request.formData()).entries()) {
        if (typeof value === "string") fields[key] = value;
        else files[key] = value;
      }
    } catch {
      /* a broken form counts as an empty one */
    }
    return { fields, files };
  }
  return { fields: await readBody(request), files: {} };
}
