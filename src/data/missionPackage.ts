import {
  computeBaselineMetrics,
  computeDustBreakdown,
  computeElectrostaticFieldMap,
  computePhase4Budgets,
  computeStage1UvNeutralization,
  evaluateVisorUvSafety,
  getDefaultFaultScenarios,
  simulateMultiPatchBleed,
  simulateStage2Fault,
  type MonteCarloCampaignResult,
  type SystemParams,
} from '../physics/lunarEsdEngine';

export interface BomItem {
  id: string;
  subsystem: string;
  componentSpec: string;
  vendorHeritage: string;
  trl: number;
  massKg: number;
  peakPowerW: number;
  cryoRating: string;
  dustMitigation: string;
}

/**
 * Flight-grade Bill of Materials summing exactly to 4.70 kg total mass
 * and 37.55 W worst-case peak active power (Mode A + heaters + avionics).
 */
export const FLIGHT_HARDWARE_BOM: BomItem[] = [
  {
    id: 'bom_uvc',
    subsystem: 'Stage 1A Emitter',
    componentSpec: '235 nm AlGaN Far-UVC LED Array (25 W_e / 1.20 W_opt) + AR Sapphire Window',
    vendorHeritage: 'Crystal IS / Bolb AlGaN + Space-Qualified Sapphire Optic',
    trl: 6,
    massKg: 1.40,
    peakPowerW: 25.00,
    cryoRating: '54 K – 310 K (heated mount)',
    dustMitigation: 'Motorized PTFE-lip wiper shutter closed between EVAs',
  },
  {
    id: 'bom_eflood',
    subsystem: 'Stage 1B Bipolar Emitter',
    componentSpec: 'Sealed Thermionic/LaB6 Electron Flood Gun (0.150 mA reg., Mode B only)',
    vendorHeritage: 'Kimball Physics / ISS PCU Cathode Heritage',
    trl: 7,
    massKg: 0.35,
    peakPowerW: 0.00, // Mutually exclusive with Mode A (4.00 W in Mode B)
    cryoRating: '54 K – 320 K (hermetic)',
    dustMitigation: 'Shutter-sealed aperture + electrostatic dust-repelling grid',
  },
  {
    id: 'bom_reflector',
    subsystem: '360° Lower Optics',
    componentSpec: 'Curved Al-MgF₂ Far-UVC Lower Reflector Hood (boot & PLSS wrap)',
    vendorHeritage: 'Acton Optics / HST UV Al-MgF₂ Coating Heritage',
    trl: 8,
    massKg: 0.25,
    peakPowerW: 0.00,
    cryoRating: '40 K – 350 K (passive)',
    dustMitigation: 'Downward 45° gravity-shedding bevel + non-stick fluoropolymer rim',
  },
  {
    id: 'bom_fieldmill',
    subsystem: 'Interlock & Safety Sensors',
    componentSpec: 'Bipolar Rotating-Vane Field Mill + 905 nm Solid-State ToF LiDAR + MCU',
    vendorHeritage: 'NASA KSC Field Mill + Space-Grade ToF Proximity Heritage',
    trl: 8,
    massKg: 0.65,
    peakPowerW: 4.50,
    cryoRating: '−40 °C to +70 °C inside MLI box',
    dustMitigation: 'Labyrinth-sealed rotary shaft + sapphire LiDAR window',
  },
  {
    id: 'bom_stage2',
    subsystem: 'Stage 2 Soft Bond Tether',
    componentSpec: '2 × 2.5 MΩ HV Thick-Film Resistors + ±0.180 mA Depletion-MOSFET Limiter + 50 mm D-Ring',
    vendorHeritage: 'Ohmite/Vishay 15 kV HV Thick-Film + IXYS Depletion MOSFET',
    trl: 8,
    massKg: 0.90,
    peakPowerW: 0.00,
    cryoRating: '54 K – 340 K (potted silicone-free HV)',
    dustMitigation: 'Hermetically potted HV body + wipe-clean TiN bayonet contact',
  },
  {
    id: 'bom_thermal',
    subsystem: 'Cryogenic Thermal Envelope',
    componentSpec: '15-Layer Aluminized Kapton MLI + Aerogel Standoffs + Redundant Kapton Heaters',
    vendorHeritage: 'NASA Artemis / JWST Cryo-MLI & Minco Kapton Heaters',
    trl: 9,
    massKg: 0.55,
    peakPowerW: 8.05,
    cryoRating: '40 K – 380 K continuous',
    dustMitigation: 'Sealed seam beta-cloth outer blanket sheds 0.02–10 μm dust',
  },
  {
    id: 'bom_structure',
    subsystem: 'Airlock Porch Mount & Harness',
    componentSpec: 'Al-6061-T6 Brackets, Latch Solenoid, Tactile 1.2 m Foot-Bar & 28 VDC Harness',
    vendorHeritage: 'NASA-STD-5001B Flight Structural Standard',
    trl: 9,
    massKg: 0.60,
    peakPowerW: 0.00,
    cryoRating: '40 K – 350 K',
    dustMitigation: 'Dry MoS₂ lubricated detent & dust-booted solenoid',
  },
];

export interface FmeaHazard {
  id: string;
  category: 'Electrical' | 'Dust & Thermal' | 'Optical & Human' | 'Operations';
  failureMode: string;
  cause: string;
  unmitigatedEffect: string;
  severity: 'Catastrophic' | 'Critical' | 'Marginal';
  mitigation: string;
  faultTolerance: '2-FT' | '1-FT' | 'Fail-Safe';
  residualRisk: 'LOW' | 'NEGLIGIBLE';
}

export const NASA_FMEA_HAZARDS: FmeaHazard[] = [
  {
    id: 'FMEA-01',
    category: 'Dust & Thermal',
    failureMode: 'High-Work-Function Highland Dust (Φ = 4.9–5.1 eV) Suppresses UV Bleed',
    cause: 'Anorthositic South Pole regolith exceeds 260 nm (4.77 eV) photon energy.',
    unmitigatedEffect: 'Suit remains at −100 kV; astronaut risks arc discharge on boarding.',
    severity: 'Catastrophic',
    mitigation: 'Shifted primary Stage 1 emitter to 235 nm (5.28 eV) Far-UVC; Fowler-DuBridge margin stays positive across all Apollo highland samples, completing bleed in ≤ 9.7 s even at QE = 1×10⁻⁵.',
    faultTolerance: '1-FT',
    residualRisk: 'LOW',
  },
  {
    id: 'FMEA-02',
    category: 'Electrical',
    failureMode: 'Shaded Rear PLSS / Boots Retain > 50 kV Dielectric Patch Charge',
    cause: 'Ortho-Fabric outer shell has 500 GΩ surface isolation; static stance shadows rear suit.',
    unmitigatedEffect: 'Localized secondary arc when rear PLSS approaches airlock doorframe.',
    severity: 'Catastrophic',
    mitigation: 'Mandatory 4.0 s 360° astronaut pivot + curved Al-MgF₂ lower reflector illuminates all 3 patches; field-mill monitors full revolution and keeps tether locked until max residual ≤ 500 V.',
    faultTolerance: '1-FT',
    residualRisk: 'LOW',
  },
  {
    id: 'FMEA-03',
    category: 'Electrical',
    failureMode: 'Positive-Polarity Spacesuit (+5 to +40 kV) Reverses UV Effectiveness',
    cause: 'Sunlit rim crossing or tribocharging against high-work-function lander surfaces.',
    unmitigatedEffect: 'UV photoemission would worsen positive potential instead of neutralizing it.',
    severity: 'Critical',
    mitigation: 'Bipolar field mill detects ΔV > +500 V, hard-locks UV shutter closed, and routes power to mutually exclusive 4.0 W sealed electron flood gun (0.150 mA regulated, neutralizes in < 0.1 s).',
    faultTolerance: 'Fail-Safe',
    residualRisk: 'NEGLIGIBLE',
  },
  {
    id: 'FMEA-04',
    category: 'Electrical',
    failureMode: 'Premature Stage-2 Tether Latch at 5 kV (Interlock Failure)',
    cause: 'Software fault or manual override allows mechanical contact before Stage 1 completes.',
    unmitigatedEffect: 'Current surge exceeding 1.0 mA medical/hardware threshold.',
    severity: 'Catastrophic',
    mitigation: 'Hardware-level bidirectional ±0.180 mA depletion-MOSFET current limiter + redundant 2 × 2.5 MΩ HV resistors clamp peak current strictly at 0.180 mA (< 0.20 mA target) and drain to < 5 V in 13.8 ms.',
    faultTolerance: '2-FT',
    residualRisk: 'NEGLIGIBLE',
  },
  {
    id: 'FMEA-05',
    category: 'Dust & Thermal',
    failureMode: 'Conductive Ilmenite Dust Bridges One Stage-2 HV Resistor',
    cause: '0.02–10 μm lunar regolith accumulates on tether body across 4 EVAs.',
    unmitigatedEffect: 'Effective series resistance drops 50% (5 MΩ → 2.5 MΩ), doubling passive surge.',
    severity: 'Critical',
    mitigation: 'Hermetically potted HV resistor network + series depletion-MOSFET limiter holds I_peak ≤ 0.180 mA even with 1 resistor fully shorted; wipe-clean TiN bayonet tip.',
    faultTolerance: '2-FT',
    residualRisk: 'NEGLIGIBLE',
  },
  {
    id: 'FMEA-06',
    category: 'Optical & Human',
    failureMode: 'Astronaut Steps Inside 0.90 m or Looks Directly into 235 nm UV Beam',
    cause: 'Fatigued EVA crewmember misjudges standoff at 0.165g.',
    unmitigatedEffect: 'Excessive UV-C irradiance on polycarbonate visor or dust arc gap breach.',
    severity: 'Critical',
    mitigation: 'Hardware 905 nm ToF LiDAR cuts UV driver in < 5 ms below 0.90 m; fixed −15° downward pitch keeps beam ≥ 0.24 m below visor rim; polycarbonate visor (OD 3.8+) reduces retinal dose to ~0 mJ/cm² vs 8.5 mJ/cm² ACGIH TLV.',
    faultTolerance: '2-FT',
    residualRisk: 'NEGLIGIBLE',
  },
  {
    id: 'FMEA-07',
    category: 'Dust & Thermal',
    failureMode: 'Sapphire UV Window Dust Fouling Over 4 EVAs / 10 Days',
    cause: 'Electrostatic dust levitation and boot kick-up during lander egress/ingress.',
    unmitigatedEffect: 'Optical transmission drops > 50%, extending bleed time.',
    severity: 'Marginal',
    mitigation: 'Motorized PTFE-lip dust shutter remains sealed except during active 4 s neutralization; wiper clears dust on every actuation; 10× QE margin keeps bleed < 10 s even at 50% transmission.',
    faultTolerance: '1-FT',
    residualRisk: 'LOW',
  },
  {
    id: 'FMEA-08',
    category: 'Dust & Thermal',
    failureMode: 'Cryogenic Cold Soak (−361 °F / 54.8 K) Embrittlement & MOSFET Drift',
    cause: 'Extended 10-day PSR lander parking without solar heating.',
    unmitigatedEffect: 'Electronics fail to boot or tether jacket cracks during gloved pull.',
    severity: 'Critical',
    mitigation: '15-layer MLI + aerogel standoffs limit heat loss to 5.36 W; redundant Kapton survival heaters (8.05 W with 1.5× margin) hold avionics ≥ −20 °C; braided stainless/PTFE tether stays flexible at 50 K.',
    faultTolerance: '1-FT',
    residualRisk: 'LOW',
  },
  {
    id: 'FMEA-09',
    category: 'Operations',
    failureMode: 'Oxygen-Rich Airlock Ignition Risk During Discharge',
    cause: 'High-energy spark near depressurized/repressurized airlock interface.',
    unmitigatedEffect: 'Combustion hazard in 100% O₂ suit/airlock atmosphere (NASA-STD-6001B).',
    severity: 'Catastrophic',
    mitigation: 'All high-voltage neutralization occurs outside the lander in hard lunar vacuum (≥ 1.0 m standoff) with non-arcing photoemission/electron flood; residual bonding energy at 500 V is 25 μJ (far below O₂ MIE).',
    faultTolerance: '2-FT',
    residualRisk: 'NEGLIGIBLE',
  },
  {
    id: 'FMEA-10',
    category: 'Operations',
    failureMode: 'Gloved Astronaut Fatigue / Low-Gravity Tether Ergonomics',
    cause: 'Pressurized xEMU gloves limit fine pinch grip after 6-hour South Pole EVA.',
    unmitigatedEffect: 'Extended ConOps duration (> 30 s) or dropped grounding probe.',
    severity: 'Marginal',
    mitigation: 'Zero suit modification required; Stage 1 is 100% hands-free (only a slow 4 s pivot); Stage 2 uses an oversized 50 mm anodized D-ring with self-aligning magnetic-assisted rail clip (total ConOps 12.0 s).',
    faultTolerance: '1-FT',
    residualRisk: 'LOW',
  },
];

export interface Phase2TestMilestone {
  phase: string;
  facility: string;
  objective: string;
  successCriteria: string;
  trlExit: string;
}

export const PHASE2_TVAC_TEST_PLAN: Phase2TestMilestone[] = [
  {
    phase: 'Test 1 · Highland Dust Photoemission Yield',
    facility: 'NASA GRC / MSFC Dirty Vacuum Chamber (< 10⁻⁶ Torr)',
    objective: 'Measure actual 235 nm AlGaN Far-UVC photoelectron current from Ortho-Fabric swatches coated in LMS-1 & NU-LHT-2M highland regolith simulants charged to −100 kV.',
    successCriteria: 'Confirm effective QE ≥ 1×10⁻⁵ and −100 kV → −500 V bleed in ≤ 10 s without micro-arcing.',
    trlExit: 'TRL 4 → 5',
  },
  {
    phase: 'Test 2 · Full-Mannequin 360° Dielectric Bleed',
    facility: 'High-Voltage Faraday-Caged Vacuum Chamber (2.5 m dia.)',
    objective: 'Charge 3-zone instrumented suit mockup (Front/Rear PLSS/Boots) to −100 kV and +30 kV; validate 4.0 s 360° pivot + curved Al-MgF₂ reflector and Mode B 4 W electron flood switchover.',
    successCriteria: 'All 3 non-contact Trek electrostatic probes read ≤ 500 V simultaneously before Stage-2 unlock.',
    trlExit: 'TRL 5',
  },
  {
    phase: 'Test 3 · Stage-2 Fault & Dust-Bridge Injection',
    facility: 'HV ESD Bench + Regolith Dust Box',
    objective: 'Inject 5 kV premature latch, shorted 2.5 MΩ resistor, and 600 pF capacitance spike onto potted Stage-2 limiter while monitoring with 100 MHz isolated current probe.',
    successCriteria: 'Zero overshoot above 0.200 mA (steady clamp 0.180 mA) and settling < 5 V in < 15 ms.',
    trlExit: 'TRL 5 → 6',
  },
  {
    phase: 'Test 4 · 4-EVA Cryogenic & Abrasive Dust Endurance',
    facility: 'Cryogenic Thermal-Vacuum Chamber (55 K / −361 °F)',
    objective: 'Cycle sapphire wiper shutter, field mill, and MLI survival heaters across 4 simulated dusty EVAs over 10 days at 55 K.',
    successCriteria: 'Avionics box holds ≥ −20 °C at ≤ 8.05 W heater power; sapphire UV transmission ≥ 80% after 4 dust cycles.',
    trlExit: 'TRL 6',
  },
  {
    phase: 'Test 5 · Human-in-the-Loop Pressurized Glove ConOps',
    facility: 'NASA JSC ARGOS (0.165g Offload) + xEMU Gloves',
    objective: 'Time fatigued crewmembers performing the 1.2 m tactile foot-bar stop, 360° pivot, and 50 mm D-ring tether clip.',
    successCriteria: '95th-percentile crew boarding time ≤ 18 s (limit ≤ 30 s) with zero visor UV interlock trips.',
    trlExit: 'TRL 6 (PDR Ready)',
  },
];

export function buildCompletePhase1ProposalMarkdown(
  params: SystemParams,
  mc: MonteCarloCampaignResult,
): string {
  const base = computeBaselineMetrics(params);
  const p1 = computeDustBreakdown(params);
  const s1 = computeStage1UvNeutralization(params);
  const mp = simulateMultiPatchBleed(params, 4.0);
  const faults = getDefaultFaultScenarios(params).map((sc) => simulateStage2Fault(sc));
  const budgets = computePhase4Budgets(params);
  const visor = evaluateVisorUvSafety(params);
  const preField = computeElectrostaticFieldMap(
    params.vSuitInitial,
    params.vLander,
    params.standoffM,
    params.cSuitPf,
    params.debyeLengthM,
    40,
    28,
  );
  const postField = computeElectrostaticFieldMap(
    (params.vSuitInitial >= 0 ? 1 : -1) * params.vHandoff,
    params.vLander,
    params.standoffM,
    params.cSuitPf,
    params.debyeLengthM,
    40,
    28,
  );

  const bomRows = FLIGHT_HARDWARE_BOM.map(
    (b) =>
      `| ${b.subsystem} | ${b.componentSpec} | TRL ${b.trl} | ${b.massKg.toFixed(2)} kg | ${b.peakPowerW.toFixed(2)} W |`,
  ).join('\n');

  const fmeaRows = NASA_FMEA_HAZARDS.map(
    (h) =>
      `| ${h.id} | ${h.failureMode} | ${h.severity} | ${h.faultTolerance} | ${h.mitigation} | ${h.residualRisk} |`,
  ).join('\n');

  const testRows = PHASE2_TVAC_TEST_PLAN.map(
    (t) => `| ${t.phase} | ${t.facility} | ${t.successCriteria} | ${t.trlExit} |`,
  ).join('\n');

  return `# NASA Lunar Grounding Challenge — Phase 1 Concept Design Submission
## Bipolar 360° Far-UVC + Bidirectional Soft-Bond Electrostatic Grounding System

**Target Environment:** Lunar South Pole & Permanently Shadowed Regions (PSRs) — 0.165g, ${params.psrTempF.toFixed(0)} °F (${budgets.tPsrK.toFixed(2)} K) to −31 °F, 0.02–10 μm regolith, 4 EVAs / 10 Days
**Compliance Summary:** I_peak = ${Math.max(...faults.map((f) => f.iPeakMa)).toFixed(3)} mA (Target ≤ 0.200 mA, Limit ≤ 1.000 mA) | Mass = ${budgets.totalMassKg.toFixed(2)} kg (< 20.0 kg) | Peak Power = ${budgets.totalPowerW.toFixed(2)} W (≤ 40.0 W) | ConOps = ${budgets.totalConopsS.toFixed(2)} s (≤ 30.0 s) | 1,000-Trial Monte Carlo Pass Rate = ${mc.passRatePct.toFixed(1)}%

---

## 1. Technical Description & Physics Architecture
An astronaut returning from a South Pole PSR acts as a ${params.cSuitPf.toFixed(0)} pF isolated capacitor charged to ${params.vSuitInitial >= 0 ? '+' : '−'}${Math.abs(params.vSuitInitial / 1000).toFixed(0)} kV relative to a +${params.vLander} V sunlit lander (Q = ${base.qTotalUc.toFixed(2)} μC, E = ${base.eStoredJ.toFixed(3)} J). Under lunar dust-enhanced vacuum breakdown (0.5 MV/m worst-case / Cranberg dust-clump model), direct physical approach initiates destructive vacuum arcing at ~0.20–0.50 m standoff.

Our **Lander-Mounted Two-Stage Hybrid Architecture** requires **zero spacesuit modification** and solves all three critical lunar electrostatics failure modes:
1. **Stage 1A — 235 nm (5.28 eV) Far-UVC Photoelectron Neutralizer (Negative PSR Suits):** Operates above highland anorthositic regolith work functions (4.4–5.1 eV; current Φ = ${params.regolithWorkFuncEv.toFixed(2)} eV, excess margin ${s1.excessEnergyEv >= 0 ? '+' : ''}${s1.excessEnergyEv.toFixed(2)} eV) at ≥ ${p1.recommendedStandoffM.toFixed(2)} m standoff. Delivers ${s1.iNeutralizeMa.toFixed(4)} mA (${s1.tToHandoffS.toFixed(2)} s nominal; ${s1.tWorstCaseLowQeS.toFixed(1)} s even at pessimistic QE = 1×10⁻⁵).
2. **Stage 1B — Mutually Exclusive 4.0 W Sealed Electron Flood Gun (Positive-Polarity Suits):** If sunlit rim transit or tribocharging drives the suit positive (ΔV > +500 V), the bipolar field mill hard-locks the UV shutter closed and routes power to a 0.150 mA regulated LaB6 micro-cathode flood gun, neutralizing positive patches in < 0.1 s.
3. **360° Multi-Patch Dielectric Mitigation:** Because Ortho-Fabric exhibits ~500 GΩ seam isolation, a static stance leaves the shaded rear PLSS trapped near 72.9 kV. Pairing a slow 4.0 s astronaut 360° pivot with a passive curved Al-MgF₂ lower reflector drives Front Torso (${mp.finalFrontV.toFixed(0)} V), Rear PLSS (${mp.finalBackV.toFixed(0)} V), and Dusty Boots (${mp.finalBootsV.toFixed(0)} V) uniformly ≤ ${params.vHandoff} V (dust arc gap ${p1.atHandoff.dEnvelopeMm.toFixed(3)} mm < 1 mm).
4. **Stage 2 — Bidirectional Soft Resistive Tether & Interlock:** Once the field mill confirms all zones ≤ ${params.vHandoff} V, a solenoid unlocks a 50 mm gloved-grip D-ring tether housing redundant 2 × ${(params.rSeriesMOhm / 2).toFixed(1)} MΩ HV resistors and a bidirectional ±${params.iClampMa.toFixed(3)} mA depletion-MOSFET limiter, draining the suit to < 5 V in ${faults[0].tTo5VMs?.toFixed(2)} ms nominal (and ≤ ${Math.max(...faults.map((f) => f.iPeakMa)).toFixed(3)} mA / ${Math.max(...faults.map((f) => f.tTo5VMs ?? 0)).toFixed(2)} ms under a 5 kV premature latch fault).

---

## 2. Step-by-Step Gloved Astronaut ConOps (0.165g · 12.0 s Total)
1. **T+0.0 to 2.0 s (Approach & Standoff Lock):** Astronaut steps up to the tactile 1.20 m airlock porch foot-bar. Solid-state 905 nm ToF LiDAR verifies standoff ≥ 0.90 m.
2. **T+2.0 to 3.0 s (Bipolar Polarity Sense):** Non-contact field mill measures suit polarity and magnitude, automatically routing to Mode A (235 nm Far-UVC) or Mode B (4.0 W e⁻ Flood).
3. **T+3.0 to 7.0 s (Hands-Free 360° Neutralization):** Motorized dust shutter opens; crewmember performs one slow, controlled 360° pivot while the downward-pitched (−15°) UV beam + curved lower Al-MgF₂ reflector bleed front, rear PLSS, and boots below 500 V.
4. **T+7.0 to 8.0 s (All-Patch Safe Verification):** Field mill verifies max residual ≤ 500 V across all 360°, seals the optical shutter, and unlocks the Stage-2 tether solenoid.
5. **T+8.0 to 12.0 s (Soft Tether Bond & Airlock Entry):** Gloved hand pulls the oversized 50 mm D-ring and clips to the lander handrail. Stage 2 equalizes |ΔV| < 5 V in 4.6 ms; green boarding beacon illuminates.

---

## 3. Compliance Matrix & 1,000-Trial Monte Carlo Verification
- **Monte Carlo Campaign (${mc.trials} randomized EVAs, seed ${mc.seed}, ${mc.stressMode}):**
  - **Combined Strict Pass Rate (I ≤ 0.200 mA, Max Patch ≤ 500 V, Time ≤ 30 s, Visor < TLV):** **${mc.passRatePct.toFixed(1)}%** (${mc.passedCount}/${mc.trials})
  - **Hard Safety Limit Pass Rate (I ≤ 1.000 mA):** **${mc.hardLimitPassRatePct.toFixed(1)}%**
  - **Peak Suit Current:** P50 = ${mc.peakCurrentStats.p50.toFixed(3)} mA | P95 = ${mc.peakCurrentStats.p95.toFixed(3)} mA | Max = ${mc.peakCurrentStats.max.toFixed(3)} mA
  - **Post-Stage-1 Max Residual Patch:** P50 = ${mc.residualPatchStats.p50.toFixed(0)} V | P95 = ${mc.residualPatchStats.p95.toFixed(0)} V | P99 = ${mc.residualPatchStats.p99.toFixed(0)} V
  - **Total ConOps Boarding Time:** P50 = ${mc.conopsTimeStats.p50.toFixed(2)} s | P95 = ${mc.conopsTimeStats.p95.toFixed(2)} s | Max = ${mc.conopsTimeStats.max.toFixed(2)} s
- **3D Electrostatic Field Reduction (SPIS-DUST Debye λ_D = 12 m):** ${preField.peakGapFieldMvPerM.toFixed(4)} MV/m → ${postField.peakGapFieldMvPerM.toFixed(4)} MV/m.
- **Visor Optical Safety:** Retinal dose behind polycarbonate visor (OD 3.8+) = ${visor.retinalDoseBehindVisorMjCm2.toExponential(2)} mJ/cm² vs ACGIH ${params.uvWavelengthNm} nm TLV (${visor.acgihTlvMjCm2.toFixed(2)} mJ/cm²).

### Flight Hardware Bill of Materials (Total: ${budgets.totalMassKg.toFixed(2)} kg / ${budgets.totalPowerW.toFixed(2)} W Peak)
| Subsystem | Specification | Heritage TRL | Mass | Peak Power (Mode A) |
| :--- | :--- | :--- | ---: | ---: |
${bomRows}

---

## 4. NASA FMEA Hazard Matrix & Dust / Cryogenic Mitigation
| ID | Failure Mode | Severity | Tolerance | Mitigation | Residual Risk |
| :--- | :--- | :--- | :--- | :--- | :--- |
${fmeaRows}

---

## 5. Phase 2 Refinement & Ground Vacuum-Chamber Test Plan
| Test Milestone | Facility | Quantitative Success Criteria | TRL Exit |
| :--- | :--- | :--- | :--- |
${testRows}
`;
}
