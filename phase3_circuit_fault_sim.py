"""
Phase 3: Stage-2 Soft-Bond Circuit & Fault Simulation
Models a two-fault-tolerant Stage-2 bonding interface:
  - 2x 2.5 MOhm HV series resistors (R_nom = 5.0 MOhm)
  - Active bidirectional depletion-MOSFET current limiter (I_clamp = 0.18 mA)
  - Non-contact field-mill interlock (nominal handoff |dV| <= 500 V)
Tests nominal + 3 worst-case fault scenarios against NASA's 0.2 mA target & 1.0 mA limit.
"""

import numpy as np
import matplotlib.pyplot as plt


def simulate_stage2(dv_0: float, c_suit: float, r_series: float, i_clamp: float, t_end: float = 0.02, n_pts: int = 2000):
    t = np.linspace(0.0, t_end, n_pts)
    dt = t[1] - t[0]
    dv = np.zeros_like(t)
    current = np.zeros_like(t)
    dv[0] = dv_0

    for k in range(len(t) - 1):
        i_res = abs(dv[k]) / r_series
        i_now = min(i_res, i_clamp)
        current[k] = i_now
        sign = -1.0 if dv[k] < 0 else 1.0
        dv_next = dv[k] - sign * (i_now / c_suit) * dt
        # Prevent zero-crossing numerical overshoot
        if dv[k] * dv_next < 0:
            dv_next = 0.0
        dv[k + 1] = dv_next

    current[-1] = min(abs(dv[-1]) / r_series, i_clamp)
    return t, dv, current


def main():
    i_clamp = 0.18e-3  # 0.18 mA active limiter (< 0.20 mA human perception target)

    scenarios = [
        ("A: Nominal (500 V, 5 MΩ, 200 pF)", -500.0, 200e-12, 5.0e6),
        ("B: Dust-Shorted Resistor (500 V, 2.5 MΩ)", -500.0, 200e-12, 2.5e6),
        ("C: Premature Latch Fault (5 kV, 5 MΩ)", -5000.0, 200e-12, 5.0e6),
        ("D: 3x Suit Capacitance (500 V, 600 pF)", -500.0, 600e-12, 5.0e6),
    ]

    print("=== Phase 3: Stage-2 Soft-Bond Circuit Fault Analysis ===")
    print(f"{'Scenario':<42} {'I_peak(mA)':>11} {'t_to_<5V(ms)':>13} {'Status':>10}")
    print("-" * 80)

    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(9.5, 6.5), sharex=True)

    for label, dv0, c_val, r_val in scenarios:
        t, dv, cur = simulate_stage2(dv0, c_val, r_val, i_clamp, t_end=0.02)
        i_peak_ma = float(np.max(cur) * 1e3)
        idx_5v = np.where(np.abs(dv) <= 5.0)[0]
        t_5v_ms = float(t[idx_5v[0]] * 1e3) if len(idx_5v) else float("nan")
        status = "PASS" if i_peak_ma <= 0.20 else "WARN"
        print(f"{label:<42} {i_peak_ma:>11.3f} {t_5v_ms:>13.2f} {status:>10}")

        ax1.plot(t * 1e3, np.abs(dv), label=label)
        ax2.plot(t * 1e3, cur * 1e3, label=label)

    ax1.set_ylabel("|ΔV| (V)")
    ax1.set_yscale("log")
    ax1.set_ylim(1, 10_000)
    ax1.set_title("Phase 3: Stage-2 Soft-Bond Circuit Under Nominal & Fault Conditions")
    ax1.grid(True, which="both", alpha=0.3)
    ax1.legend(loc="upper right", fontsize=8)

    ax2.axhline(0.20, color="green", linestyle=":", label="0.20 mA Target")
    ax2.axhline(1.00, color="red", linestyle=":", label="1.00 mA Hard Limit")
    ax2.set_xlabel("Time After Bonding (ms)")
    ax2.set_ylabel("Bonding Current (mA)")
    ax2.set_ylim(0, 0.25)
    ax2.grid(True, alpha=0.3)
    ax2.legend(loc="upper right", fontsize=8)

    plt.tight_layout()
    from pathlib import Path
    out_path = Path(__file__).resolve().parent / "phase3_fault_simulation.png"
    plt.savefig(out_path, dpi=150)
    print(f"\nSaved plot: {out_path}")


if __name__ == "__main__":
    main()
