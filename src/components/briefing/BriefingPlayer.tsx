"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
    ChevronDown,
    ExternalLink,
    Headphones,
    Loader2,
    Pause,
    Play,
    Square,
    Volume2,
} from "lucide-react";
import type { Briefing } from "@/types/briefing";

function fmt(sec: number): string {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type Props = {
    issue?: number | null;
    variant?: "full" | "compact";
};

export function BriefingPlayer({ issue = null, variant = "full" }: Props) {
    const [data, setData] = useState<Briefing | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [audioError, setAudioError] = useState(false);
    const [speaking, setSpeaking] = useState(false);
    const [showScript, setShowScript] = useState(variant === "full");
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        setAudioError(false);
        setPlaying(false);
        setTime(0);

        const query = issue ? `?issue=${issue}` : "";
        fetch(`/api/briefing${query}`, { cache: "no-store" })
            .then(async (res) => {
                const body = await res.json();
                if (!res.ok || !body?.success || !body.data) {
                    throw new Error(body?.message || `briefing request failed: ${res.status}`);
                }
                return body.data as Briefing;
            })
            .then((d) => {
                if (cancelled) return;
                setData(d);
                setDuration(d.durationSec || 0);
                setLoading(false);
            })
            .catch((e) => {
                console.error("Briefing load error:", e);
                if (!cancelled) {
                    setError("早报加载失败，稍后再试");
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [issue]);

    // 组件卸载时停掉浏览器朗读
    useEffect(() => {
        return () => {
            if (typeof window !== "undefined" && window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
        };
    }, []);

    const toggle = useCallback(() => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) {
            audio.play().catch(() => setAudioError(true));
        } else {
            audio.pause();
        }
    }, []);

    const seek = (value: number) => {
        const audio = audioRef.current;
        setTime(value);
        if (audio) {
            audio.currentTime = value;
        }
    };

    const speak = () => {
        if (!data?.script || typeof window === "undefined" || !window.speechSynthesis) return;
        if (speaking) {
            window.speechSynthesis.cancel();
            setSpeaking(false);
            return;
        }
        const utterance = new SpeechSynthesisUtterance(data.script);
        utterance.lang = "zh-CN";
        utterance.rate = 1.05;
        utterance.onend = () => setSpeaking(false);
        utterance.onerror = () => setSpeaking(false);
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
        setSpeaking(true);
    };

    if (loading) {
        return (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-5 flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                <span className="text-sm text-slate-500">正在准备今天的早报…</span>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-5 text-sm text-slate-500">
                {error || "还没有可用的早报"}
            </div>
        );
    }

    const total = duration || data.durationSec || 0;
    const hasAudio = Boolean(data.audioUrl) && !audioError;

    if (variant === "compact") {
        return (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={hasAudio ? toggle : speak}
                        aria-label={playing || speaking ? "暂停" : "播放早报"}
                        className="shrink-0 w-10 h-10 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 flex items-center justify-center hover:opacity-90 transition-opacity"
                    >
                        {playing || speaking ? (
                            <Pause className="w-4 h-4" />
                        ) : (
                            <Play className="w-4 h-4 ml-0.5" />
                        )}
                    </button>

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                            <Headphones className="w-4 h-4 text-slate-400" />
                            <span>AI 早报电台</span>
                            <span className="text-xs font-normal text-slate-400">
                                {data.dateCn}
                            </span>
                        </div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                            {data.newsCount ?? 0} 条动态
                            {data.items.length > 0 ? `，精选 ${data.items.length} 条` : ""}
                            {total > 0 ? ` · ${total} 秒` : " · 文稿"}
                        </div>
                    </div>

                    <Link
                        href={`/briefing${data.issueNumber ? `?issue=${data.issueNumber}` : ""}`}
                        className="shrink-0 text-sm text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                        文稿 →
                    </Link>
                </div>

                {hasAudio && (
                    <>
                        <audio
                            ref={audioRef}
                            src={data.audioUrl as string}
                            preload="metadata"
                            onLoadedMetadata={(e) => {
                                const d = e.currentTarget.duration;
                                if (Number.isFinite(d) && d > 0) setDuration(d);
                            }}
                            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                            onPlay={() => setPlaying(true)}
                            onPause={() => setPlaying(false)}
                            onEnded={() => {
                                setPlaying(false);
                                setTime(0);
                            }}
                            onError={() => setAudioError(true)}
                        />
                        <div className="mt-2 flex items-center gap-2">
                            <input
                                type="range"
                                min={0}
                                max={total || 0.1}
                                step={0.1}
                                value={Math.min(time, total || 0.1)}
                                onChange={(e) => seek(Number(e.target.value))}
                                aria-label="播放进度"
                                className="flex-1 h-1 cursor-pointer accent-slate-900 dark:accent-slate-100"
                            />
                            <span className="text-[11px] text-slate-400 tabular-nums">
                                {fmt(time)} / {fmt(total)}
                            </span>
                        </div>
                    </>
                )}
            </section>
        );
    }

    return (
        <section>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
                        <Headphones className="w-6 h-6 text-slate-400" />
                        AI 早报电台
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        {data.dateLabel} · {data.newsCount ?? 0} 条动态里挑了 {data.items.length} 条
                        {total > 0 ? ` · 约 ${total} 秒` : ""}
                    </p>
                </div>
                {data.status !== "ready" && (
                    <span className="inline-flex items-center gap-1 text-xs rounded-full border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 px-2.5 py-1">
                        音频暂不可用，可用浏览器朗读
                    </span>
                )}
            </div>

            {hasAudio ? (
                <>
                    <audio
                        ref={audioRef}
                        src={data.audioUrl as string}
                        preload="metadata"
                        onLoadedMetadata={(e) => {
                            const d = e.currentTarget.duration;
                            if (Number.isFinite(d) && d > 0) setDuration(d);
                        }}
                        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                        onPlay={() => setPlaying(true)}
                        onPause={() => setPlaying(false)}
                        onEnded={() => {
                            setPlaying(false);
                            setTime(0);
                        }}
                        onError={() => setAudioError(true)}
                    />
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={toggle}
                                aria-label={playing ? "暂停" : "播放"}
                                className="w-12 h-12 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 flex items-center justify-center hover:opacity-90 transition-opacity"
                            >
                                {playing ? (
                                    <Pause className="w-5 h-5" />
                                ) : (
                                    <Play className="w-5 h-5 ml-0.5" />
                                )}
                            </button>
                            <div className="flex-1 min-w-0">
                                <input
                                    type="range"
                                    min={0}
                                    max={total || 0.1}
                                    step={0.1}
                                    value={Math.min(time, total || 0.1)}
                                    onChange={(e) => seek(Number(e.target.value))}
                                    aria-label="播放进度"
                                    className="w-full h-1.5 cursor-pointer accent-slate-900 dark:accent-slate-100"
                                />
                                <div className="mt-1 flex justify-between text-xs text-slate-400 tabular-nums">
                                    <span>{fmt(time)}</span>
                                    <span>{fmt(total)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                <button
                    type="button"
                    onClick={speak}
                    className="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
                >
                    {speaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    {speaking ? "停止朗读" : "用浏览器朗读"}
                </button>
            )}

            <div className="mt-6">
                <button
                    type="button"
                    onClick={() => setShowScript((v) => !v)}
                    className="flex items-center gap-1 text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                    口播稿
                    <ChevronDown
                        className={`w-4 h-4 transition-transform ${showScript ? "rotate-180" : ""}`}
                    />
                </button>
                {showScript && (
                    <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {(data.script || "").split(/\n\n+/).map((p, i) => (
                            <p key={i}>{p}</p>
                        ))}
                    </div>
                )}
            </div>

            {data.items.length > 0 && (
                <div className="mt-6">
                    <h2 className="text-sm font-semibold mb-2">本期提到</h2>
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                        {data.items.map((item) => (
                            <li key={item.id}>
                                <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                >
                                    <span className="shrink-0 mt-0.5 text-[11px] rounded-full border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-slate-500">
                                        {item.category}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-sm text-slate-700 dark:text-slate-200 group-hover:underline">
                                            {item.title}
                                        </span>
                                        <span className="block text-xs text-slate-400 mt-0.5">
                                            {item.source}
                                        </span>
                                    </span>
                                    <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 shrink-0 mt-1" />
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <p className="mt-5 text-xs text-slate-400">
                脚本由当天新闻自动挑选、按栏目组织，音频由 edge-tts 合成；只代表信息汇编，不构成任何建议。
            </p>
        </section>
    );
}
