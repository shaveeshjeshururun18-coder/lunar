"""
Phase 1: Dust-Enhanced Vacuum Breakdown & Safe Standoff Distance Model
Models how suspended/adhered lunar dust (0.02 - 10 um) increases arcing distance
compared to clean vacuum, and determines the safe standoff & Stage-1 handoff voltage.
"""

import numpy as np
import matplotlib.pyplot as plt


def main():
    # Voltage range from 100 V to 100.1 kV
    dv = np.logspace(2, np.log10(100_100.0), 500)  # Volts

    # 1. Clean vacuum macroscopic breakdown threshold (~20 MV/m for unconditioned metal/suit)
    e_clean = 20e6  # V/m
    d_clean = dv / e_clean

    # 2. Dust-enhanced field-emission breakdown (jagged 0.02-10 um regolith grains)
    # Effective macroscopic breakdown field drops ~10x-40x (0.5 MV/m worst-case, 2 MV/m nominal)
    e_dust_nom = 2.0e6   # V/m
    e_dust_worst = 0.5e6 # V/m
    d_dust_nom = dv / e_dust_nom
    d_dust_worst = dv / e_dust_worst

    # 3. Cranberg microparticle-triggered vacuum breakdown: V * E >= C_cranberg
    # => d_arc = V^2 / C_cranberg. Typical C_cranberg ~ 1e10 to 1e11 V^2/m for loose microparticles;
    # using conservative dusty-regolith C = 2e10 V^2/m:
    c_cranberg = 2.0e10  # V^2/m
    d_cranberg = (dv ** 2) / c_cranberg

    # Combined conservative arc envelope (max of field-emission worst-case & Cranberg)
    d_envelope = np.maximum(d_dust_worst, d_cranberg)

    # Key operating points
    idx_100k = -1  # 100.1 kV
    idx_500v = np.argmin(np.abs(dv - 500.0))

    print("=== Phase 1: Dust-Enhanced Vacuum Breakdown Analysis ===")
    print(f"At |dV| = 100.1 kV (unmitigated approach):")
    print(f"  Clean vacuum arc gap:          {d_clean[idx_100k]*1e3:8.2f} mm")
    print(f"  Dust field-emission (2 MV/m):  {d_dust_nom[idx_100k]*1e3:8.2f} mm")
    print(f"  Dust field-emission (0.5 MV/m):{d_dust_worst[idx_100k]*1e3:8.2f} mm")
    print(f"  Cranberg dust-impact model:    {d_cranberg[idx_100k]*1e3:8.2f} mm")
    print(f"  Recommended Stage-1 standoff:  >= {max(0.5, d_envelope[idx_100k]*2):.2f} m (2x safety factor)\n")

    print(f"At |dV| = 500 V (after Stage-1 non-contact pre-neutralization):")
    print(f"  Worst-case dust arc gap:       {d_envelope[idx_500v]*1e3:8.4f} mm  (< 1 mm, safe for soft-bond)")

    # Plot
    fig, ax = plt.subplots(figsize=(9, 5.5))
    ax.loglog(dv / 1e3, d_clean * 1e3, label="Clean Vacuum (20 MV/m)", linestyle="--")
    ax.loglog(dv / 1e3, d_dust_nom * 1e3, label="Dusty Suit Nominal (2 MV/m)")
    ax.loglog(dv / 1e3, d_dust_worst * 1e3, label="Dusty Suit Worst-Case (0.5 MV/m)")
    ax.loglog(dv / 1e3, d_cranberg * 1e3, label="Cranberg Microparticle Arc (C=2e10 V²/m)", linestyle="-.")

    ax.axvline(0.5, color="green", linestyle=":", linewidth=1.5, label="500 V Stage-1 Handoff (< 1 mm gap)")
    ax.axvline(100.1, color="red", linestyle=":", linewidth=1.5, label="100.1 kV Initial Potential")

    ax.set_xlabel("Suit-to-Lander Potential Difference |ΔV| (kV)")
    ax.set_ylabel("Estimated Breakdown / Arcing Distance (mm)")
    ax.set_title("Phase 1: Lunar Dust-Enhanced Vacuum Arcing Envelope (0.02–10 μm Regolith)")
    ax.grid(True, which="both", alpha=0.3)
    ax.legend(loc="upper left")

    plt.tight_layout()
    from pathlib import Path
    out_path = Path(__file__).resolve().parent / "phase1_breakdown_standoff.png"
    plt.savefig(out_path, dpi=150)
    print(f"\nSaved plot: {out_path}")


if __name__ == "__main__":
    main()
