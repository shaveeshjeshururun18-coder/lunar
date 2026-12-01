# Lunar Electrostatic Discharge (ESD) Grounding — Historical & Technical Research Report

## 1. Historical Background (Apollo to Artemis)
1. **Surveyor Era (1966–1968) & Apollo 17 LEAM:**
   - Surveyor landers observed **lunar horizon glow**—dust clouds electrostatically levitated above the surface near the terminator.
   - Apollo 17's Lunar Ejecta and Meteorite (LEAM) experiment detected charged dust transport driven by solar wind plasma and UV photoelectric emission ([OSTI 21202192](https://www.osti.gov/biblio/21202192)).
2. **Apollo Era (1969–1972):**
   - Apollo astronauts operated in **sunlit equatorial regions**, where solar UV **photoelectron emission** naturally bled off negative charge from spacesuits, preventing extreme `-100 kV` buildup ([2019AGUFM.P33C..09W](https://ui.adsabs.harvard.edu/abs/2019AGUFM.P33C..09W/abstract)).
   - Even then, **Apollo 17** dust studies (e.g., [Horanyi et al., 1998](https://agupubs.onlinelibrary.wiley.com/doi/pdf/10.1029/98JE00486)) showed lunar regolith (`MLS-1`, `JSC-1`, Apollo 17 samples) strongly charges and adheres electrostatically to suits, boots, visors, and equipment.
3. **Artemis & Lunar South Pole / PSRs (Modern Era):**
   - Future missions target the **lunar South Pole** and **Permanently Shadowed Regions (PSRs)** where solar elevation is `0°–2°` ([arXiv:2607.13510v1](https://arxiv.org/html/2607.13510v1)).
   - Without sunlight in PSRs, photoelectron emission stops, while fast solar-wind/magnetospheric plasma-sheet electrons and **tribocharging** from walking on regolith drive suits to extreme negative potentials (**-100 kV or greater**), while sunlit landers remain slightly positive (**~+100 V**).

---

## 2. Key Research Papers & Standards
- **Lunar South Pole Plasma & Topography Charging:**
  - *Influence of Magnetospheric Plasma Environment on Surface Charging of the Lunar South Pole* ([arXiv:2607.13510v1](https://arxiv.org/html/2607.13510v1)) — LRO/LOLA 86°S–90°S DEM + FEM/neural-network modeling showing wake shielding and negative charging in magnetospheric plasma sheet.
- **In-Situ Regolith Tribocharging:**
  - *Electrostatic Charging of the Lunar Surface* ([NASA NTRS 20220007230](https://ntrs.nasa.gov/citations/20220007230)) — Regolith tribocharging on rover wheels, astronaut boots, and space-rated suit materials.
- **SPIS-DUST & Lunar Lander/Suit Modeling:**
  - *New SPIS Capabilities to Simulate Dust Electrostatic Charging, Transport and Contamination of Lunar Probes* ([IEEE 7222486](https://ieeexplore.ieee.org/document/7222486)) — 4-component self-consistent modeling: planetary surface, dust, spacecraft/suit, and plasma.
- **Spacecraft Charging Mitigation & Plasma Contactors:**
  - *International Space Station (ISS) Plasma Contactor Unit (PCU)* ([NASA NTRS 20150014351](https://ntrs.nasa.gov/citations/20150014351)) — Hollow-cathode plasma "ground strap" limiting ISS chassis potential.
  - *Mitigating In-Space Charging Effects—A Guideline* ([NASA-HDBK-4002B](https://standards.nasa.gov/sites/default/files/standards/NASA/B/0/2022-06-07-NASA-HDBK-4002B-Approved.pdf)) — Core NASA ESD design handbook.
- **Field-Emission Neutralizers:**
  - *Evaluation of Spindt-Type Field Emitting Cathodes* ([NASA NTRS 19840029637](https://ntrs.nasa.gov/citations/19840029637)) & *Carbon Nanotube (CNT) Field Emission Cathodes* ([IET HVE 2019](https://ietresearch.onlinelibrary.wiley.com/doi/full/10.1049/hve.2019.0257)) — Low-mass, low-power electron emitters for non-contact spacecraft charge neutralization.

---

## 3. Physics Baseline & Verified Simulation Results
Run via `d:\chikkom\lunar-esd-research\.venv\Scripts\python.exe d:\chikkom\lunar-esd-research\esd_simulation.py`:

| Parameter | Value |
|---|---|
| Suit Capacitance ($C_{\text{suit}}$) | `200.0 pF` |
| Initial Potential Difference ($\Delta V_0$) | `-100.1 kV` (`-100 kV` suit to `+100 V` lander) |
| Total Stored Charge ($Q = C \Delta V$) | `20.02 μC` |
| Total Stored Energy ($E = \frac{1}{2} C \Delta V^2$) | `1.002 J` |
| Current Hard Limit / Target | `≤ 1.0 mA` / `≤ 0.2 mA` |
| Max Allowed Discharge Time | `≤ 30 s` |

### Simulated Architecture Comparison
1. **Unmitigated Direct Contact (`10 Ω`):** `I_peak = 10,010 A` → **Catastrophic arc** (instantaneous 1.002 J energy dump).
2. **Fixed High-Voltage Resistor (`500.5 MΩ`):** `I_peak = 0.200 mA`, `5τ (99.3%) = 0.501 s` → Current and time pass, **but** requires physical contact first; lunar dust (`0.02–10 μm`) increases vacuum breakdown distance and can cause a **pre-contact arc** onto the suit before the resistor engages.
3. **Two-Stage Hybrid (Recommended):**
   - **Stage 1 (Non-Contact Pre-Neutralization, standoff):** Regulated **cold-cathode / CNT field-emission electron neutralizer** (or micro-plasma contactor / UV emitter) bleeds electrons at constant `0.180 mA` until `|ΔV| ≤ 500 V` (eliminating pre-contact dust-enhanced arcing).
   - **Stage 2 (Soft Resistive Bonding):** Once `|ΔV| ≤ 500 V`, a `5 MΩ` current-limited tether/probe (`I_peak = 0.10 mA`) safely locks suit and lander to equilibrium.
   - **Result:** `I_peak = 0.180 mA` (`≤ 0.2 mA` target), `|ΔV| ≤ 50 V` achieved in **`0.113 s`** (well under `30 s`).

Plot saved at `d:/chikkom/lunar-esd-research/esd_discharge_comparison.png`.
