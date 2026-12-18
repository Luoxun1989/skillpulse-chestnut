"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BriefingPlayer } from "@/components/briefing/BriefingPlayer";
import type { Briefing } from "@/types/briefing";

/**
 * 早报页：播放器 + 往期列表
 * 切换往期时用 history.replaceState 更新地址，刷新后仍能回到同一期
 */
export function BriefingScreen() {
    const searchParams = useSearchParams();
    const initial = searchParams.get("issue");
    const [issue, setIssue] = useState<number | null>(initial ? Number(initial) : null);
    const [history, setHistory] = useState<Briefing[]>([]);

    useEffect(() => {
        fetch("/api/briefing/history?limit=10", { cache: "no-store" })
            .then((r) => r.json())
            .then((d) => {
                if (d?.success && Array.isArray(d.data)) {
                    setHistory(d.data as Briefing[]);
                }
            })
            .catch(() => undefined);
    }, []);

    const select = (next: number | null) => {
        setIssue(next);
        if (typeof window !== "undefined") {
            const url = next ? `/briefing?issue=${next}` : "/briefing";
            window.history.replaceState(null, "", url);
        }
    };

    return (
        <div>
            <BriefingPlayer issue={issue} variant="full" />

            {issue !== null && (
                <button
                    type="button"
                    onClick={() => select(null)}
                    className="mt-4 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                    ← 回到最新一期
                </button>
            )}

            {history.length > 0 && (
                <section className="mt-10">
                    <h2 className="text-sm font-semibold mb-2 text-slate-700 dark:text-slate-200">
                        往期
                    </h2>
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                        {history.map((item) => {
                            const active = issue === item.issueNumber;
                            return (
                                <li key={item.issueNumber}>
                                    <button
                                        type="button"
                                        onClick={() => select(item.issueNumber)}
                                        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                                            active
                                                ? "bg-slate-50 dark:bg-slate-800/60"
                                                : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                        }`}
                                    >
                                        <span className="shrink-0 text-xs text-slate-400 tabular-nums w-16">
                                            {item.dateCn}
                                        </span>
                                        <span className="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200">
                                            {item.title}
                                        </span>
                                        <span className="shrink-0 text-xs text-slate-400">
                                            {item.status === "ready" && item.durationSec
                                                ? `${item.durationSec} 秒`
                                                : "文稿"}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
        </div>
    );
}