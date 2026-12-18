"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy } from "lucide-react";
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
    const [copied, setCopied] = useState(false);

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

    const copyFeed = async () => {
        try {
            await navigator.clipboard.writeText("https://www.skillpulse.cn/podcast.xml");
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            /* 忽略：用户可手动复制 */
        }
    };

    return (
        <div>
            <BriefingPlayer issue={issue} variant="full" />

            <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-sm font-semibold">订阅播客</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                        在 Apple Podcasts / 小宇宙 里选择「通过 RSS 添加」，粘贴这个地址即可
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <code className="text-xs rounded bg-slate-100 dark:bg-slate-800 px-2 py-1">
                        /podcast.xml
                    </code>
                    <button
                        type="button"
                        onClick={copyFeed}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copied ? "已复制" : "复制 RSS"}
                    </button>
                </div>
            </div>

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
