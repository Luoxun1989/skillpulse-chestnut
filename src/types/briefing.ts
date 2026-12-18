/**
 * AI 早报电台 —— 与后端 /api/briefing 对齐
 */
export interface BriefingItem {
    id: string;
    title: string;
    source: string;
    url: string;
    category: string;
}

export interface Briefing {
    id: string;
    issueNumber: number;
    dateLabel: string;
    dateCn: string;
    title: string;
    script: string | null;
    audioUrl: string | null;
    durationSec: number | null;
    newsCount: number | null;
    status: "ready" | "text_only" | "failed" | string;
    errorMsg?: string | null;
    updatedAt: string | null;
    items: BriefingItem[];
}