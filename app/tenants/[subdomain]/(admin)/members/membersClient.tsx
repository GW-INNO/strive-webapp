// app/tenants/[subdomain]/(admin)/members/membersClient.tsx
"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    Activity,
    AlertCircle,
    Check,
    Clock,
    Copy,
    Loader2,
    Mail,
    Phone,
    Search,
    Send,
    SlidersHorizontal,
    Trash2,
    UserCheck,
    Users,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { striveClientFetch } from "@/lib/api";
import { InviteMemberSheet } from "@/components/tenant/shared/InviteMemberSheet";
import { ManageMemberSheet } from "@/components/tenant/admin/ManageMemberSheet";

interface MembersClientProps {
    subdomain: string;
    tenantId: string;
}

type MainTab = "roster" | "requests" | "invites";
type FilterStatus = "ALL" | "ACTIVE" | "GRACE" | "SUSPENDED";

export default function MembersClient({ subdomain, tenantId }: MembersClientProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();

    const initialTabParam = searchParams.get("tab");
    const initialTab: MainTab =
        initialTabParam === "requests" || initialTabParam === "invites" ? initialTabParam : "roster";

    const [activeTab, setActiveTab] = useState<MainTab>(initialTab);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
    const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

    // 1. Fetch all tenant memberships with role=MEMBER (includes PENDING join requests)
    const { data: membersList = [], isLoading, isError, refetch } = useQuery<any[]>({
        queryKey: ["tenantMembersGrid", tenantId],
        queryFn: async () => {
            const res = await striveClientFetch("/api/v1/members?role=MEMBER", {
                method: "GET",
                headers: { "X-Tenant-ID": tenantId },
            });
            if (!res.ok) throw new Error("Could not parse operational roster.");
            return res.json();
        },
        enabled: !!tenantId,
        staleTime: 15_000,
    });

    // 2. Fetch pending outgoing invitations
    const { data: invites = [], isLoading: invitesLoading } = useQuery<any[]>({
        queryKey: ["tenantPendingInvites", tenantId],
        queryFn: async () => {
            const res = await striveClientFetch("/api/v1/members/invites", {
                method: "GET",
                headers: { "X-Tenant-ID": tenantId },
            });
            if (!res.ok) throw new Error("Could not load invitations.");
            return res.json();
        },
        enabled: !!tenantId,
        staleTime: 15_000,
    });

    // 3. Approve / Reject join request mutations
    const approveMutation = useMutation({
        mutationFn: async (membershipId: string) => {
            const res = await striveClientFetch(`/api/v1/members/${membershipId}/transition`, {
                method: "POST",
                tenantId,
                body: JSON.stringify({ targetState: "ACTIVE" }),
            });
            if (!res.ok) throw new Error("Failed to approve membership.");
            return res.json();
        },
        onSuccess: () => {
            toast.success("Member approved and activated!");
            queryClient.invalidateQueries({ queryKey: ["tenantMembersGrid", tenantId] });
            queryClient.invalidateQueries({ queryKey: ["sidebarStatsCounts", tenantId] });
        },
        onError: (err: any) => toast.error(err?.message || "Approval failed."),
    });

    const rejectMutation = useMutation({
        mutationFn: async (membershipId: string) => {
            const res = await striveClientFetch(`/api/v1/members/${membershipId}`, {
                method: "PATCH",
                tenantId,
                body: JSON.stringify({ status: "REVOKED" }),
            });
            if (!res.ok) throw new Error("Failed to reject request.");
            return res.json();
        },
        onSuccess: () => {
            toast.success("Join request rejected.");
            queryClient.invalidateQueries({ queryKey: ["tenantMembersGrid", tenantId] });
            queryClient.invalidateQueries({ queryKey: ["sidebarStatsCounts", tenantId] });
        },
        onError: (err: any) => toast.error(err?.message || "Rejection failed."),
    });

    // 4. Invite mutations
    const resendMutation = useMutation({
        mutationFn: async (inviteId: string) => {
            const res = await striveClientFetch(`/api/v1/members/invites/${inviteId}/resend`, {
                method: "POST",
                headers: { "X-Tenant-ID": tenantId },
            });
            if (!res.ok) throw new Error("Failed to resend invitation.");
            return res.json();
        },
        onSuccess: () => toast.success("Invitation reminder sent!"),
        onError: (err: any) => toast.error(err?.message || "Resend failed."),
    });

    const revokeMutation = useMutation({
        mutationFn: async (inviteId: string) => {
            const res = await striveClientFetch(`/api/v1/members/invites/${inviteId}`, {
                method: "DELETE",
                headers: { "X-Tenant-ID": tenantId },
            });
            if (!res.ok) throw new Error("Failed to revoke invitation.");
        },
        onSuccess: () => {
            toast.success("Invitation revoked.");
            queryClient.invalidateQueries({ queryKey: ["tenantPendingInvites", tenantId] });
            queryClient.invalidateQueries({ queryKey: ["sidebarStatsCounts", tenantId] });
        },
        onError: (err: any) => toast.error(err?.message || "Revoke failed."),
    });

    const handleCopyMagicLink = (invite: any) => {
        let baseUrl = "http://localhost:3000";
        if (typeof window !== "undefined") {
            const host = window.location.host;
            if (host.includes("dsmhgroup.local")) {
                baseUrl = "http://dsmhgroup.local";
            } else if (host.includes("dsmhgroup.com")) {
                baseUrl = "https://dsmhgroup.com";
            } else if (host.includes("localhost:")) {
                const port = host.split(":")[1] || "3000";
                baseUrl = `http://localhost:${port}`;
            }
        }
        const currentDomain = typeof window !== "undefined" ? window.location.host : `${subdomain}.dsmhgroup.com`;
        const url = new URL(`${baseUrl}/register`);
        url.searchParams.set("inviteToken", invite.id);
        url.searchParams.set("domain", currentDomain);
        if (invite.email) url.searchParams.set("email", invite.email);

        navigator.clipboard
            .writeText(url.toString())
            .then(() => toast.success("Invite link copied!"))
            .catch(() => toast.error("Failed to copy link."));
    };

    const pendingRequests = useMemo(
        () => membersList.filter((m) => m.status === "PENDING"),
        [membersList],
    );

    const rosterMembers = useMemo(
        () => membersList.filter((m) => m.status !== "PENDING"),
        [membersList],
    );

    const summaryKPIs = useMemo(() => {
        const total = rosterMembers.length;
        const active = rosterMembers.filter((m) => m.status === "ACTIVE").length;
        const requests = pendingRequests.length;
        const attention = rosterMembers.filter((m) =>
            ["GRACE_PERIOD", "SUSPENDED", "REVOKED"].includes(m.status),
        ).length;
        return { total, active, requests, attention };
    }, [rosterMembers, pendingRequests]);

    const filteredMembers = useMemo(() => {
        const q = searchQuery.toLowerCase();
        return rosterMembers.filter((member) => {
            const firstName = member.user?.firstName || "";
            const lastName = member.user?.lastName || "";
            const fullName = `${firstName} ${lastName}`.toLowerCase();
            const email = (member.user?.email || "").toLowerCase();
            if (!fullName.includes(q) && !email.includes(q)) return false;
            if (statusFilter === "ACTIVE") return member.status === "ACTIVE";
            if (statusFilter === "GRACE") return member.status === "GRACE_PERIOD";
            if (statusFilter === "SUSPENDED") return member.status === "SUSPENDED";
            return true;
        });
    }, [rosterMembers, searchQuery, statusFilter]);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-32 text-xs font-bold uppercase tracking-widest text-muted-foreground gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-primary" /> Loading Members...
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center gap-2">
                <AlertCircle className="w-8 h-8 text-destructive" />
                <h3 className="font-bold text-sm">Failed to load members</h3>
            </div>
        );
    }

    return (
        <div className="space-y-6 text-foreground">
            {/* Header */}
            <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                    <h1 className="text-2xl font-bold tracking-tight">Members</h1>
                    <p className="text-xs text-muted-foreground">
                        Manage active members, approve join requests, and track pending invitations
                    </p>
                </div>
                <InviteMemberSheet tenantId={tenantId} />
            </div>

            {/* KPI Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <SummaryCard
                    title="TOTAL MEMBERS"
                    value={summaryKPIs.total}
                    icon={<Users className="w-3.5 h-3.5 text-muted-foreground" />}
                />
                <SummaryCard
                    title="ACTIVE"
                    value={summaryKPIs.active}
                    icon={<UserCheck className="w-3.5 h-3.5 text-emerald-500" />}
                    isGreen
                />
                <SummaryCard
                    title="JOIN REQUESTS"
                    value={summaryKPIs.requests}
                    icon={<Clock className="w-3.5 h-3.5 text-amber-500" />}
                    onClick={() => setActiveTab("requests")}
                />
                <SummaryCard
                    title="SENT INVITES"
                    value={invites.length}
                    icon={<Mail className="w-3.5 h-3.5 text-primary" />}
                    onClick={() => setActiveTab("invites")}
                />
            </div>

            {/* Primary Tabs */}
            <div className="flex items-center gap-1 border-b border-border">
                <MainTabButton
                    active={activeTab === "roster"}
                    label="Roster"
                    count={rosterMembers.length}
                    onClick={() => setActiveTab("roster")}
                />
                <MainTabButton
                    active={activeTab === "requests"}
                    label="Requests"
                    count={pendingRequests.length}
                    highlight={pendingRequests.length > 0}
                    onClick={() => setActiveTab("requests")}
                />
                <MainTabButton
                    active={activeTab === "invites"}
                    label="Invites"
                    count={invites.length}
                    onClick={() => setActiveTab("invites")}
                />
            </div>

            {/* TAB 1: ROSTER */}
            {activeTab === "roster" && (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by name or email..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="bg-card/50 border-border pl-10 pr-4 h-10 rounded-md text-sm"
                            />
                        </div>
                        <div className="flex items-center gap-1 bg-background p-1 rounded-md border border-border">
                            <FilterTab label="All" active={statusFilter === "ALL"} onClick={() => setStatusFilter("ALL")} />
                            <FilterTab label="Active" active={statusFilter === "ACTIVE"} onClick={() => setStatusFilter("ACTIVE")} />
                            <FilterTab label="Grace" active={statusFilter === "GRACE"} onClick={() => setStatusFilter("GRACE")} />
                            <FilterTab label="Suspended" active={statusFilter === "SUSPENDED"} onClick={() => setStatusFilter("SUSPENDED")} />
                        </div>
                    </div>

                    <Card className="bg-card/30 border-border rounded-lg overflow-hidden">
                        <Table>
                            <TableHeader className="bg-background/80 border-b border-border">
                                <TableRow className="hover:bg-transparent border-b-0">
                                    <TableHead className="text-xs font-bold py-4 pl-6">MEMBER</TableHead>
                                    <TableHead className="text-xs font-bold py-4">PLAN</TableHead>
                                    <TableHead className="text-xs font-bold py-4">TOKENS</TableHead>
                                    <TableHead className="text-xs font-bold py-4">STATUS</TableHead>
                                    <TableHead className="text-xs font-bold py-4">RFID</TableHead>
                                    <TableHead className="text-xs font-bold py-4 text-right pr-6">ACTIONS</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredMembers.map((member) => (
                                    <TableRow
                                        key={member.id}
                                        onClick={() => router.push(`/clients/${member.id}`)}
                                        className="border-b border-border hover:bg-muted/30 cursor-pointer transition-colors"
                                    >
                                        <TableCell className="py-3.5 pl-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-background border border-border flex items-center justify-center font-bold text-xs text-primary">
                                                    {member.user?.firstName?.[0] || "U"}
                                                    {member.user?.lastName?.[0] || ""}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-sm">
                                                        {member.user?.firstName || "User"} {member.user?.lastName || ""}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground font-mono mt-0.5">
                                                        {member.user?.email}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm font-medium">
                                            {member.activePlan?.name || (
                                                <span className="text-xs text-muted-foreground italic font-normal">No Plan</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-mono text-sm font-bold">
                                            {member.tokensLeft ?? 0}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={cn(
                                                    "text-[10px] font-extrabold uppercase px-2.5 py-1 rounded border tracking-wide",
                                                    member.status === "ACTIVE" &&
                                                        "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
                                                    member.status === "GRACE_PERIOD" &&
                                                        "bg-amber-500/10 text-amber-500 border-amber-500/20",
                                                    ["SUSPENDED", "CANCELLED", "REVOKED"].includes(member.status) &&
                                                        "bg-destructive/10 text-destructive border-destructive/20",
                                                )}
                                            >
                                                {member.status.replace("_", " ")}
                                            </span>
                                        </TableCell>
                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                            {member.rfidTag || <span className="opacity-40 italic">UNASSIGNED</span>}
                                        </TableCell>
                                        <TableCell className="py-3.5 pr-6 text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedMemberId(member.id);
                                                }}
                                                className="h-8 text-xs font-bold border-border hover:bg-accent gap-1"
                                            >
                                                <SlidersHorizontal className="w-3 h-3" /> Manage
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {filteredMembers.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-14 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                            No members found.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </Card>
                </div>
            )}

            {/* TAB 2: JOIN REQUESTS */}
            {activeTab === "requests" && (
                <Card className="bg-card/30 border-border rounded-lg overflow-hidden">
                    <Table>
                        <TableHeader className="bg-background/80 border-b border-border">
                            <TableRow className="hover:bg-transparent border-b-0">
                                <TableHead className="text-xs font-bold py-4 pl-6">APPLICANT</TableHead>
                                <TableHead className="text-xs font-bold py-4">PHONE</TableHead>
                                <TableHead className="text-xs font-bold py-4">REQUESTED</TableHead>
                                <TableHead className="text-xs font-bold py-4 pr-6 text-right">REVIEW</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pendingRequests.map((req) => (
                                <TableRow key={req.id} className="border-b border-border hover:bg-muted/20">
                                    <TableCell className="py-4 pl-6">
                                        <div className="flex flex-col">
                                            <span className="font-bold text-sm">
                                                {req.user?.firstName || "Archer"} {req.user?.lastName || ""}
                                            </span>
                                            <span className="text-xs text-muted-foreground font-mono">
                                                {req.user?.email}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-xs font-mono text-muted-foreground">
                                        {req.user?.phone || "—"}
                                    </TableCell>
                                    <TableCell className="text-xs font-mono text-muted-foreground">
                                        {new Date(req.createdAt).toLocaleDateString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                            year: "numeric",
                                        })}
                                    </TableCell>
                                    <TableCell className="py-4 pr-6 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <Button
                                                size="sm"
                                                onClick={() => approveMutation.mutate(req.id)}
                                                disabled={approveMutation.isPending || rejectMutation.isPending}
                                                className="h-8 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                                            >
                                                <Check className="w-3.5 h-3.5" /> Approve
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => rejectMutation.mutate(req.id)}
                                                disabled={approveMutation.isPending || rejectMutation.isPending}
                                                className="h-8 text-xs font-bold border-destructive/30 text-destructive hover:bg-destructive/10 gap-1"
                                            >
                                                <X className="w-3.5 h-3.5" /> Reject
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {pendingRequests.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-14 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                        No pending join requests.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </Card>
            )}

            {/* TAB 3: SENT INVITES */}
            {activeTab === "invites" && (
                <Card className="bg-card/30 border-border rounded-lg overflow-hidden">
                    {invitesLoading ? (
                        <div className="flex items-center justify-center py-16 text-xs text-muted-foreground gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading invites...
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-background/80 border-b border-border">
                                <TableRow className="hover:bg-transparent border-b-0">
                                    <TableHead className="text-xs font-bold py-4 pl-6">INVITEE</TableHead>
                                    <TableHead className="text-xs font-bold py-4">ROLE</TableHead>
                                    <TableHead className="text-xs font-bold py-4">CHANNELS</TableHead>
                                    <TableHead className="text-xs font-bold py-4">SENT</TableHead>
                                    <TableHead className="text-xs font-bold py-4 pr-6 text-right">ACTIONS</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {invites.map((invite) => (
                                    <TableRow key={invite.id} className="border-b border-border hover:bg-accent/20">
                                        <TableCell className="py-4 pl-6">
                                            <div className="flex flex-col gap-0.5">
                                                {invite.email && (
                                                    <span className="font-bold text-sm flex items-center gap-1.5">
                                                        <Mail className="w-3.5 h-3.5 text-muted-foreground" /> {invite.email}
                                                    </span>
                                                )}
                                                {invite.phone && (
                                                    <span className="font-mono text-xs text-muted-foreground flex items-center gap-1.5">
                                                        <Phone className="w-3.5 h-3.5 text-muted-foreground" /> {invite.phone}
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-4">
                                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-background border border-border">
                                                {invite.initialRole || invite.role || "MEMBER"}
                                            </span>
                                        </TableCell>
                                        <TableCell className="py-4">
                                            <div className="flex items-center gap-1.5">
                                                {invite.email && (
                                                    <span className="bg-primary/5 text-primary text-[10px] px-1.5 py-0.5 rounded border border-primary/10">
                                                        EMAIL
                                                    </span>
                                                )}
                                                {invite.phone && (
                                                    <span className="bg-cyan-500/5 text-cyan-500 text-[10px] px-1.5 py-0.5 rounded border border-cyan-500/10">
                                                        SMS
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-4 font-mono text-xs text-muted-foreground">
                                            {new Date(invite.createdAt || Date.now()).toLocaleDateString("en-US", {
                                                month: "short",
                                                day: "numeric",
                                                year: "numeric",
                                            })}
                                        </TableCell>
                                        <TableCell className="py-4 pr-6 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => resendMutation.mutate(invite.id)}
                                                    disabled={resendMutation.isPending}
                                                    className="h-8 text-[11px] font-bold border-border gap-1.5"
                                                >
                                                    <Send className="w-3 h-3 text-primary" /> Resend
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => handleCopyMagicLink(invite)}
                                                    className="h-8 w-8 p-0 text-muted-foreground hover:text-primary"
                                                    title="Copy invite link"
                                                >
                                                    <Copy className="w-3.5 h-3.5" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => {
                                                        if (confirm("Revoke this invitation?")) {
                                                            revokeMutation.mutate(invite.id);
                                                        }
                                                    }}
                                                    disabled={revokeMutation.isPending}
                                                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                                    title="Revoke invitation"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {invites.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-14 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                            No pending invitations.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </Card>
            )}

            <ManageMemberSheet
                memberId={selectedMemberId}
                tenantId={tenantId}
                onClose={() => {
                    setSelectedMemberId(null);
                    refetch();
                }}
            />
        </div>
    );
}

function MainTabButton({
    active,
    label,
    count,
    highlight = false,
    onClick,
}: {
    active: boolean;
    label: string;
    count: number;
    highlight?: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "px-4 py-2.5 text-sm font-bold border-b-2 transition-colors flex items-center gap-2",
                active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
            )}
        >
            <span>{label}</span>
            <span
                className={cn(
                    "text-[10px] font-black px-1.5 py-0.5 rounded-full font-mono",
                    highlight
                        ? "bg-amber-500/15 text-amber-600"
                        : active
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground",
                )}
            >
                {count}
            </span>
        </button>
    );
}

function SummaryCard({
    title,
    value,
    icon,
    isGreen = false,
    onClick,
}: {
    title: string;
    value: number;
    icon: React.ReactNode;
    isGreen?: boolean;
    onClick?: () => void;
}) {
    return (
        <Card
            onClick={onClick}
            className={cn(
                "bg-card border-border rounded-md p-4 flex flex-col gap-1.5 shadow-sm",
                onClick && "cursor-pointer hover:border-primary/40 transition-colors",
            )}
        >
            <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground tracking-wider uppercase">
                <span>{title}</span>
                {icon}
            </div>
            <div className={cn("text-2xl font-black font-mono tracking-tight", isGreen ? "text-emerald-500" : "text-foreground")}>
                {value}
            </div>
        </Card>
    );
}

function FilterTab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "px-4 py-1.5 rounded-sm text-xs font-bold transition-all text-muted-foreground hover:text-foreground",
                active && "bg-background text-primary border border-border shadow-sm font-black",
            )}
        >
            {label}
        </button>
    );
}
