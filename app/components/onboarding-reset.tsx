"use client";
export function OnboardingReset() {
  return <button className="nc-btn-ghost min-h-12 w-full" onClick={() => { localStorage.removeItem("nc-onboarding-skip"); location.href = "/"; }}>はじめの3ステップをもう一度見る</button>;
}
