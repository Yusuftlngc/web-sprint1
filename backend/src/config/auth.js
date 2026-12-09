export function getAuthConfig() {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN;
  if (!secret?.trim()) throw new Error("JWT_SECRET tanımlı değil");
  if (!expiresIn?.trim()) throw new Error("JWT_EXPIRES_IN tanımlı değil");
  return { secret, expiresIn };
}
