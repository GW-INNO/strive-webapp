import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Terms of Service | Strive",
    description: "Terms and conditions for using the Strive platform and partner club portals.",
};

export default function TermsOfServicePage() {
    return (
        <div className="max-w-3xl mx-auto px-6 py-16 space-y-8 text-foreground">
            <div className="space-y-2 border-b border-border pb-6">
                <h1 className="text-3xl font-black tracking-tight">Terms of Service</h1>
                <p className="text-sm text-muted-foreground">Last updated: December 31, 2026</p>
            </div>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">1. Acceptance of Terms</h2>
                <p>
                    By creating an account or accessing Strive and connected partner club portals, you agree to these
                    Terms of Service and our{" "}
                    <Link href="/privacy" className="text-primary underline">
                        Privacy Policy
                    </Link>
                    .
                </p>
            </section>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">2. Accounts & Access</h2>
                <p>
                    You are responsible for maintaining the confidentiality of your account credentials and for all
                    activity performed under your account. Membership approval, fees, and access rules for individual
                    clubs or gyms are governed by each respective club.
                </p>
            </section>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">3. Acceptable Use</h2>
                <p>
                    You agree not to misuse the platform, attempt unauthorized access to other users&apos; or
                    organizations&apos; data, or interfere with the operation of Strive services.
                </p>
            </section>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">4. Service Availability</h2>
                <p>
                    We strive to keep Strive available and reliable, but provide the service &ldquo;as is&rdquo; without
                    warranties of uninterrupted availability. We may update these terms as the platform evolves.
                </p>
            </section>

            <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <h2 className="text-lg font-bold text-foreground">5. Contact</h2>
                <p>
                    For questions about these terms, contact{" "}
                    <a href="mailto:services.google@seyone.dev" className="text-primary underline">
                        services.google@seyone.dev
                    </a>
                    .
                </p>
            </section>

            <div className="pt-6 border-t border-border text-xs text-muted-foreground">
                <Link href="/privacy" className="hover:text-foreground underline mr-4">
                    Privacy Policy
                </Link>
                <Link href="/" className="hover:text-foreground underline">
                    Back to Home
                </Link>
            </div>
        </div>
    );
}
