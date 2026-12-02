import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeElectrostaticFieldMap,
  evaluateVisorUvSafety,
  type SystemParams,
} from '../physics/lunarEsdEngine';

interface FieldAndVisorViewProps {
  params: SystemParams;
  onUpdateParam: <K extends keyof SystemParams>(key: K, value: SystemParams[K]) => void;
}

/**
 * Plasma-inspired perceptually ordered scientific color ramp (obsidian -> deep indigo -> cyan -> amber -> bright white)
 */
function sampleFieldColor(norm: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, norm));
  const stops: Array<[number, [number, number, number]]> = [
    [0.0, [9, 13, 24]],
    [0.25, [18, 43, 86]],
    [0.52, [8, 130, 178]],
    [0.78, [234, 152, 22]],
    [1.0, [252, 243, 188]],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t <= t1) {
      const f = (t - t0) / (t1 - t0);
      return [
        Math.round(c0[0] + f * (c1[0] - c0[0])),
        Math.round(c0[1] + f * (c1[1] - c0[1])),
        Math.round(c0[2] + f * (c1[2] - c0[2])),
      ];
    }
  }
  return [252, 243, 188];
}

export const FieldAndVisorView: React.FC<FieldAndVisorViewProps> = ({ params, onUpdateParam }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stageMode, setStageMode] = useState<'pre' | 'post'>('pre');
  const [showVectors, setShowVectors] = useState(true);
  const [showUvCone, setShowUvCone] = useState(true);
  const [showArcContour, setShowArcContour] = useState(true);
  const [probe, setProbe] = useState<{
    x: number;
    z: number;
    eMv: number;
    vKv: number;
  } | null>(null);

  const polaritySign = params.vSuitInitial - params.vLander >= 0 ? 1 : -1;
  const activeSuitV = stageMode === 'pre' ? params.vSuitInitial : polaritySign * params.vHandoff;

  const field = useMemo(
    () =>
      computeElectrostaticFieldMap(
        activeSuitV,
        params.vLander,
        params.standoffM,
        params.cSuitPf,
        params.debyeLengthM,
        76,
        56,
      ),
    [activeSuitV, params.vLander, params.standoffM, params.cSuitPf, params.debyeLengthM],
  );

  const visor = useMemo(() => evaluateVisorUvSafety(params, 2.0), [params]);

  // Render scientific 2D cross-section field map & UV optical cone
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const pad = { top: 24, right: 26, bottom: 44, left: 52 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const toPxX = (xM: number) => pad.left + ((xM - field.xMin) / (field.xMax - field.xMin)) * plotW;
    const toPxZ = (zM: number) =>
      pad.top + (1 - (zM - field.zMin) / (field.zMax - field.zMin)) * plotH;

    // Clear obsidian instrument background
    ctx.fillStyle = '#070B14';
    ctx.fillRect(0, 0, W, H);

    // Draw interpolated heatmap cells
    const cellW = plotW / field.nx;
    const cellH = plotH / field.nz;
    // Log scale from 1e-4 MV/m to 2.0 MV/m so both pre-UV and post-UV scales remain physically meaningful
    const logMin = Math.log10(0.0005);
    const logMax = Math.log10(2.5);

    for (let iz = 0; iz < field.nz; iz++) {
      for (let ix = 0; ix < field.nx; ix++) {
        const idx = iz * field.nx + ix;
        const val = Math.max(0.0005, field.eMagMvPerM[idx]);
        const norm = (Math.log10(val) - logMin) / (logMax - logMin);
        const [r, g, b] = sampleFieldColor(norm);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        const px = pad.left + ix * cellW;
        const py = pad.top + (field.nz - 1 - iz) * cellH;
        ctx.fillRect(px, py, Math.ceil(cellW) + 0.5, Math.ceil(cellH) + 0.5);
      }
    }

    // Highlight 0.5 MV/m dust-enhanced breakdown risk contour cells
    if (showArcContour) {
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 1.4;
      for (let iz = 1; iz < field.nz - 1; iz++) {
        for (let ix = 1; ix < field.nx - 1; ix++) {
          const idx = iz * field.nx + ix;
          const above = field.eMagMvPerM[idx] >= 0.5;
          if (!above) continue;
          const border =
            field.eMagMvPerM[idx - 1] < 0.5 ||
            field.eMagMvPerM[idx + 1] < 0.5 ||
            field.eMagMvPerM[idx - field.nx] < 0.5 ||
            field.eMagMvPerM[idx + field.nx] < 0.5;
          if (border) {
            const cx = pad.left + (ix + 0.5) * cellW;
            const cy = pad.top + (field.nz - 1 - iz + 0.5) * cellH;
            ctx.fillStyle = '#F87171';
            ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
          }
        }
      }
    }

    // Draw E-field unit direction arrows
    if (showVectors) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
      ctx.lineWidth = 1;
      for (let iz = 3; iz < field.nz; iz += 5) {
        for (let ix = 3; ix < field.nx; ix += 5) {
          const idx = iz * field.nx + ix;
          const ex = field.exNorm[idx];
          const ez = field.ezNorm[idx];
          if (Math.hypot(ex, ez) < 0.1) continue;
          const cx = pad.left + (ix + 0.5) * cellW;
          const cy = pad.top + (field.nz - 1 - iz + 0.5) * cellH;
          const len = 11;
          ctx.beginPath();
          ctx.moveTo(cx - ex * len * 0.5, cy + ez * len * 0.5);
          ctx.lineTo(cx + ex * len * 0.5, cy - ez * len * 0.5);
          ctx.stroke();
          // Tiny arrowhead dot
          ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
          ctx.fillRect(cx + ex * len * 0.5 - 1, cy - ez * len * 0.5 - 1, 2, 2);
        }
      }
    }

    // Lunar regolith ground plane (z = 0)
    const groundY = toPxZ(0);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(pad.left, groundY, plotW, 6);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, groundY);
    ctx.lineTo(pad.left + plotW, groundY);
    ctx.stroke();

    // Sunlit Lander Airlock Strut (+100 V) at x = 0..0.14 m
    const landerX0 = toPxX(0);
    const landerW = toPxX(0.14) - landerX0;
    const landerTop = toPxZ(2.05);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.fillRect(landerX0, landerTop, landerW, groundY - landerTop);
    ctx.strokeRect(landerX0, landerTop, landerW, groundY - landerTop);

    // Deep-UV 260 nm Emitter Housing on lander at z = 1.28 m
    const emitX = toPxX(0.14);
    const emitZ = toPxZ(visor.emitterHeightM);
    ctx.fillStyle = visor.uvShutterOpen ? '#06B6D4' : '#EF4444';
    ctx.fillRect(emitX - 6, emitZ - 8, 10, 16);

    // 260 nm Deep-UV Optical Cone Overlay
    if (showUvCone) {
      const suitX = toPxX(params.standoffM);
      const upperZ = toPxZ(Math.max(0, Math.min(field.zMax, visor.beamUpperEdgeAtSuitM)));
      const lowerZ = toPxZ(Math.max(0, Math.min(field.zMax, visor.beamLowerEdgeAtSuitM)));
      const centerZ = toPxZ(Math.max(0, Math.min(field.zMax, visor.beamCenterAtSuitM)));

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(emitX + 4, emitZ);
      ctx.lineTo(suitX, upperZ);
      ctx.lineTo(suitX, lowerZ);
      ctx.closePath();

      if (visor.uvShutterOpen) {
        const grad = ctx.createLinearGradient(emitX, emitZ, suitX, centerZ);
        grad.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 0.90 m LiDAR Standoff Safety Plane
    const lidarX = toPxX(0.90);
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lidarX, pad.top);
    ctx.lineTo(lidarX, groundY);
    ctx.stroke();
    ctx.fillStyle = '#FBBF24';
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillText('0.90 m LiDAR', lidarX + 4, pad.top + 14);
    ctx.restore();

    // Draw EVA Astronaut Silhouette at x = params.standoffM
    const sx = toPxX(params.standoffM);
    const helmetY = toPxZ(1.68);
    const visorBottomY = toPxZ(visor.visorBottomM);
    const torsoTopY = toPxZ(1.48);
    const torsoBotY = toPxZ(0.86);
    const bootY = toPxZ(0.02);

    ctx.save();
    // PLSS Backpack
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.fillRect(sx + 10, torsoTopY + 2, 16, torsoBotY - torsoTopY - 4);
    ctx.strokeRect(sx + 10, torsoTopY + 2, 16, torsoBotY - torsoTopY - 4);

    // Torso
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(sx - 14, torsoTopY, 28, torsoBotY - torsoTopY, 6);
    ctx.fill();
    ctx.stroke();

    // Legs & Boots
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(sx - 11, torsoBotY, 9, bootY - torsoBotY);
    ctx.strokeRect(sx - 11, torsoBotY, 9, bootY - torsoBotY);
    ctx.fillRect(sx + 2, torsoBotY, 9, bootY - torsoBotY);
    ctx.strokeRect(sx + 2, torsoBotY, 9, bootY - torsoBotY);

    // Helmet & Gold/Polycarbonate Visor (facing lander on -x side)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx, helmetY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Visor Shield Arc facing lander
    ctx.fillStyle = visor.interlockState === 'TRIP_VISOR_CONE' ? '#EF4444' : '#F59E0B';
    ctx.beginPath();
    ctx.arc(sx - 4, helmetY, 10, Math.PI * 0.65, Math.PI * 1.35);
    ctx.closePath();
    ctx.fill();

    // Visor lower rim horizontal safety reference tick
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx - 24, visorBottomY);
    ctx.lineTo(sx - 8, visorBottomY);
    ctx.stroke();
    ctx.restore();

    // Axes & Ticks
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (const xm of [0, 0.5, 1.0, 1.5, 2.0, 2.5]) {
      const px = toPxX(xm);
      ctx.fillText(`${xm.toFixed(1)} m`, px, H - pad.bottom + 16);
    }
    ctx.textAlign = 'right';
    for (const zm of [0, 0.5, 1.0, 1.5, 2.0]) {
      const py = toPxZ(zm);
      ctx.fillText(`${zm.toFixed(1)} m`, pad.left - 8, py + 3);
    }

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '11px "Public Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Horizontal Standoff from Sunlit Lander Airlock Strut (m)', pad.left + plotW / 2, H - 8);
  }, [field, params.standoffM, showVectors, showUvCone, showArcContour, visor]);

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas.height;

    const pad = { top: 24, right: 26, bottom: 44, left: 52 };
    const plotW = canvas.width - pad.left - pad.right;
    const plotH = canvas.height - pad.top - pad.bottom;

    if (px < pad.left || px > canvas.width - pad.right || py < pad.top || py > canvas.height - pad.bottom) {
      setProbe(null);
      return;
    }

    const fx = (px - pad.left) / plotW;
    const fz = 1 - (py - pad.top) / plotH;
    const ix = Math.min(field.nx - 1, Math.max(0, Math.floor(fx * field.nx)));
    const iz = Math.min(field.nz - 1, Math.max(0, Math.floor(fz * field.nz)));
    const idx = iz * field.nx + ix;
    setProbe({
      x: field.xMin + fx * (field.xMax - field.xMin),
      z: field.zMin + fz * (field.zMax - field.zMin),
      eMv: field.eMagMvPerM[idx],
      vKv: field.potentialKv[idx],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            3D Electrostatic Field Mapping & Visor UV Safety Interlock
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Multi-sphere method-of-images & Debye plasma sheath solver (x–z plane at y = 0) coupled with 260 nm Deep-UV torso beam geometry.
          </p>
        </div>

        {/* Stage Toggle Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
          <button
            type="button"
            onClick={() => setStageMode('pre')}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
              stageMode === 'pre'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pre-Stage-1 ({params.vSuitInitial >= 0 ? '+' : ''}
            {(params.vSuitInitial / 1000).toFixed(0)} kV)
          </button>
          <button
            type="button"
            onClick={() => setStageMode('post')}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
              stageMode === 'post'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Post-Stage-1 ({polaritySign >= 0 ? '+' : '−'}
            {params.vHandoff} V)
          </button>
        </div>
      </div>

      {/* Main Split: Field Canvas (Left) + Visor Interlock & Quick Controls (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Obsidian Field Canvas */}
        <div className="xl:col-span-8 bg-[#070B14] border border-slate-800 rounded-lg overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-800 text-xs">
            <div className="flex items-center gap-4 text-slate-300">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showVectors}
                  onChange={(e) => setShowVectors(e.target.checked)}
                  className="rounded border-slate-600"
                />
                <span>Field Vectors</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showUvCone}
                  onChange={(e) => setShowUvCone(e.target.checked)}
                  className="rounded border-slate-600"
                />
                <span>260 nm UV Cone</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showArcContour}
                  onChange={(e) => setShowArcContour(e.target.checked)}
                  className="rounded border-slate-600"
                />
                <span>0.5 MV/m Arc Contour</span>
              </label>
            </div>
            <div className="font-mono tabular-nums text-[11px] text-sky-300">
              {probe
                ? `x=${probe.x.toFixed(2)}m · z=${probe.z.toFixed(2)}m · |E|=${probe.eMv.toFixed(4)} MV/m · V=${probe.vKv.toFixed(2)} kV`
                : 'Move pointer across field map to probe |E(x,z)|'}
            </div>
          </div>

          <canvas
            ref={canvasRef}
            data-testid="field-map-canvas"
            width={740}
            height={440}
            onMouseMove={handleCanvasMove}
            onMouseLeave={() => setProbe(null)}
            className="w-full h-auto block cursor-crosshair"
          />

          {/* Discrete Color Ramp Legend */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 border-t border-slate-800 text-[11px] font-mono text-slate-300">
            <div className="flex items-center gap-2">
              <span>|E| Scale:</span>
              <span className="text-slate-400">0.0005</span>
              <div
                className="w-36 h-2.5 rounded-xs"
                style={{
                  background:
                    'linear-gradient(90deg, rgb(9,13,24) 0%, rgb(18,43,86) 25%, rgb(8,130,178) 52%, rgb(234,152,22) 78%, rgb(252,243,188) 100%)',
                }}
              />
              <span className="text-amber-200">2.5+ MV/m</span>
            </div>
            <div>
              <span>Debye λ_D = {params.debyeLengthM.toFixed(1)} m</span>
              <span className="mx-2 text-slate-600">·</span>
              <span>Regolith ε_r = 3.0</span>
            </div>
          </div>
        </div>

        {/* Right Diagnostics & Visor Safety Interlock Panel */}
        <div className="xl:col-span-4 space-y-4">
          {/* Interlock State Panel */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">Visor UV Safety Interlock</div>
              <div
                data-testid="visor-interlock-status"
                className={`text-xs font-mono font-semibold whitespace-nowrap ${
                  visor.uvShutterOpen || visor.interlockState === 'MODE_B_EFLOOD_UV_OFF'
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }`}
              >
                {visor.uvShutterOpen || visor.interlockState === 'MODE_B_EFLOOD_UV_OFF' ? '● ' : '✖ '}
                {visor.interlockLabel}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <div className="text-[11px] text-slate-500">Peak Gap Field |E|</div>
                <div className="text-lg font-mono font-semibold tabular-nums text-slate-900">
                  {field.peakGapFieldMvPerM.toFixed(4)}
                  <span className="text-xs font-normal text-slate-500 ml-1">MV/m</span>
                </div>
                <div
                  className={`text-[11px] font-mono ${
                    field.arcRiskActive ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {field.arcRiskActive ? '✖ Dust Arc Risk' : '● Safe (< 0.5 MV/m)'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Visor Rim Clearance</div>
                <div className="text-lg font-mono font-semibold tabular-nums text-slate-900">
                  {visor.visorClearanceM >= 0 ? '+' : ''}
                  {visor.visorClearanceM.toFixed(2)}
                  <span className="text-xs font-normal text-slate-500 ml-1">m</span>
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  Upper edge z = {visor.beamUpperEdgeAtSuitM.toFixed(2)} m
                </div>
              </div>
            </div>

            {/* Interactive Geometry Controls right beside Canvas */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="field-standoff-slider" className="font-medium text-slate-700">
                    Astronaut Standoff Distance
                  </label>
                  <span className="font-mono tabular-nums text-slate-900">
                    {params.standoffM.toFixed(2)} m
                  </span>
                </div>
                <input
                  id="field-standoff-slider"
                  type="range"
                  min={0.5}
                  max={2.2}
                  step={0.05}
                  value={params.standoffM}
                  onChange={(e) => onUpdateParam('standoffM', parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>0.50 m (Trip)</span>
                  <span>1.00 m Spec</span>
                  <span>2.20 m</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="field-pitch-slider" className="font-medium text-slate-700">
                    260 nm UV Beam Pitch Angle
                  </label>
                  <span className="font-mono tabular-nums text-slate-900">
                    {params.uvPitchDeg > 0 ? `+${params.uvPitchDeg.toFixed(0)}°` : `${params.uvPitchDeg.toFixed(0)}°`}
                  </span>
                </div>
                <input
                  id="field-pitch-slider"
                  type="range"
                  min={-25}
                  max={10}
                  step={1}
                  value={params.uvPitchDeg}
                  onChange={(e) => onUpdateParam('uvPitchDeg', parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>−25° (Lower)</span>
                  <span>−15° Nominal</span>
                  <span>+10° (Visor Hit)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Dosimetry & Optical Attenuation Table */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="text-xs font-semibold text-slate-800 mb-3">
              {params.uvWavelengthNm} nm Actinic UV-C Dosimetry (4.0 s Pivot Window)
            </h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                <dt className="text-slate-600">Torso Target Irradiance</dt>
                <dd className="font-mono tabular-nums text-slate-900 whitespace-nowrap shrink-0">
                  {visor.torsoIrradianceMwCm2.toFixed(3)} mW/cm²
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                <dt className="text-slate-600">Stray Visor Irradiance</dt>
                <dd className="font-mono tabular-nums text-slate-900 whitespace-nowrap shrink-0">
                  {visor.visorIncidentIrradianceMwCm2.toFixed(4)} mW/cm²
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                <dt className="text-slate-600">Retinal Dose (PC OD 3.8+)</dt>
                <dd className="font-mono tabular-nums text-emerald-700 font-medium whitespace-nowrap shrink-0">
                  {visor.retinalDoseBehindVisorMjCm2.toExponential(2)} mJ/cm²
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1 border-b border-slate-100">
                <dt className="text-slate-600">ACGIH {params.uvWavelengthNm} nm 8-hr TLV</dt>
                <dd className="font-mono tabular-nums text-slate-700 whitespace-nowrap shrink-0">
                  {visor.acgihTlvMjCm2.toFixed(2)} mJ/cm²
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1">
                <dt className="text-slate-600">4-EVA Polycarbonate Dose</dt>
                <dd className="font-mono tabular-nums text-slate-900 whitespace-nowrap shrink-0">
                  {visor.fourEvaPolycarbonateDoseMjCm2.toFixed(3)} mJ/cm²
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
};
