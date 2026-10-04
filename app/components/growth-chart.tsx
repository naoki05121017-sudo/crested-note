import { formatDeltaGrams, formatGrams } from "@/lib/care/weight-growth";

const MINE = "#2c2430";
const MINE_DOT = "#e8a4b8";
const MEASURED = "#7eafa0";
const REFERENCE = "#cbb892";
const AVERAGE = "#7eafa0";

export function GrowthChart({
  mine,
  average,
  guide = [],
  currentG = null,
  previousG = null,
  ageMonths = null,
}: {
  mine: { month: number; weightG: number }[];
  average: { month: number; weightG: number }[];
  guide?: {
    month: number;
    weightG: number;
    source: "reference" | "measured";
  }[];
  currentG?: number | null;
  previousG?: number | null;
  ageMonths?: number | null;
}) {
  const points = [...mine, ...average, ...guide];
  const hasMeasured = guide.some((point) => point.source === "measured");
  const hasReference = guide.some((point) => point.source === "reference");
  const delta =
    currentG != null && previousG != null ? currentG - previousG : null;

  if (points.length === 0 && currentG == null) {
    return (
      <p className="rounded-2xl bg-[#f7f3f6] px-4 py-6 text-center text-sm text-[#6d675f]">
        体重記録がまだありません。
      </p>
    );
  }

  const maxX = Math.max(...points.map((point) => point.month), 1);
  const maxY = Math.max(...points.map((point) => point.weightG), 1) * 1.08;
  const width = 640;
  const height = 240;
  const pad = 36;

  function x(month: number) {
    return pad + (month / maxX) * (width - pad * 2);
  }
  function y(weight: number) {
    return height - pad - (weight / maxY) * (height - pad * 2);
  }
  function path(series: { month: number; weightG: number }[]) {
    return series
      .map(
        (point, index) =>
          `${index === 0 ? "M" : "L"}${x(point.month)} ${y(point.weightG)}`,
      )
      .join(" ");
  }

  return (
    <div className="w-full max-w-full overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.18em] text-[#8a7f88]">NOW</p>
          <p className="mt-1 text-[2.15rem] font-semibold leading-none tabular-nums text-[#2c2430]">
            {currentG != null ? formatGrams(currentG) : "—"}
          </p>
          {ageMonths != null ? (
            <p className="mt-2 text-sm text-[#6d675f]">{ageMonths}ヶ月</p>
          ) : null}
        </div>
        {previousG != null && currentG != null ? (
          <div className="min-w-0 text-right">
            <p className="text-[11px] tracking-[0.18em] text-[#8a7f88]">前回</p>
            <p className="mt-1 text-sm tabular-nums text-[#2c2430]">
              {formatGrams(previousG)} → {formatGrams(currentG)}
            </p>
            {delta != null ? (
              <p className="mt-1 text-base font-semibold tabular-nums text-[#7eafa0]">
                {formatDeltaGrams(delta)}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {points.length > 0 ? (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="mt-4 h-auto w-full max-w-full"
          aria-label="成長の記録"
        >
          <rect width={width} height={height} rx="22" fill="#f7f3f6" />
          <line
            x1={pad}
            x2={width - pad}
            y1={height / 2}
            y2={height / 2}
            stroke="#eadfe8"
          />
          <text x={pad} y={22} fontSize="11" fill="#8a7f88">
            g
          </text>
          <text x={width - 72} y={height - 12} fontSize="11" fill="#8a7f88">
            月齢
          </text>
          {average.length > 1 ? (
            <path d={path(average)} fill="none" stroke={AVERAGE} strokeWidth="4.5" strokeLinecap="round" />
          ) : null}
          {guide.length > 1 ? (
            <path
              d={path(guide)}
              fill="none"
              stroke={hasMeasured ? MEASURED : REFERENCE}
              strokeWidth={hasMeasured ? 4.5 : 3.4}
              strokeDasharray={hasMeasured ? undefined : "6 7"}
              strokeLinecap="round"
            />
          ) : null}
          {mine.length > 1 ? (
            <path d={path(mine)} fill="none" stroke={MINE} strokeWidth="3" strokeLinecap="round" />
          ) : null}
          {mine.map((point) => (
            <circle
              key={`m-${point.month}-${point.weightG}`}
              cx={x(point.month)}
              cy={y(point.weightG)}
              r="5.5"
              fill={MINE_DOT}
              stroke={MINE}
              strokeWidth="1.4"
            />
          ))}
        </svg>
      ) : null}

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#6d675f]">
        {mine.length > 0 ? (
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: MINE_DOT }} />
            この子
          </li>
        ) : null}
        {average.length > 0 ? (
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: AVERAGE }} />
            同じ条件の平均
          </li>
        ) : null}
        {hasMeasured ? (
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: MEASURED }} />
            クレスノート実測平均
          </li>
        ) : null}
        {hasReference ? (
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: REFERENCE }} />
            参考目安
          </li>
        ) : null}
      </ul>
    </div>
  );
}
