"use client";

export const colorOf = (pct: number) => (pct >= 85 ? "var(--kid-green)" : pct >= 70 ? "var(--kid-yellow)" : "var(--kid-pink)");

export function ScoreLegend() {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span><i className="mr-1 inline-block size-3 rounded-full align-middle" style={{ background: "var(--kid-green)" }} />85% atau lebih: hebat</span>
      <span><i className="mr-1 inline-block size-3 rounded-full align-middle" style={{ background: "var(--kid-yellow)" }} />70-84%: makin pintar</span>
      <span><i className="mr-1 inline-block size-3 rounded-full align-middle" style={{ background: "var(--kid-pink)" }} />di bawah 70%: perlu latihan</span>
      <span className="font-bold text-green-600">- - - target 80%</span>
    </div>
  );
}

export type Bar = { label: string; sub?: string; pct: number; note: string };

/** Diagram batang dengan sumbu 0-100% dan garis target 80%. Menyentuh batang menampilkan rincian. */
export function ScoreBars({ items, target = 80 }: { items: Bar[]; target?: number }) {
  const ticks = [100, 80, 60, 40, 20, 0];
  return (
    <div>
      <div className="flex gap-2">
        <div className="relative h-48 w-10 shrink-0 text-xs text-muted-foreground">
          {ticks.map((v) => (
            <span key={v} className="absolute right-1 -translate-y-1/2" style={{ top: `${100 - v}%` }}>{v}%</span>
          ))}
        </div>
        <div className="relative h-48 flex-1">
          {ticks.map((v) => (
            <div key={v} className={"absolute inset-x-0 border-t " + (v === target ? "border-dashed border-green-500" : "border-border/60")} style={{ top: `${100 - v}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end justify-around gap-1 px-1">
            {items.map((it, i) => (
              <div key={i} className="flex h-full w-full max-w-[52px] flex-col items-center justify-end" title={it.note}>
                <span className="mb-0.5 shrink-0 text-xs font-bold">{it.pct}%</span>
                <div className="w-full shrink-0 rounded-t-xl" style={{ height: `${Math.max(it.pct, 2)}%`, background: colorOf(it.pct) }} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ms-12 flex justify-around gap-1 pt-1 text-center text-[11px] leading-tight text-muted-foreground">
        {items.map((it, i) => (
          <div key={i} className="w-full max-w-[52px]">
            <div>{it.sub}</div>
            <div className="font-medium">{it.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export type Segment = { label: string; count: number; color: string };

export function StackedBar({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((n, s) => n + s.count, 0);
  if (total === 0) return null;
  return (
    <div>
      <div className="flex h-6 overflow-hidden rounded-full bg-muted">
        {segments.filter((s) => s.count > 0).map((s) => (
          <div key={s.label} style={{ width: `${(s.count / total) * 100}%`, background: s.color }} title={s.label + ": " + s.count} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {segments.map((s) => (
          <span key={s.label}>
            <i className="mr-1 inline-block size-3 rounded-full align-middle" style={{ background: s.color }} />
            {s.label}: <b>{s.count}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export type Point = { label: string; pct: number; note: string };

/** Garis perkembangan: tiap titik = persen benar pada satu hari. */
export function TrendLine({ points }: { points: Point[] }) {
  if (points.length === 0) return null;
  const W = 320, H = 150, left = 36, right = 10, top = 12, bottom = 28;
  const x = (i: number) => (points.length === 1 ? (left + W - right) / 2 : left + (i * (W - left - right)) / (points.length - 1));
  const y = (v: number) => top + ((100 - v) * (H - top - bottom)) / 100;
  const path = points.map((p, i) => (i === 0 ? "M" : "L") + x(i) + " " + y(p.pct)).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Grafik persen benar per hari">
      {[0, 20, 40, 60, 80, 100].map((v) => (
        <g key={v}>
          <line x1={left} x2={W - right} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v === 80 ? 0.5 : 0.12} strokeDasharray={v === 80 ? "4 3" : undefined} />
          <text x={left - 4} y={y(v) + 3} textAnchor="end" fontSize={9} fill="currentColor" opacity={0.6}>{v}%</text>
        </g>
      ))}
      <path d={path} fill="none" stroke="var(--kid-blue)" strokeWidth={3} strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.pct)} r={5} fill={colorOf(p.pct)} stroke="white" strokeWidth={2}><title>{p.note}</title></circle>
          <text x={x(i)} y={H - 10} textAnchor="middle" fontSize={9} fill="currentColor" opacity={0.7}>{p.label}</text>
        </g>
      ))}
    </svg>
  );
}
