import { randomBytes } from "node:crypto";

/** 24 random bytes → 32 URL-safe characters. */
export function newShareToken(): string {
  return randomBytes(24).toString("base64url");
}

export function looksLikeShareToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{20,64}$/.test(token);
}

/** Coarse, non-identifying label for the card view log, e.g. "Mobile · Chrome". */
export function uaFamily(userAgent: string | null): string {
  const ua = userAgent ?? "";
  const device = /Mobi|Android|iPhone|iPad/i.test(ua) ? "Mobile" : "Desktop";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\/|CriOS\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Other";
  return `${device} · ${browser}`;
}
