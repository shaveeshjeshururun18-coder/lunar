"""
Lunar Electrostatic Discharge (ESD) Grounding Simulation
Models astronaut-to-lander charge neutralization under NASA Lunar Grounding Challenge constraints:
  - C_suit = 200 pF
  - V_suit_0 = -100 kV, V_lander = +100 V (dV_0 = -100.1 kV)
  - I_suit_limit <= 1.0 mA (target <= 0.2 mA)
  - Max discharge time <= 30 s
"""

import numpy as np
import matplotlib.pyplot as plt


C_SUIT = 200e-12        # 200 pF
V_SUIT_0 = -100_000.0   # -100 kV
V_LANDER = 100.0        # +100 V
DV_0 = V_SUIT_0 - V_LANDER  # -100.1 kV

Q_TOTAL = abs(C_SUIT * DV_0)
E_STORED = 0.5 * C_SUIT * (DV_0 ** 2)


def simulate_rc(r_ohm: float, t_end: float, n_pts: int = 2000):
    """Simulate exponential RC discharge through series resistance r_ohm."""
    tau = r_ohm * C_SUIT
    t = np.linspace(0.0, t_end, n_pts)
    dv = DV_0 * np.exp(-t / tau)
    current = np.abs(dv) / r_ohm
    return t, dv, current, tau


def simulate_two_stage_hybrid(
    i_emit_const: float = 0.18e-3,
    v_handoff: float = 500.0,
    r_bond: float = 5e6,
    t_end: float = 0.25,
    n_pts: int = 2500,
):
    """
    Stage 1 (Non-contact pre-neutralizer: Field Emission / Micro-Plasma Contactor):
      Regulated constant-current electron emission at 0.18 mA until |dV| <= v_handoff (500 V).
    Stage 2 (Soft resistive bonding):
      Once |dV| <= 500 V, engages 5 MOhm series tether (I_peak = 500 V / 5 MOhm = 0.10 mA <= 0.2 mA).
    """
    t = np.linspace(0.0, t_end, n_pts)
    dt = t[1] - t[0]
    dv = np.zeros_like(t)
    current = np.zeros_like(t)
    dv[0] = DV_0

    for i in range(len(t) - 1):
        if abs(dv[i]) > v_handoff:
            # Stage 1: Non-contact regulated emission
            i_now = i_emit_const
            sign = -1.0 if dv[i] < 0 else 1.0
            dv_next = dv[i] - sign * (i_now / C_SUIT) * dt
            # Clamp overshoot across handoff threshold
            if abs(dv_next) < v_handoff:
                dv_next = sign * v_handoff
        else:
            # Stage 2: Resistive soft-bond
            i_now = abs(dv[i]) / r_bond
            dv_next = dv[i] * np.exp(-dt / (r_bond * C_SUIT))
        current[i] = i_now
        dv[i + 1] = dv_next

    current[-1] = abs(dv[-1]) / r_bond if abs(dv[-1]) <= v_handoff else i_emit_const
    return t, dv, current


def main():
    print("=== NASA Lunar Grounding Challenge Physics Baseline ===")
    print(f"Suit Capacitance (C_suit): {C_SUIT * 1e12:.1f} pF")
    print(f"Initial Delta-V (dV_0):    {DV_0 / 1e3:.1f} kV")
    print(f"Total Stored Charge (Q):   {Q_TOTAL * 1e6:.2f} uC")
    print(f"Total Stored Energy (E):   {E_STORED:.3f} J\n")

    # 1. Unmitigated direct contact (10 Ohm)
    i_direct_peak = abs(DV_0) / 10.0
    print(f"[1] Direct Contact (10 Ohm):     I_peak = {i_direct_peak:,.0f} A  --> CATASTROPHIC ARC")

    # 2. Pure fixed resistor (500.5 MOhm)
    t_rc, dv_rc, i_rc, tau_rc = simulate_rc(500.5e6, t_end=0.6)
    t_99_rc = 5.0 * tau_rc
    print(
        f"[2] Fixed Resistor (500.5 MOhm): I_peak = {i_rc[0]*1e3:.3f} mA, "
        f"5*tau (99.3%) = {t_99_rc:.3f} s (Contact-arc risk remains)"
    )

    # 3. Two-Stage Hybrid (Non-contact 0.18 mA + 5 MOhm soft bond at 500 V)
    t_hyb, dv_hyb, i_hyb = simulate_two_stage_hybrid()
    idx_safe = np.where(np.abs(dv_hyb) <= 50.0)[0]
    t_safe = t_hyb[idx_safe[0]] if len(idx_safe) else float("nan")
    print(
        f"[3] Two-Stage Hybrid:            I_peak = {np.max(i_hyb)*1e3:.3f} mA "
        f"(<= 0.2 mA target), |dV| <= 50 V in {t_safe:.3f} s"
    )

    # Plot comparison
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(9, 6.5), sharex=True)

    ax1.plot(t_rc, np.abs(dv_rc) / 1e3, label="Fixed 500.5 MΩ Resistor (contact)", linestyle="--")
    ax1.plot(t_hyb, np.abs(dv_hyb) / 1e3, label="Two-Stage Hybrid (non-contact + soft bond)", linewidth=2)
    ax1.axhline(0.5, color="gray", linestyle=":", label="500 V Safe Bonding Handoff")
    ax1.set_ylabel("|ΔV| (kV)")
    ax1.set_title("Lunar Suit-to-Lander ESD Neutralization (200 pF, -100 kV to +100 V)")
    ax1.grid(True, alpha=0.3)
    ax1.legend()

    ax2.plot(t_rc, i_rc * 1e3, label="Fixed 500.5 MΩ Resistor", linestyle="--")
    ax2.plot(t_hyb, i_hyb * 1e3, label="Two-Stage Hybrid", linewidth=2)
    ax2.axhline(0.2, color="green", linestyle=":", label="0.2 mA Target (below perception)")
    ax2.axhline(1.0, color="red", linestyle=":", label="1.0 mA Hard Limit")
    ax2.set_xlabel("Time (s)")
    ax2.set_ylabel("Discharge Current (mA)")
    ax2.set_xlim(0, 0.25)
    ax2.set_ylim(0, 0.25)
    ax2.grid(True, alpha=0.3)
    ax2.legend()

    plt.tight_layout()
    from pathlib import Path
    out_path = Path(__file__).resolve().parent / "esd_discharge_comparison.png"
    plt.savefig(out_path, dpi=150)
    print(f"\nSaved plot: {out_path}")


if __name__ == "__main__":
    main()
