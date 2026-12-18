import type { Metadata } from "next";
import { Suspense } from "react";
import { BriefingScreen } from "./BriefingScreen";

export const metadata: Metadata = {
    title: "AI 早报电台 · SkillPulse",
    description:
        "一分钟听完 AI 圈今天发生了什么：自动挑选新闻、按栏目组织，每天更新。",
};

export default function BriefingPage() {
    return (
        <div className="mx-auto w-full max-w-3xl px-4 py-8">
            <Suspense fallback={null}>
                <BriefingScreen />
            </Suspense>
        </div>
    );
}