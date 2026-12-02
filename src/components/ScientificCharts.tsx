import React, { useState } from 'react';
import type {
  Phase1BreakdownResult,
  DischargeComparisonSeries,
  Stage2ScenarioResult,
  MultiPatchResult,
} from '../physics/lunarEsdEngine';

interface BreakdownChartProps {
  data: Phase1BreakdownResult;
  vHandoffKv: number;
  initialKv: number;
}

export const BreakdownLogChart: React.FC<BreakdownChartProps> = ({
  data,
  vHandoffKv,
  initialKv,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 620;
  const H = 290;
  const pad = { top: 20, right: 20, bottom: 42, left: 58 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const minXLog = Math.log10(0.1);
  const maxXLog = Math.log10(Math.max(120, initialKv * 1.1));
  const minYLog = Math.log10(0.005);
  const maxYLog = Math.log10(1200);

  const sx = (kv: number) => {
    const lx = Math.log10(Math.max(0.1, kv));
    return pad.left + ((lx - minXLog) / (maxXLog - minXLog)) * plotW;
  };
  const sy = (mm: number) => {
    const ly = Math.log10(Math.max(0.005, Math.min(1200, mm)));
    return pad.top + (1 - (ly - minYLog) / (maxYLog - minYLog)) * plotH;
  };

  const buildPath = (getter: (p: Phase1BreakdownResult['curve'][number]) => number) =>
    data.curve
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${sx(p.dvKv).toFixed(1)} ${sy(getter(p)).toFixed(1)}`)
      .join(' ');

  const xTicks = [0.1, 0.5, 1, 10, 100];
  const yTicks = [0.01, 0.1, 1, 10, 100, 1000];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    if (mx < pad.left || mx > W - pad.right) {
      setHoverIdx(null);
      return;
    }
    const frac = (mx - pad.left) / plotW;
    const targetLog = minXLog + frac * (maxXLog - minXLog);
    const targetKv = Math.pow(10, targetLog);
    let best = 0;
    let bestDiff = Infinity;
    data.curve.forEach((p, idx) => {
      const d = Math.abs(p.dvKv - targetKv);
      if (d < bestDiff) {
        bestDiff = d;
        best = idx;
      }
    });
    setHoverIdx(best);
  };

  const hovered = hoverIdx !== null ? data.curve[hoverIdx] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto cursor-crosshair select-none"
        role="img"
        aria-label="Log-log chart of lunar dust-enhanced vacuum breakdown distance versus suit-to-lander potential"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill="#FFFFFF" stroke="#E2E8F0" />

        {xTicks.map((t) => {
          const x = sx(t);
          return (
            <g key={`x-${t}`}>
              <line x1={x} y1={pad.top} x2={x} y2={pad.top + plotH} stroke="#F1F5F9" />
              <text
                x={x}
                y={H - pad.bottom + 16}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {t} kV
              </text>
            </g>
          );
        })}

        {yTicks.map((t) => {
          const y = sy(t);
          return (
            <g key={`y-${t}`}>
              <line x1={pad.left} y1={y} x2={pad.left + plotW} y2={y} stroke="#F1F5F9" />
              <text
                x={pad.left - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {t >= 1 ? `${t}` : t} mm
              </text>
            </g>
          );
        })}

        {/* 1 mm Safe Soft-Bond Reference */}
        <line
          x1={pad.left}
          y1={sy(1)}
          x2={pad.left + plotW}
          y2={sy(1)}
          stroke="#CBD5E1"
          strokeDasharray="3 3"
        />

        {/* Handoff & Initial Vertical Guides */}
        <line
          x1={sx(vHandoffKv)}
          y1={pad.top}
          x2={sx(vHandoffKv)}
          y2={pad.top + plotH}
          stroke="#059669"
          strokeDasharray="4 3"
          strokeWidth={1.3}
        />
        <text
          x={sx(vHandoffKv) + 4}
          y={pad.top + 13}
          className="fill-emerald-700 text-[10px] font-mono font-medium"
        >
          Handoff ({(vHandoffKv * 1000).toFixed(0)} V)
        </text>

        <line
          x1={sx(initialKv)}
          y1={pad.top}
          x2={sx(initialKv)}
          y2={pad.top + plotH}
          stroke="#DC2626"
          strokeDasharray="4 3"
          strokeWidth={1.3}
        />
        <text
          x={sx(initialKv) - 4}
          y={pad.top + 13}
          textAnchor="end"
          className="fill-rose-700 text-[10px] font-mono font-medium"
        >
          Initial ({initialKv.toFixed(1)} kV)
        </text>

        {/* Curves */}
        <path
          d={buildPath((p) => p.dCleanMm)}
          fill="none"
          stroke="#94A3B8"
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
        <path d={buildPath((p) => p.dDustNomMm)} fill="none" stroke="#0284C7" strokeWidth={1.8} />
        <path d={buildPath((p) => p.dDustWorstMm)} fill="none" stroke="#D97706" strokeWidth={2.0} />
        <path
          d={buildPath((p) => p.dCranbergMm)}
          fill="none"
          stroke="#DC2626"
          strokeWidth={2.0}
          strokeDasharray="6 2 2 2"
        />

        {/* Axis labels */}
        <text
          x={pad.left + plotW / 2}
          y={H - 6}
          textAnchor="middle"
          className="fill-slate-600 text-[11px] font-medium"
        >
          Suit-to-Lander Potential Difference |ΔV| (kV, log scale)
        </text>
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
          className="fill-slate-600 text-[11px] font-medium"
        >
          Arc Breakdown Gap (mm)
        </text>

        {/* Interactive Crosshair */}
        {hovered && (
          <g>
            <line
              x1={sx(hovered.dvKv)}
              y1={pad.top}
              x2={sx(hovered.dvKv)}
              y2={pad.top + plotH}
              stroke="#0F172A"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle cx={sx(hovered.dvKv)} cy={sy(hovered.dEnvelopeMm)} r={4} fill="#DC2626" stroke="#FFFFFF" strokeWidth={1.5} />
            <circle cx={sx(hovered.dvKv)} cy={sy(hovered.dDustWorstMm)} r={3.5} fill="#D97706" stroke="#FFFFFF" strokeWidth={1.2} />
          </g>
        )}
      </svg>

      {/* Compact legend + live hover readout */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-rose-600 inline-block" /> Cranberg Dust (C=2×10¹⁰)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" /> Dusty Worst (0.5 MV/m)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-600 inline-block" /> Dusty Nom (2 MV/m)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-slate-400 inline-block" /> Clean Vac (20 MV/m)
          </span>
        </div>
        <div className="font-mono tabular-nums text-[11px] text-slate-700">
          {hovered
            ? `|ΔV| = ${hovered.dvKv.toFixed(2)} kV · Envelope = ${hovered.dEnvelopeMm.toFixed(2)} mm · Clean = ${hovered.dCleanMm.toFixed(3)} mm`
            : `Hover plot to probe breakdown envelope`}
        </div>
      </div>
    </div>
  );
};

interface DischargeChartProps {
  series: DischargeComparisonSeries[];
  vHandoffKv: number;
}

export const DischargeComparisonChart: React.FC<DischargeChartProps> = ({
  series,
  vHandoffKv,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 620;
  const H = 290;
  const pad = { top: 20, right: 56, bottom: 42, left: 54 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxT = series.length > 0 ? series[series.length - 1].tS : 0.25;
  const maxKv = Math.max(105, ...series.map((s) => Math.max(s.fixedRcKv, s.hybridKv)));
  const maxMa = 0.25;

  const sx = (t: number) => pad.left + (t / maxT) * plotW;
  const syV = (kv: number) => pad.top + (1 - kv / maxKv) * plotH;
  const syI = (ma: number) => pad.top + (1 - Math.min(ma, maxMa) / maxMa) * plotH;

  const path = (getter: (s: DischargeComparisonSeries) => number, yFn: (v: number) => number) =>
    series
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${sx(pt.tS).toFixed(1)} ${yFn(getter(pt)).toFixed(1)}`)
      .join(' ');

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    if (mx < pad.left || mx > W - pad.right) {
      setHoverIdx(null);
      return;
    }
    const frac = (mx - pad.left) / plotW;
    const idx = Math.min(series.length - 1, Math.max(0, Math.round(frac * (series.length - 1))));
    setHoverIdx(idx);
  };

  const hovered = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto cursor-crosshair select-none"
        role="img"
        aria-label="Dual-axis comparison of fixed resistor versus two-stage hybrid discharge voltage and current"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill="#FFFFFF" stroke="#E2E8F0" />

        {[0, 0.05, 0.1, 0.15, 0.2, 0.25].map((t) => (
          <g key={`t-${t}`}>
            <line x1={sx(t)} y1={pad.top} x2={sx(t)} y2={pad.top + plotH} stroke="#F1F5F9" />
            <text
              x={sx(t)}
              y={H - pad.bottom + 16}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-mono"
            >
              {t.toFixed(2)} s
            </text>
          </g>
        ))}

        {[0, 25, 50, 75, 100].map((kv) => (
          <g key={`kv-${kv}`}>
            <line x1={pad.left} y1={syV(kv)} x2={pad.left + plotW} y2={syV(kv)} stroke="#F1F5F9" />
            <text
              x={pad.left - 8}
              y={syV(kv) + 3}
              textAnchor="end"
              className="fill-sky-700 text-[10px] font-mono"
            >
              {kv} kV
            </text>
          </g>
        ))}

        {[0, 0.05, 0.1, 0.15, 0.2, 0.25].map((ma) => (
          <text
            key={`ma-${ma}`}
            x={pad.left + plotW + 8}
            y={syI(ma) + 3}
            textAnchor="start"
            className="fill-amber-700 text-[10px] font-mono"
          >
            {ma.toFixed(2)} mA
          </text>
        ))}

        {/* 0.20 mA target guide */}
        <line
          x1={pad.left}
          y1={syI(0.2)}
          x2={pad.left + plotW}
          y2={syI(0.2)}
          stroke="#059669"
          strokeDasharray="4 3"
          strokeWidth={1.2}
        />
        <text
          x={pad.left + plotW - 4}
          y={syI(0.2) - 4}
          textAnchor="end"
          className="fill-emerald-700 text-[10px] font-mono"
        >
          0.20 mA Target
        </text>

        {/* Voltage curves (left axis) */}
        <path
          d={path((s) => s.fixedRcKv, syV)}
          fill="none"
          stroke="#94A3B8"
          strokeWidth={1.6}
          strokeDasharray="5 3"
        />
        <path d={path((s) => s.hybridKv, syV)} fill="none" stroke="#0284C7" strokeWidth={2.2} />

        {/* Current curves (right axis) */}
        <path
          d={path((s) => s.fixedRcMa, syI)}
          fill="none"
          stroke="#F59E0B"
          strokeWidth={1.4}
          strokeDasharray="3 3"
          opacity={0.75}
        />
        <path d={path((s) => s.hybridMa, syI)} fill="none" stroke="#D97706" strokeWidth={2.0} />

        {/* Handoff threshold indicator */}
        <line
          x1={pad.left}
          y1={syV(vHandoffKv)}
          x2={pad.left + plotW}
          y2={syV(vHandoffKv)}
          stroke="#CBD5E1"
          strokeDasharray="2 2"
        />

        <text
          x={pad.left + plotW / 2}
          y={H - 6}
          textAnchor="middle"
          className="fill-slate-600 text-[11px] font-medium"
        >
          Neutralization Time (s)
        </text>
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
          className="fill-sky-700 text-[11px] font-medium"
        >
          Potential |ΔV| (kV)
        </text>
        <text
          x={W - 10}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(90 ${W - 10} ${pad.top + plotH / 2})`}
          className="fill-amber-700 text-[11px] font-medium"
        >
          Current (mA)
        </text>

        {hovered && (
          <g>
            <line
              x1={sx(hovered.tS)}
              y1={pad.top}
              x2={sx(hovered.tS)}
              y2={pad.top + plotH}
              stroke="#0F172A"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle cx={sx(hovered.tS)} cy={syV(hovered.hybridKv)} r={4} fill="#0284C7" stroke="#FFF" strokeWidth={1.4} />
            <circle cx={sx(hovered.tS)} cy={syI(hovered.hybridMa)} r={4} fill="#D97706" stroke="#FFF" strokeWidth={1.4} />
          </g>
        )}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-600 inline-block" /> Hybrid |ΔV|
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" /> Hybrid I(t)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-slate-400 inline-block" /> Fixed 500.5 MΩ |ΔV|
          </span>
        </div>
        <div className="font-mono tabular-nums text-[11px] text-slate-700">
          {hovered
            ? `t = ${(hovered.tS * 1000).toFixed(1)} ms · Hybrid = ${hovered.hybridKv.toFixed(2)} kV / ${hovered.hybridMa.toFixed(3)} mA`
            : `Hover plot to inspect transient discharge`}
        </div>
      </div>
    </div>
  );
};

interface FaultOdeChartProps {
  results: Stage2ScenarioResult[];
  activeIds: string[];
}

const FAULT_COLORS: Record<string, string> = {
  nominal: '#0284C7',
  dust_short: '#D97706',
  premature_latch: '#DC2626',
  triple_cap: '#059669',
  custom: '#7C3AED',
};

export const FaultOdeCharts: React.FC<FaultOdeChartProps> = ({ results, activeIds }) => {
  const [hoverTimeMs, setHoverTimeMs] = useState<number | null>(null);

  const visible = results.filter((r) => activeIds.includes(r.config.id));
  const W = 720;
  const H1 = 215;
  const H2 = 205;
  const pad = { top: 18, right: 24, bottom: 34, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH1 = H1 - pad.top - pad.bottom;
  const plotH2 = H2 - pad.top - pad.bottom;

  const maxT = 20.0; // ms
  const maxCurrent = Math.max(0.25, ...visible.map((r) => r.iPeakMa * 1.2));

  const sx = (ms: number) => pad.left + (ms / maxT) * plotW;
  const syLogV = (v: number) => {
    const lv = Math.log10(Math.max(1, Math.min(20000, v)));
    return pad.top + (1 - lv / Math.log10(20000)) * plotH1;
  };
  const syI = (ma: number) => pad.top + (1 - Math.min(ma, maxCurrent) / maxCurrent) * plotH2;

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    if (mx < pad.left || mx > W - pad.right) {
      setHoverTimeMs(null);
      return;
    }
    setHoverTimeMs(((mx - pad.left) / plotW) * maxT);
  };

  return (
    <div className="space-y-4">
      {/* Top: Log Voltage Decay */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-slate-700">
            Suit-to-Lander Potential Decay |ΔV(t)| (Log Scale, V)
          </span>
          <span className="font-mono tabular-nums text-[11px] text-slate-500">
            {hoverTimeMs !== null ? `t = ${hoverTimeMs.toFixed(2)} ms` : 'Equilibrium threshold: 5 V'}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${W} ${H1}`}
          className="w-full h-auto cursor-crosshair select-none"
          role="img"
          aria-label="Stage 2 potential decay across fault scenarios"
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverTimeMs(null)}
        >
          <rect x={pad.left} y={pad.top} width={plotW} height={plotH1} fill="#FFFFFF" stroke="#E2E8F0" />
          {[0, 4, 8, 12, 16, 20].map((t) => (
            <g key={`tv-${t}`}>
              <line x1={sx(t)} y1={pad.top} x2={sx(t)} y2={pad.top + plotH1} stroke="#F1F5F9" />
              <text x={sx(t)} y={H1 - 12} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                {t} ms
              </text>
            </g>
          ))}
          {[1, 10, 100, 1000, 10000].map((v) => (
            <g key={`v-${v}`}>
              <line
                x1={pad.left}
                y1={syLogV(v)}
                x2={pad.left + plotW}
                y2={syLogV(v)}
                stroke="#F1F5F9"
              />
              <text
                x={pad.left - 8}
                y={syLogV(v) + 3}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {v >= 1000 ? `${v / 1000} kV` : `${v} V`}
              </text>
            </g>
          ))}
          {/* 5 V Safe Equilibrium Guide */}
          <line
            x1={pad.left}
            y1={syLogV(5)}
            x2={pad.left + plotW}
            y2={syLogV(5)}
            stroke="#059669"
            strokeDasharray="4 3"
            strokeWidth={1.2}
          />
          <text
            x={pad.left + plotW - 6}
            y={syLogV(5) - 4}
            textAnchor="end"
            className="fill-emerald-700 text-[10px] font-mono font-medium"
          >
            5 V Equilibrium Target
          </text>

          {visible.map((res) => {
            const d = res.samples
              .map(
                (s, idx) =>
                  `${idx === 0 ? 'M' : 'L'} ${sx(s.tMs).toFixed(1)} ${syLogV(Math.max(1, s.absDvV)).toFixed(1)}`,
              )
              .join(' ');
            return (
              <path
                key={res.config.id}
                d={d}
                fill="none"
                stroke={FAULT_COLORS[res.config.id] ?? '#0F172A'}
                strokeWidth={2}
              />
            );
          })}

          {hoverTimeMs !== null && (
            <line
              x1={sx(hoverTimeMs)}
              y1={pad.top}
              x2={sx(hoverTimeMs)}
              y2={pad.top + plotH1}
              stroke="#0F172A"
              strokeDasharray="2 2"
            />
          )}
        </svg>
      </div>

      {/* Bottom: Clamped Bonding Current */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-slate-700">
            Stage-2 Soft-Bond Current I(t) (mA) — Active Depletion-MOSFET Clamping
          </span>
          <span className="font-mono tabular-nums text-[11px] text-slate-500">
            Target ≤ 0.200 mA · Hard Limit 1.000 mA
          </span>
        </div>
        <svg
          viewBox={`0 0 ${W} ${H2}`}
          className="w-full h-auto cursor-crosshair select-none"
          role="img"
          aria-label="Stage 2 bonding current waveform across fault scenarios"
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverTimeMs(null)}
        >
          <rect x={pad.left} y={pad.top} width={plotW} height={plotH2} fill="#FFFFFF" stroke="#E2E8F0" />
          {[0, 4, 8, 12, 16, 20].map((t) => (
            <g key={`ti-${t}`}>
              <line x1={sx(t)} y1={pad.top} x2={sx(t)} y2={pad.top + plotH2} stroke="#F1F5F9" />
              <text x={sx(t)} y={H2 - 12} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                {t} ms
              </text>
            </g>
          ))}
          {[0, maxCurrent * 0.25, maxCurrent * 0.5, maxCurrent * 0.75, maxCurrent].map((ma, idx) => (
            <g key={`im-${idx}`}>
              <line x1={pad.left} y1={syI(ma)} x2={pad.left + plotW} y2={syI(ma)} stroke="#F1F5F9" />
              <text x={pad.left - 8} y={syI(ma) + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                {ma.toFixed(2)} mA
              </text>
            </g>
          ))}

          {/* 0.20 mA Target Line */}
          <line
            x1={pad.left}
            y1={syI(0.2)}
            x2={pad.left + plotW}
            y2={syI(0.2)}
            stroke="#059669"
            strokeDasharray="4 3"
            strokeWidth={1.4}
          />
          <text x={pad.left + plotW - 6} y={syI(0.2) - 4} textAnchor="end" className="fill-emerald-700 text-[10px] font-mono">
            0.200 mA Target
          </text>

          {/* 1.00 mA Hard Limit Line (when visible in range) */}
          {maxCurrent >= 1.0 && (
            <>
              <line
                x1={pad.left}
                y1={syI(1.0)}
                x2={pad.left + plotW}
                y2={syI(1.0)}
                stroke="#DC2626"
                strokeDasharray="4 3"
                strokeWidth={1.4}
              />
              <text x={pad.left + plotW - 6} y={syI(1.0) - 4} textAnchor="end" className="fill-rose-700 text-[10px] font-mono">
                1.000 mA Hard Limit
              </text>
            </>
          )}

          {visible.map((res) => {
            const d = res.samples
              .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${sx(s.tMs).toFixed(1)} ${syI(s.currentMa).toFixed(1)}`)
              .join(' ');
            return (
              <path
                key={res.config.id}
                d={d}
                fill="none"
                stroke={FAULT_COLORS[res.config.id] ?? '#0F172A'}
                strokeWidth={2}
              />
            );
          })}

          {hoverTimeMs !== null && (
            <line
              x1={sx(hoverTimeMs)}
              y1={pad.top}
              x2={sx(hoverTimeMs)}
              y2={pad.top + plotH2}
              stroke="#0F172A"
              strokeDasharray="2 2"
            />
          )}
        </svg>

        {/* Scenario Color Legend */}
        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          {visible.map((res) => (
            <span key={res.config.id} className="inline-flex items-center gap-1.5">
              <span
                className="w-3 h-0.5 inline-block"
                style={{ backgroundColor: FAULT_COLORS[res.config.id] ?? '#0F172A' }}
              />
              <span>{res.config.shortLabel}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

interface MultiPatchChartProps {
  data: MultiPatchResult;
  vHandoffKv: number;
}

export const MultiPatchBleedChart: React.FC<MultiPatchChartProps> = ({ data, vHandoffKv }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 720;
  const H = 220;
  const pad = { top: 18, right: 24, bottom: 36, left: 56 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxT = data.samples.length > 0 ? data.samples[data.samples.length - 1].tS : 4.0;
  const maxAbsKv = Math.max(
    10,
    ...data.samples.map((s) => Math.max(Math.abs(s.vFrontKv), Math.abs(s.vBackKv), Math.abs(s.vBootsKv))),
  );

  const sx = (t: number) => pad.left + (t / maxT) * plotW;
  const sy = (absKv: number) => pad.top + (1 - Math.min(absKv, maxAbsKv) / maxAbsKv) * plotH;

  const build = (fn: (s: MultiPatchResult['samples'][number]) => number) =>
    data.samples
      .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${sx(s.tS).toFixed(1)} ${sy(Math.abs(fn(s))).toFixed(1)}`)
      .join(' ');

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    if (mx < pad.left || mx > W - pad.right) {
      setHoverIdx(null);
      return;
    }
    const frac = (mx - pad.left) / plotW;
    const idx = Math.min(data.samples.length - 1, Math.max(0, Math.round(frac * (data.samples.length - 1))));
    setHoverIdx(idx);
  };

  const hovered = hoverIdx !== null ? data.samples[hoverIdx] : null;

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto cursor-crosshair select-none"
        role="img"
        aria-label="Multi-patch spacesuit dielectric potential convergence for front torso, rear PLSS, and boots"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <rect x={pad.left} y={pad.top} width={plotW} height={plotH} fill="#FFFFFF" stroke="#E2E8F0" />
        {[0, 1, 2, 3, 4].map((t) => (
          <g key={`mp-t-${t}`}>
            <line x1={sx(t)} y1={pad.top} x2={sx(t)} y2={pad.top + plotH} stroke="#F1F5F9" />
            <text x={sx(t)} y={H - 12} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
              {t.toFixed(1)} s
            </text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1.0].map((f, i) => {
          const v = f * maxAbsKv;
          return (
            <g key={`mp-y-${i}`}>
              <line x1={pad.left} y1={sy(v)} x2={pad.left + plotW} y2={sy(v)} stroke="#F1F5F9" />
              <text x={pad.left - 8} y={sy(v) + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                {v.toFixed(0)} kV
              </text>
            </g>
          );
        })}

        {/* Safe Handoff Line */}
        <line
          x1={pad.left}
          y1={sy(vHandoffKv)}
          x2={pad.left + plotW}
          y2={sy(vHandoffKv)}
          stroke="#059669"
          strokeDasharray="4 3"
          strokeWidth={1.2}
        />

        <path d={build((s) => s.vFrontKv)} fill="none" stroke="#0284C7" strokeWidth={2.0} />
        <path d={build((s) => s.vBackKv)} fill="none" stroke="#DC2626" strokeWidth={2.2} strokeDasharray={data.pivotEnabled ? undefined : '5 3'} />
        <path d={build((s) => s.vBootsKv)} fill="none" stroke="#D97706" strokeWidth={1.8} />

        {hovered && (
          <line
            x1={sx(hovered.tS)}
            y1={pad.top}
            x2={sx(hovered.tS)}
            y2={pad.top + plotH}
            stroke="#0F172A"
            strokeDasharray="2 2"
          />
        )}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-600 inline-block" /> Front Torso (90 pF)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-rose-600 inline-block" /> Shaded Rear PLSS (70 pF)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" /> Dusty Boots (40 pF)
          </span>
        </div>
        <div className="font-mono tabular-nums text-[11px] text-slate-700">
          {hovered
            ? `t=${hovered.tS.toFixed(2)}s · Front=${hovered.vFrontKv.toFixed(1)}kV · Rear=${hovered.vBackKv.toFixed(1)}kV · Boots=${hovered.vBootsKv.toFixed(1)}kV`
            : `Final Residual: Front ${(Math.abs(data.finalFrontV)).toFixed(0)} V · Rear ${(Math.abs(data.finalBackV)).toFixed(0)} V · Boots ${(Math.abs(data.finalBootsV)).toFixed(0)} V`}
        </div>
      </div>
    </div>
  );
};

