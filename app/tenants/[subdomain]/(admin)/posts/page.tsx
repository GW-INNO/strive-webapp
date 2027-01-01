import React from "react";
import { headers } from "next/headers";
import PostsClient from "./postsClient";

export default async function PostsPage() {
    const reqHeaders = await headers();
    const tenantId = reqHeaders.get("x-tenant-id") || "";
    return <PostsClient tenantId={tenantId} />;
}
