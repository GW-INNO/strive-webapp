import React from "react";
import { headers } from "next/headers";
import TournamentsClient from "./tournamentsClient";

export default async function TournamentsPage() {
    const reqHeaders = await headers();
    const tenantId = reqHeaders.get("x-tenant-id") || "";
    return <TournamentsClient tenantId={tenantId} />;
}
