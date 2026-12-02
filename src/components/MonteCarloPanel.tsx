import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  runMonteCarloCampaign,
  type HistogramBin,
  type MonteCarloStressMode,
  type SystemParams,
} from '../physics/lunarEsdEngine';

interface MonteCarloPanelProps {
  params: SystemParams;
}

const MiniHistogram: React.FC<{
  title: string;
  bins: HistogramBin[];
  limitLabel: string;
  limitFraction: number;
  unit: string;
}> = ({ title, bins, limitLabel, limitFraction, unit }) => {
  const maxCount = Math.max(1, ...bins.map((b) => b.count));
  const w = 420;
  const h = 155;
  const padL = 34;
  const padR = 14;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const barW = plotW / bins.length;
  const limitX = padL + Math.min(1, Math.max(0, limitFraction)) * plotW;

  return (
    <div className="bg-slate-50/70 border border-slate-200 rounded-md p-3">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-xs font-semibold text-slate-800">{title}</span>
        <span className="text-[11px] font-mono text-rose-700 whitespace-nowrap">{limitLabel}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block" role="img" aria-label={title}>
        {/* Horizontal gridlines */}
        {[0, 0.5, 1].map((frac) => {
          const y = padT + plotH * (1 - frac);
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text
                x={padL - 5}
                y={y + 3}
                textAnchor="end"
                fill="#64748b"
                fontSize="9"
                fontFamily="monospace"
              >
                {Math.round(maxCount * frac)}
              </text>
            </g>
          );
        })}

        {/* Histogram Bars */}
        {bins.map((b, i) => {
          const bh = (b.count / maxCount) * plotH;
          const x = padL + i * barW + 1.5;
          const y = padT + plotH - bh;
          return (
            <rect
              key={b.label}
              x={x}
              y={y}
              width={Math.max(2, barW - 3)}
              height={bh}
              fill={b.exceedsLimit ? '#e11d48' : '#0284c7'}
              fillOpacity={b.count > 0 ? 0.85 : 0.1}
              rx="1"
            >
              <title>{`${b.label}: ${b.count} trials`}</title>
            </rect>
          );
        })}

        {/* Limit marker */}
        <line
          x1={limitX}
          y1={padT}
          x2={limitX}
          y2={padT + plotH}
          stroke="#e11d48"
          strokeWidth="1.5"
          strokeDasharray="4,3"
        />

        {/* X Axis tick labels (start, mid, end) */}
        {[0, Math.floor(bins.length / 2), bins.length - 1].map((idx) => {
          const b = bins[idx];
          const x = padL + (idx + 0.5) * barW;
          return (
            <text
              key={idx}
              x={x}
              y={h - 8}
              textAnchor="middle"
              fill="#64748b"
              fontSize="9"
              fontFamily="monospace"
            >
              {b.minVal.toFixed(unit === 's' ? 0 : 0)} {unit}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

export const MonteCarloPanel: React.FC<MonteCarloPanelProps> = ({ params }) => {
  const [stressMode, setStressMode] = useState<MonteCarloStressMode>('nominal_3sigma');
  const [seed, setSeed] = useState<number>(20270115);

  const mc = useMemo(
    () => runMonteCarloCampaign(params, { trials: 1000, seed, stressMode }),
    [params, seed, stressMode],
  );

  const residualLimitFraction = Math.min(1, params.vHandoff / 800.0);

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Phase 6: 1,000-EVA Stochastic Monte Carlo Flight-Envelope Verification
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Simultaneously randomizes polarity (85% PSR negative / 15% positive), voltage, capacitance, highland dust Φ, QE fouling, 0.165g pivot speed, and Stage-2 latch faults.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setStressMode('nominal_3sigma')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                stressMode === 'nominal_3sigma'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Nominal 3σ PSR
            </button>
            <button
              type="button"
              onClick={() => setStressMode('extreme_5sigma')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                stressMode === 'extreme_5sigma'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Extreme 5σ Stress
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSeed((s) => s + 101)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-Seed Trials</span>
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* 4-Column Monte Carlo Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
            <div className="text-[11px] font-medium text-slate-500">Strict Flight Pass Rate (1,000 EVAs)</div>
            <div
              data-testid="mc-pass-rate"
              className={`text-2xl font-mono font-semibold tabular-nums mt-1 ${
                mc.passRatePct >= 99 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {mc.passRatePct.toFixed(1)}%
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-1">
              Hard 1.0 mA Safety: {mc.hardLimitPassRatePct.toFixed(1)}%
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
            <div className="text-[11px] font-medium text-slate-500">Peak Suit Current (P99 / Max)</div>
            <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
              {mc.peakCurrentStats.p99.toFixed(3)} / {mc.peakCurrentStats.max.toFixed(3)}
              <span className="text-xs font-normal text-slate-500 ml-1">mA</span>
            </div>
            <div className="text-[11px] font-mono text-emerald-700 mt-1">
              ● Target ≤ 0.200 mA (0 violations: {mc.failureBreakdown.currentViolations === 0 ? 'YES' : 'NO'})
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
            <div className="text-[11px] font-medium text-slate-500">Max Patch Residual (P50 / P95)</div>
            <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
              {mc.residualPatchStats.p50.toFixed(0)} / {mc.residualPatchStats.p95.toFixed(0)}
              <span className="text-xs font-normal text-slate-500 ml-1">V</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-1">
              Mode A: {mc.modeACount} · Mode B: {mc.modeBCount}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
            <div className="text-[11px] font-medium text-slate-500">Total ConOps Time (P50 / P99)</div>
            <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
              {mc.conopsTimeStats.p50.toFixed(1)} / {mc.conopsTimeStats.p99.toFixed(1)}
              <span className="text-xs font-normal text-slate-500 ml-1">s</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-1">
              Max: {mc.conopsTimeStats.max.toFixed(1)} s (Limit ≤ 30.0 s)
            </div>
          </div>
        </div>

        {/* Two Distribution Histograms */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <MiniHistogram
            title="Post-Stage-1 Worst Patch Residual Distribution (1,000 EVAs)"
            bins={mc.residualHistogram}
            limitLabel={`Handoff Limit: ${params.vHandoff} V`}
            limitFraction={residualLimitFraction}
            unit="V"
          />
          <MiniHistogram
            title="Total EVA Boarding ConOps Duration Distribution"
            bins={mc.timeHistogram}
            limitLabel="NASA Limit: 30.0 s (Off-scale Right)"
            limitFraction={0.99}
            unit="s"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 pt-2 border-t border-slate-100">
          <span>
            Seed #{mc.seed} · Violations — Current: {mc.failureBreakdown.currentViolations} · Residual &gt; {params.vHandoff} V: {mc.failureBreakdown.patchViolations} · Time &gt; 30 s: {mc.failureBreakdown.timeViolations} · Visor TLV: {mc.failureBreakdown.visorViolations}
          </span>
          <span>Deterministic Mulberry32 + Box-Muller Coupled ODE Monte Carlo</span>
        </div>
      </div>
    </section>
  );
};
