// src/lib/api.ts
import {authClient} from "@/lib/auth-client";

// In dev, route through the same-origin BFF proxy (app/api/be/[...path]) so the
// browser never makes a cross-origin call the backend's CORS would reject from
// a *.localhost tenant host. Production calls the backend directly.
const BASE_URL =
    process.env.NODE_ENV === "development"
        ? "/api/be"
        : process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3000";

const SESSION_CACHE_TTL_MS = 30_000;

let cachedSessionId: string | null = null;
let cachedAt = 0;
let inflightSessionPromise: Promise<string | null> | null = null;

export function clearStriveSessionCache() {
    cachedSessionId = null;
    cachedAt = 0;
    inflightSessionPromise = null;
}

async function resolveSessionId(): Promise<string | null> {
    const now = Date.now();
    if (cachedSessionId && now - cachedAt < SESSION_CACHE_TTL_MS) {
        return cachedSessionId;
    }

    if (inflightSessionPromise) {
        return inflightSessionPromise;
    }

    inflightSessionPromise = authClient
        .getSession()
        .then((sessionResponse) => {
            // The deployed backend validates the bearer against the session row id
            // (verified empirically: id -> 200, token -> 401). Do not switch to .token.
            const id = sessionResponse?.data?.session?.id ?? null;
            cachedSessionId = id;
            cachedAt = Date.now();
            return id;
        })
        .catch(() => null)
        .finally(() => {
            inflightSessionPromise = null;
        });

    return inflightSessionPromise;
}

/**
 * Extended RequestInit to natively support Stride's Multi-Tenant architecture.
 */
interface StriveFetchOptions extends RequestInit {
    tenantId?: string;
}

/**
 * Enterprise-grade fetch wrapper for Stride Core Engine.
 * Automatically injects cached/deduplicated session authentication and X-Tenant-ID headers.
 */
export const striveClientFetch = async (endpoint: string, options: StriveFetchOptions = {}) => {
    const sessionToken = await resolveSessionId();

    if (!sessionToken) {
        throw new Error("No active session");
    }

    const customHeaders = new Headers(options.headers || {});
    customHeaders.set("Content-Type", "application/json");
    customHeaders.set("Authorization", `Bearer ${sessionToken}`);

    if (options.tenantId) {
        customHeaders.set("X-Tenant-ID", options.tenantId);
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers: customHeaders,
    });

    if (response.status === 401) {
        clearStriveSessionCache();
    }

    return response;
};
