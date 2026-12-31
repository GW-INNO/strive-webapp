// src/lib/auth-client.ts
import {createAuthClient} from "better-auth/react";

console.log("🌐 auth-client baseURL:", process.env.NEXT_PUBLIC_APP_URL);

// Session cookies are scoped to `.dsmhgroup.com` in production and host-scoped
// in local dev, so calling the current origin keeps `/api/auth/*` same-origin
// on every tenant subdomain (avoids cross-origin CORS/cookie failures).
const resolveAuthBaseURL = () => {
    if (typeof window !== "undefined") {
        return window.location.origin;
    }
    return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
};

export const authClient = createAuthClient({
    baseURL: resolveAuthBaseURL(),
});