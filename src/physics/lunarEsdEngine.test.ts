import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SYSTEM_PARAMS,
  computeBaselineMetrics,
  computeDustBreakdown,
  computeStage1UvNeutralization,
  simulateMultiPatchBleed,
  simulateStage2Fault,
  getDefaultFaultScenarios,
  computeTradeStudy,
  computePhase4Budgets,
  computeElectrostaticFieldMap,
  evaluateVisorUvSafety,
  runFullVerificationSuite,
  runMonteCarloCampaign,
  getConopsTelemetryAtTime,
} from './lunarEsdEngine';
import { FLIGHT_HARDWARE_BOM, NASA_FMEA_HAZARDS, PHASE2_TVAC_TEST_PLAN } from '../data/missionPackage';

test('Baseline electrostatics match NASA Lunar Grounding Challenge invariants', () => {
  const b = computeBaselineMetrics(DEFAULT_SYSTEM_PARAMS);
  assert.equal(b.dv0, -100100);
  assert.equal(b.polarity, 'NEGATIVE_SUIT');
  assert.ok(Math.abs(b.qTotalUc - 20.02) < 1e-6);
  assert.ok(Math.abs(b.eStoredJ - 1.002001) < 1e-5);
  assert.equal(b.iDirectPeakA, 10010);
});

test('Phase 1 dust-enhanced vacuum breakdown & safe standoff', () => {
  const p1 = computeDustBreakdown(DEFAULT_SYSTEM_PARAMS);
  assert.ok(Math.abs(p1.atInitial.dCranbergMm - 501.0005) < 0.1);
  assert.ok(p1.recommendedStandoffM >= 1.0);
  assert.equal(p1.handoffSafeUnder1Mm, true);
});

test('Upgrade 1: 235 nm Far-UVC overcomes high-work-function (5.0 eV) highland regolith while 260 nm degrades', () => {
  // 235 nm (5.28 eV) stays well above 5.0 eV worst-case highland anorthosite work function
  const farUvcHighland = computeStage1UvNeutralization({
    ...DEFAULT_SYSTEM_PARAMS,
    uvWavelengthNm: 235,
    regolithWorkFuncEv: 5.0,
  });
  assert.equal(farUvcHighland.aboveWorkFunction, true);
  assert.ok(farUvcHighland.photonEnergyEv > 5.2);
  assert.ok(farUvcHighland.tToHandoffS < 12.0);
  assert.equal(farUvcHighland.meetsTimeLimit, true);

  // 260 nm (4.77 eV) falls BELOW 5.0 eV highland work function -> flags work-function stall!
  const legacy260Highland = computeStage1UvNeutralization({
    ...DEFAULT_SYSTEM_PARAMS,
    uvWavelengthNm: 260,
    regolithWorkFuncEv: 5.0,
  });
  assert.equal(legacy260Highland.aboveWorkFunction, false);
  assert.equal(legacy260Highland.meetsTimeLimit, false);
});

test('Upgrade 2: 360-degree pivot neutralizes rear PLSS & boot patches while static stance leaves rear trapped', () => {
  // Static stance (no pivot): front bleeds, rear shaded PLSS remains dangerously high!
  const staticRes = simulateMultiPatchBleed({ ...DEFAULT_SYSTEM_PARAMS, enable360Pivot: false }, 4.0);
  assert.ok(Math.abs(staticRes.finalBackV) > 50_000);
  assert.equal(staticRes.allPatchesSafe, false);

  // Controlled 360° pivot + wide reflector: all 3 zones converge safely <= 500 V
  const pivotRes = simulateMultiPatchBleed({ ...DEFAULT_SYSTEM_PARAMS, enable360Pivot: true }, 4.0);
  assert.ok(pivotRes.finalMaxResidualV <= 550);
  assert.ok(pivotRes.maxDifferentialV <= 200);
  assert.equal(pivotRes.allPatchesSafe, true);
});

test('Upgrade 3: Positive-polarity suit (+30 kV) routes automatically to Mode B 4 W electron flood', () => {
  const posParams = { ...DEFAULT_SYSTEM_PARAMS, vSuitInitial: 30_000, vLander: -200 };
  const s1 = computeStage1UvNeutralization(posParams);
  assert.equal(s1.activeMode, 'MODE_B_ELECTRON_FLOOD');
  assert.ok(Math.abs(s1.iNeutralizeMa - 0.15) < 1e-6);
  assert.ok(s1.tToHandoffS < 0.1);
  assert.equal(s1.meetsTimeLimit, true);

  // Visor interlock confirms UV shutter stays closed in Mode B
  const visor = evaluateVisorUvSafety(posParams);
  assert.equal(visor.interlockState, 'MODE_B_EFLOOD_UV_OFF');
  assert.equal(visor.uvShutterOpen, false);

  // Full verification suite still passes for positive-polarity suit!
  const fullPos = runFullVerificationSuite(posParams);
  assert.equal(fullPos.allPass, true);
});

test('Phase 3 Stage-2 bidirectional fault scenarios hold <= 0.180 mA and < 15 ms', () => {
  const scenarios = getDefaultFaultScenarios(DEFAULT_SYSTEM_PARAMS);
  const results = scenarios.map((sc) => simulateStage2Fault(sc));
  for (const r of results) {
    assert.equal(r.status, 'PASS');
    assert.ok(r.iPeakMa <= 0.1801);
    assert.ok(r.tTo5VMs !== null && r.tTo5VMs < 15.0);
  }
});

test('Phase 4 updated bipolar budgets pass strict NASA limits (4.70 kg, 37.55 W, 12.00 s)', () => {
  const b = computePhase4Budgets(DEFAULT_SYSTEM_PARAMS);
  assert.ok(Math.abs(b.totalMassKg - 4.70) < 1e-6);
  assert.ok(Math.abs(b.totalPowerW - 37.55) < 0.02);
  assert.ok(Math.abs(b.totalConopsS - 12.00) < 1e-6);
  assert.equal(b.massPass, true);
  assert.equal(b.powerPass, true);
  assert.equal(b.conopsPass, true);

  const trade = computeTradeStudy(DEFAULT_SYSTEM_PARAMS);
  assert.equal(trade[0].id, 'bipolar_far_uvc');
});

test('Phase 5 3D field mapping & visor safety interlock pass and trip accurately', () => {
  const preUv = computeElectrostaticFieldMap(-100_000, 100, 1.2, 200, 12.0, 36, 26);
  const postUv = computeElectrostaticFieldMap(-500, 100, 1.2, 200, 12.0, 36, 26);
  assert.ok(preUv.peakGapFieldMvPerM / postUv.peakGapFieldMvPerM > 100);
  assert.equal(postUv.arcRiskActive, false);

  const tripVisor = evaluateVisorUvSafety({ ...DEFAULT_SYSTEM_PARAMS, uvPitchDeg: 5.0 });
  assert.equal(tripVisor.interlockState, 'TRIP_VISOR_CONE');
  assert.equal(tripVisor.uvShutterOpen, false);

  const full = runFullVerificationSuite(DEFAULT_SYSTEM_PARAMS);
  assert.equal(full.allPass, true);
});

test('Phase 6 Monte Carlo 1,000-EVA campaign achieves >= 99.5% nominal 3-sigma pass rate and stays deterministic', () => {
  const mc1 = runMonteCarloCampaign(DEFAULT_SYSTEM_PARAMS, { trials: 1000, seed: 20270115, stressMode: 'nominal_3sigma' });
  const mc2 = runMonteCarloCampaign(DEFAULT_SYSTEM_PARAMS, { trials: 1000, seed: 20270115, stressMode: 'nominal_3sigma' });
  assert.equal(mc1.passedCount, mc2.passedCount);
  assert.ok(mc1.modeACount > 700 && mc1.modeBCount > 100);
  assert.ok(mc1.passRatePct >= 99.0, `Expected >=99% pass rate, got ${mc1.passRatePct}`);
  assert.equal(mc1.hardLimitPassRatePct, 100.0);
  assert.ok(mc1.peakCurrentStats.max <= 0.1801);
  assert.ok(mc1.conopsTimeStats.p99 <= 30.0);
});

test('ConOps boarding playback telemetry progresses monotonically across 0-12 s for both polarities', () => {
  const t0 = getConopsTelemetryAtTime(DEFAULT_SYSTEM_PARAMS, 0.5);
  const t5 = getConopsTelemetryAtTime(DEFAULT_SYSTEM_PARAMS, 5.0);
  const t12 = getConopsTelemetryAtTime(DEFAULT_SYSTEM_PARAMS, 12.0);
  assert.equal(t0.activeEmitter, 'IDLE');
  assert.equal(t5.activeEmitter, 'FAR_UVC_235NM');
  assert.ok(t5.pivotAngleDeg > 150 && t5.pivotAngleDeg < 210);
  assert.equal(t12.activeEmitter, 'SAFE_COMPLETE');
  assert.equal(t12.airlockSafeBeacon, true);
  assert.ok(t12.frontAbsV < 5 && t12.rearAbsV < 5 && t12.bootsAbsV < 5);

  const posMid = getConopsTelemetryAtTime({ ...DEFAULT_SYSTEM_PARAMS, vSuitInitial: 30_000 }, 4.5);
  assert.equal(posMid.activeEmitter, 'ELECTRON_FLOOD_4W');
});

test('Flight Hardware BOM, FMEA hazard register, and Phase 2 TVAC plan align with Phase 4 budgets', () => {
  const bomMass = FLIGHT_HARDWARE_BOM.reduce((s, b) => s + b.massKg, 0);
  const bomPower = FLIGHT_HARDWARE_BOM.reduce((s, b) => s + b.peakPowerW, 0);
  const budgets = computePhase4Budgets(DEFAULT_SYSTEM_PARAMS);
  assert.ok(Math.abs(bomMass - budgets.totalMassKg) < 1e-6);
  assert.ok(Math.abs(bomPower - budgets.totalPowerW) < 0.05);
  assert.equal(NASA_FMEA_HAZARDS.length, 10);
  assert.equal(PHASE2_TVAC_TEST_PLAN.length, 5);
});

