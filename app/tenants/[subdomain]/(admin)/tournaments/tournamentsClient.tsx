"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    Calendar,
    Crosshair,
    Loader2,
    Plus,
    Shuffle,
    Trash2,
    Trophy,
    UserPlus,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { striveClientFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

type TournamentStatus = "DRAFT" | "OPEN" | "LIVE" | "COMPLETED";

export default function TournamentsClient({ tenantId }: { tenantId: string }) {
    const queryClient = useQueryClient();
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [createOpen, setCreateOpen] = useState(false);

    const [tForm, setTForm] = useState({
        name: "",
        venue: "Rajagiriya Outdoor Range",
        startDate: new Date().toISOString().slice(0, 10),
        status: "OPEN" as TournamentStatus,
        entryFee: "1500",
    });

    const [divForm, setDivForm] = useState({
        label: "",
        bowDivision: "OL",
        ageClass: "SENIOR",
        distanceMeters: "70",
        targetFaceCm: "122",
    });

    const [entryForm, setEntryForm] = useState({
        divisionId: "",
        guestName: "",
        clubOrSchool: "CAS Archery Club",
    });

    const [scoreForm, setScoreForm] = useState({
        entryId: "",
        endNumber: "1",
        arrows: "X,10,9,9,8,7",
    });

    const { data: tournaments = [], isLoading } = useQuery<any[]>({
        queryKey: ["tenantTournaments", tenantId],
        queryFn: async () => {
            const res = await striveClientFetch("/api/v1/tournaments?includeDrafts=true&limit=50", {
                method: "GET",
                tenantId,
            });
            if (!res.ok) throw new Error("Failed to load tournaments.");
            const json = await res.json();
            return Array.isArray(json) ? json : json?.data || [];
        },
        enabled: !!tenantId,
    });

    const { data: detail, isLoading: detailLoading } = useQuery<any>({
        queryKey: ["tournamentDetail", tenantId, selectedId],
        queryFn: async () => {
            const res = await striveClientFetch(`/api/v1/tournaments/${selectedId}`, {
                method: "GET",
                tenantId,
            });
            if (!res.ok) throw new Error("Failed to load tournament.");
            return res.json();
        },
        enabled: !!tenantId && !!selectedId,
    });

    const { data: standingsData } = useQuery<any>({
        queryKey: ["tournamentStandings", tenantId, selectedId],
        queryFn: async () => {
            const res = await striveClientFetch(`/api/v1/tournaments/${selectedId}/standings`, {
                method: "GET",
                tenantId,
            });
            if (!res.ok) return { standings: [] };
            return res.json();
        },
        enabled: !!tenantId && !!selectedId,
    });

    const createTournament = useMutation({
        mutationFn: async () => {
            const res = await striveClientFetch("/api/v1/tournaments", {
                method: "POST",
                tenantId,
                body: JSON.stringify({
                    name: tForm.name.trim(),
                    venue: tForm.venue.trim() || undefined,
                    startDate: new Date(tForm.startDate).toISOString(),
                    status: tForm.status,
                    entryFee: tForm.entryFee ? Number(tForm.entryFee) : undefined,
                }),
            });
            if (!res.ok) throw new Error("Could not create tournament.");
            return res.json();
        },
        onSuccess: (created) => {
            toast.success("Tournament created!");
            setCreateOpen(false);
            setTForm((f) => ({ ...f, name: "" }));
            queryClient.invalidateQueries({ queryKey: ["tenantTournaments", tenantId] });
            setSelectedId(created.id);
        },
        onError: (err: any) => toast.error(err?.message || "Failed."),
    });

    const addDivision = useMutation({
        mutationFn: async () => {
            const res = await striveClientFetch(`/api/v1/tournaments/${selectedId}/divisions`, {
                method: "POST",
                tenantId,
                body: JSON.stringify({
                    label: divForm.label.trim(),
                    bowDivision: divForm.bowDivision,
                    ageClass: divForm.ageClass,
                    distanceMeters: Number(divForm.distanceMeters) || 70,
                    targetFaceCm: Number(divForm.targetFaceCm) || 122,
                }),
            });
            if (!res.ok) throw new Error("Could not add division.");
            return res.json();
        },
        onSuccess: () => {
            toast.success("Division added!");
            setDivForm((f) => ({ ...f, label: "" }));
            queryClient.invalidateQueries({ queryKey: ["tournamentDetail", tenantId, selectedId] });
            queryClient.invalidateQueries({ queryKey: ["tenantTournaments", tenantId] });
        },
        onError: (err: any) => toast.error(err?.message || "Failed."),
    });

    const addEntry = useMutation({
        mutationFn: async () => {
            const res = await striveClientFetch(`/api/v1/tournaments/${selectedId}/entries`, {
                method: "POST",
                tenantId,
                body: JSON.stringify({
                    divisionId: entryForm.divisionId || detail?.divisions?.[0]?.id,
                    guestName: entryForm.guestName.trim(),
                    clubOrSchool: entryForm.clubOrSchool.trim() || undefined,
                }),
            });
            if (!res.ok) throw new Error("Could not add entry.");
            return res.json();
        },
        onSuccess: () => {
            toast.success("Archer entered!");
            setEntryForm((f) => ({ ...f, guestName: "" }));
            queryClient.invalidateQueries({ queryKey: ["tournamentDetail", tenantId, selectedId] });
            queryClient.invalidateQueries({ queryKey: ["tournamentStandings", tenantId, selectedId] });
        },
        onError: (err: any) => toast.error(err?.message || "Failed."),
    });

    const runDraw = useMutation({
        mutationFn: async () => {
            const res = await striveClientFetch(`/api/v1/tournaments/${selectedId}/targets/draw`, {
                method: "POST",
                tenantId,
                body: JSON.stringify({ archersPerTarget: 4 }),
            });
            if (!res.ok) throw new Error("Target draw failed.");
            return res.json();
        },
        onSuccess: (d) => {
            toast.success(`Assigned ${d.assigned} targets (round-robin)!`);
            queryClient.invalidateQueries({ queryKey: ["tournamentDetail", tenantId, selectedId] });
            queryClient.invalidateQueries({ queryKey: ["tournamentStandings", tenantId, selectedId] });
        },
        onError: (err: any) => toast.error(err?.message || "Failed."),
    });

    const recordScore = useMutation({
        mutationFn: async () => {
            const arrows = scoreForm.arrows
                .split(/[,\s]+/)
                .map((s) => s.trim())
                .filter(Boolean);
            const res = await striveClientFetch(`/api/v1/tournaments/${selectedId}/scores`, {
                method: "POST",
                tenantId,
                body: JSON.stringify({
                    entryId: scoreForm.entryId || detail?.entries?.[0]?.id,
                    endNumber: Number(scoreForm.endNumber) || 1,
                    arrows,
                }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err?.error?.message || "Failed to record score.");
            }
            return res.json();
        },
        onSuccess: () => {
            toast.success("End score saved!");
            queryClient.invalidateQueries({ queryKey: ["tournamentDetail", tenantId, selectedId] });
            queryClient.invalidateQueries({ queryKey: ["tournamentStandings", tenantId, selectedId] });
        },
        onError: (err: any) => toast.error(err?.message || "Failed."),
    });

    const deleteTournament = useMutation({
        mutationFn: async (id: string) => {
            const res = await striveClientFetch(`/api/v1/tournaments/${id}`, { method: "DELETE", tenantId });
            if (!res.ok) throw new Error("Delete failed.");
            return res.json();
        },
        onSuccess: () => {
            toast.success("Tournament deleted.");
            setSelectedId(null);
            queryClient.invalidateQueries({ queryKey: ["tenantTournaments", tenantId] });
        },
    });

    const standings = standingsData?.standings || [];

    return (
        <div className="space-y-6 text-foreground">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-0.5">
                    <h1 className="text-2xl font-bold tracking-tight">Tournaments</h1>
                    <p className="text-xs text-muted-foreground">
                        Ianseo-aligned divisions, entries, round-robin target draw, scoring, and live standings
                    </p>
                </div>
                <Button onClick={() => setCreateOpen(true)} className="gap-2 font-bold">
                    <Plus className="w-4 h-4" /> New Tournament
                </Button>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-24 text-xs text-muted-foreground gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading tournaments...
                </div>
            ) : tournaments.length === 0 ? (
                <Card className="p-12 text-center border-dashed">
                    <Trophy className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-bold">No tournaments yet</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">
                        Create your first stage or championship event.
                    </p>
                    <Button onClick={() => setCreateOpen(true)} size="sm" className="gap-1.5">
                        <Plus className="w-3.5 h-3.5" /> Create Tournament
                    </Button>
                </Card>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Tournament List */}
                    <div className="space-y-3">
                        {tournaments.map((t) => (
                            <Card
                                key={t.id}
                                onClick={() => setSelectedId(t.id)}
                                className={cn(
                                    "p-4 cursor-pointer transition-colors space-y-2",
                                    selectedId === t.id ? "border-primary bg-primary/5" : "hover:border-primary/40",
                                )}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-muted border border-border">
                                        {t.status}
                                    </span>
                                    <span className="text-[11px] text-muted-foreground font-mono">
                                        {t._count?.entries ?? 0} entries
                                    </span>
                                </div>
                                <h3 className="font-bold text-sm">{t.name}</h3>
                                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                                    <Calendar className="w-3 h-3" />
                                    {new Date(t.startDate).toLocaleDateString()} · {t.venue || "TBD"}
                                </p>
                            </Card>
                        ))}
                    </div>

                    {/* Tournament Workspace */}
                    <div className="lg:col-span-2 space-y-5">
                        {!selectedId ? (
                            <Card className="p-10 text-center text-xs text-muted-foreground">
                                Select a tournament on the left to manage divisions, entries, target draw, and scoring.
                            </Card>
                        ) : detailLoading || !detail ? (
                            <Card className="p-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                                <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading details...
                            </Card>
                        ) : (
                            <>
                                <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-bold">{detail.name}</h2>
                                        <p className="text-xs text-muted-foreground">
                                            {detail.rules} · {detail.type} · {detail.venue || "TBD"}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => runDraw.mutate()}
                                            disabled={runDraw.isPending || !detail.entries?.length}
                                            className="gap-1.5 font-bold"
                                        >
                                            <Shuffle className="w-3.5 h-3.5" /> Draw Targets
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => {
                                                if (confirm("Delete this tournament?")) deleteTournament.mutate(detail.id);
                                            }}
                                            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    </div>
                                </Card>

                                {/* Add Division */}
                                <Card className="p-4 space-y-3">
                                    <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                        <Crosshair className="w-3.5 h-3.5" /> Divisions ({detail.divisions?.length || 0})
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {(detail.divisions || []).map((d: any) => (
                                            <span key={d.id} className="text-xs font-bold px-2.5 py-1 rounded border border-border bg-muted/40">
                                                {d.label} ({d.distanceMeters}m / {d.targetFaceCm}cm)
                                            </span>
                                        ))}
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                        <Input
                                            placeholder="Label (e.g. 70m Recurve Men)"
                                            value={divForm.label}
                                            onChange={(e) => setDivForm((f) => ({ ...f, label: e.target.value }))}
                                            className="col-span-2 h-9 text-xs"
                                        />
                                        <Input
                                            placeholder="Bow (OL/CO/BB)"
                                            value={divForm.bowDivision}
                                            onChange={(e) => setDivForm((f) => ({ ...f, bowDivision: e.target.value }))}
                                            className="h-9 text-xs"
                                        />
                                        <Input
                                            placeholder="Dist (m)"
                                            value={divForm.distanceMeters}
                                            onChange={(e) => setDivForm((f) => ({ ...f, distanceMeters: e.target.value }))}
                                            className="h-9 text-xs"
                                        />
                                        <Button
                                            size="sm"
                                            onClick={() => addDivision.mutate()}
                                            disabled={!divForm.label.trim() || addDivision.isPending}
                                            className="h-9 text-xs font-bold"
                                        >
                                            Add
                                        </Button>
                                    </div>
                                </Card>

                                {/* Add Entry */}
                                <Card className="p-4 space-y-3">
                                    <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                        <UserPlus className="w-3.5 h-3.5" /> Register Archer / Guest ({detail.entries?.length || 0})
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                        <select
                                            value={entryForm.divisionId || detail.divisions?.[0]?.id || ""}
                                            onChange={(e) => setEntryForm((f) => ({ ...f, divisionId: e.target.value }))}
                                            className="h-9 px-2 rounded-md border border-border bg-card text-xs"
                                        >
                                            {(detail.divisions || []).map((d: any) => (
                                                <option key={d.id} value={d.id}>{d.label}</option>
                                            ))}
                                        </select>
                                        <Input
                                            placeholder="Archer name"
                                            value={entryForm.guestName}
                                            onChange={(e) => setEntryForm((f) => ({ ...f, guestName: e.target.value }))}
                                            className="h-9 text-xs"
                                        />
                                        <Input
                                            placeholder="Club / School"
                                            value={entryForm.clubOrSchool}
                                            onChange={(e) => setEntryForm((f) => ({ ...f, clubOrSchool: e.target.value }))}
                                            className="h-9 text-xs"
                                        />
                                        <Button
                                            size="sm"
                                            onClick={() => addEntry.mutate()}
                                            disabled={!entryForm.guestName.trim() || !detail.divisions?.length || addEntry.isPending}
                                            className="h-9 text-xs font-bold"
                                        >
                                            Register
                                        </Button>
                                    </div>
                                </Card>

                                {/* Record Score */}
                                {detail.entries?.length > 0 && (
                                    <Card className="p-4 space-y-3">
                                        <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                                            Qualification Score Entry (X, 10–1, M)
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                                            <select
                                                value={scoreForm.entryId || detail.entries[0]?.id || ""}
                                                onChange={(e) => setScoreForm((f) => ({ ...f, entryId: e.target.value }))}
                                                className="sm:col-span-2 h-9 px-2 rounded-md border border-border bg-card text-xs"
                                            >
                                                {detail.entries.map((e: any) => (
                                                    <option key={e.id} value={e.id}>
                                                        {e.targetAssignment ? `[${e.targetAssignment}] ` : ""}
                                                        {e.guestName || e.membership?.user?.firstName || "Archer"}
                                                    </option>
                                                ))}
                                            </select>
                                            <Input
                                                placeholder="End #"
                                                value={scoreForm.endNumber}
                                                onChange={(e) => setScoreForm((f) => ({ ...f, endNumber: e.target.value }))}
                                                className="h-9 text-xs"
                                            />
                                            <Input
                                                placeholder="X,10,9,9,8,7"
                                                value={scoreForm.arrows}
                                                onChange={(e) => setScoreForm((f) => ({ ...f, arrows: e.target.value }))}
                                                className="h-9 text-xs font-mono"
                                            />
                                            <Button
                                                size="sm"
                                                onClick={() => recordScore.mutate()}
                                                disabled={recordScore.isPending}
                                                className="h-9 text-xs font-bold"
                                            >
                                                Save End
                                            </Button>
                                        </div>
                                    </Card>
                                )}

                                {/* Live Standings */}
                                <Card className="overflow-hidden">
                                    <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                                        <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                                            Qualification Standings (Total → 10+X → X)
                                        </h3>
                                    </div>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="text-xs font-bold">RANK</TableHead>
                                                <TableHead className="text-xs font-bold">TARGET</TableHead>
                                                <TableHead className="text-xs font-bold">ARCHER</TableHead>
                                                <TableHead className="text-xs font-bold">CLUB</TableHead>
                                                <TableHead className="text-xs font-bold text-right">TOTAL</TableHead>
                                                <TableHead className="text-xs font-bold text-right">10+X</TableHead>
                                                <TableHead className="text-xs font-bold text-right">X</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {standings.map((row: any) => (
                                                <TableRow key={row.entryId}>
                                                    <TableCell className="font-mono font-black">{row.rank}</TableCell>
                                                    <TableCell className="font-mono text-xs">{row.targetAssignment || "—"}</TableCell>
                                                    <TableCell className="font-bold text-sm">{row.archerName}</TableCell>
                                                    <TableCell className="text-xs text-muted-foreground">{row.clubOrSchool}</TableCell>
                                                    <TableCell className="font-mono font-bold text-right">{row.totalScore}</TableCell>
                                                    <TableCell className="font-mono text-right">{row.goldsCount}</TableCell>
                                                    <TableCell className="font-mono text-right">{row.xCount}</TableCell>
                                                </TableRow>
                                            ))}
                                            {standings.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                                                        No entries yet.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </Card>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Create Tournament Modal */}
            {createOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-md p-6 space-y-4 bg-background border-border">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold">New Tournament</h2>
                            <button type="button" onClick={() => setCreateOpen(false)} className="text-muted-foreground">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="space-y-3">
                            <Input
                                placeholder="Tournament name"
                                value={tForm.name}
                                onChange={(e) => setTForm((f) => ({ ...f, name: e.target.value }))}
                            />
                            <Input
                                placeholder="Venue"
                                value={tForm.venue}
                                onChange={(e) => setTForm((f) => ({ ...f, venue: e.target.value }))}
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <Input
                                    type="date"
                                    value={tForm.startDate}
                                    onChange={(e) => setTForm((f) => ({ ...f, startDate: e.target.value }))}
                                />
                                <select
                                    value={tForm.status}
                                    onChange={(e) => setTForm((f) => ({ ...f, status: e.target.value as TournamentStatus }))}
                                    className="h-10 px-3 rounded-md border border-border bg-card text-sm"
                                >
                                    <option value="DRAFT">Draft</option>
                                    <option value="OPEN">Open</option>
                                    <option value="LIVE">Live</option>
                                    <option value="COMPLETED">Completed</option>
                                </select>
                            </div>
                            <Input
                                type="number"
                                placeholder="Entry fee (LKR)"
                                value={tForm.entryFee}
                                onChange={(e) => setTForm((f) => ({ ...f, entryFee: e.target.value }))}
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                            <Button
                                onClick={() => createTournament.mutate()}
                                disabled={!tForm.name.trim() || createTournament.isPending}
                                className="font-bold"
                            >
                                Create
                            </Button>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}
