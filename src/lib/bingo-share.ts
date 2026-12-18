import type { BingoCard } from "@/types/bingo";

const TIER_POINTS: Record<string, number> = { easy: 1, medium: 2, hard: 5 };

export function pointsFor(tier: string): number {
    return TIER_POINTS[tier] ?? 0;
}

export function formatIssue(issue: number): string {
    const s = String(issue);
    return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

/** 分享文案（复制用） */
export function buildShareText(card: BingoCard, betsHit: number, score: number): string {
    const parts = [
        `${card.weekLabel} AI 圈 Bingo`,
        `点亮 ${card.stats.marked}/${card.stats.total}`,
        `连线 ${card.stats.lineCount}`,
    ];
    if (betsHit > 0) {
        parts.push(`押中 ${betsHit} 格 +${score} 分`);
    }
    return `${parts.join(" · ")}\n${card.weekLabel}的 AI 圈，你能猜中几条？\nhttps://www.skillpulse.cn/bingo`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const lines: string[] = [];
    let line = "";
    for (const ch of text) {
        const next = line + ch;
        if (ctx.measureText(next).width > maxWidth && line) {
            lines.push(line);
            line = ch;
        } else {
            line = next;
        }
    }
    if (line) lines.push(line);
    return lines;
}

function roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/** 生成 1080x1440 分享图；失败返回 null（页面降级为下载/复制文案） */
export async function renderShareImage(
    card: BingoCard,
    betsHit: number,
    score: number
): Promise<Blob | null> {
    if (typeof document === "undefined") return null;
    const W = 1080;
    const H = 1440;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#f8fafc");
    bg.addColorStop(1, "#eef2ff");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 64px system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText("AI 圈 Bingo", 88, 150);

    ctx.fillStyle = "#64748b";
    ctx.font = "32px system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(card.weekLabel, 88, 208);

    const stat =
        `点亮 ${card.stats.marked}/${card.stats.total}　连线 ${card.stats.lineCount}` +
        (betsHit > 0 ? `　押中 ${betsHit}（+${score}）` : "");
    ctx.fillStyle = "#334155";
    ctx.font = "bold 34px system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(stat, 88, 272);

    const cell = 170;
    const gap = 12;
    const boardSize = cell * 5 + gap * 4;
    const startX = (W - boardSize) / 2;
    const startY = 340;

    for (const c of card.cells) {
        const row = Math.floor(c.index / 5);
        const col = c.index % 5;
        const x = startX + col * (cell + gap);
        const y = startY + row * (cell + gap);

        if (c.marked) {
            ctx.fillStyle = c.free ? "#7c3aed" : "#0f172a";
            roundRect(ctx, x, y, cell, cell, 20);
            ctx.fill();
        } else {
            ctx.fillStyle = "#ffffff";
            roundRect(ctx, x, y, cell, cell, 20);
            ctx.fill();
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (c.free) {
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 30px system-ui, -apple-system, sans-serif";
            ctx.fillText("SkillPulse", x + cell / 2, y + cell / 2 - 12);
            ctx.font = "24px system-ui, sans-serif";
            ctx.fillText("FREE", x + cell / 2, y + cell / 2 + 28);
        } else {
            ctx.fillStyle = c.marked ? "#ffffff" : "#334155";
            const fontSize = c.text.length > 8 ? 24 : 28;
            ctx.font = `bold ${fontSize}px system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif`;
            const lines = wrapText(ctx, c.text, cell - 24).slice(0, 3);
            const lineHeight = 36;
            const startLy = y + cell / 2 - ((lines.length - 1) * lineHeight) / 2;
            lines.forEach((line, i) => {
                ctx.fillText(line, x + cell / 2, startLy + i * lineHeight);
            });
        }
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
    }

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 32px system-ui, -apple-system, sans-serif";
    ctx.fillText(
        card.stats.bingo ? "🎉 本周 Bingo 达成" : "这条线，还差一格",
        88,
        startY + boardSize + 90
    );

    ctx.fillStyle = "#64748b";
    ctx.font = "28px system-ui, -apple-system, sans-serif";
    ctx.fillText("www.skillpulse.cn/bingo", 88, H - 80);
    ctx.fillText("每周一张，AI 圈发生什么由新闻决定", 88, H - 40);

    return new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), "image/png", 0.95);
    });
}

export function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}