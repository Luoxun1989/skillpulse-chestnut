import { NextRequest, NextResponse } from "next/server";
import { API_BASE } from "@/lib/api-config";

/**
 * 公开 BFF：早报往期
 * GET /api/briefing/history?limit=10
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    try {
        const limit = new URL(request.url).searchParams.get("limit") || "10";
        const res = await fetch(
            `${API_BASE}/api/briefing/history?limit=${encodeURIComponent(limit)}`,
            { cache: "no-store" }
        );
        const data = await res.json();
        return NextResponse.json(data, { status: res.status });
    } catch (error) {
        console.error("[BFF] briefing history error:", error);
        return NextResponse.json(
            { success: false, message: "获取往期早报失败", data: [] },
            { status: 500 }
        );
    }
}