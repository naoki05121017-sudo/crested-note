export const metadata = { title: "プレビュー（サンプル）" };

const animals = [
  { name: "サンプルA", morph: "ハーレクイン", weight: "38.5g", feed: "給餌 今日" },
  { name: "サンプルB", morph: "リリーホワイト", weight: "24.0g", feed: "給餌 昨日" },
  { name: "サンプルC", morph: "ダルメシアン", weight: "12.3g", feed: "給餌 3日前" },
  { name: "サンプルD", morph: "ピンストライプ", weight: "5.1g", feed: "未記録" },
];

export default function PreviewPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
      <p className="text-xs font-bold tracking-[0.18em] text-[#c9a25d]">PREVIEW / SAMPLE DATA</p>
      <h1 className="text-3xl font-extrabold">クレスノート プレビュー</h1>
      <p className="text-sm text-muted">外部レビュー用の見本画面です。表示はすべてサンプルで、操作はできません。</p>

      <section className="nc-panel px-4 py-4">
        <p className="text-xs font-bold tracking-[0.14em] text-[#c9a25d]">TODAY</p>
        <h2 className="mt-1 text-2xl font-extrabold">今日のクレス</h2>
        <p className="mt-1 text-sm text-muted">4匹を飼育中</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span className="nc-btn flex min-h-12 items-center justify-center">全員に給餌</span>
          <span className="nc-btn-ghost flex min-h-12 items-center justify-center">体重を記録</span>
          <span className="nc-btn-ghost flex min-h-12 items-center justify-center">みんなのクレス</span>
          <span className="nc-btn-ghost flex min-h-12 items-center justify-center">全国比較</span>
        </div>
      </section>

      <section className="nc-panel px-4 py-4">
        <p className="text-xs font-bold tracking-[0.14em] text-[#c9a25d]">ANIMALS</p>
        <h2 className="mt-1 text-2xl font-extrabold">個体一覧</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {animals.map((a) => (
            <li key={a.name} className="rounded-xl border border-[#2c332e] p-3">
              <div className="aspect-[4/5] rounded-lg bg-gradient-to-br from-[#2a332c] to-[#1b1f1c]" />
              <p className="mt-2 font-bold">{a.name}</p>
              <p className="text-xs text-muted">{a.morph}</p>
              <p className="mt-1 font-bold text-[#7fb894]">{a.weight}</p>
              <p className="text-xs text-muted">{a.feed}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="nc-panel px-4 py-4">
        <p className="text-xs font-bold tracking-[0.14em] text-[#c9a25d]">DETAIL</p>
        <h2 className="mt-1 text-2xl font-extrabold">個体詳細</h2>
        <p className="mt-2 text-sm">サンプルA / ハーレクイン / オス / 1歳2ヶ月</p>
        <p className="mt-1 text-3xl font-extrabold text-[#7fb894]">38.5g</p>
        <p className="text-sm text-muted">全国平均 29.7g（n=61）</p>
      </section>

      <section className="nc-panel px-4 py-4">
        <p className="text-xs font-bold tracking-[0.14em] text-[#c9a25d]">BREED</p>
        <h2 className="mt-1 text-2xl font-extrabold">進行中のブリード</h2>
        <p className="mt-2 text-sm">サンプルA × サンプルB</p>
        <p className="text-sm text-muted">卵 4個 / 孵化予定 2027-01-24</p>
      </section>

      <section className="nc-panel px-4 py-4">
        <p className="text-xs font-bold tracking-[0.14em] text-[#c9a25d]">JAPAN</p>
        <h2 className="mt-1 text-2xl font-extrabold">日本のクレス統計</h2>
        <p className="mt-2 text-sm">登録個体 61 / 飼育中 58</p>
        <p className="text-sm text-muted">最新体重の平均 29.7g（n=61）</p>
      </section>
    </main>
  );
}
