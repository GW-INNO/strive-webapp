import { redirect } from "next/navigation";

export default function InvitesPage() {
    redirect("/members?tab=invites");
}
