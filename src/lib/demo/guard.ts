/** Only disposable, local demo databases are eligible for seed writes. */
export function demoTarget(
  uri: string | undefined,
  nodeEnv: string | undefined,
) {
  if (nodeEnv === "production" || !uri)
    throw new Error(
      "Demo seed requires a non-production environment and an explicit local MONGODB_URI.",
    );
  const match =
    /^mongodb:\/\/(localhost|127\.0\.0\.1)(?::([0-9]{1,5}))?\/(namad_demo(?:_[a-z0-9]+)?)$/.exec(
      uri,
    );
  if (!match || (match[2] && (+match[2] < 1 || +match[2] > 65535)))
    throw new Error(
      "Demo seed only accepts a loopback MongoDB URI with a namad_demo database name.",
    );
  return match[3];
}
