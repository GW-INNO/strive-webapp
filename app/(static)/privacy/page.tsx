import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Privacy Policy | Strive",
    description: "How Strive collects, uses, and protects your personal data.",
};

export default function PrivacyPolicyPage() {
    return (
        <div className="max-w-3xl mx-auto px-6 py-16 space-y-8 text-foreground">
            <div className="space-y-2 border-b border-border pb-6">
                <h1 className="text-3xl font-black tracking-tight">Privacy Policy</h1>
                <p className="text-sm text-muted-foreground">Last updated: December 31, 2026</p>
            </div>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">1. Information We Collect</h2>
                <p>
                    When you create an account or sign in to Strive (including via Google Sign-In or partner club
                    portals such as <code>archery.lk</code>), we collect basic account information including your name,
                    email address, and profile identifier. If you join a club or gym, we may also store membership
                    status, attendance records, performance metrics, and billing/invoice history managed by that club.
                </p>
            </section>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">2. How We Use Your Information</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                    <li>Authenticate your identity and provide access to your Strive and partner club portals.</li>
                    <li>Process membership join requests, attendance tracking, and coaching/club records.</li>
                    <li>Send transactional notifications such as account verification, password resets, and membership updates.</li>
                </ul>
            </section>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">3. Data Sharing & Security</h2>
                <p>
                    We do not sell your personal information. Your club membership data is accessible only to authorized
                    administrators and coaches of the specific club(s) you request to join or belong to. We use
                    encrypted connections (HTTPS) and secure session management to protect your data.
                </p>
            </section>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">4. Your Choices & Deletion</h2>
                <p>
                    You may request access to, correction of, or deletion of your account data at any time by contacting
                    us at{" "}
                    <a href="mailto:services.google@seyone.dev" className="text-primary underline">
                        services.google@seyone.dev
                    </a>
                    .
                </p>
            </section>

            <div className="pt-6 border-t border-border text-xs text-muted-foreground">
                <Link href="/terms" className="hover:text-foreground underline mr-4">
                    Terms of Service
                </Link>
                <Link href="/" className="hover:text-foreground underline">
                    Back to Home
                </Link>
            </div>
        </div>
    );
}
