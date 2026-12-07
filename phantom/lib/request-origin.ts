/** Explicit origins only: never trust a client-supplied forwarded-host header. */
export function allowedWriteOrigin(
  origin: string | null,
  host: string | null,
  requestURL: string,
  env: Record<string, string | undefined> = process.env,
) {
  if (!origin) return true; // Non-browser clients still require session authorization.
  let source: URL;
  try {
    source = new URL(origin);
    if (
      !["http:", "https:"].includes(source.protocol) ||
      source.origin !== origin
    )
      return false;
  } catch {
    return false;
  }
  if (source.host === host || source.origin === new URL(requestURL).origin)
    return true;
  if (env.APP_URL) {
    try {
      if (source.origin === new URL(env.APP_URL).origin) return true;
    } catch {
      /* Invalid configuration never broadens the allowlist. */
    }
  }
  // Arena's proxy can replace Host with the internal upstream address. Derive
  // the single trusted preview origin from server-provided sandbox identity.
  const sandbox = env.E2B_SANDBOX_ID;
  const port = env.PORT || "3000";
  return (
    env.E2B_SANDBOX === "true" &&
    !!sandbox &&
    /^[a-zA-Z0-9-]+$/.test(sandbox) &&
    /^\d{1,5}$/.test(port) &&
    Number(port) > 0 &&
    Number(port) <= 65535 &&
    source.origin === `https://${port}-${sandbox}.e2b.app`
  );
}
