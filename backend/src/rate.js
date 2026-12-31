import { keyed } from "./security.js";

const windowSeconds = 300;
// One atomic key row per subject; transaction holds write lock until read completes.
export async function reserve(db, secret, kind, subject, limit, now = Date.now()) {
  const frame = Math.floor(now / 1000 / windowSeconds);
  const digest = keyed(secret,`login:${kind}`,subject);
  return db.$transaction(async tx => {
    await tx.$executeRaw`INSERT INTO portal_login_windows (digest, bucket, attempts)
      VALUES (${digest}, ${frame}, 1)
      ON CONFLICT (digest) DO UPDATE SET attempts = CASE WHEN portal_login_windows.bucket >= EXCLUDED.bucket THEN LEAST(portal_login_windows.attempts + 1, ${limit+1}) ELSE 1 END,
      bucket = GREATEST(portal_login_windows.bucket, EXCLUDED.bucket)`;
    const row = await tx.loginWindow.findUniqueOrThrow({ where: { digest } });
    return row.attempts > limit ? Math.max(1,(row.bucket+1)*windowSeconds-Math.floor(now/1000)) : 0;
  });
}
