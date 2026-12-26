"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
export function OnboardingCard({ animalCount, neverFed }: { animalCount: number; neverFed: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => { if (!localStorage.getItem("nc-onboarding-skip")) setShow(true); }, []);
  if (!show) return null;
  const step = animalCount === 0 ? 1 : neverFed >= animalCount ? 2 : 3;
  if (step === 3 && animalCount > 0) return null;
  const items = [
    { n: 1, t: "クレスを登録する", href: "/animals/new" },
    { n: 2, t: "給餌・体重を記録する", href: "/animals" },
    { n: 3, t: "成長・全国比較を確認する", href: "/compare" },
  ];
  return (
    <section className="nc-panel mt-3 px-4 py-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">はじめの3ステップ</p>
        <button className="text-xs underline" onClick={() => { localStorage.setItem("nc-onboarding-skip", "1"); setShow(false); }}>スキップ</button>
      </div>
      <div className="mt-3 space-y-2">
        {items.map((i) => (
          <Link key={i.n} href={i.href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${i.n === step ? "bg-[#2f5d45] font-bold text-white" : "bg-black/5"}`}>
            <span>{i.n < step ? "✓" : i.n}</span><span>{i.t}</span><span className="ml-auto">→</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
