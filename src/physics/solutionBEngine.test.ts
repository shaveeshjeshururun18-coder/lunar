import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SOLUTION_B_PARAMS,
  SOLUTION_B_BOM,
  SOLUTION_B_FMEA,
  computeSolutionBBudgets,
  computeSolutionBPlasmaBleed,
  getSolutionBMatFaults,
  runSolutionBMonteCarlo,
  runSolutionBVerificationSuite,
} from './solutionBEngine';

test('Solution B: Omnidirectional plasma bridge neutralizes all 3 patches <= 500 V in 1.5 s without pivoting', () => {
  const res = computeSolutionBPlasmaBleed(DEFAULT_SOLUTION_B_PARAMS);
  assert.equal(res.polarity, 'NEGATIVE_SUIT');
  assert.equal(res.dominantCarrier, 'Cold Xe⁺ Ions');
  assert.equal(res.allPatchesSafe, true);
  assert.ok(res.finalMaxResidualV <= 500);
  assert.equal(res.visorUvDoseMjCm2, 0);
  assert.ok(res.propellantMarginFactor > 10000);
});

test('Solution B: Inherently bipolar (+30 kV positive suit) and immune to 5.5 eV highland dust work function', () => {
  const posRes = computeSolutionBPlasmaBleed({
    ...DEFAULT_SOLUTION_B_PARAMS,
    vSuitInitial: 30_000,
    regolithWorkFuncEv: 5.5,
  });
  assert.equal(posRes.polarity, 'POSITIVE_SUIT');
  assert.equal(posRes.dominantCarrier, 'Cold Plasma Electrons (e⁻)');
  assert.equal(posRes.allPatchesSafe, true);
  assert.ok(posRes.finalMaxResidualV <= 200);
});

test('Solution B: Budgets (6.85 kg, 34.20 W, 7.50 s) and Stage-2 conductive mat faults pass all NASA limits', () => {
  const b = computeSolutionBBudgets(DEFAULT_SOLUTION_B_PARAMS);
  assert.ok(Math.abs(b.totalMassKg - 6.85) < 1e-6);
  assert.ok(Math.abs(b.totalPowerW - 34.20) < 1e-6);
  assert.ok(Math.abs(b.totalConopsS - 7.50) < 1e-6);
  assert.equal(b.massPass, true);
  assert.equal(b.powerPass, true);
  assert.equal(b.conopsPass, true);

  const faults = getSolutionBMatFaults(DEFAULT_SOLUTION_B_PARAMS);
  for (const f of faults) {
    assert.equal(f.status, 'PASS');
    assert.ok(f.iPeakMa <= 0.1801);
    assert.ok(f.tTo5VMs !== null && f.tTo5VMs < 15.0);
  }
  assert.equal(SOLUTION_B_BOM.length, 6);
  assert.equal(SOLUTION_B_FMEA.length, 6);

  const suite = runSolutionBVerificationSuite(DEFAULT_SOLUTION_B_PARAMS);
  assert.equal(suite.allPass, true);
});

test('Solution B: 1,000-EVA Monte Carlo campaign achieves 100.0% strict pass rate in nominal 3-sigma PSR', () => {
  const mc = runSolutionBMonteCarlo(DEFAULT_SOLUTION_B_PARAMS, {
    trials: 1000,
    seed: 20270116,
    stressMode: 'nominal_3sigma',
  });
  assert.equal(mc.passRatePct, 100.0);
  assert.equal(mc.hardLimitPassRatePct, 100.0);
  assert.ok(mc.peakCurrentStats.max <= 0.1801);
  assert.ok(mc.conopsTimeStats.max <= 30.0);
});
