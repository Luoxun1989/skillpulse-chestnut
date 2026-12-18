import { NextRequest, NextResponse } from "next/server";
import { API_BASE } from "@/lib/api-config";

/**
 * 公开 BFF：AI 圈 Bingo 卡片
 * GET /api/bingo?week=2026-12-14
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    try {
        const week = new URL(request.url).searchParams.get("week");
        const query = week ? `?week=${encodeURIComponent(week)}` : "";
        const res = await fetch(`${API_BASE}/api/bingo${query}`, { cache: "no-store" });
        const data = await res.json();
        return NextResponse.json(data, { status: res.status });
    } catch (error) {
        console.error("[BFF] bingo card error:", error);
        return NextResponse.json(
            { success: false, message: "获取 Bingo 卡片失败", data: null },
            { status: 500 }
        );
    }
}