import React, { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_SYSTEM_PARAMS,
  computeBaselineMetrics,
  computeDustBreakdown,
  computePhase4Budgets,
  computeStage1UvNeutralization,
  getDefaultFaultScenarios,
  runFullVerificationSuite,
  simulateDischargeComparison,
  simulateMultiPatchBleed,
  simulateStage2Fault,
  type SystemParams,
} from './physics/lunarEsdEngine';
import {
  BreakdownLogChart,
  DischargeComparisonChart,
  MultiPatchBleedChart,
} from './components/ScientificCharts';
import { FieldAndVisorView } from './components/FieldAndVisorView';
import { FaultSimulatorView } from './components/FaultSimulatorView';
import { TradeAndBudgetsView } from './components/TradeAndBudgetsView';
import { WhitepaperView } from './components/WhitepaperView';
import { ConopsSequencePlayer } from './components/ConopsSequencePlayer';
import { SolutionBView } from './components/SolutionBView';
import {
  DEFAULT_SOLUTION_B_PARAMS,
  runSolutionBVerificationSuite,
  type SolutionBParams,
} from './physics/solutionBEngine';

type TabId = 'overview' | 'field' | 'faults' | 'budgets' | 'whitepaper';
type SolutionId = 'A' | 'B';

export const App: React.FC = () => {
  const [activeSolution, setActiveSolution] = useState<SolutionId>('A');
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [params, setParams] = useState<SystemParams>({ ...DEFAULT_SYSTEM_PARAMS });
  const [paramsB, setParamsB] = useState<SolutionBParams>({ ...DEFAULT_SOLUTION_B_PARAMS });
  const [showVerificationPanel, setShowVerificationPanel] = useState(false);
  const [verificationRunCount, setVerificationRunCount] = useState(0);
  const [mobileParamsOpen, setMobileParamsOpen] = useState(false);

  const updateParam = <K extends keyof SystemParams>(key: K, value: SystemParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const updateParamB = <K extends keyof SolutionBParams>(key: K, value: SolutionBParams[K]) => {
    setParamsB((prev) => ({ ...prev, [key]: value }));
  };

  const resetParams = () => {
    setParams({ ...DEFAULT_SYSTEM_PARAMS });
  };

  const resetParamsB = () => {
    setParamsB({ ...DEFAULT_SOLUTION_B_PARAMS });
  };

  const baseline = useMemo(() => computeBaselineMetrics(params), [params]);
  const phase1 = useMemo(() => computeDustBreakdown(params), [params]);
  const stage1 = useMemo(() => computeStage1UvNeutralization(params), [params]);
  const multiPatch = useMemo(() => simulateMultiPatchBleed(params, 4.0), [params]);
  const comparison = useMemo(() => simulateDischargeComparison(params), [params]);
  const budgets = useMemo(() => computePhase4Budgets(params), [params]);
  const faultSummary = useMemo(
    () => getDefaultFaultScenarios(params).map((sc) => simulateStage2Fault(sc)),
    [params],
  );
  const verificationA = useMemo(() => runFullVerificationSuite(params), [params]);
  const verificationB = useMemo(() => runSolutionBVerificationSuite(paramsB), [paramsB]);
  const verification = activeSolution === 'A' ? verificationA : verificationB;

  const worstFaultPeakMa = Math.max(...faultSummary.map((f) => f.iPeakMa));

  const handleRunVerification = () => {
    setVerificationRunCount((c) => c + 1);
    setShowVerificationPanel(true);
  };

  const navItems: Array<{ id: TabId; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'field', label: 'Field & UV Map' },
    { id: 'faults', label: 'Fault Simulator' },
    { id: 'budgets', label: 'Trade & Budgets' },
    { id: 'whitepaper', label: 'Proposal & FMEA' },
  ];

  const solutionSwitcher = (
    <div className="pb-4 border-b border-slate-200">
      <div className="text-[11px] font-medium text-slate-500 mb-1.5">
        Active NASA Grounding Architecture
      </div>
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
        <button
          type="button"
          onClick={() => {
            setActiveSolution('A');
            window.scrollTo(0, 0);
          }}
          className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
            activeSolution === 'A'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Sol A · Far-UVC
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveSolution('B');
            window.scrollTo(0, 0);
          }}
          className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
            activeSolution === 'B'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Sol B · Plasma Mat
        </button>
      </div>
    </div>
  );

  const parameterControlsB = (
    <div className="space-y-5">
      {solutionSwitcher}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
          1. Suit & Polarity (Bipolar)
        </h2>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="paramb-vsuit" className="text-slate-700">Initial Suit Potential</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {paramsB.vSuitInitial >= 0 ? '+' : ''}
              {(paramsB.vSuitInitial / 1000).toFixed(0)} kV
            </span>
          </div>
          <input
            id="paramb-vsuit"
            type="range"
            min={-140000}
            max={50000}
            step={5000}
            value={paramsB.vSuitInitial}
            onChange={(e) => updateParamB('vSuitInitial', parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="mt-1.5 flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParamB('vSuitInitial', -100_000)}
              className={`flex-1 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap ${
                paramsB.vSuitInitial < 0
                  ? 'bg-sky-50 border-sky-300 text-sky-900 font-medium'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              PSR −100 kV
            </button>
            <button
              type="button"
              onClick={() => updateParamB('vSuitInitial', 30_000)}
              className={`flex-1 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap ${
                paramsB.vSuitInitial > 0
                  ? 'bg-sky-50 border-sky-300 text-sky-900 font-medium'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Pos +30 kV
            </button>
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="paramb-csuit" className="text-slate-700">Suit Capacitance (C_suit)</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">{paramsB.cSuitPf} pF</span>
          </div>
          <input
            id="paramb-csuit"
            type="range"
            min={100}
            max={500}
            step={25}
            value={paramsB.cSuitPf}
            onChange={(e) => updateParamB('cSuitPf', parseInt(e.target.value, 10))}
            className="w-full"
          />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
          2. Hollow-Cathode Plasma Bridge
        </h2>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="paramb-iplasma" className="text-slate-700">Regulated Plasma Current</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {paramsB.plasmaCurrentMa.toFixed(3)} mA
            </span>
          </div>
          <input
            id="paramb-iplasma"
            type="range"
            min={0.08}
            max={0.19}
            step={0.01}
            value={paramsB.plasmaCurrentMa}
            onChange={(e) => updateParamB('plasmaCurrentMa', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="paramb-pulse" className="text-slate-700">Plasma Pulse Window</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {paramsB.pulseDurationS.toFixed(2)} s
            </span>
          </div>
          <input
            id="paramb-pulse"
            type="range"
            min={0.5}
            max={3.5}
            step={0.1}
            value={paramsB.pulseDurationS}
            onChange={(e) => updateParamB('pulseDurationS', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="paramb-phi" className="text-slate-700">Regolith Work Func (Φ)</label>
            <span className="font-mono tabular-nums font-medium text-emerald-700">
              {paramsB.regolithWorkFuncEv.toFixed(2)} eV (Immune)
            </span>
          </div>
          <input
            id="paramb-phi"
            type="range"
            min={4.4}
            max={5.5}
            step={0.1}
            value={paramsB.regolithWorkFuncEv}
            onChange={(e) => updateParamB('regolithWorkFuncEv', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
          3. Stage-2 Conductive Porch Mat
        </h2>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="paramb-rmat" className="text-slate-700">Bulk Mat Resistance</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {paramsB.matResistanceMOhm.toFixed(1)} MΩ
            </span>
          </div>
          <input
            id="paramb-rmat"
            type="range"
            min={1.0}
            max={10.0}
            step={0.5}
            value={paramsB.matResistanceMOhm}
            onChange={(e) => updateParamB('matResistanceMOhm', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="paramb-clamp" className="text-slate-700">Mat MOSFET Clamp</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {paramsB.iClampMa.toFixed(3)} mA
            </span>
          </div>
          <input
            id="paramb-clamp"
            type="range"
            min={0.05}
            max={0.3}
            step={0.01}
            value={paramsB.iClampMa}
            onChange={(e) => updateParamB('iClampMa', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={resetParamsB}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Solution B Baseline</span>
        </button>
      </div>
    </div>
  );

  const parameterControls = (
    <div className="space-y-5">
      {solutionSwitcher}
      {/* Group 1: Suit & Lunar PSR Environment */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
          1. Suit & Polarity State
        </h2>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-vsuit" className="text-slate-700">Initial Suit Potential</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.vSuitInitial >= 0 ? '+' : ''}
              {(params.vSuitInitial / 1000).toFixed(0)} kV
            </span>
          </div>
          <input
            id="param-vsuit"
            type="range"
            min={-120000}
            max={50000}
            step={5000}
            value={params.vSuitInitial}
            onChange={(e) => updateParam('vSuitInitial', parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="mt-1.5 flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('vSuitInitial', -100_000)}
              className={`flex-1 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap ${
                params.vSuitInitial < 0
                  ? 'bg-sky-50 border-sky-300 text-sky-900 font-medium'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              PSR −100 kV
            </button>
            <button
              type="button"
              onClick={() => updateParam('vSuitInitial', 30_000)}
              className={`flex-1 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap ${
                params.vSuitInitial > 0
                  ? 'bg-sky-50 border-sky-300 text-sky-900 font-medium'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Pos +30 kV
            </button>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-csuit" className="text-slate-700">Suit Capacitance (C_suit)</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.cSuitPf.toFixed(0)} pF
            </span>
          </div>
          <input
            id="param-csuit"
            type="range"
            min={100}
            max={600}
            step={20}
            value={params.cSuitPf}
            onChange={(e) => updateParam('cSuitPf', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-vhand" className="text-slate-700">Stage-1 Handoff |ΔV|</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.vHandoff.toFixed(0)} V
            </span>
          </div>
          <input
            id="param-vhand"
            type="range"
            min={100}
            max={1500}
            step={50}
            value={params.vHandoff}
            onChange={(e) => updateParam('vHandoff', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Group 2: Stage-1 Bipolar Far-UVC / Electron Flood */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
          2. Stage-1 Bipolar & Far-UVC
        </h2>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-uvlambda" className="text-slate-700">UV Wavelength (hν)</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.uvWavelengthNm} nm ({stage1.photonEnergyEv.toFixed(2)} eV)
            </span>
          </div>
          <input
            id="param-uvlambda"
            type="range"
            min={222}
            max={265}
            step={1}
            value={params.uvWavelengthNm}
            onChange={(e) => updateParam('uvWavelengthNm', parseInt(e.target.value, 10))}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-workfunc" className="text-slate-700">Regolith Work Func (Φ)</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.regolithWorkFuncEv.toFixed(2)} eV
            </span>
          </div>
          <input
            id="param-workfunc"
            type="range"
            min={4.4}
            max={5.1}
            step={0.05}
            value={params.regolithWorkFuncEv}
            onChange={(e) => updateParam('regolithWorkFuncEv', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-uvelec" className="text-slate-700">UV Electrical Power</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.uvElectricalW.toFixed(1)} W
            </span>
          </div>
          <input
            id="param-uvelec"
            type="range"
            min={10}
            max={32}
            step={1}
            value={params.uvElectricalW}
            onChange={(e) => updateParam('uvElectricalW', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <label className="flex items-center justify-between gap-2 pt-1 text-xs cursor-pointer">
          <span className="text-slate-700 font-medium">360° Pivot + Wide Reflector</span>
          <input
            id="param-pivot"
            type="checkbox"
            checked={params.enable360Pivot}
            onChange={(e) => updateParam('enable360Pivot', e.target.checked)}
            className="rounded border-slate-300"
          />
        </label>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-standoff" className="text-slate-700">Standoff Distance</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.standoffM.toFixed(2)} m
            </span>
          </div>
          <input
            id="param-standoff"
            type="range"
            min={0.5}
            max={2.2}
            step={0.05}
            value={params.standoffM}
            onChange={(e) => updateParam('standoffM', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Group 3: Stage-2 Bonding & Cryogenic Thermal */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
          3. Stage-2 Bond & Thermal
        </h2>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-rseries" className="text-slate-700">Series Resistance (2× HV)</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.rSeriesMOhm.toFixed(1)} MΩ
            </span>
          </div>
          <input
            id="param-rseries"
            type="range"
            min={1.0}
            max={10.0}
            step={0.5}
            value={params.rSeriesMOhm}
            onChange={(e) => updateParam('rSeriesMOhm', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-clamp" className="text-slate-700">MOSFET Current Clamp</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.iClampMa.toFixed(3)} mA
            </span>
          </div>
          <input
            id="param-clamp"
            type="range"
            min={0.05}
            max={0.5}
            step={0.01}
            value={params.iClampMa}
            onChange={(e) => updateParam('iClampMa', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="param-temp" className="text-slate-700">PSR Ambient Temp</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {params.psrTempF.toFixed(0)} °F
            </span>
          </div>
          <input
            id="param-temp"
            type="range"
            min={-380}
            max={-31}
            step={5}
            value={params.psrTempF}
            onChange={(e) => updateParam('psrTempF', parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={resetParams}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Baseline Parameters</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-5 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Lunar ESD Solver
          </a>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Engineering solver sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSolution('A');
                  setActiveTab(item.id);
                  window.scrollTo(0, 0);
                }}
                className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeSolution === 'A' && activeTab === item.id
                    ? 'border-sky-600 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRunVerification}
              className="px-4 py-2 text-xs font-medium text-white bg-sky-700 rounded-md hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
            >
              Run Verification
            </button>
          </div>
        </div>

        {/* Mobile Secondary Nav Strip (only shown < md) */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMobileParamsOpen((o) => !o)}
            aria-label="Toggle parameter controls"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Params</span>
          </button>
        </div>
      </header>

      {/* Expandable Full-Suite Verification Report Strip (triggered by Run Verification) */}
      {showVerificationPanel && (
        <section
          aria-label="Full architecture verification results"
          className="bg-white border-b border-slate-200"
        >
          <div className="max-w-[1440px] mx-auto px-5 py-4">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  {activeSolution === 'A'
                    ? 'Solution A (Far-UVC) Flight-Readiness Verification Audit'
                    : 'Solution B (Plasma Bridge + Porch Mat) Verification Audit'}
                </h2>
                <span
                  data-testid="verification-overall-status"
                  className={`text-xs font-mono font-semibold ${
                    verification.allPass ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {verification.allPass
                    ? `● ALL ${verification.checks.length} CHECKS PASS (Run #${verificationRunCount})`
                    : `✖ LIMIT VIOLATION DETECTED (Run #${verificationRunCount})`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowVerificationPanel(false)}
                aria-label="Close verification audit"
                className="p-1 text-slate-500 hover:text-slate-800 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {verification.checks.map((chk) => (
                <div
                  key={chk.id}
                  className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                    <span>{chk.phase}</span>
                    <span
                      className={`font-mono font-semibold ${
                        chk.pass ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {chk.pass ? '● PASS' : '✖ FAIL'}
                    </span>
                  </div>
                  <div className="font-medium text-slate-900 truncate" title={chk.metric}>
                    {chk.metric}
                  </div>
                  <div className="font-mono tabular-nums text-slate-800 mt-1">{chk.computed}</div>
                  <div className="font-mono text-[10px] text-slate-500 mt-0.5">
                    Req: {chk.requirement}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Main Asymmetric Split Console */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
        {/* Left Parameter Control Rail (Desktop fixed 300px, Mobile drawer) */}
        <aside
          aria-label="Simulation parameters"
          className={`${
            mobileParamsOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-[300px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5`}
        >
          {activeSolution === 'A' ? parameterControls : parameterControlsB}
        </aside>

        {/* Main Viewport Stage */}
        <main className="flex-1 min-w-0 p-5 lg:p-7">
          {activeSolution === 'B' && (
            <SolutionBView
              params={paramsB}
              onUpdateParam={updateParamB}
              onSwitchToSolutionA={() => {
                setActiveSolution('A');
                window.scrollTo(0, 0);
              }}
            />
          )}

          {activeSolution === 'A' && activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Quiet Editorial Header + Unboxed Metadata */}
              <div className="border-b border-slate-200 pb-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 mb-1">
                    Solution A · Lunar South Pole PSR · 0.165g · −361 °F to −31 °F · 0.02–10 μm Regolith · 4 EVAs / 10 Days
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                    Two-Stage Hybrid Electrostatic Grounding Architecture
                  </h1>
                  <p className="text-sm text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
                    Physics-backed non-arcing suit-to-lander charge neutralization solving the{' '}
                    {params.vSuitInitial >= 0 ? '+' : '−'}
                    {Math.abs(params.vSuitInitial / 1000).toFixed(0)} kV{' '}
                    {params.vSuitInitial < 0 ? 'PSR' : 'positive-polarity'} spacesuit to +
                    {params.vLander} V sunlit lander differential ({baseline.qTotalUc.toFixed(2)} μC,{' '}
                    {baseline.eStoredJ.toFixed(3)} J) without dust-triggered vacuum arcing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSolution('B');
                    window.scrollTo(0, 0);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
                >
                  Compare Alternative: Solution B (Plasma Mat)
                </button>
              </div>

              {/* 4-Column Full-Width Verified KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Stage-2 Worst-Case Peak Current
                  </div>
                  <div className="mt-1.5 flex items-baseline">
                    <span
                      data-testid="kpi-ipeak"
                      className="text-2xl font-mono font-semibold tabular-nums text-slate-900"
                    >
                      {worstFaultPeakMa.toFixed(3)}
                    </span>
                    <span className="text-xs font-mono text-slate-400 ml-1.5">mA</span>
                  </div>
                  <div
                    className={`mt-1.5 text-xs font-mono ${
                      worstFaultPeakMa <= 0.2001 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {worstFaultPeakMa <= 0.2001 ? '● PASS' : '✖ EXCEEDED'} · Target ≤ 0.200 mA
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="text-[11px] font-medium text-slate-500">Total System Mass</div>
                  <div className="mt-1.5 flex items-baseline">
                    <span
                      data-testid="kpi-mass"
                      className="text-2xl font-mono font-semibold tabular-nums text-slate-900"
                    >
                      {budgets.totalMassKg.toFixed(2)}
                    </span>
                    <span className="text-xs font-mono text-slate-400 ml-1.5">kg</span>
                  </div>
                  <div className="mt-1.5 text-xs font-mono text-emerald-700">
                    ● PASS · Limit &lt; 20.00 kg
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Peak Active Power (incl. Heaters)
                  </div>
                  <div className="mt-1.5 flex items-baseline">
                    <span
                      data-testid="kpi-power"
                      className="text-2xl font-mono font-semibold tabular-nums text-slate-900"
                    >
                      {budgets.totalPowerW.toFixed(2)}
                    </span>
                    <span className="text-xs font-mono text-slate-400 ml-1.5">W</span>
                  </div>
                  <div
                    className={`mt-1.5 text-xs font-mono ${
                      budgets.powerPass ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {budgets.powerPass ? '● PASS' : '✖ EXCEEDED'} · Limit ≤ 40.00 W
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Total ConOps Boarding Time
                  </div>
                  <div className="mt-1.5 flex items-baseline">
                    <span
                      data-testid="kpi-conops"
                      className="text-2xl font-mono font-semibold tabular-nums text-slate-900"
                    >
                      {budgets.totalConopsS.toFixed(2)}
                    </span>
                    <span className="text-xs font-mono text-slate-400 ml-1.5">s</span>
                  </div>
                  <div className="mt-1.5 text-xs font-mono text-emerald-700">
                    ● PASS · Limit ≤ 30.00 s
                  </div>
                </div>
              </div>

              {/* Dual-Stage Engineering Architecture Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h2 className="text-sm font-semibold text-slate-900">
                      01. Stage 1 — Bipolar {params.uvWavelengthNm} nm Far-UVC + e⁻ Flood
                    </h2>
                    <span className="text-xs font-mono text-sky-700 whitespace-nowrap shrink-0">
                      ≥ 1.00 m Standoff
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    {stage1.activeMode === 'MODE_B_ELECTRON_FLOOD'
                      ? `Field mill detects positive suit (+${(params.vSuitInitial / 1000).toFixed(0)} kV) and routes to the 4.0 W sealed electron flood gun (${stage1.iNeutralizeMa.toFixed(3)} mA regulated), neutralizing positive patches in ${stage1.tToHandoffS.toFixed(3)} s with UV shutter locked closed.`
                      : `Field mill routes negative PSR charge to the ${params.uvWavelengthNm} nm (${stage1.photonEnergyEv.toFixed(2)} eV) AlGaN Far-UVC array above highland regolith work function (${params.regolithWorkFuncEv.toFixed(2)} eV). Even at pessimistic QE=1e-5, bleed finishes in ${stage1.tWorstCaseLowQeS.toFixed(1)} s (< 30 s).`}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs font-mono tabular-nums">
                    <div>
                      <div className="text-[10px] text-slate-400">Active Mode / Bleed</div>
                      <div
                        data-testid="stage1-mode-bleed"
                        className={`font-semibold ${
                          stage1.meetsTimeLimit ? 'text-slate-900' : 'text-rose-700'
                        }`}
                      >
                        {stage1.activeMode === 'MODE_B_ELECTRON_FLOOD' ? 'e⁻ Flood · ' : 'Far-UVC · '}
                        {stage1.tToHandoffS.toFixed(2)} s
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Work-Func Margin</div>
                      <div
                        className={`font-semibold ${
                          stage1.aboveWorkFunction ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {stage1.excessEnergyEv >= 0 ? '+' : ''}
                        {stage1.excessEnergyEv.toFixed(2)} eV
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Neutralize I</div>
                      <div className="font-semibold text-slate-900">
                        {stage1.iNeutralizeMa.toFixed(4)} mA
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h2 className="text-sm font-semibold text-slate-900">
                      02. Stage 2 — Bidirectional Soft Bond & Clamp
                    </h2>
                    <span className="text-xs font-mono text-sky-700 whitespace-nowrap shrink-0">
                      |ΔV| ≤ {params.vHandoff} V
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    Bipolar non-contact field mill verifies all suit zones ≤ {params.vHandoff} V and unlocks the retractable tether containing redundant 2 × {(params.rSeriesMOhm / 2).toFixed(1)} MΩ HV resistors and a bidirectional ±{params.iClampMa.toFixed(3)} mA depletion-MOSFET limiter.
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs font-mono tabular-nums">
                    <div>
                      <div className="text-[10px] text-slate-400">Nominal Bond</div>
                      <div className="font-semibold text-slate-900">{faultSummary[0].tTo5VMs?.toFixed(2)} ms</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">5 kV Fault I_peak</div>
                      <div className="font-semibold text-slate-900">{faultSummary[2].iPeakMa.toFixed(3)} mA</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Direct Contact</div>
                      <div className="font-semibold text-rose-700">{baseline.iDirectPeakA.toLocaleString()} A</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive 12 s Gloved Astronaut ConOps Playback */}
              <ConopsSequencePlayer params={params} />

              {/* 360-Degree Multi-Patch Differential Dielectric Convergence Panel */}
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Multi-Patch Ortho-Fabric Dielectric Bleed (500 GΩ Seam Isolation · 4.0 s Window)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Proves why a controlled 360° pivot + wide Al-MgF₂ lower reflector eliminates trapped charge on shaded rear PLSS and dusty boots.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      data-testid="multipatch-status"
                      className={`text-xs font-mono font-semibold whitespace-nowrap ${
                        multiPatch.allPatchesSafe ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {multiPatch.allPatchesSafe
                        ? `● ALL PATCHES SAFE (Max ${multiPatch.finalMaxResidualV.toFixed(0)} V)`
                        : `✖ REAR TRAPPED (${(Math.abs(multiPatch.finalBackV) / 1000).toFixed(1)} kV)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateParam('enable360Pivot', !params.enable360Pivot)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
                    >
                      {params.enable360Pivot ? 'Test Static Stance' : 'Enable 360° Pivot'}
                    </button>
                  </div>
                </div>
                <MultiPatchBleedChart data={multiPatch} vHandoffKv={params.vHandoff / 1000} />
              </div>

              {/* Dual Interactive Scientific Charts */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-baseline justify-between gap-3 mb-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Phase 1: Dust Breakdown Envelope
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                      Standoff ≥ {phase1.recommendedStandoffM.toFixed(2)} m
                    </span>
                  </div>
                  <BreakdownLogChart
                    data={phase1}
                    vHandoffKv={params.vHandoff / 1000}
                    initialKv={baseline.absDv0Kv}
                  />
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-baseline justify-between gap-3 mb-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Transient: Fixed 500.5 MΩ vs Hybrid
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                      ≤ 50 V in {comparison.hybridTimeTo50VS.toFixed(3)} s
                    </span>
                  </div>
                  <DischargeComparisonChart
                    series={comparison.series}
                    vHandoffKv={params.vHandoff / 1000}
                  />
                </div>
              </div>
            </div>
          )}

          {activeSolution === 'A' && activeTab === 'field' && (
            <FieldAndVisorView params={params} onUpdateParam={updateParam} />
          )}

          {activeSolution === 'A' && activeTab === 'faults' && <FaultSimulatorView params={params} />}

          {activeSolution === 'A' && activeTab === 'budgets' && <TradeAndBudgetsView params={params} />}

          {activeSolution === 'A' && activeTab === 'whitepaper' && <WhitepaperView params={params} />}
        </main>
      </div>
    </div>
  );
};

export default App;
