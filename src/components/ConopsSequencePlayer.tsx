import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  getConopsTelemetryAtTime,
  type SystemParams,
} from '../physics/lunarEsdEngine';

interface ConopsSequencePlayerProps {
  params: SystemParams;
}

const PHASE_STEPS = [
  { label: '1. Approach', timeS: 0.5 },
  { label: '2. Polarity Sense', timeS: 2.4 },
  { label: '3. 360° Stage-1', timeS: 5.0 },
  { label: '4. Interlock Check', timeS: 7.5 },
  { label: '5. Soft Bond', timeS: 11.78 },
  { label: '6. Safe < 5 V', timeS: 12.0 },
];

function formatVolts(v: number): string {
  if (v >= 1000) return `${(v / 1000).toFixed(2)} kV`;
  return `${v.toFixed(1)} V`;
}

export const ConopsSequencePlayer: React.FC<ConopsSequencePlayerProps> = ({ params }) => {
  const [elapsedS, setElapsedS] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!isPlaying) return;
    let lastTs = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setElapsedS((prev) => {
        const next = prev + dt * 1.5; // 1.5x playback for snappy 8 s demo of 12 s sequence
        if (next >= 12.0) {
          setIsPlaying(false);
          return 12.0;
        }
        return next;
      });
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying]);

  const snap = useMemo(() => getConopsTelemetryAtTime(params, elapsedS), [params, elapsedS]);

  const maxPatchV = Math.max(snap.frontAbsV, snap.rearAbsV, snap.bootsAbsV);
  const chargeIntensity = Math.min(1, maxPatchV / Math.max(1000, Math.abs(params.vSuitInitial)));
  const haloColor =
    maxPatchV <= 5
      ? '#10b981'
      : maxPatchV <= params.vHandoff
        ? '#0284c7'
        : params.vSuitInitial < 0
          ? '#f59e0b'
          : '#ef4444';

  const handleTogglePlay = () => {
    if (elapsedS >= 12.0) {
      setElapsedS(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Interactive 12 s Gloved-Astronaut EVA Boarding Sequence (0.165g ConOps)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Step or play through the full non-arcing return procedure from tactile standoff lock to &lt; 5 V airlock clearance.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause ConOps' : elapsedS >= 12 ? 'Replay 12 s EVA' : 'Play 12 s EVA'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setElapsedS(0);
            }}
            aria-label="Reset ConOps playback"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Live Schematic Viewport */}
        <div className="lg:col-span-7 bg-slate-950 rounded-md border border-slate-800 p-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 mb-2">
            <span data-testid="conops-phase-label" className="text-sky-300 font-semibold">
              {snap.phaseName}
            </span>
            <span className="tabular-nums">
              T+{snap.elapsedS.toFixed(2)} s / 12.00 s · Pivot {snap.pivotAngleDeg.toFixed(0)}°
            </span>
          </div>

          <svg
            viewBox="0 0 540 190"
            className="w-full h-auto block"
            role="img"
            aria-label="Live lunar lander airlock porch and suited astronaut grounding schematic"
          >
            {/* Lunar Regolith Surface */}
            <rect x="0" y="162" width="540" height="28" fill="#1e293b" />
            <line x1="0" y1="162" x2="540" y2="162" stroke="#475569" strokeWidth="1" />
            <text x="270" y="180" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
              South Pole PSR Regolith (0.02–10 μm, −361 °F / 54.8 K, 0.165g)
            </text>

            {/* Lander Airlock Porch Structure */}
            <rect x="18" y="20" width="96" height="142" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
            <text x="66" y="42" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="monospace">
              LANDER
            </text>
            <text x="66" y="55" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
              +{params.vLander} V
            </text>

            {/* Airlock Safe Boarding Beacon */}
            <rect
              x="96"
              y="28"
              width="12"
              height="12"
              rx="2"
              fill={snap.airlockSafeBeacon ? '#10b981' : '#334155'}
              stroke={snap.airlockSafeBeacon ? '#6ee7b7' : '#64748b'}
              strokeWidth="1"
            />
            <text x="115" y="37" fill={snap.airlockSafeBeacon ? '#6ee7b7' : '#64748b'} fontSize="8.5" fontFamily="monospace">
              {snap.airlockSafeBeacon ? 'BOARDING SAFE (<5V)' : 'INTERLOCK HOLD'}
            </text>

            {/* Stage-1 Optical / Electron Head + Curved Al-MgF2 Reflector */}
            <rect x="110" y="68" width="14" height="24" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1" />
            <path d="M 112 128 Q 130 148 150 156" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
            <text x="122" y="152" fill="#94a3b8" fontSize="8" fontFamily="monospace">
              Al-MgF₂
            </text>

            {/* Active Emitter Beam Visualization */}
            {snap.activeEmitter === 'FAR_UVC_235NM' && (
              <g>
                <polygon
                  points="124,74 368,86 368,158 124,90"
                  fill="rgba(56, 189, 248, 0.22)"
                  stroke="rgba(125, 211, 252, 0.7)"
                  strokeWidth="1"
                  strokeDasharray="4,3"
                />
                <line
                  x1="142"
                  y1="146"
                  x2="375"
                  y2="152"
                  stroke="rgba(125, 211, 252, 0.65)"
                  strokeWidth="1.2"
                  strokeDasharray="3,3"
                />
                <text x="215" y="108" textAnchor="middle" fill="#e0f2fe" fontSize="9.2" fontFamily="monospace">
                  235 nm Far-UVC (5.28 eV)
                </text>
              </g>
            )}

            {snap.activeEmitter === 'ELECTRON_FLOOD_4W' && (
              <g>
                <polygon
                  points="124,78 368,72 368,152 124,88"
                  fill="rgba(16, 185, 129, 0.22)"
                  stroke="rgba(52, 211, 153, 0.75)"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />
                <text x="242" y="70" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontFamily="monospace">
                  Mode B: 4.0 W Electron Flood (0.150 mA, UV OFF)
                </text>
              </g>
            )}

            {/* 0.90 m LiDAR Cutoff Line & 1.20 m Foot-Bar */}
            <line x1="305" y1="24" x2="305" y2="162" stroke="#f59e0b" strokeWidth="1" strokeDasharray="4,4" />
            <text x="305" y="18" textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">
              0.90 m LiDAR Cutout
            </text>
            <rect x="360" y="157" width="38" height="5" fill="#38bdf8" />
            <text x="354" y="155" textAnchor="end" fill="#7dd3fc" fontSize="8" fontFamily="monospace">
              {params.standoffM.toFixed(2)} m Foot-Bar
            </text>

            {/* Stage-2 Retractable Tether (unlocked/latched) */}
            <path
              d={
                snap.activeEmitter === 'STAGE2_SOFT_BOND' || snap.activeEmitter === 'SAFE_COMPLETE'
                  ? 'M 114 106 Q 245 126 364 104'
                  : 'M 114 106 L 144 106'
              }
              fill="none"
              stroke={
                snap.activeEmitter === 'STAGE2_SOFT_BOND'
                  ? '#38bdf8'
                  : snap.activeEmitter === 'SAFE_COMPLETE'
                    ? '#10b981'
                    : '#64748b'
              }
              strokeWidth={snap.tetherUnlocked ? 2.5 : 1.5}
            />
            {(snap.activeEmitter === 'STAGE2_SOFT_BOND' || snap.activeEmitter === 'SAFE_COMPLETE') && (
              <text x="240" y="128" textAnchor="middle" fill="#e2e8f0" fontSize="8.5" fontFamily="monospace">
                Stage-2 Tether (2×2.5 MΩ + ±0.180 mA Clamp)
              </text>
            )}

            {/* Electrostatic Charge Halo Around Astronaut */}
            <ellipse
              cx="379"
              cy="104"
              rx="34"
              ry="52"
              fill={haloColor}
              fillOpacity={0.08 + chargeIntensity * 0.24}
              stroke={haloColor}
              strokeOpacity={0.35 + chargeIntensity * 0.55}
              strokeWidth="1.5"
              strokeDasharray="4,2"
            />

            {/* Astronaut Silhouette (xEMU Helmet, Visor, Torso, PLSS, Boots) */}
            {/* PLSS backpack shifts subtly left/right with 360° pivot cosine */}
            <rect
              x={379 + Math.cos((snap.pivotAngleDeg * Math.PI) / 180) * 14 - 5}
              y="76"
              width="10"
              height="40"
              rx="2"
              fill="#cbd5e1"
              stroke="#475569"
              strokeWidth="1"
            />
            {/* Torso */}
            <rect x="369" y="76" width="20" height="44" rx="4" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
            {/* Helmet & Gold Visor */}
            <circle cx="379" cy="60" r="11" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
            <ellipse
              cx={379 - Math.cos((snap.pivotAngleDeg * Math.PI) / 180) * 5}
              cy="60"
              rx="5"
              ry="6"
              fill="#f59e0b"
              fillOpacity="0.85"
            />
            {/* Legs / Boots */}
            <rect x="371" y="120" width="7" height="36" fill="#e2e8f0" stroke="#334155" strokeWidth="1" />
            <rect x="380" y="120" width="7" height="36" fill="#e2e8f0" stroke="#334155" strokeWidth="1" />

            {/* Live Voltage Callouts */}
            <text x="434" y="64" fill="#e2e8f0" fontSize="9.5" fontFamily="monospace">
              Front: {formatVolts(snap.frontAbsV)}
            </text>
            <text x="434" y="84" fill={snap.rearAbsV > params.vHandoff ? '#fca5a5' : '#6ee7b7'} fontSize="9.5" fontFamily="monospace">
              Rear:  {formatVolts(snap.rearAbsV)}
            </text>
            <text x="434" y="104" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
              Boots: {formatVolts(snap.bootsAbsV)}
            </text>
            <text x="434" y="128" fill="#7dd3fc" fontSize="9.5" fontFamily="monospace">
              I_suit: {snap.suitCurrentMa.toFixed(3)} mA
            </text>
          </svg>
        </div>

        {/* Telemetry Readout & Phase Scrubber */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
            <div className="text-[11px] font-medium text-slate-500">Active Crew & System Action</div>
            <p className="text-xs text-slate-800 mt-1 leading-relaxed">{snap.astronautAction}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-white border border-slate-200 rounded-md">
              <div className="text-[11px] text-slate-500">Max Suit Patch |ΔV|</div>
              <div
                data-testid="conops-max-v"
                className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5"
              >
                {formatVolts(maxPatchV)}
              </div>
            </div>
            <div className="p-3 bg-white border border-slate-200 rounded-md">
              <div className="text-[11px] text-slate-500">Stage-2 Tether Solenoid</div>
              <div
                className={`font-mono text-xs font-semibold mt-1.5 ${
                  snap.tetherUnlocked ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {snap.tetherUnlocked ? '● UNLOCKED (SAFE)' : '▲ LOCKED (HV HOLD)'}
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-mono text-slate-600 mb-1">
              <label htmlFor="conops-scrubber">Timeline Scrubber</label>
              <span className="tabular-nums">T+{elapsedS.toFixed(2)} s / 12.00 s</span>
            </div>
            <input
              id="conops-scrubber"
              type="range"
              min={0}
              max={12}
              step={0.05}
              value={elapsedS}
              onChange={(e) => {
                setIsPlaying(false);
                setElapsedS(parseFloat(e.target.value));
              }}
              className="w-full"
            />
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {PHASE_STEPS.map((st, idx) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setElapsedS(st.timeS);
                  }}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap truncate ${
                    snap.phaseIndex === idx
                      ? 'bg-sky-50 border-sky-300 text-sky-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
