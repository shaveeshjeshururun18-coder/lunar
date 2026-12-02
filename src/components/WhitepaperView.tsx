import React, { useMemo, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { VERIFIED_LITERATURE, type LiteratureReference } from '../data/literature';
import {
  NASA_FMEA_HAZARDS,
  PHASE2_TVAC_TEST_PLAN,
  buildCompletePhase1ProposalMarkdown,
  type FmeaHazard,
} from '../data/missionPackage';
import {
  runMonteCarloCampaign,
  type SystemParams,
} from '../physics/lunarEsdEngine';

interface WhitepaperViewProps {
  params: SystemParams;
}

type CategoryFilter = 'All' | LiteratureReference['category'];
type HazardFilter = 'All' | FmeaHazard['category'];

export const WhitepaperView: React.FC<WhitepaperViewProps> = ({ params }) => {
  const [catFilter, setCatFilter] = useState<CategoryFilter>('All');
  const [hazardFilter, setHazardFilter] = useState<HazardFilter>('All');
  const [copied, setCopied] = useState(false);

  const mcSummary = useMemo(
    () => runMonteCarloCampaign(params, { trials: 1000, seed: 20270115, stressMode: 'nominal_3sigma' }),
    [params],
  );

  const generatedMarkdown = useMemo(
    () => buildCompletePhase1ProposalMarkdown(params, mcSummary),
    [params, mcSummary],
  );

  const filteredLit =
    catFilter === 'All'
      ? VERIFIED_LITERATURE
      : VERIFIED_LITERATURE.filter((ref) => ref.category === catFilter);

  const filteredHazards =
    hazardFilter === 'All'
      ? NASA_FMEA_HAZARDS
      : NASA_FMEA_HAZARDS.filter((h) => h.category === hazardFilter);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([generatedMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NASA_PHASE1_SUBMISSION_PROPOSAL.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const categories: CategoryFilter[] = [
    'All',
    'PSR Charging',
    'Tribocharging',
    'SPIS-DUST & PIC',
    'ESD Standards',
    'Optical Safety',
  ];

  const hazardCategories: HazardFilter[] = [
    'All',
    'Electrical',
    'Dust & Thermal',
    'Optical & Human',
    'Operations',
  ];

  return (
    <div className="space-y-6">
      {/* Header & CrowdPlat Proposal Export */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            NASA Phase 1 Proposal Package, FMEA & Phase 2 Verification Plan
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            System architecture blueprint, 10-hazard NASA-STD-8719.13 FMEA matrix, Dirty-TVAC Phase 2 roadmap, and CrowdPlat Phase 1 submission export.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Proposal' : 'Copy Proposal (.md)'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Phase 1 Proposal</span>
          </button>
        </div>
      </div>

      {/* System Block & Electrical Interlock Blueprint Schematic */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            System Block Diagram & Two-Fault-Tolerant Safety Interlock Schematic
          </h3>
          <span className="text-xs font-mono text-slate-500">
            28 VDC Lander Bus · Zero Suit Modification · 4.70 kg / 37.55 W Peak
          </span>
        </div>
        <div className="p-4 bg-slate-950 overflow-x-auto">
          <svg
            viewBox="0 0 880 240"
            className="w-full min-w-[680px] h-auto block"
            role="img"
            aria-label="Electrical and optical system block diagram showing bipolar field mill, Mode A Far-UVC, Mode B electron flood, LiDAR cutoff, and Stage-2 bidirectional MOSFET limiter"
          >
            {/* Lander Bus & Thermal Box */}
            <rect x="16" y="20" width="160" height="82" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <text x="96" y="42" textAnchor="middle" fill="#7dd3fc" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
              28 VDC LANDER BUS
            </text>
            <text x="96" y="59" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">
              15-Layer Kapton MLI Box
            </text>
            <text x="96" y="74" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">
              8.05 W Cryo Heaters (-20°C)
            </text>
            <text x="96" y="89" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
              Peak Load: 37.55 W ≤ 40 W
            </text>

            {/* Bipolar Field Mill & ToF LiDAR Controller */}
            <rect x="16" y="132" width="160" height="88" rx="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
            <text x="96" y="153" textAnchor="middle" fill="#fbbf24" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
              SAFETY INTERLOCK MCU
            </text>
            <text x="96" y="170" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">
              Bipolar Field Mill (±150 kV)
            </text>
            <text x="96" y="185" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">
              905 nm LiDAR (&lt;0.90 m Cut)
            </text>
            <text x="96" y="202" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontFamily="monospace">
              Hardware Polarity Router
            </text>

            {/* Arrows to Stage 1A, 1B, and Stage 2 */}
            <line x1="176" y1="54" x2="228" y2="54" stroke="#38bdf8" strokeWidth="1.5" />
            <line x1="176" y1="158" x2="228" y2="115" stroke="#f59e0b" strokeWidth="1.3" strokeDasharray="4,3" />
            <line x1="176" y1="186" x2="228" y2="186" stroke="#10b981" strokeWidth="1.5" />

            {/* Stage 1A: 235 nm Far-UVC */}
            <rect x="228" y="18" width="232" height="68" rx="4" fill="#0f172a" stroke="#0284c7" strokeWidth="1.5" />
            <text x="344" y="37" textAnchor="middle" fill="#38bdf8" fontSize="10" fontFamily="monospace" fontWeight="bold">
              STAGE 1A: 235 nm FAR-UVC (MODE A)
            </text>
            <text x="344" y="53" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="monospace">
              5.28 eV &gt; Φ_dust (4.4–5.1 eV) · 25 W_e
            </text>
            <text x="344" y="69" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
              Wiper Shutter + Curved Al-MgF₂ Reflector
            </text>

            {/* Stage 1B: 4.0 W Electron Flood */}
            <rect x="228" y="96" width="232" height="58" rx="4" fill="#0f172a" stroke="#10b981" strokeWidth="1.5" />
            <text x="344" y="115" textAnchor="middle" fill="#34d399" fontSize="10" fontFamily="monospace" fontWeight="bold">
              STAGE 1B: 4.0 W e⁻ FLOOD (MODE B)
            </text>
            <text x="344" y="131" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="monospace">
              Mutually Exclusive · 0.150 mA Reg.
            </text>
            <text x="344" y="145" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
              Active if Suit &gt; +500 V (UV Shutter LOCKED)
            </text>

            {/* Stage 2: Soft Resistive Bond */}
            <rect x="228" y="166" width="388" height="56" rx="4" fill="#0f172a" stroke="#a855f7" strokeWidth="1.5" />
            <text x="422" y="185" textAnchor="middle" fill="#c084fc" fontSize="9.8" fontFamily="monospace" fontWeight="bold">
              STAGE 2: BIDIRECTIONAL SOFT-BOND TETHER (|ΔV| ≤ 500 V)
            </text>
            <text x="422" y="201" textAnchor="middle" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">
              Solenoid → 2×2.5 MΩ HV → ±0.180 mA MOSFET → 50 mm D-Ring
            </text>
            <text x="422" y="214" textAnchor="middle" fill="#94a3b8" fontSize="8.2" fontFamily="monospace">
              2-Fault Tolerant: 5 kV Latch &amp; Shorted R Held ≤ 0.180 mA (&lt; 15 ms)
            </text>

            {/* Vacuum Gap Boundary */}
            <line x1="654" y1="16" x2="654" y2="224" stroke="#64748b" strokeWidth="1" strokeDasharray="5,5" />
            <text x="654" y="12" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
              ≥ 1.00 m Vacuum Gap
            </text>

            {/* Beams crossing gap */}
            <line x1="460" y1="52" x2="690" y2="70" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4,2" />
            <line x1="460" y1="124" x2="690" y2="112" stroke="#34d399" strokeWidth="1.5" strokeDasharray="4,2" />
            <line x1="616" y1="194" x2="690" y2="174" stroke="#c084fc" strokeWidth="1.5" />

            {/* 3-Node Suit Equivalent Circuit */}
            <rect x="690" y="24" width="174" height="194" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
            <text x="777" y="45" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
              xEMU SPACESUIT (200 pF)
            </text>
            <text x="777" y="61" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
              500 GΩ Ortho-Fabric Seams
            </text>
            <rect x="706" y="72" width="142" height="34" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
            <text x="777" y="87" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontFamily="monospace">
              Front Torso (90 pF)
            </text>
            <text x="777" y="99" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              Direct UV / e⁻ Flux
            </text>

            <rect x="706" y="114" width="142" height="34" rx="3" fill="#0f172a" stroke="#f59e0b" strokeWidth="1" />
            <text x="777" y="129" textAnchor="middle" fill="#fcd34d" fontSize="9" fontFamily="monospace">
              Rear PLSS (70 pF)
            </text>
            <text x="777" y="141" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              Cleared via 4 s 360° Pivot
            </text>

            <rect x="706" y="156" width="142" height="34" rx="3" fill="#0f172a" stroke="#34d399" strokeWidth="1" />
            <text x="777" y="171" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="monospace">
              Dusty Boots (40 pF)
            </text>
            <text x="777" y="183" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="monospace">
              Cleared via Al-MgF₂ Reflector
            </text>

            <text x="777" y="208" textAnchor="middle" fill="#10b981" fontSize="9" fontFamily="monospace" fontWeight="bold">
              Final: |ΔV| &lt; 5 V (Zero Arc)
            </text>
          </svg>
        </div>
      </section>

      {/* NASA-STD-8719.13 / MIL-STD-1629A 10-Hazard FMEA Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Flight Hazard & FMEA Risk Matrix (10 Lunar South Pole Failure Modes)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Demonstrates two-fault tolerance, oxygen-rich airlock compatibility, regolith fouling defense, and gloved ergonomics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
            {hazardCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setHazardFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  hazardFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2.5 px-4">ID & Failure Mode</th>
                <th className="py-2.5 px-3">Unmitigated Severity</th>
                <th className="py-2.5 px-3">Tolerance</th>
                <th className="py-2.5 px-4">Hardware & ConOps Mitigation</th>
                <th className="py-2.5 px-4 text-right">Residual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHazards.map((h) => (
                <tr key={h.id} className="bg-white">
                  <td className="py-2.5 px-4 align-top">
                    <div className="font-mono text-[11px] font-semibold text-sky-700">
                      {h.id} · {h.category}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">{h.failureMode}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{h.cause}</div>
                  </td>
                  <td className="py-2.5 px-3 align-top font-mono whitespace-nowrap">
                    <span
                      className={
                        h.severity === 'Catastrophic'
                          ? 'text-rose-700 font-semibold'
                          : h.severity === 'Critical'
                            ? 'text-amber-700 font-semibold'
                            : 'text-slate-600'
                      }
                    >
                      {h.severity}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 align-top font-mono font-semibold text-slate-800 whitespace-nowrap">
                    {h.faultTolerance}
                  </td>
                  <td className="py-2.5 px-4 align-top text-slate-700 leading-relaxed max-w-md">
                    {h.mitigation}
                  </td>
                  <td className="py-2.5 px-4 align-top text-right font-mono font-semibold text-emerald-700 whitespace-nowrap">
                    ● {h.residualRisk}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Phase 2 Refinement & Dirty-TVAC Verification Plan */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Phase 2 Refinement Roadmap: NASA Ground Vacuum-Chamber Verification Plan
          </h3>
          <span className="text-xs font-mono text-sky-700">
            TRL 4 → TRL 6 PDR Readiness
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2.5 px-4">Verification Milestone</th>
                <th className="py-2.5 px-3">Target NASA Facility</th>
                <th className="py-2.5 px-4">Test Objective & Quantitative Success Criteria</th>
                <th className="py-2.5 px-4 text-right">TRL Exit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PHASE2_TVAC_TEST_PLAN.map((t) => (
                <tr key={t.phase} className="bg-white">
                  <td className="py-2.5 px-4 font-semibold text-slate-900 align-top whitespace-nowrap">
                    {t.phase}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 align-top">{t.facility}</td>
                  <td className="py-2.5 px-4 align-top">
                    <div className="text-slate-700">{t.objective}</div>
                    <div className="text-[11px] font-mono text-emerald-700 mt-1">
                      Pass Criteria: {t.successCriteria}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-sky-700 align-top whitespace-nowrap">
                    {t.trlExit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Verified Literature Traceability */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Aerospace Literature & Standards Traceability
          </h3>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  catFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLit.map((ref) => (
            <article key={ref.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-sky-700">{ref.citationKey}</span>
                <span>
                  {ref.category} · {ref.year}
                </span>
              </div>
              <h4 className="text-sm font-semibold text-slate-900 leading-snug">{ref.title}</h4>
              <p className="text-xs text-slate-500">{ref.authorsOrAgency}</p>
              <p className="text-xs text-slate-700 leading-relaxed">{ref.summary}</p>
              <p className="text-xs text-slate-800 pt-2 border-t border-slate-100">
                <span className="font-semibold">Design Traceability:</span> {ref.designImpact}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Live Generated CrowdPlat Phase 1 Proposal Draft */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Live CrowdPlat Phase 1 Submission Document (NASA_PHASE1_SUBMISSION_PROPOSAL.md)
          </h3>
          <span className="text-xs font-mono text-slate-500">
            Synced to live solver + 1,000-EVA Monte Carlo ({mcSummary.passRatePct.toFixed(1)}% Pass)
          </span>
        </div>
        <pre className="p-5 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed overflow-x-auto max-h-[420px] bg-slate-50/50">
          {generatedMarkdown}
        </pre>
      </div>
    </div>
  );
};
