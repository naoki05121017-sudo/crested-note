"use client";
import { useEffect, useState } from "react";

export function StartupNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem("nc-startup-notice")) setShow(true);
  }, []);
  if (!show) return null;
  return (
    <div className="nc-panel mb-4 flex items-start justify-between gap-3 px-4 py-3 text-sm">
      <p>起動時に黒い画面が出る人は、ホーム画面のアイコンを消して、Safariで開いて追加し直してください。</p>
      <button
        type="button"
        className="shrink-0 font-bold text-[#c96c33]"
        onClick={() => { localStorage.setItem("nc-startup-notice", "1"); setShow(false); }}
      >
        閉じる
      </button>
    </div>
  );
}
