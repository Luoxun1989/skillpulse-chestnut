import type { Metadata } from "next";
import { BingoBoard } from "@/components/bingo/BingoBoard";

export const metadata: Metadata = {
    title: "AI 圈 Bingo · SkillPulse",
    description:
        "每周一张 AI 圈 Bingo：新模型、大厂动态、融资、机器人、泡沫论……看看本周的 AI 新闻能点亮几条线。",
};

export default function BingoPage() {
    return (
        <div className="mx-auto w-full max-w-3xl px-4 py-8">
            <BingoBoard />
        </div>
    );
}