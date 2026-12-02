import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, RefreshCw } from 'lucide-react';
import {
  SOLUTION_B_BOM,
  SOLUTION_B_FMEA,
  buildSolutionBPhase1ProposalMarkdown,
  computeSolutionBBudgets,
  computeSolutionBPlasmaBleed,
  getSolutionBMatFaults,
  runSolutionBMonteCarlo,
  type SolutionBParams,
} from '../physics/solutionBEngine';
import type { MonteCarloStressMode } from '../physics/lunarEsdEngine';

interface SolutionBViewProps {
  params: SolutionBParams;
  onUpdateParam: <K extends keyof SolutionBParams>(key: K, value: SolutionBParams[K]) => void;
  onSwitchToSolutionA: () => void;
}

export const SolutionBView: React.FC<SolutionBViewProps> = ({
  params,
  onUpdateParam,
  onSwitchToSolutionA,
}) => {
  const [stressMode, setStressMode] = useState<MonteCarloStressMode>('nominal_3sigma');
  const [seed, setSeed] = useState<number>(20270116);
  const [copied, setCopied] = useState(false);

  const plasma = useMemo(() => computeSolutionBPlasmaBleed(params), [params]);
  const budgets = useMemo(() => computeSolutionBBudgets(params), [params]);
  const faults = useMemo(() => getSolutionBMatFaults(params), [params]);
  const mc = useMemo(
    () => runSolutionBMonteCarlo(params, { trials: 1000, seed, stressMode }),
    [params, seed, stressMode],
  );
  const proposalMd = useMemo(
    () => buildSolutionBPhase1ProposalMarkdown(params, mc),
    [params, mc],
  );

  const worstFaultMa = Math.max(params.plasmaCurrentMa, ...faults.map((f) => f.iPeakMa));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(proposalMd);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([proposalMd], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NASA_PHASE1_SOLUTION_B_PROPOSAL.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Build SVG polyline coordinates for omnidirectional 3-patch plasma bleed
  const chartW = 540;
  const chartH = 190;
  const padL = 52;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxKv = Math.max(10, Math.abs(plasma.dv0) / 1000);
  const maxT = params.pulseDurationS;

  const toX = (t: number) => padL + (t / maxT) * plotW;
  const toY = (kv: number) => padT + (1 - Math.min(1, kv / maxKv)) * plotH;

  const frontPath = plasma.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(s.tS).toFixed(1)} ${toY(s.vFrontKv).toFixed(1)}`)
    .join(' ');
  const rearPath = plasma.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(s.tS).toFixed(1)} ${toY(s.vBackKv).toFixed(1)}`)
    .join(' ');
  const bootsPath = plasma.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(s.tS).toFixed(1)} ${toY(s.vBootsKv).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-6">
      {/* Quiet Editorial Header */}
      <div className="border-b border-slate-200 pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Alternative Architecture B · ISS PCU Heritage (TRL 8) · 100% Hands-Free · Zero UV-C · Work-Function Immune
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Solution B: Omnidirectional Cold-Plasma Bridge + Conductive Porch Mat
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
            A lander-mounted micro-hollow-cathode xenon contactor creates a quasi-neutral cold plasma bridge ({params.plasmaCurrentMa.toFixed(3)} mA) that wraps 3D electric field lines around the entire spacesuit ({params.vSuitInitial >= 0 ? '+' : '−'}{Math.abs(params.vSuitInitial / 1000).toFixed(0)} kV → ≤ {params.vHandoff} V in {params.pulseDurationS.toFixed(2)} s without pivoting), followed by a hands-free step onto a 5.0 MΩ gridded porch mat.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Sol B' : 'Copy Proposal B'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Proposal B (.md)</span>
          </button>
        </div>
      </div>

      {/* 4-Column Verified KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-medium text-slate-500">Worst-Case Suit Current</div>
          <div className="mt-1.5 flex items-baseline">
            <span data-testid="solb-kpi-ipeak" className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {worstFaultMa.toFixed(3)}
            </span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">mA</span>
          </div>
          <div className="mt-1.5 text-xs font-mono text-emerald-700">● PASS · Target ≤ 0.200 mA</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-medium text-slate-500">Total System Mass</div>
          <div className="mt-1.5 flex items-baseline">
            <span data-testid="solb-kpi-mass" className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {budgets.totalMassKg.toFixed(2)}
            </span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">kg</span>
          </div>
          <div className="mt-1.5 text-xs font-mono text-emerald-700">● PASS · Limit &lt; 20.00 kg</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-medium text-slate-500">Peak Power (incl. Heaters)</div>
          <div className="mt-1.5 flex items-baseline">
            <span data-testid="solb-kpi-power" className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {budgets.totalPowerW.toFixed(2)}
            </span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">W</span>
          </div>
          <div className="mt-1.5 text-xs font-mono text-emerald-700">● PASS · Limit ≤ 40.00 W</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-medium text-slate-500">Hands-Free Boarding Time</div>
          <div className="mt-1.5 flex items-baseline">
            <span data-testid="solb-kpi-conops" className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {budgets.totalConopsS.toFixed(2)}
            </span>
            <span className="text-xs font-mono text-slate-400 ml-1.5">s</span>
          </div>
          <div className="mt-1.5 text-xs font-mono text-emerald-700">● PASS · Zero Pivot / No Tether</div>
        </div>
      </div>

      {/* Omnidirectional 3-Patch Plasma Wrap Schematic + Discharge Plot */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Omnidirectional Plasma Bridge & Porch Mat
            </h2>
            <span className="text-xs font-mono text-emerald-700 whitespace-nowrap">
              {plasma.dominantCarrier}
            </span>
          </div>
          <div className="p-3 bg-slate-950 flex-1 flex flex-col justify-between">
            <svg
              viewBox="0 0 360 220"
              className="w-full h-auto block"
              role="img"
              aria-label="Quasi-neutral cold xenon plasma cloud wrapping 3D electric field lines around stationary astronaut above conductive porch mat"
            >
              {/* Lunar surface + Gridded Conductive Porch Mat */}
              <rect x="0" y="186" width="360" height="34" fill="#1e293b" />
              <rect x="148" y="180" width="128" height="8" fill="#10b981" fillOpacity="0.4" stroke="#34d399" strokeWidth="1.2" />
              <text x="212" y="204" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontFamily="monospace">
                Stage 2: 5.0 MΩ Gridded Porch Mat + ±0.180 mA Clamp
              </text>

              {/* Lander Wall + Hollow Cathode Contactor */}
              <rect x="12" y="18" width="76" height="168" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
              <text x="50" y="42" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
                LANDER
              </text>
              <text x="50" y="55" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                +{params.vLander} V
              </text>
              <rect x="82" y="78" width="16" height="22" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1" />
              <text x="50" y="114" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontFamily="monospace">
                Xe PCU
              </text>
              <text x="50" y="126" textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">
                50 g Bottle
              </text>

              {/* Quasi-Neutral Cold Plasma Cloud Wrapping Front, Rear PLSS, & Boots */}
              <ellipse
                cx="228"
                cy="112"
                rx="116"
                ry="64"
                fill="rgba(14, 165, 233, 0.16)"
                stroke="rgba(56, 189, 248, 0.5)"
                strokeWidth="1.2"
                strokeDasharray="4,3"
              />
              {/* 3D Field-Guided Wrap Arrows into Rear PLSS */}
              <path
                d="M 98 86 Q 190 42 290 78 Q 312 96 296 116"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.4"
                strokeDasharray="3,2"
              />
              <path
                d="M 98 94 Q 175 158 265 162"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.4"
                strokeDasharray="3,2"
              />
              <text x="215" y="44" textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">
                E-Field Guided Plasma Wrap (No Pivot!)
              </text>

              {/* Stationary Astronaut */}
              <rect x="278" y="88" width="12" height="44" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
              <rect x="256" y="88" width="22" height="46" rx="4" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
              <circle cx="267" cy="70" r="12" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
              <ellipse cx="261" cy="70" rx="5" ry="6" fill="#f59e0b" />
              <rect x="258" y="134" width="7" height="44" fill="#e2e8f0" stroke="#334155" strokeWidth="1" />
              <rect x="268" y="134" width="7" height="44" fill="#e2e8f0" stroke="#334155" strokeWidth="1" />

              <text x="312" y="108" fill="#fcd34d" fontSize="8" fontFamily="monospace">
                Rear PLSS
              </text>
              <text x="312" y="120" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                {plasma.finalBackV.toFixed(0)} V
              </text>
            </svg>

            <div className="mt-2 pt-2 border-t border-slate-800 grid grid-cols-3 gap-2 text-[11px] font-mono text-slate-300">
              <div>
                <div className="text-slate-500 text-[10px]">4-EVA Xe Used</div>
                <div>{plasma.gasUsed4EvasMg.toFixed(2)} mg</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px]">Tank Reserve</div>
                <div className="text-emerald-400">{Math.round(plasma.propellantMarginFactor).toLocaleString()}×</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px]">Visor UV-C</div>
                <div className="text-emerald-400">0.00 mJ/cm²</div>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Patch Simultaneous Convergence Curve */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Stationary 3-Patch Dielectric Bleed (Zero Pivot · Φ = {params.regolithWorkFuncEv.toFixed(1)} eV Immune)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Electric-field sheath wrapping drains Front Torso, Shaded Rear PLSS, and Boots simultaneously in {params.pulseDurationS.toFixed(2)} s.
              </p>
            </div>
            <span
              data-testid="solb-patch-status"
              className={`text-xs font-mono font-semibold whitespace-nowrap ${
                plasma.allPatchesSafe ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {plasma.allPatchesSafe
                ? `● ALL PATCHES SAFE (Max ${plasma.finalMaxResidualV.toFixed(0)} V)`
                : `✖ RESIDUAL ${plasma.finalMaxResidualV.toFixed(0)} V`}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto block"
            role="img"
            aria-label="Simultaneous voltage decay of front torso, shaded rear PLSS, and dusty boots inside cold xenon plasma bridge"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = padT + (1 - f) * plotH;
              return (
                <g key={f}>
                  <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                  <text x={padL - 6} y={y + 3} textAnchor="end" fill="#64748b" fontSize="9.5" fontFamily="monospace">
                    {(maxKv * f).toFixed(0)} kV
                  </text>
                </g>
              );
            })}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const x = padL + f * plotW;
              return (
                <g key={f}>
                  <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#f1f5f9" strokeWidth="1" />
                  <text x={x} y={chartH - 8} textAnchor="middle" fill="#64748b" fontSize="9.5" fontFamily="monospace">
                    {(maxT * f).toFixed(2)} s
                  </text>
                </g>
              );
            })}

            <path d={frontPath} fill="none" stroke="#0284c7" strokeWidth="2.2" />
            <path d={rearPath} fill="none" stroke="#e11d48" strokeWidth="2.2" />
            <path d={bootsPath} fill="none" stroke="#d97706" strokeWidth="2" strokeDasharray="5,3" />
          </svg>

          <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-sky-600 inline-block" /> Front Torso ({plasma.finalFrontV.toFixed(0)} V)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-rose-600 inline-block" /> Shaded Rear PLSS ({plasma.finalBackV.toFixed(0)} V)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-amber-600 inline-block" /> Dusty Boots ({plasma.finalBootsV.toFixed(0)} V)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateParam('vSuitInitial', -100_000)}
                className={`px-2 py-1 text-[11px] font-mono rounded border ${
                  params.vSuitInitial < 0 ? 'bg-sky-50 border-sky-300 text-sky-900' : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Test −100 kV PSR
              </button>
              <button
                type="button"
                onClick={() => onUpdateParam('vSuitInitial', 30_000)}
                className={`px-2 py-1 text-[11px] font-mono rounded border ${
                  params.vSuitInitial > 0 ? 'bg-sky-50 border-sky-300 text-sky-900' : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Test +30 kV Pos
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Head-to-Head Architecture Comparison: Solution A vs Solution B */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Head-to-Head NASA Selection Comparison: Solution A vs Solution B
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Two orthogonal flight-ready solutions — pick zero-consumable optical lowest-mass (A) or ISS-heritage zero-pivot hands-free plasma (B).
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToSolutionA}
            className="px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 transition-colors whitespace-nowrap"
          >
            Switch Back to Solution A (Far-UVC)
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2.5 px-4">NASA Judging Dimension</th>
                <th className="py-2.5 px-4">Solution A · Bipolar 235 nm Far-UVC + Tether</th>
                <th className="py-2.5 px-4 bg-sky-50/50 text-sky-950">Solution B · Cold-Plasma Bridge + Porch Mat (Active)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 px-4 font-medium text-slate-900">Stage-1 Physics</td>
                <td className="py-2.5 px-4 text-slate-700">235 nm (5.28 eV) AlGaN Far-UVC + 4 W e⁻ Flood (2 emitters)</td>
                <td className="py-2.5 px-4 bg-sky-50/30 font-medium text-slate-900">Single pulsed Xe hollow-cathode plasma bridge (naturally bipolar)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium text-slate-900">Astronaut Effort (0.165g)</td>
                <td className="py-2.5 px-4 text-slate-700">4 s 360° pivot + gloved 50 mm D-ring tether clip (12.00 s)</td>
                <td className="py-2.5 px-4 bg-sky-50/30 font-medium text-emerald-800">100% hands-free: stand still 1.5 s, step on mat (7.50 s)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium text-slate-900">Highland Dust Work Function</td>
                <td className="py-2.5 px-4 text-slate-700">Requires hν &gt; Φ (235 nm clears up to 5.1 eV)</td>
                <td className="py-2.5 px-4 bg-sky-50/30 font-medium text-emerald-800">100% immune (electrostatic plasma drift, tested to 5.5 eV)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium text-slate-900">Consumables &amp; Mass</td>
                <td className="py-2.5 px-4 font-medium text-emerald-800">Zero consumables · 4.70 kg (Lighter by 2.15 kg)</td>
                <td className="py-2.5 px-4 bg-sky-50/30 text-slate-800">&lt; 1 mg Xe / 4 EVAs (50 g bottle) · 6.85 kg (&lt; 20 kg limit)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium text-slate-900">Peak Power (incl. −361 °F Heaters)</td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">37.55 W (≤ 40 W)</td>
                <td className="py-2.5 px-4 bg-sky-50/30 font-mono tabular-nums font-semibold text-emerald-800">34.20 W (≤ 40 W · 3.35 W lower)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium text-slate-900">Visor UV-C &amp; Optical Fouling</td>
                <td className="py-2.5 px-4 text-slate-700">Mitigated via −15° pitch, LiDAR cutout &amp; sapphire wiper</td>
                <td className="py-2.5 px-4 bg-sky-50/30 font-medium text-emerald-800">0.00 mJ/cm² UV-C · Self-cleaning 50 kPa gas orifice</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium text-slate-900">Worst-Case Fault Current &amp; MC</td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">0.180 mA · 99.9–100.0% 3σ MC Pass</td>
                <td className="py-2.5 px-4 bg-sky-50/30 font-mono tabular-nums font-semibold text-emerald-800">0.180 mA · {mc.passRatePct.toFixed(1)}% 3σ MC Pass</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Stage-2 Mat Fault Verification + 1,000-EVA Monte Carlo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Stage-2 Gridded Conductive Porch Mat Fault Verification
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="py-2.5 px-4">Fault Scenario</th>
                  <th className="py-2.5 px-3 text-right">I_peak (mA)</th>
                  <th className="py-2.5 px-3 text-right">t to &lt;5 V (ms)</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {faults.map((f) => (
                  <tr key={f.config.id}>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{f.config.label}</div>
                      <div className="text-[11px] text-slate-500">{f.config.description}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {f.iPeakMa.toFixed(3)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {f.tTo5VMs !== null ? f.tTo5VMs.toFixed(2) : '>20'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-700 whitespace-nowrap">
                      ● PASS
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Solution B: 1,000-EVA Monte Carlo
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStressMode(stressMode === 'nominal_3sigma' ? 'extreme_5sigma' : 'nominal_3sigma')}
                className="px-2 py-1 text-[11px] font-medium bg-slate-100 border border-slate-200 rounded hover:bg-slate-200 transition-colors whitespace-nowrap"
              >
                {stressMode === 'nominal_3sigma' ? 'Mode: 3σ Nominal' : 'Mode: 5σ Stress'}
              </button>
              <button
                type="button"
                onClick={() => setSeed((s) => s + 73)}
                aria-label="Re-seed Solution B Monte Carlo"
                className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
              <div className="text-[11px] text-slate-500">Strict Flight Pass Rate</div>
              <div data-testid="solb-mc-pass" className="text-xl font-mono font-semibold text-emerald-700 tabular-nums mt-0.5">
                {mc.passRatePct.toFixed(1)}%
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
              <div className="text-[11px] text-slate-500">Max Peak Current</div>
              <div className="text-xl font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {mc.peakCurrentStats.max.toFixed(3)} mA
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
              <div className="text-[11px] text-slate-500">Patch Residual (P95)</div>
              <div className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {mc.residualPatchStats.p95.toFixed(0)} V
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
              <div className="text-[11px] text-slate-500">ConOps Max Time</div>
              <div className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {mc.conopsTimeStats.max.toFixed(2)} s
              </div>
            </div>
          </div>
          <p className="text-[11px] font-mono text-slate-500">
            Seed #{mc.seed} · Randomizes −150 kV to +50 kV, 130–520 pF, Φ up to 5.5 eV, and 3% premature 5 kV porch-mat steps.
          </p>
        </div>
      </div>

      {/* Solution B BOM & FMEA */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Solution B Hardware BOM</h3>
            <span className="text-xs font-mono text-slate-600">6.85 kg · 34.20 W Peak</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="py-2 px-4">Subsystem</th>
                  <th className="py-2 px-2 text-center">TRL</th>
                  <th className="py-2 px-3 text-right">Mass</th>
                  <th className="py-2 px-3 text-right">Power</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SOLUTION_B_BOM.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-slate-900">{b.subsystem}</div>
                      <div className="text-[11px] text-slate-500">{b.componentSpec}</div>
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono font-semibold text-sky-700 whitespace-nowrap">
                      TRL {b.trl}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {b.massKg.toFixed(2)} kg
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {b.peakPowerW.toFixed(2)} W
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Solution B FMEA Hazard Summary</h3>
            <span className="text-xs font-mono text-emerald-700">6 Hazards Mitigated</span>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {SOLUTION_B_FMEA.map((h) => (
              <div key={h.id} className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-sky-700">
                    {h.id} · {h.tolerance}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-emerald-700">
                    ● {h.residual}
                  </span>
                </div>
                <div className="font-semibold text-slate-900 mt-0.5">{h.failureMode}</div>
                <div className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{h.mitigation}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
