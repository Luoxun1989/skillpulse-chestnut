import { NextRequest, NextResponse } from "next/server";
import { API_BASE } from "@/lib/api-config";

/**
 * 公开 BFF：AI 早报电台
 * GET /api/briefing?issue=20261218
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    try {
        const issue = new URL(request.url).searchParams.get("issue");
        const query = issue ? `?issue=${encodeURIComponent(issue)}` : "";
        const res = await fetch(`${API_BASE}/api/briefing${query}`, { cache: "no-store" });
        const data = await res.json();
        return NextResponse.json(data, { status: res.status });
    } catch (error) {
        console.error("[BFF] briefing error:", error);
        return NextResponse.json(
            { success: false, message: "获取早报失败", data: null },
            { status: 500 }
        );
    }
}