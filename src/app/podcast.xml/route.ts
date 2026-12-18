import { NextResponse } from "next/server";
import { API_BASE } from "@/lib/api-config";

/**
 * 播客 RSS：把后端的 /api/podcast/feed.xml 以 /podcast.xml 暴露给
 * Apple Podcasts / 小宇宙 等订阅端（需要在站点根路径下）
 */
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const res = await fetch(`${API_BASE}/api/podcast/feed.xml`, { cache: "no-store" });
        const xml = await res.text();
        return new NextResponse(xml, {
            status: res.ok ? 200 : 502,
            headers: {
                "Content-Type": "application/rss+xml; charset=utf-8",
                "Cache-Control": "public, max-age=300",
            },
        });
    } catch (error) {
        console.error("[BFF] podcast feed error:", error);
        return new NextResponse("podcast feed unavailable", {
            status: 502,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
    }
}
