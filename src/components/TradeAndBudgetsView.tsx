import React, { useMemo, useState } from 'react';
import {
  DEFAULT_TRADE_WEIGHTS,
  TRADE_CRITERIA,
  computePhase4Budgets,
  computeTradeStudy,
  type SystemParams,
} from '../physics/lunarEsdEngine';
import { FLIGHT_HARDWARE_BOM } from '../data/missionPackage';

interface TradeAndBudgetsViewProps {
  params: SystemParams;
}

export const TradeAndBudgetsView: React.FC<TradeAndBudgetsViewProps> = ({ params }) => {
  const [weights, setWeights] = useState<[number, number, number, number, number]>([
    ...DEFAULT_TRADE_WEIGHTS,
  ]);

  const candidates = useMemo(() => computeTradeStudy(params, weights), [params, weights]);
  const budgets = useMemo(() => computePhase4Budgets(params), [params]);

  const weightSum = weights.reduce((a, b) => a + b, 0) || 1;

  const updateWeight = (index: number, val: number) => {
    const next = [...weights] as [number, number, number, number, number];
    next[index] = val;
    setWeights(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Stage-1 Trade Study & Phase 4 System Budgets
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Weighted architecture selection and cryogenic PSR (−361 °F / 54.82 K) thermal, mass, power, and ConOps compliance verification.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setWeights([...DEFAULT_TRADE_WEIGHTS])}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          Reset Trade Weights
        </button>
      </div>

      {/* Phase 2: Trade Study Matrix + Sensitivity Sliders */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Phase 2: Stage-1 Neutralizer Trade Matrix
            </h3>
            <span className="text-xs font-mono text-sky-700 font-medium whitespace-nowrap shrink-0">
              Top: {candidates[0].name.split(' (')[0]} ({candidates[0].weightedScore.toFixed(2)}/10)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="py-2.5 px-4">Candidate Architecture</th>
                  <th className="py-2.5 px-3 text-right">Mass</th>
                  <th className="py-2.5 px-3 text-right">Power</th>
                  <th className="py-2.5 px-3 text-right">Current</th>
                  <th className="py-2.5 px-3 text-right">Bleed Time</th>
                  <th className="py-2.5 px-4 text-right">Weighted Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidates.map((c, rank) => (
                  <tr key={c.id} className={rank === 0 ? 'bg-sky-50/40' : 'bg-white'}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {c.mount} · {c.rationale}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {c.massKg.toFixed(1)} kg
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {c.powerW.toFixed(1)} W
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {c.currentMa.toFixed(3)} mA
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {c.timeS.toFixed(2)} s
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          rank === 0 ? 'text-sky-700' : 'text-slate-700'
                        }`}
                      >
                        {c.weightedScore.toFixed(2)} / 10
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Trade Weight Sensitivity Controls */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-xs font-semibold text-slate-800 mb-3">
            Criterion Weight Sensitivity (Auto-Normalized)
          </h3>
          <div className="space-y-3">
            {TRADE_CRITERIA.map((crit, idx) => {
              const pct = ((weights[idx] / weightSum) * 100).toFixed(0);
              return (
                <div key={crit}>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor={`trade-w-${idx}`} className="text-slate-700">
                      {crit}
                    </label>
                    <span className="font-mono tabular-nums text-slate-900">{pct}%</span>
                  </div>
                  <input
                    id={`trade-w-${idx}`}
                    type="range"
                    min={0}
                    max={0.6}
                    step={0.05}
                    value={weights[idx]}
                    onChange={(e) => updateWeight(idx, parseFloat(e.target.value))}
                    className="w-full"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Phase 4: Mass, Power, Thermal & ConOps Budgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Mass Budget */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">Mass Budget</h3>
              <span
                className={`text-xs font-mono font-semibold ${
                  budgets.massPass ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {budgets.massPass ? '● PASS' : '✖ FAIL'}
              </span>
            </div>
            <div className="mb-3">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {budgets.totalMassKg.toFixed(2)}
                  <span className="text-xs font-normal text-slate-500 ml-1">kg</span>
                </span>
                <span className="text-xs font-mono text-slate-500">
                  Limit &lt; {budgets.massLimitKg.toFixed(1)} kg
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden mt-2">
                <div
                  className="h-full bg-sky-600"
                  style={{ width: `${Math.min(100, (budgets.totalMassKg / budgets.massLimitKg) * 100)}%` }}
                />
              </div>
            </div>
            <dl className="space-y-2 text-xs pt-2 border-t border-slate-100">
              {budgets.massItems.map((item) => (
                <div key={item.name} className="flex justify-between gap-2">
                  <dt className="text-slate-600">{item.name}</dt>
                  <dd className="font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {item.value.toFixed(2)} kg
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Peak Power & Cryogenic Thermal Budget */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">Peak Power & PSR Thermal</h3>
              <span
                className={`text-xs font-mono font-semibold ${
                  budgets.powerPass ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {budgets.powerPass ? '● PASS' : '✖ EXCEEDED'}
              </span>
            </div>
            <div className="mb-3">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {budgets.totalPowerW.toFixed(2)}
                  <span className="text-xs font-normal text-slate-500 ml-1">W</span>
                </span>
                <span className="text-xs font-mono text-slate-500">
                  Limit ≤ {budgets.powerLimitW.toFixed(1)} W
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden mt-2">
                <div
                  className={`h-full ${budgets.powerPass ? 'bg-sky-600' : 'bg-rose-600'}`}
                  style={{ width: `${Math.min(100, (budgets.totalPowerW / budgets.powerLimitW) * 100)}%` }}
                />
              </div>
            </div>
            <dl className="space-y-2 text-xs pt-2 border-t border-slate-100">
              {budgets.powerItems.map((item) => (
                <div key={item.name} className="flex justify-between gap-2">
                  <dt className="text-slate-600">{item.name}</dt>
                  <dd className="font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {item.value.toFixed(2)} W
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-mono text-slate-600 space-y-1">
            <div>
              T_PSR = {budgets.tPsrK.toFixed(2)} K ({params.psrTempF.toFixed(0)} °F) · T_box = {budgets.tBoxMinK.toFixed(2)} K
            </div>
            <div>
              Q_rad (15-layer MLI) = {budgets.qRadW.toFixed(2)} W · Q_cond = {budgets.qCondW.toFixed(2)} W
            </div>
          </div>
        </div>

        {/* ConOps Boarding Sequence Timeline */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">ConOps Boarding Sequence</h3>
              <span
                className={`text-xs font-mono font-semibold ${
                  budgets.conopsPass ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {budgets.conopsPass ? '● PASS' : '✖ EXCEEDED'}
              </span>
            </div>
            <div className="mb-3">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {budgets.totalConopsS.toFixed(2)}
                  <span className="text-xs font-normal text-slate-500 ml-1">s</span>
                </span>
                <span className="text-xs font-mono text-slate-500">
                  Limit ≤ {budgets.conopsLimitS.toFixed(1)} s
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden mt-2">
                <div
                  className="h-full bg-emerald-600"
                  style={{ width: `${Math.min(100, (budgets.totalConopsS / budgets.conopsLimitS) * 100)}%` }}
                />
              </div>
            </div>
            <ol className="space-y-2.5 text-xs pt-2 border-t border-slate-100">
              {budgets.conopsSteps.map((s) => (
                <li key={s.step} className="flex justify-between gap-2">
                  <span className="text-slate-700">{s.step}</span>
                  <span className="font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {s.durationS.toFixed(1)} s
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-600">
            Motorized wiper shutter protects sapphire UV optics across 4 EVAs / 10 days (0.02–10 μm regolith).
          </div>
        </div>
      </div>

      {/* Flight Hardware Bill of Materials (BOM) & Heritage TRL */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Flight Hardware Bill of Materials (BOM), Heritage TRL & Dust Sealing
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Zero spacesuit modification — all 4.70 kg mounts strictly to the lunar lander airlock porch.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-700 whitespace-nowrap shrink-0">
            Roll-Up: {FLIGHT_HARDWARE_BOM.reduce((s, b) => s + b.massKg, 0).toFixed(2)} kg ·{' '}
            {FLIGHT_HARDWARE_BOM.reduce((s, b) => s + b.peakPowerW, 0).toFixed(2)} W Peak (Mode A)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2.5 px-4">Subsystem & Hardware Spec</th>
                <th className="py-2.5 px-3">Flight Heritage</th>
                <th className="py-2.5 px-3 text-center">TRL</th>
                <th className="py-2.5 px-3 text-right">Mass</th>
                <th className="py-2.5 px-3 text-right">Peak Power</th>
                <th className="py-2.5 px-4">Cryogenic & Dust Protection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {FLIGHT_HARDWARE_BOM.map((item) => (
                <tr key={item.id} className="bg-white">
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-slate-900">{item.subsystem}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{item.componentSpec}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{item.vendorHeritage}</td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums font-semibold text-sky-700 whitespace-nowrap">
                    TRL {item.trl}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {item.massKg.toFixed(2)} kg
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {item.peakPowerW.toFixed(2)} W
                  </td>
                  <td className="py-2.5 px-4 text-[11px] text-slate-600">
                    <div>{item.cryoRating}</div>
                    <div className="text-slate-500 mt-0.5">{item.dustMitigation}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
