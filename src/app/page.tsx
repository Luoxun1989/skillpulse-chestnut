import Link from "next/link";
import { Suspense } from "react";
import { WeeklyTimeline } from "@/components/WeeklyTimeline";
import { BriefingPlayer } from "@/components/briefing/BriefingPlayer";

export default function Home() {
    return (
        <>
            <section className="py-8 px-4 mb-4">
                <div className="max-w-7xl mx-auto text-center">
                    <h1 className="text-2xl md:text-3xl font-black tracking-tight">
                        <span className="bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 bg-clip-text text-transparent">
                            学习、理解、实践，与 AI 一起成长
                        </span>
                    </h1>
                </div>
            </section>
            <div className="max-w-7xl mx-auto px-4 mb-3">
                <BriefingPlayer variant="compact" />
            </div>
            <div className="max-w-7xl mx-auto px-4 mb-3">
                <Link
                    href="/bingo"
                    className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3 hover:border-slate-400 dark:hover:border-slate-600 transition-colors"
                >
                    <div className="min-w-0">
                        <div className="text-sm font-semibold flex items-center gap-2">
                            <span aria-hidden>🎯</span> 本周 AI 圈 Bingo
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                            新模型、融资、机器人、泡沫论……看看本周的 AI 新闻点亮了几条线
                        </p>
                    </div>
                    <span className="shrink-0 text-sm text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                        去玩 →
                    </span>
                </Link>
            </div>
            <div className="max-w-7xl mx-auto pb-8">
                <Suspense fallback={null}>
                    <WeeklyTimeline />
                </Suspense>
            </div>
        </>
    );
}
