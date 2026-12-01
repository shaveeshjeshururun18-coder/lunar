# Non-Arcing Two-Stage Electrostatic Grounding Architecture for Lunar South Pole EVAs

**Author / Project Workspace:** `d:\chikkom\lunar-esd-research`  
**Target Environment:** Lunar South Pole & Permanently Shadowed Regions (PSRs) — Artemis / LUPEX Class Surface Missions

---

## Executive Summary
During lunar South Pole Extravehicular Activities (EVAs), astronauts traversing Permanently Shadowed Regions (PSRs) accumulate severe negative triboelectric and plasma-sheet charge (up to `-100 kV` or greater on a `200 pF` spacesuit capacitance), while sunlit landers remain slightly positive (`~+100 V`). Suspended lunar regolith (`0.02–10 μm`) increases vacuum breakdown distances by an order of magnitude or more, causing catastrophic pre-contact electrostatic discharge (ESD) arcs if a suited astronaut approaches or touches the lander directly.

This paper presents a **Two-Stage Hybrid Lunar Grounding System** verified via Python physics, fault, and thermal-budget simulations:
- **Stage 1 (Non-Contact Pre-Neutralization at `≥ 1.0 m` standoff):** A lander-mounted **260 nm Deep-UV AlGaN Photoelectron Neutralizer** (`25 W` electrical, `1.20 W` optical) bleeds `20.02 μC` at a self-limiting `0.0126 mA`, reducing `|ΔV|` from `100.1 kV` to `≤ 500 V` in **`1.59 s`** (shrinking the worst-case dust arc gap below `1 mm`).
- **Stage 2 (Soft Resistive Bonding):** A **non-contact electrostatic field-mill interlock** unlocks a retractable tether containing **redundant `2 × 2.5 MΩ` HV series resistors** and an **active `0.180 mA` depletion-MOSFET current limiter**, bringing the suit to lander equilibrium (`< 5 V` residual) in **`4.58 ms`** without exceeding the `0.20 mA` human-perception target even under dust-short or premature-latch faults.
- **Verified System Budgets:** **`4.10 kg`** mass (`< 20 kg` limit), **`37.55 W`** peak power including `-361°F` (`54.82 K`) survival heaters (`≤ 40 W` limit), and **`10.00 s`** total boarding sequence (`≤ 30 s` limit).

---

## 1. Problem Physics & Dust-Enhanced Breakdown (`Phase 1`)
From `esd_simulation.py` and `phase1_dust_breakdown.py`:
- **Suit Capacitance & Stored Energy:** $C_{\text{suit}} = 200\text{ pF}$, $\Delta V_0 = -100.1\text{ kV}$ $\implies Q = 20.02\text{ }\mu\text{C}$, $E = \frac{1}{2} C \Delta V^2 = 1.002\text{ J}$.
- **Direct Contact (`10 Ω`):** $I_{\text{peak}} = 10,010\text{ A}$ (catastrophic arc).
- **Why Pure Resistive Contact Fails:** While a `500.5 MΩ` contact resistor limits steady contact current to `0.200 mA` ($5\tau = 0.501\text{ s}$), Cranberg microparticle-triggered breakdown ($C = 2\times 10^{10}\text{ V}^2/\text{m}$) and jagged regolith field enhancement (`0.5 MV/m`) allow pre-contact arcs at **`50–501 mm`** at `100.1 kV`.
- **Safe Handoff Threshold:** Dropping $|\Delta V|$ to `500 V` via non-contact Stage 1 at `≥ 1.00 m` standoff reduces the worst-case dust breakdown gap to **`0.9966 mm`** (`< 1 mm`), making Stage 2 bonding arc-free.

---

## 2. Stage-1 Non-Contact Neutralizer Trade Study (`Phase 2`)
From `phase2_trade_study.py`:

| Candidate | Mass (`< 20 kg`) | Power (`≤ 40 W`) | Current (`≤ 0.2 mA`) | Time (`≤ 30 s`) | Weighted Score |
|---|---:|---:|---:|---:|---:|
| **Deep-UV Photoelectron (`260 nm`, Lander)** | `3.2 kg` | `30.0 W` | **`0.013 mA`** | **`1.59 s`** | **8.68 / 10** |
| Micro-Plasma Contactor (Lander) | `8.5 kg` | `35.0 W` | `0.200 mA` | `0.10 s` | 7.95 / 10 |
| CNT Field-Emission (Suit) | `1.2 kg` | `5.0 W` | `0.180 mA` | `0.11 s` | 6.82 / 10 |

Deep-UV photoelectron emission wins due to zero suit modification, natural current self-limiting as $V_{\text{suit}} \to 0\text{ V}$, immunity to sharp-tip dust clogging, and absence of pressurized gas consumables.

---

## 3. Stage-2 Soft-Bond Circuit & Fault Tolerance (`Phase 3`)
From `phase3_circuit_fault_sim.py`:
- **Nominal (`500 V`, `5.0 MΩ`, `200 pF`):** `I_peak = 0.100 mA`, `< 5 V` in `4.58 ms` (**PASS**)
- **Dust-Shorted Resistor (`500 V`, `2.5 MΩ`):** `I_peak = 0.180 mA`, `< 5 V` in `2.29 ms` (**PASS**)
- **Premature Latch Fault (`5 kV`, `5.0 MΩ`):** `I_peak = 0.180 mA`, `< 5 V` in `9.72 ms` (**PASS**)
- **3× Suit Capacitance (`500 V`, `600 pF`):** `I_peak = 0.100 mA`, `< 5 V` in `13.80 ms` (**PASS**)

---

## 4. Thermal, Mass, Power & ConOps Verification (`Phase 4`)
From `phase4_thermal_mass_budget.py`:
- **Thermal Survival (`-361°F` / `54.82 K` PSR):** 15-layer MLI (`ε_eff = 0.02`) + G10/Ti standoffs limit heat loss to `0.53 W` radiative + `4.50 W` conductive; `7.55 W` heater allocation (1.5× margin) keeps electronics `≥ -40°C`.
- **Dust Protection (4 EVAs / 10 Days):** Motorized dust shutter with wiper seal over the sapphire UV window and field mill; shutter opens only during the `10 s` grounding window.
- **Total Mass:** **`4.10 kg`** (`< 20 kg`) | **Peak Power:** **`37.55 W`** (`≤ 40 W`) | **ConOps Time:** **`10.00 s`** (`≤ 30 s`).

---

## 5. Reproducibility & References
- Scripts & Plots in `d:\chikkom\lunar-esd-research\`:
  - `esd_simulation.py` → `esd_discharge_comparison.png`
  - `phase1_dust_breakdown.py` → `phase1_breakdown_standoff.png`
  - `phase2_trade_study.py` → `phase2_trade_study.png`
  - `phase3_circuit_fault_sim.py` → `phase3_fault_simulation.png`
  - `phase4_thermal_mass_budget.py`
- Key Literature: `arXiv:2607.13510v1`, `NASA NTRS 20220007230`, `NASA NTRS 20150014351`, `NASA-HDBK-4002B`, `IEEE 7222486 (SPIS-DUST)`.
