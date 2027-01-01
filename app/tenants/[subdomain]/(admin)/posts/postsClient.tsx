"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    AlertTriangle,
    Bell,
    Eye,
    EyeOff,
    Globe,
    Loader2,
    Lock,
    Megaphone,
    Newspaper,
    PenSquare,
    Pin,
    Plus,
    Trash2,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { striveClientFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

type PostType = "NOTICE" | "ALERT" | "BLOG" | "NEWS";

interface PostItem {
    id: string;
    type: PostType;
    title: string;
    summary?: string | null;
    body: string;
    coverImage?: string | null;
    isPublic: boolean;
    isPublished: boolean;
    pinned: boolean;
    publishedAt?: string | null;
    createdAt: string;
    author?: { firstName?: string; lastName?: string } | null;
}

const POST_TYPES: PostType[] = ["NOTICE", "ALERT", "BLOG", "NEWS"];

const TYPE_META: Record<PostType, { label: string; className: string; icon: React.ReactNode }> = {
    NOTICE: {
        label: "Notice",
        className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
        icon: <Bell className="w-3 h-3" />,
    },
    ALERT: {
        label: "Alert",
        className: "bg-red-500/10 text-red-600 border-red-500/20",
        icon: <AlertTriangle className="w-3 h-3" />,
    },
    BLOG: {
        label: "Blog",
        className: "bg-purple-500/10 text-purple-600 border-purple-500/20",
        icon: <PenSquare className="w-3 h-3" />,
    },
    NEWS: {
        label: "News",
        className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
        icon: <Newspaper className="w-3 h-3" />,
    },
};

export default function PostsClient({ tenantId }: { tenantId: string }) {
    const queryClient = useQueryClient();
    const [typeFilter, setTypeFilter] = useState<"ALL" | PostType>("ALL");
    const [editorOpen, setEditorOpen] = useState(false);
    const [editing, setEditing] = useState<PostItem | null>(null);

    const [form, setForm] = useState({
        type: "NOTICE" as PostType,
        title: "",
        summary: "",
        body: "",
        coverImage: "",
        isPublic: true,
        isPublished: true,
        pinned: false,
    });

    const { data: posts = [], isLoading } = useQuery<PostItem[]>({
        queryKey: ["tenantPosts", tenantId],
        queryFn: async () => {
            const res = await striveClientFetch("/api/v1/posts?includeDrafts=true&limit=100", {
                method: "GET",
                tenantId,
            });
            if (!res.ok) throw new Error("Failed to load posts.");
            const json = await res.json();
            return Array.isArray(json) ? json : json?.data || [];
        },
        enabled: !!tenantId,
        staleTime: 15_000,
    });

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload = {
                type: form.type,
                title: form.title.trim(),
                summary: form.summary.trim() || undefined,
                body: form.body.trim(),
                coverImage: form.coverImage.trim() || undefined,
                isPublic: form.isPublic,
                isPublished: form.isPublished,
                pinned: form.pinned,
            };
            const url = editing ? `/api/v1/posts/${editing.id}` : "/api/v1/posts";
            const method = editing ? "PATCH" : "POST";
            const res = await striveClientFetch(url, {
                method,
                tenantId,
                body: JSON.stringify(payload),
            });
            if (!res.ok) throw new Error("Failed to save post.");
            return res.json();
        },
        onSuccess: () => {
            toast.success(editing ? "Post updated!" : "Post created!");
            setEditorOpen(false);
            setEditing(null);
            queryClient.invalidateQueries({ queryKey: ["tenantPosts", tenantId] });
        },
        onError: (err: any) => toast.error(err?.message || "Save failed."),
    });

    const quickPatchMutation = useMutation({
        mutationFn: async ({ id, patch }: { id: string; patch: Partial<PostItem> }) => {
            const res = await striveClientFetch(`/api/v1/posts/${id}`, {
                method: "PATCH",
                tenantId,
                body: JSON.stringify(patch),
            });
            if (!res.ok) throw new Error("Update failed.");
            return res.json();
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tenantPosts", tenantId] }),
        onError: (err: any) => toast.error(err?.message || "Update failed."),
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await striveClientFetch(`/api/v1/posts/${id}`, {
                method: "DELETE",
                tenantId,
            });
            if (!res.ok) throw new Error("Delete failed.");
            return res.json();
        },
        onSuccess: () => {
            toast.success("Post deleted.");
            queryClient.invalidateQueries({ queryKey: ["tenantPosts", tenantId] });
        },
        onError: (err: any) => toast.error(err?.message || "Delete failed."),
    });

    const openCreate = () => {
        setEditing(null);
        setForm({
            type: "NOTICE",
            title: "",
            summary: "",
            body: "",
            coverImage: "",
            isPublic: true,
            isPublished: true,
            pinned: false,
        });
        setEditorOpen(true);
    };

    const openEdit = (post: PostItem) => {
        setEditing(post);
        setForm({
            type: post.type,
            title: post.title,
            summary: post.summary || "",
            body: post.body,
            coverImage: post.coverImage || "",
            isPublic: post.isPublic,
            isPublished: post.isPublished,
            pinned: post.pinned,
        });
        setEditorOpen(true);
    };

    const filteredPosts = useMemo(
        () => (typeFilter === "ALL" ? posts : posts.filter((p) => p.type === typeFilter)),
        [posts, typeFilter],
    );

    return (
        <div className="space-y-6 text-foreground">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-0.5">
                    <h1 className="text-2xl font-bold tracking-tight">Posts & Notices</h1>
                    <p className="text-xs text-muted-foreground">
                        Publish notices, alerts, blogs, and news synced to your website and Shot app
                    </p>
                </div>
                <Button onClick={openCreate} className="gap-2 font-bold">
                    <Plus className="w-4 h-4" /> New Post
                </Button>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3">
                {(["ALL", ...POST_TYPES] as const).map((t) => {
                    const active = typeFilter === t;
                    return (
                        <button
                            key={t}
                            type="button"
                            onClick={() => setTypeFilter(t)}
                            className={cn(
                                "px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors border",
                                active
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "bg-card text-muted-foreground border-border hover:text-foreground",
                            )}
                        >
                            {t === "ALL" ? `All (${posts.length})` : `${TYPE_META[t].label} (${posts.filter((p) => p.type === t).length})`}
                        </button>
                    );
                })}
            </div>

            {/* Posts List */}
            {isLoading ? (
                <div className="flex items-center justify-center py-24 text-xs text-muted-foreground gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading posts...
                </div>
            ) : filteredPosts.length === 0 ? (
                <Card className="p-12 text-center border-dashed">
                    <Megaphone className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-bold">No posts yet</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">
                        Create your first notice, alert, blog post, or club announcement.
                    </p>
                    <Button onClick={openCreate} size="sm" className="gap-1.5">
                        <Plus className="w-3.5 h-3.5" /> Create Post
                    </Button>
                </Card>
            ) : (
                <div className="space-y-3">
                    {filteredPosts.map((post) => {
                        const meta = TYPE_META[post.type] || TYPE_META.NOTICE;
                        return (
                            <Card key={post.id} className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
                                <div className="space-y-2 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-black uppercase", meta.className)}>
                                            {meta.icon} {meta.label}
                                        </span>
                                        {post.pinned && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase bg-amber-500/10 text-amber-600 border-amber-500/20">
                                                <Pin className="w-2.5 h-2.5" /> Pinned
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase bg-muted text-muted-foreground border-border">
                                            {post.isPublic ? <Globe className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                                            {post.isPublic ? "Public" : "Members Only"}
                                        </span>
                                        {!post.isPublished && (
                                            <span className="px-2 py-0.5 rounded border text-[10px] font-bold uppercase bg-zinc-500/10 text-zinc-500 border-zinc-500/20">
                                                Draft
                                            </span>
                                        )}
                                    </div>
                                    <h3 className="text-base font-bold text-foreground">{post.title}</h3>
                                    {post.summary && <p className="text-xs text-muted-foreground">{post.summary}</p>}
                                    <p className="text-xs text-muted-foreground line-clamp-2">{post.body}</p>
                                    <p className="text-[11px] text-muted-foreground/70 font-mono">
                                        {new Date(post.publishedAt || post.createdAt).toLocaleString()}
                                    </p>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => quickPatchMutation.mutate({ id: post.id, patch: { pinned: !post.pinned } })}
                                        title={post.pinned ? "Unpin" : "Pin"}
                                        className="h-8 w-8 p-0"
                                    >
                                        <Pin className={cn("w-3.5 h-3.5", post.pinned && "text-amber-500")} />
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => quickPatchMutation.mutate({ id: post.id, patch: { isPublished: !post.isPublished } })}
                                        title={post.isPublished ? "Unpublish" : "Publish"}
                                        className="h-8 w-8 p-0"
                                    >
                                        {post.isPublished ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5" />}
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => openEdit(post)} className="h-8 text-xs font-bold">
                                        Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => {
                                            if (confirm("Delete this post?")) deleteMutation.mutate(post.id);
                                        }}
                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Create / Edit Modal */}
            {editorOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-xl p-6 space-y-4 bg-background border-border max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold">{editing ? "Edit Post" : "Create Post"}</h2>
                            <button type="button" onClick={() => setEditorOpen(false)} className="text-muted-foreground hover:text-foreground">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Type</label>
                                    <select
                                        value={form.type}
                                        onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as PostType }))}
                                        className="w-full h-10 px-3 rounded-md border border-border bg-card text-sm"
                                    >
                                        {POST_TYPES.map((t) => (
                                            <option key={t} value={t}>{TYPE_META[t].label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Cover Image URL</label>
                                    <Input
                                        placeholder="https://..."
                                        value={form.coverImage}
                                        onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Title *</label>
                                <Input
                                    placeholder="Weekend Range Schedule Update"
                                    value={form.title}
                                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Summary (Optional)</label>
                                <Input
                                    placeholder="Short 1-line preview for feeds and alerts"
                                    value={form.summary}
                                    onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Content *</label>
                                <Textarea
                                    rows={5}
                                    placeholder="Write the full notice, alert, or blog post..."
                                    value={form.body}
                                    onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                                />
                            </div>

                            <div className="flex flex-wrap gap-5 pt-1 text-xs font-medium">
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.isPublic}
                                        onChange={(e) => setForm((f) => ({ ...f, isPublic: e.target.checked }))}
                                    />
                                    Public (visible on website)
                                </label>
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.isPublished}
                                        onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
                                    />
                                    Published
                                </label>
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.pinned}
                                        onChange={(e) => setForm((f) => ({ ...f, pinned: e.target.checked }))}
                                    />
                                    Pin to top
                                </label>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
                            <Button
                                onClick={() => saveMutation.mutate()}
                                disabled={saveMutation.isPending || !form.title.trim() || !form.body.trim()}
                                className="font-bold"
                            >
                                {saveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
                                {editing ? "Save Changes" : "Publish Post"}
                            </Button>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}
