import { NextRequest, NextResponse } from "next/server";
import { API_BASE } from "@/lib/api-config";

/**
 * 公开 BFF：Bingo 可查看的周
 * GET /api/bingo/weeks?limit=12
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    try {
        const limit = new URL(request.url).searchParams.get("limit") || "12";
        const res = await fetch(
            `${API_BASE}/api/bingo/weeks?limit=${encodeURIComponent(limit)}`,
            { cache: "no-store" }
        );
        const data = await res.json();
        return NextResponse.json(data, { status: res.status });
    } catch (error) {
        console.error("[BFF] bingo weeks error:", error);
        return NextResponse.json(
            { success: false, message: "获取周列表失败", data: [] },
            { status: 500 }
        );
    }
}