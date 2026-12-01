# Lunar Electrostatic Discharge (ESD) Grounding Research

A physics-backed, two-stage non-arcing electrostatic grounding architecture for lunar South Pole & Permanently Shadowed Region (PSR) EVAs, modeled after the engineering constraints of NASA's Lunar Grounding Challenge (`-100 kV` → `+100 V`, `200 pF`, `≤ 0.2 mA` target / `≤ 1.0 mA` max, `≤ 30 s`, `< 20 kg`, `≤ 40 W`, `-361°F` to `-31°F`).

## Architecture Overview
1. **Stage 1 — Non-Contact Pre-Neutralization (`≥ 1.0 m` standoff):** Lander-mounted `260 nm` Deep-UV AlGaN photoelectron emitter (`25 W` electrical / `1.20 W` optical) bleeds `20.02 μC` at a self-limiting `0.013 mA`, dropping `|ΔV|` to `≤ 500 V` in `1.59 s` (shrinking worst-case dust-enhanced breakdown gap to `< 1 mm`).
2. **Stage 2 — Soft Resistive Bonding:** Non-contact field-mill interlock + redundant `2 × 2.5 MΩ` HV resistors + active `0.180 mA` depletion-MOSFET current limiter brings suit-to-lander potential to `< 5 V` in `4.58 ms` (`≤ 0.180 mA` even under dust-short or premature-latch faults).

## Quickstart
```bash
uv venv .venv
uv pip install numpy scipy matplotlib pycharge
.venv/Scripts/python esd_simulation.py
.venv/Scripts/python phase1_dust_breakdown.py
.venv/Scripts/python phase2_trade_study.py
.venv/Scripts/python phase3_circuit_fault_sim.py
.venv/Scripts/python phase4_thermal_mass_budget.py
```

## Documents
- [LUNAR_GROUNDING_WHITEPAPER.md](LUNAR_GROUNDING_WHITEPAPER.md) — Complete engineering whitepaper
- [LUNAR_ESD_RESEARCH_REPORT.md](LUNAR_ESD_RESEARCH_REPORT.md) — Historical & literature review
