# NASA Lunar Grounding Challenge — Phase 1 Concept Design Submission
## Bipolar 360° Far-UVC (235 nm) + Bidirectional Soft-Bond Electrostatic Grounding System

**Target Environment:** Lunar South Pole & Permanently Shadowed Regions (PSRs) — `0.165g`, `-361 °F` (`54.82 K`) to `-31 °F`, `0.02–10 μm` abrasive lunar regolith, `4 EVAs` over `10 days`  
**Verified System Budgets:** `I_peak <= 0.180 mA` (target `<= 0.200 mA`, hard limit `<= 1.000 mA`) · `Total Mass = 4.70 kg` (`< 20.0 kg`) · `Peak Power = 37.55 W` (`<= 40.0 W`) · `Nominal ConOps = 12.00 s` (`<= 30.0 s`)  
**Monte Carlo Flight-Envelope Proof (`phase6_monte_carlo_fmea.py`, 1,000 EVAs):** `99.9%` strict 3σ pass rate (`100.0%` hard 1.0 mA safety pass rate; `I_max = 0.180 mA`, `P95 patch residual = 9 V`, `Max ConOps = 28.02 s <= 30.0 s`)

---

## 1. Technical Description & Physics Architecture

An astronaut emerging from a Lunar South Pole PSR behaves as an isolated `200 pF` capacitor charged to `-100 kV` relative to a `+100 V` sunlit lander (`|ΔV₀| = 100.1 kV`, `Q = 20.02 μC`, `E = 1.002 J`). Under lunar dust-enhanced vacuum breakdown (`0.5 MV/m` worst-case / Cranberg dust-clump model, `C = 2×10¹⁰ V²/m`), direct physical approach triggers destructive vacuum arcing across `~0.20–0.50 m`.

Our **Lander-Mounted Two-Stage Hybrid Architecture** requires **zero spacesuit modification**, carries **zero gas consumables**, and eliminates the three highest-risk failure modes probed by spacecraft-charging review panels:

### 1.1 Stage 1A — 235 nm (5.28 eV) Far-UVC Photoelectron Neutralizer (Negative PSR Suits)
- **Work-Function Margin:** Unlike 260 nm (`4.77 eV`) UV-C which stalls on high-work-function highland anorthosite (`Φ = 4.8–5.1 eV`), `235 nm` (`5.28 eV`) AlGaN Far-UVC maintains positive Fowler-DuBridge excess energy (`+0.18` to `+0.88 eV`) across all Apollo highland dust chemistries.
- **Performance:** At `25.0 W` electrical (`1.20 W` optical, `55%` curved-reflector interception), Stage 1A bleeds `-100.1 kV` to `<= 500 V` in `1.62 s` nominal (`<= 9.7 s` even under pessimistic `QE = 1×10⁻⁵` dust fouling) at `>= 1.0 m` standoff.

### 1.2 Stage 1B — Mutually Exclusive 4.0 W Sealed Electron Flood Gun (Positive-Polarity Suits)
- **Bipolar Coverage:** If sunlit rim crossings or tribocharging drive the suit positive (`ΔV > +500 V`), the lander-mounted rotating-vane field mill locks the UV dust shutter closed and routes power to a `4.0 W` sealed thermionic/LaB₆ micro-cathode electron flood gun (`0.150 mA` regulated), neutralizing `+30 kV` positive suits in `< 0.1 s` while maintaining peak power `<= 37.55 W` (mutually exclusive modes).

### 1.3 360° Multi-Patch Dielectric Mitigation (Ortho-Fabric 500 GΩ Seam Isolation)
- **Shaded Rear PLSS & Boot Solution:** Coupled 3-node ODE modeling (`90 pF` Front Torso, `70 pF` Rear PLSS, `40 pF` Dusty Boots with `500 GΩ` Ortho-Fabric seam resistance) shows a static front-only stance traps the shaded rear PLSS at `72.9 kV`. Pairing a slow `4.0 s` controlled 360° astronaut pivot with a passive curved `Al-MgF₂` lower reflector (`0.25 kg`) brings all three dielectric zones uniformly `<= 355 V` (`<= 500 V` handoff limit, dust arc gap `<= 1.0 mm`).

### 1.4 Stage 2 — Bidirectional Soft Resistive Tether & Two-Fault-Tolerant Limiter
- **Hardware Safety Interlock:** Only when the bipolar field mill verifies all 360° suit zones `<= 500 V` does a solenoid unlock the retractable lander tether.
- **Current Clamping:** Two potted `2.5 MΩ` HV thick-film resistors (`5.0 MΩ` total) in series with a bidirectional `±0.180 mA` depletion-MOSFET limiter drain residual potential to `< 5 V` in `4.58 ms` nominal—and strictly clamp peak current to `0.180 mA` (`< 15 ms`) even during a `5 kV` premature latch fault, a dust-shorted `2.5 MΩ` resistor, or a `3×` (`600 pF`) capacitance spike.

---

## 2. Step-by-Step Gloved Astronaut ConOps (`0.165g` · `12.0 s` Nominal)

| Time Window | ConOps Phase | Crew & Automated System Action |
| :--- | :--- | :--- |
| `T+0.0 – 2.0 s` | **1. Approach & Standoff Lock** | Astronaut halts at the tactile `1.20 m` airlock porch foot-bar. Solid-state `905 nm` ToF LiDAR verifies standoff `>= 0.90 m`. |
| `T+2.0 – 3.0 s` | **2. Bipolar Polarity Sense** | Non-contact field mill measures suit polarity & voltage, automatically arming Mode A (`235 nm` Far-UVC) or Mode B (`4.0 W` e⁻ flood). |
| `T+3.0 – 7.0 s` | **3. Hands-Free 360° Neutralization** | Motorized wiper shutter opens; astronaut performs one slow 360° pivot while the downward-pitched (`-15°`) beam & curved lower `Al-MgF₂` reflector bleed front, rear PLSS, and boots `<= 500 V` (auto-extends up to `20 s` if needed). |
| `T+7.0 – 8.0 s` | **4. All-Patch Safe Interlock** | Field mill confirms max residual `<= 500 V`, closes optical wiper shutter, and energizes the Stage-2 tether unlock solenoid. |
| `T+8.0 – 12.0 s` | **5. Soft Tether Bond & Boarding** | Gloved hand grips oversized `50 mm` D-ring and clips to lander handrail; Stage 2 equalizes `|ΔV| < 5 V` in `4.58 ms`; green airlock boarding beacon illuminates. |

---

## 3. Compliance Matrix, Monte Carlo Proof & Flight Hardware BOM

### 3.1 Challenge Requirements Verification
| Requirement | NASA Limit / Target | Verified Performance | Status |
| :--- | :--- | :--- | :--- |
| Suit-to-Lander Differential | `-100 kV` to `+100 V` (and positive edge cases) | `-120 kV` to `+50 kV` bipolar verified | **PASS** |
| Peak Suit Current | `<= 1.00 mA` (Target `<= 0.20 mA`) | `0.180 mA` across all faults & 1,000 MC runs | **PASS** |
| Non-Arcing Protection | No arc contacting suit | `>= 1.0 m` Stage 1; `< 1.0 mm` gap at handoff | **PASS** |
| Total System Mass | `< 20.0 kg` | `4.70 kg` (lander-mounted; `0 kg` suit mod) | **PASS** |
| Peak Active Power | `<= 40.0 W` (incl. `-361 °F` heaters) | `37.55 W` (mutually exclusive Mode A/B) | **PASS** |
| Discharge ConOps Time | `<= 30.0 s` | `12.00 s` nominal (`28.02 s` max 3σ MC tail) | **PASS** |
| 1,000-EVA Monte Carlo (3σ) | High reliability across dispersions | `99.9%` strict pass / `100.0%` 1 mA safety | **PASS** |
| Visor UV-C Safety | `< ACGIH TLV` (`8.5 mJ/cm²` at 235 nm) | `0.00e+0 mJ/cm²` behind PC visor (OD 3.8+) | **PASS** |

### 3.2 Flight Hardware Bill of Materials (`4.70 kg` Total · `37.55 W` Peak Mode A)
| Subsystem | Hardware Specification | Heritage Class | TRL | Mass | Peak Power |
| :--- | :--- | :--- | :---: | ---: | ---: |
| Stage 1A Emitter | `235 nm` AlGaN Far-UVC Array + AR Sapphire Window + Wiper Shutter | Crystal IS / Bolb | 6 | `1.40 kg` | `25.00 W` |
| Stage 1B Bipolar Emitter | Sealed Thermionic/LaB₆ Electron Flood Gun (`0.150 mA`, Mode B only) | Kimball Physics / ISS PCU | 7 | `0.35 kg` | `0.00 W`* |
| 360° Lower Optics | Curved `Al-MgF₂` Far-UVC Lower Reflector Hood | Acton Optics / HST UV | 8 | `0.25 kg` | `0.00 W` |
| Interlock Sensors | Bipolar Rotating-Vane Field Mill + `905 nm` ToF LiDAR + MCU | NASA KSC Field Mill | 8 | `0.65 kg` | `4.50 W` |
| Stage 2 Soft Bond | `2 × 2.5 MΩ` 15 kV Resistors + `±0.180 mA` Depletion MOSFET + `50 mm` D-Ring | Ohmite/Vishay + IXYS | 8 | `0.90 kg` | `0.00 W` |
| Cryogenic Thermal | 15-Layer Aluminized Kapton MLI + Aerogel Standoffs + Kapton Heaters | JWST / Minco Heritage | 9 | `0.55 kg` | `8.05 W` |
| Structure & Harness | Al-6061-T6 Brackets, Latch Solenoid, Tactile Foot-Bar & `28 VDC` Harness | NASA-STD-5001B | 9 | `0.60 kg` | `0.00 W` |

*\*Stage 1B draws `4.00 W` strictly when Stage 1A (`25.00 W`) is locked off, yielding `16.55 W` peak in Mode B.*

---

## 4. Risk, NASA FMEA & Dust / Cryogenic Mitigation Summary

1. **Highland Dust Work Function (`FMEA-01`):** `235 nm` (`5.28 eV`) exceeds all highland anorthosite work functions (`4.4–5.1 eV`); closed-loop field mill auto-extends bleed up to `20 s` under severe dust fouling.
2. **Shaded Rear Dielectric Trapping (`FMEA-02`):** Mandatory `4.0 s` 360° pivot + curved `Al-MgF₂` lower reflector illuminates all 3 suit zones; field mill holds tether locked until full revolution reads `<= 500 V`.
3. **Positive-Polarity Reversal (`FMEA-03`):** Hardware polarity router locks UV shutter closed and activates `4.0 W` electron flood when `ΔV > +500 V`.
4. **Premature Latch / Shorted Resistor (`FMEA-04 / 05`):** Two-fault-tolerant hardware clamping (`2 × 2.5 MΩ` potted HV resistors + bidirectional `±0.180 mA` depletion MOSFET) holds `<= 0.180 mA` at `5 kV`.
5. **Visor UV-C & Proximity Safety (`FMEA-06`):** `905 nm` ToF LiDAR cuts UV driver in `< 5 ms` inside `0.90 m`; `-15°` downward beam pitch maintains `>= 0.24 m` below visor rim; polycarbonate visor provides OD `3.8+` attenuation.
6. **4-EVA Dust & `-361 °F` Cryo Survival (`FMEA-07 / 08`):** Motorized PTFE-lip wiper shutter seals sapphire optics between EVAs; 15-layer MLI + `8.05 W` redundant Kapton heaters maintain avionics `>= -20 °C` at `54.8 K`.
7. **Oxygen-Rich Airlock Safety (`FMEA-09`):** All HV neutralization occurs outside in hard lunar vacuum (`>= 1.0 m`); residual `500 V` bonding energy is `25 μJ` (far below 100% O₂ minimum ignition energy per NASA-STD-6001B).

---

## 5. Phase 2 Refinement & Ground Vacuum-Chamber Test Plan (`TRL 4 → TRL 6`)

1. **Test 1 — Highland Dust Photoemission Yield (NASA GRC/MSFC Dirty Vacuum Chamber):** Validate `235 nm` AlGaN QE (`>= 1×10⁻⁵`) on LMS-1 & NU-LHT-2M dusted Ortho-Fabric at `-100 kV`.
2. **Test 2 — Full-Mannequin 360° Dielectric Bleed (`2.5 m` Faraday Vacuum Chamber):** Charge 3-zone suit mockup to `-100 kV` and `+30 kV`; verify all 3 Trek electrostatic probes converge `<= 500 V`.
3. **Test 3 — Stage-2 Fault & Dust-Bridge Injection (HV ESD Bench):** Inject `5 kV` premature latch, shorted `2.5 MΩ` resistor, and `600 pF` spike; confirm `<= 0.180 mA` with `100 MHz` isolated probe.
4. **Test 4 — 4-EVA Cryogenic & Dust Endurance (`55 K` Cryo-TVAC):** Cycle wiper shutter, field mill, and `8.05 W` MLI heaters across 4 dusty cycles over 10 days; verify `>= 80%` UV transmission & `>= -20 °C` box temp.
5. **Test 5 — Pressurized Glove ConOps (NASA JSC ARGOS `0.165g` Offload):** Validate fatigued xEMU-gloved crew boarding time (`95th percentile <= 18 s`, hard limit `<= 30 s`).
