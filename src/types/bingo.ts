/**
 * AI 圈 Bingo —— 与后端 /api/bingo 对齐的类型
 */
export type BingoTier = "easy" | "medium" | "hard" | "free";

export interface BingoHitItem {
    id: string;
    title: string;
    url: string;
    source: string;
    issueNumber: number;
}

export interface BingoCell {
    index: number;
    code: string;
    text: string;
    tier: BingoTier;
    category: string;
    free: boolean;
    required: number;
    hitCount: number;
    marked: boolean;
    firstItem: BingoHitItem | null;
    matchedAt: string | null;
}

export interface BingoStats {
    marked: number;
    total: number;
    lines: number[][];
    lineCount: number;
    bingo: boolean;
    daysLeft: number;
    freshHits: number;
}

export interface BingoCard {
    weekStart: string;
    weekEnd: string;
    weekLabel: string;
    current: boolean;
    issueFrom: number;
    issueTo: number;
    cells: BingoCell[];
    stats: BingoStats;
    updatedAt: string | null;
}

export interface BingoWeek {
    weekStart: string;
    weekLabel: string;
}