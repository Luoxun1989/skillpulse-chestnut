"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    Check,
    Copy,
    Loader2,
    RefreshCw,
    Share2,
    Sparkles,
    Trophy,
} from "lucide-react";
import type { BingoCard, BingoCell, BingoWeek } from "@/types/bingo";
import {
    buildShareText,
    downloadBlob,
    formatIssue,
    pointsFor,
    renderShareImage,
} from "@/lib/bingo-share";

const BETS_KEY = "skillpulse.bingo.bets.v1";

type BetStore = Record<string, Record<string, number>>;

const TIER_STYLE: Record<string, { dot: string; label: string; text: string }> = {
    easy: { dot: "bg-sky-500", label: "常见", text: "text-sky-600 dark:text-sky-400" },
    medium: { dot: "bg-amber-500", label: "进阶", text: "text-amber-600 dark:text-amber-400" },
    hard: { dot: "bg-rose-500", label: "稀有", text: "text-rose-600 dark:text-rose-400" },
    free: { dot: "bg-violet-500", label: "免费", text: "text-violet-600 dark:text-violet-400" },
};

function readBets(): BetStore {
    if (typeof window === "undefined") return {};
    try {
        return JSON.parse(window.localStorage.getItem(BETS_KEY) || "{}") as BetStore;
    } catch {
        return {};
    }
}

function writeBets(store: BetStore) {
    try {
        window.localStorage.setItem(BETS_KEY, JSON.stringify(store));
    } catch {
        /* 隐私模式下忽略 */
    }
}

export function BingoBoard() {
    const [card, setCard] = useState<BingoCard | null>(null);
    const [weeks, setWeeks] = useState<BingoWeek[]>([]);
    const [week, setWeek] = useState<string>("");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selected, setSelected] = useState<BingoCell | null>(null);
    const [bets, setBets] = useState<BetStore>({});
    const [toast, setToast] = useState<string | null>(null);
    const [sharing, setSharing] = useState(false);

    const load = useCallback(async (target?: string, silent = false) => {
        if (!silent) setLoading(true);
        setRefreshing(true);
        setError(null);
        try {
            const query = target ? `?week=${encodeURIComponent(target)}` : "";
            const res = await fetch(`/api/bingo${query}`, { cache: "no-store" });
            if (!res.ok) throw new Error(`bingo request failed: ${res.status}`);
            const data = await res.json();
            if (!data?.success || !data.data) {
                throw new Error(data?.message || "加载失败");
            }
            const next = data.data as BingoCard;
            setCard(next);
            setWeek(next.weekStart);
        } catch (e) {
            console.error("Bingo load error:", e);
            setError("加载 Bingo 卡片失败，稍后再试试");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        load();
        fetch("/api/bingo/weeks?limit=12", { cache: "no-store" })
            .then((r) => r.json())
            .then((d) => {
                if (d?.success && Array.isArray(d.data)) setWeeks(d.data as BingoWeek[]);
            })
            .catch(() => undefined);
        setBets(readBets());
    }, [load]);

    // 当前周每 5 分钟刷新一次战况
    useEffect(() => {
        if (!card?.current) return;
        const timer = window.setInterval(() => load(card.weekStart, true), 5 * 60 * 1000);
        return () => window.clearInterval(timer);
    }, [card?.current, card?.weekStart, load]);

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(null), 2600);
        return () => window.clearTimeout(timer);
    }, [toast]);

    const weekBets = useMemo(
        () => (card ? bets[card.weekStart] || {} : {}),
        [bets, card]
    );

    const lineCells = useMemo(() => {
        const set = new Set<number>();
        card?.stats.lines.forEach((line) => line.forEach((i) => set.add(i)));
        return set;
    }, [card]);

    const { betsHit, score } = useMemo(() => {
        if (!card) return { betsHit: 0, score: 0 };
        let hit = 0;
        let total = 0;
        for (const c of card.cells) {
            if (weekBets[c.index] && c.marked) {
                hit += 1;
                total += pointsFor(c.tier);
            }
        }
        return { betsHit: hit, score: total };
    }, [card, weekBets]);

    const toggleBet = (cell: BingoCell) => {
        if (!card?.current || cell.marked) return;
        const next: BetStore = { ...bets };
        const current = { ...(next[card.weekStart] || {}) };
        if (current[cell.index]) {
            delete current[cell.index];
        } else {
            current[cell.index] = Date.now();
        }
        next[card.weekStart] = current;
        setBets(next);
        writeBets(next);
    };

    const copyShare = async () => {
        if (!card) return;
        const text = buildShareText(card, betsHit, score);
        try {
            await navigator.clipboard.writeText(text);
            setToast("战绩文案已复制");
        } catch {
            setToast("复制失败，请手动长按选择");
        }
    };

    const shareImage = async () => {
        if (!card || sharing) return;
        setSharing(true);
        try {
            const blob = await renderShareImage(card, betsHit, score);
            if (!blob) {
                setToast("当前浏览器不支持生成图片");
                return;
            }
            const file = new File([blob], `skillpulse-bingo-${card.weekStart}.png`, {
                type: "image/png",
            });
            const nav = navigator as Navigator & {
                canShare?: (data?: ShareData) => boolean;
                share?: (data?: ShareData) => Promise<void>;
            };
            // 只有触屏设备走系统分享面板，桌面端直接下载（Web Share 在桌面容易弹系统框/卡住）
            const coarsePointer =
                typeof window !== "undefined" &&
                window.matchMedia?.("(pointer: coarse)").matches;
            if (coarsePointer && nav.canShare?.({ files: [file] }) && nav.share) {
                await nav.share({
                    files: [file],
                    text: buildShareText(card, betsHit, score),
                });
            } else {
                downloadBlob(blob, file.name);
                setToast("分享图已下载");
            }
        } catch (e) {
            console.error("share error:", e);
            setToast("分享失败，可先复制文案");
        } finally {
            setSharing(false);
        }
    };

    if (loading && !card) {
        return <BoardSkeleton />;
    }

    if (error && !card) {
        return (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center">
                <p className="text-slate-500 mb-4">{error}</p>
                <button
                    type="button"
                    onClick={() => load()}
                    className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm"
                >
                    <RefreshCw className="w-4 h-4" /> 重试
                </button>
            </div>
        );
    }

    if (!card) return null;

    return (
        <div>
            {/* 标题区 */}
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
                        🎯 AI 圈 Bingo
                        {card.stats.bingo && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 text-xs font-semibold px-2.5 py-1">
                                <Trophy className="w-3.5 h-3.5" /> Bingo!
                            </span>
                        )}
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        {card.weekLabel} · {card.weekStart} ~ {card.weekEnd}
                        {card.current ? " · 进行中" : " · 已结束"}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <select
                        aria-label="选择周"
                        value={week}
                        onChange={(e) => load(e.target.value)}
                        className="rounded-full border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    >
                        {weeks.map((w) => (
                            <option key={w.weekStart} value={w.weekStart}>
                                {w.weekStart}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => load(card.weekStart, true)}
                        aria-label="刷新"
                        className="rounded-full border border-slate-200 dark:border-slate-700 p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                        {refreshing ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <RefreshCw className="w-4 h-4" />
                        )}
                    </button>
                </div>
            </div>

            {/* 数据条 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                <Stat label="已点亮" value={`${card.stats.marked}/${card.stats.total}`} />
                <Stat label="连线" value={String(card.stats.lineCount)} accent={card.stats.bingo} />
                <Stat label="押中" value={betsHit > 0 ? `${betsHit} · +${score}` : "—"} />
                <Stat
                    label={card.current ? "剩余" : "状态"}
                    value={card.current ? `${card.stats.daysLeft} 天` : "已结束"}
                />
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 mb-5 overflow-hidden">
                <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 via-violet-500 to-amber-500 transition-all"
                    style={{
                        width: `${Math.round((card.stats.marked / card.stats.total) * 100)}%`,
                    }}
                />
            </div>

            {/* 棋盘 */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {card.cells.map((cell) => (
                    <BingoCellView
                        key={cell.index}
                        cell={cell}
                        inLine={lineCells.has(cell.index)}
                        bet={Boolean(weekBets[cell.index])}
                        canBet={Boolean(card.current)}
                        onSelect={() => setSelected(cell)}
                    />
                ))}
            </div>

            {/* 图例 + 分享 */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <Legend className="bg-sky-500" label="常见 1 分" />
                    <Legend className="bg-amber-500" label="进阶 2 分" />
                    <Legend className="bg-rose-500" label="稀有 5 分" />
                    <span className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> 新闻命中即点亮
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={copyShare}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                        <Copy className="w-4 h-4" /> 复制文案
                    </button>
                    <button
                        type="button"
                        onClick={shareImage}
                        disabled={sharing}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-opacity"
                    >
                        {sharing ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Share2 className="w-4 h-4" />
                        )}
                        分享战绩
                    </button>
                </div>
            </div>

            <p className="mt-6 text-xs text-slate-400 leading-relaxed">
                玩法：每周一生成一张全站共享的 5x5 卡片，格子里写的是「本周 AI 圈可能发生的事」。
                后端每 30 分钟扫描一次本周新闻标题，命中就点亮，点格子能看到是哪条新闻。
                「常见」格需要 2 条不同新闻、其余 1 条；三档难度分别押 1 / 2 / 5 分，猜中即得分（押注只存在你本地浏览器）。
            </p>

            <div className="mt-2 text-xs text-slate-400 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5" />
                    数据更新于{" "}
                    {card.updatedAt ? new Date(card.updatedAt).toLocaleString("zh-CN") : "刚刚"}
                </span>
                {card.current && card.stats.freshHits > 0 && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="w-3.5 h-3.5" /> 24h 内新点亮 {card.stats.freshHits} 格
                    </span>
                )}
            </div>

            {toast && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-full bg-slate-900 text-white text-sm px-4 py-2 shadow-lg">
                    {toast}
                </div>
            )}

            {selected && (
                <CellDetail
                    card={card}
                    cell={selected}
                    bet={Boolean(weekBets[selected.index])}
                    onBet={() => toggleBet(selected)}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
    return (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2">
            <div className="text-xs text-slate-400">{label}</div>
            <div
                className={`text-lg font-bold ${
                    accent ? "text-amber-600 dark:text-amber-400" : ""
                }`}
            >
                {value}
            </div>
        </div>
    );
}

function Legend({ className, label }: { className: string; label: string }) {
    return (
        <span className="inline-flex items-center gap-1">
            <span className={`w-2 h-2 rounded-full ${className}`} /> {label}
        </span>
    );
}

function BingoCellView({
    cell,
    inLine,
    bet,
    canBet,
    onSelect,
}: {
    cell: BingoCell;
    inLine: boolean;
    bet: boolean;
    canBet: boolean;
    onSelect: () => void;
}) {
    const style = TIER_STYLE[cell.tier] || TIER_STYLE.easy;
    const progress = cell.required > 0 ? Math.min(cell.hitCount, cell.required) : 0;

    return (
        <button
            type="button"
            onClick={onSelect}
            aria-label={`${cell.text}${cell.marked ? "，已点亮" : ""}`}
            className={[
                "group relative aspect-square overflow-hidden rounded-lg border p-1 flex flex-col items-center justify-center text-center transition-all",
                cell.marked
                    ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100 shadow-sm"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500",
                inLine ? "ring-2 ring-amber-400 ring-offset-1 ring-offset-background" : "",
            ].join(" ")}
        >
            {!cell.marked && (
                <span
                    className={`absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full ${style.dot}`}
                />
            )}
            {cell.marked && <Check className="absolute top-1 right-1 w-3 h-3 opacity-60" />}
            {bet && !cell.marked && (
                <span className="absolute top-1 right-1 text-[10px]">👀</span>
            )}
            {bet && cell.marked && (
                <span className="absolute top-1 right-1 text-[10px]">✨</span>
            )}

            {cell.free ? (
                <span className="text-[10px] sm:text-xs font-bold leading-tight px-0.5">
                    SkillPulse
                    <span className="block text-[8px] font-normal opacity-70">FREE</span>
                </span>
            ) : (
                <span className="text-[10px] sm:text-xs font-medium leading-tight px-0.5 line-clamp-3">
                    {cell.text}
                </span>
            )}

            {!cell.marked && progress > 0 && (
                <span className="absolute bottom-1 right-1 text-[9px] font-semibold text-amber-600 dark:text-amber-400">
                    {progress}/{cell.required}
                </span>
            )}
            {canBet && !cell.marked && (
                <span className="absolute bottom-1 left-1 text-[9px] text-slate-300 dark:text-slate-600 group-hover:text-slate-400">
                    {pointsFor(cell.tier)}分
                </span>
            )}
        </button>
    );
}

function CellDetail({
    card,
    cell,
    bet,
    onBet,
    onClose,
}: {
    card: BingoCard;
    cell: BingoCell;
    bet: boolean;
    onBet: () => void;
    onClose: () => void;
}) {
    const style = TIER_STYLE[cell.tier] || TIER_STYLE.easy;
    const canBet = card.current && !cell.marked;

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4"
            onClick={onClose}
        >
            <div
                className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-3">
                    <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${style.text}`}
                    >
                        <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                        {cell.category} · {style.label} · {pointsFor(cell.tier)} 分
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-900 dark:hover:text-white text-sm"
                    >
                        关闭
                    </button>
                </div>

                <h2 className="text-xl font-bold mb-3">
                    {cell.free ? "SkillPulse 中心格" : cell.text}
                </h2>

                {cell.marked ? (
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300 mb-2">
                            <Check className="w-4 h-4" />
                            已点亮{cell.firstItem ? ` · 命中 ${cell.hitCount} 条` : ""}
                        </div>
                        {cell.firstItem ? (
                            <a
                                href={cell.firstItem.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block text-sm text-slate-700 dark:text-slate-200 hover:underline"
                            >
                                {cell.firstItem.title}
                            </a>
                        ) : (
                            <p className="text-sm text-slate-500">免费格，天生点亮</p>
                        )}
                        {cell.firstItem && (
                            <div className="mt-2 text-xs text-slate-500">
                                {cell.firstItem.source} · {formatIssue(cell.firstItem.issueNumber)}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3">
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            还没发生
                            {cell.required > 1
                                ? `，需要 ${cell.required} 条不同新闻才点亮`
                                : ""}
                        </p>
                        <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                            <span>
                                进度 {cell.hitCount}/{cell.required || 1}
                            </span>
                            <span>命中即点亮，无需手动打卡</span>
                        </div>
                    </div>
                )}

                {canBet && (
                    <button
                        type="button"
                        onClick={onBet}
                        className={`mt-4 w-full rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                            bet
                                ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                                : "border border-slate-300 dark:border-slate-600 hover:border-slate-500"
                        }`}
                    >
                        {bet
                            ? `已押 ${pointsFor(cell.tier)} 分，点亮即得分（点击取消）`
                            : `押它 ${pointsFor(cell.tier)} 分，点亮即得分`}
                    </button>
                )}
                {cell.marked && bet && (
                    <p className="mt-3 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                        ✨ 押中 +{pointsFor(cell.tier)} 分
                    </p>
                )}
            </div>
        </div>
    );
}

function BoardSkeleton() {
    return (
        <div className="animate-pulse">
            <div className="h-8 w-48 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
            <div className="h-4 w-64 bg-slate-200 dark:bg-slate-700 rounded mb-6" />
            <div className="grid grid-cols-4 gap-2 mb-5">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-14 rounded-lg bg-slate-200 dark:bg-slate-700" />
                ))}
            </div>
            <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: 25 }).map((_, i) => (
                    <div
                        key={i}
                        className="aspect-square rounded-lg bg-slate-200 dark:bg-slate-700"
                    />
                ))}
            </div>
        </div>
    );
}
