"""
Phase 2: Non-Contact Neutralizer Trade Study (Stage 1)
Compares 3 non-contact pre-neutralization architectures against NASA's constraints:
  - Mass < 20 kg
  - Lander Power <= 40 W
  - Current <= 0.2 mA (hard limit 1.0 mA)
  - Discharge Time <= 30 s
  - Dust tolerance (0.02-10 um) over 4 EVAs / 10 days
"""

import numpy as np
import matplotlib.pyplot as plt


Q_TOTAL = 20.02e-6  # 20.02 uC from 200 pF @ 100.1 kV
E_PHOTON_260NM = 4.77 * 1.602e-19  # J per 260 nm photon (~4.77 eV)


def main():
    # Physics check for Deep-UV LED Photoelectron Neutralizer within 40 W budget
    p_elec_uv = 25.0       # W electrical allocated to UV array (leaving 15 W for electronics/heaters)
    wpe_uv = 0.08          # 8% wall-plug efficiency for ~260 nm AlGaN UVC LEDs
    optical_coupling = 0.6 # 60% beam hits suit at 1-2 m standoff
    p_opt_suit = p_elec_uv * wpe_uv * optical_coupling  # ~1.2 W optical on suit
    photon_flux = p_opt_suit / E_PHOTON_260NM           # photons/s

    qe_dusty_suit = 5e-5   # conservative photoelectron yield for dusty Ortho-Fabric / regolith
    i_uv = photon_flux * qe_dusty_suit * 1.602e-19      # Amps
    t_uv = Q_TOTAL / i_uv

    print("=== Phase 2: Stage-1 Non-Contact Neutralizer Physics & Trade Study ===")
    print(f"Deep-UV (260 nm, 25 W elec -> {p_opt_suit:.2f} W optical on suit, QE=5e-5):")
    print(f"  Photoelectron current: {i_uv*1e3:.4f} mA (<= 0.200 mA target)")
    print(f"  Discharge time (20.02 uC): {t_uv:.2f} s (<= 30.0 s limit)\n")

    candidates = [
        {
            "name": "CNT Field-Emission\n(Suit-Mounted)",
            "mass_kg": 1.2,
            "power_w": 5.0,
            "current_ma": 0.18,
            "time_s": 0.11,
            # Scores (1-10): Mass, Power, Dust Tolerance, Crew/Suit Impact, TRL/Simplicity
            "scores": [9.5, 9.5, 5.0, 6.0, 6.5],
        },
        {
            "name": "Deep-UV Photoelectron\n(Lander-Mounted)",
            "mass_kg": 3.2,
            "power_w": 30.0,
            "current_ma": i_uv * 1e3,
            "time_s": t_uv,
            "scores": [8.5, 7.0, 9.0, 9.5, 8.5],
        },
        {
            "name": "Micro-Plasma Contactor\n(Lander-Mounted)",
            "mass_kg": 8.5,
            "power_w": 35.0,
            "current_ma": 0.20,
            "time_s": 0.10,
            "scores": [6.0, 5.5, 9.5, 9.0, 7.5],
        },
    ]

    criteria = ["Mass (<20kg)", "Power (<=40W)", "Dust Tolerance", "Zero Suit Mod", "Simplicity/TRL"]
    weights = np.array([0.15, 0.15, 0.30, 0.25, 0.15])

    print(f"{'Candidate':<26} {'Mass(kg)':>8} {'Power(W)':>9} {'I(mA)':>8} {'Time(s)':>8} {'Score/10':>9}")
    print("-" * 74)
    totals = []
    for c in candidates:
        weighted = float(np.dot(c["scores"], weights))
        totals.append(weighted)
        label = c["name"].replace("\n", " ")
        print(
            f"{label:<26} {c['mass_kg']:>8.1f} {c['power_w']:>9.1f} "
            f"{c['current_ma']:>8.3f} {c['time_s']:>8.2f} {weighted:>9.2f}"
        )

    best_idx = int(np.argmax(totals))
    print(f"\nTop-Ranked Stage-1 Neutralizer: {candidates[best_idx]['name'].replace(chr(10), ' ')} ({totals[best_idx]:.2f}/10)")

    # Plot trade study scores
    fig, ax = plt.subplots(figsize=(9, 5))
    x = np.arange(len(criteria))
    width = 0.25
    for i, c in enumerate(candidates):
        ax.bar(x + (i - 1) * width, c["scores"], width, label=f"{c['name'].replace(chr(10), ' ')} ({totals[i]:.2f})")

    ax.set_xticks(x)
    ax.set_xticklabels(criteria)
    ax.set_ylim(0, 10.8)
    ax.set_ylabel("Score (1–10)")
    ax.set_title("Phase 2: Stage-1 Non-Contact Neutralizer Trade Study")
    ax.grid(True, axis="y", alpha=0.3)
    ax.legend()

    plt.tight_layout()
    from pathlib import Path
    out_path = Path(__file__).resolve().parent / "phase2_trade_study.png"
    plt.savefig(out_path, dpi=150)
    print(f"Saved plot: {out_path}")


if __name__ == "__main__":
    main()
