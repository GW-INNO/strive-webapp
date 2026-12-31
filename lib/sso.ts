// lib/sso.ts

const DEFAULT_ALLOWED_ORIGINS = [
    "https://archery.lk",
    "https://www.archery.lk",
    "https://archery-club-site-production.up.railway.app",
    "http://localhost:3002",
    "http://localhost:3000",
];

function getAllowedOrigins(): string[] {
    const extra = (process.env.NEXT_PUBLIC_ALLOWED_SSO_ORIGINS || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    return [...DEFAULT_ALLOWED_ORIGINS, ...extra];
}

/**
 * Validates that an external SSO callback URL belongs to an allowlisted partner origin
 * (prevents open redirects when handing back a Strive session_id).
 */
export function isAllowedRedirectUrl(rawUrl: string | null | undefined): string | null {
    if (!rawUrl) return null;
    try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
            return null;
        }
        const allowed = getAllowedOrigins();
        const isExactMatch = allowed.includes(parsed.origin);
        const isStriveSubdomain =
            parsed.hostname.endsWith(".dsmhgroup.com") ||
            parsed.hostname === "dsmhgroup.com" ||
            parsed.hostname.endsWith(".localhost");

        if (isExactMatch || isStriveSubdomain) {
            return parsed.toString();
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Builds the partner callback URL with the verified Better Auth session row id.
 */
export function buildSsoCallbackUrl(safeRedirectUrl: string, sessionId: string): string {
    const target = new URL(safeRedirectUrl);
    target.searchParams.set("session_id", sessionId);
    return target.toString();
}
