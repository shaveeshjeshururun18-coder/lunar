import React, { useMemo, useState } from 'react';
import {
  getDefaultFaultScenarios,
  simulateStage2Fault,
  type Stage2ScenarioConfig,
  type SystemParams,
} from '../physics/lunarEsdEngine';
import { FaultOdeCharts } from './ScientificCharts';
import { MonteCarloPanel } from './MonteCarloPanel';

interface FaultSimulatorViewProps {
  params: SystemParams;
}

export const FaultSimulatorView: React.FC<FaultSimulatorViewProps> = ({ params }) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [customDvKv, setCustomDvKv] = useState<number>(8.0);
  const [customRMOhm, setCustomRMOhm] = useState<number>(2.5);
  const [customCPf, setCustomCPf] = useState<number>(400);
  const [customClampMa, setCustomClampMa] = useState<number>(0.18);

  const allResults = useMemo(() => {
    const defaults = getDefaultFaultScenarios(params);
    const customConfig: Stage2ScenarioConfig = {
      id: 'custom',
      label: `E: Custom Fault (${customDvKv.toFixed(1)} kV, ${customRMOhm.toFixed(1)} MΩ, ${customCPf} pF)`,
      shortLabel: 'E: Custom Fault',
      dv0: -customDvKv * 1000,
      cSuitPf: customCPf,
      rSeriesMOhm: customRMOhm,
      iClampMa: customClampMa,
      description: 'User-injected multi-fault stress case (simultaneous latch voltage, dust short & capacitance shift).',
    };

    const configs = selectedFilter === 'custom' ? [...defaults, customConfig] : defaults;
    return configs.map((cfg) => simulateStage2Fault(cfg, 0.02, 2000, 160));
  }, [params, selectedFilter, customDvKv, customRMOhm, customCPf, customClampMa]);

  const activeIds = useMemo(() => {
    if (selectedFilter === 'all') return ['nominal', 'dust_short', 'premature_latch', 'triple_cap'];
    return [selectedFilter];
  }, [selectedFilter]);

  const activeScenario = allResults.find((r) => r.config.id === selectedFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Stage-2 Soft-Bond Circuit & Fault ODE Simulator
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Two-fault-tolerant interface combining redundant 2 × 2.5 MΩ HV series resistors with an active bidirectional 0.180 mA depletion-MOSFET current limiter.
          </p>
        </div>

        {/* Scenario Filter Controls */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
          {[
            { id: 'all', label: 'All 4 Cases' },
            { id: 'nominal', label: 'A: Nominal' },
            { id: 'dust_short', label: 'B: Dust Short' },
            { id: 'premature_latch', label: 'C: 5 kV Latch' },
            { id: 'triple_cap', label: 'D: 3× Cap' },
            { id: 'custom', label: 'E: Custom Fault' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedFilter(tab.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                selectedFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Fault Injection Controls (only visible when E: Custom Fault selected) */}
      {selectedFilter === 'custom' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-semibold text-slate-800 mb-3">
            Custom Multi-Fault Stress Injection Parameters
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="custom-dv" className="text-slate-600">Latch |ΔV₀|</label>
                <span className="font-mono tabular-nums font-medium">{customDvKv.toFixed(1)} kV</span>
              </div>
              <input
                id="custom-dv"
                type="range"
                min={0.1}
                max={15.0}
                step={0.1}
                value={customDvKv}
                onChange={(e) => setCustomDvKv(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="custom-r" className="text-slate-600">Series Resistance</label>
                <span className="font-mono tabular-nums font-medium">{customRMOhm.toFixed(1)} MΩ</span>
              </div>
              <input
                id="custom-r"
                type="range"
                min={0.5}
                max={10.0}
                step={0.5}
                value={customRMOhm}
                onChange={(e) => setCustomRMOhm(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="custom-c" className="text-slate-600">Suit Capacitance</label>
                <span className="font-mono tabular-nums font-medium">{customCPf} pF</span>
              </div>
              <input
                id="custom-c"
                type="range"
                min={100}
                max={1000}
                step={25}
                value={customCPf}
                onChange={(e) => setCustomCPf(parseInt(e.target.value, 10))}
                className="w-full"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="custom-clamp" className="text-slate-600">MOSFET Clamp</label>
                <span className="font-mono tabular-nums font-medium">{customClampMa.toFixed(3)} mA</span>
              </div>
              <input
                id="custom-clamp"
                type="range"
                min={0.05}
                max={1.2}
                step={0.01}
                value={customClampMa}
                onChange={(e) => setCustomClampMa(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* Dual Waveform Plots */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <FaultOdeCharts results={allResults} activeIds={activeIds} />
        {activeScenario && (
          <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">{activeScenario.config.label}:</span>{' '}
            {activeScenario.config.description}
          </p>
        )}
      </div>

      {/* Verification Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Stage-2 ODE Fault Verification Table (dt = 10 μs)
          </h3>
          <span className="text-xs font-mono text-slate-500">
            Target I_peak ≤ 0.200 mA · Hard Limit 1.000 mA · Equilibrium &lt; 15 ms
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2.5 px-4">Fault Scenario</th>
                <th className="py-2.5 px-4 text-right">I_peak (mA)</th>
                <th className="py-2.5 px-4 text-right">t to &lt; 5 V (ms)</th>
                <th className="py-2.5 px-4 text-right">Dissipated E (mJ)</th>
                <th className="py-2.5 px-4 text-right">Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allResults.map((res) => (
                <tr
                  key={res.config.id}
                  className={
                    activeIds.includes(res.config.id) ? 'bg-white' : 'bg-slate-50/50 text-slate-400'
                  }
                >
                  <td className="py-2.5 px-4 font-medium text-slate-900">{res.config.label}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {res.iPeakMa.toFixed(3)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {res.tTo5VMs !== null ? res.tTo5VMs.toFixed(2) : '> 20.00'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {res.energyDissipatedMj.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold">
                    {res.status === 'PASS' ? (
                      <span className="text-emerald-700">● PASS</span>
                    ) : res.status === 'WARN' ? (
                      <span className="text-amber-700">▲ CAUTION</span>
                    ) : (
                      <span className="text-rose-700">✖ EXCEEDED</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phase 6: 1,000-EVA Monte Carlo Stochastic Verification */}
      <MonteCarloPanel params={params} />
    </div>
  );
};
