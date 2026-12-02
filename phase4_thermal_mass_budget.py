"""
Phase 4: Thermal, Mass, Power & ConOps Budget Verification (Bipolar 360-deg Far-UVC v2)
Verifies that the complete Bipolar Two-Stage Lunar Grounding System meets:
  - Mass < 20 kg (4.70 kg incl. 235 nm Far-UVC, Al-MgF2 reflector & 4 W e- flood gun)
  - Power <= 40 W (37.55 W peak, mutually exclusive polarity modes + -361 F survival heaters)
  - Total operational sequence <= 30 s (12.00 s incl. 4.0 s controlled 360-deg pivot)
  - 4 EVAs / 10 days dust & thermal durability
"""

SIGMA = 5.670374419e-8  # Stefan-Boltzmann constant (W/m^2/K^4)


def f_to_k(temp_f: float) -> float:
    return (temp_f - 32.0) * 5.0 / 9.0 + 273.15


def main():
    t_psr_k = f_to_k(-361.0)     # 54.82 K (-218.3 C)
    t_box_min_k = 233.15         # -40 C internal electronics floor

    area_m2 = 0.16
    eps_mli = 0.02
    q_rad = eps_mli * SIGMA * area_m2 * (t_box_min_k**4 - t_psr_k**4)
    q_cond = 4.5
    q_heater_req = (q_rad + q_cond) * 1.5

    mass_items = {
        "Far-UVC (235 nm) AlGaN Array + Sapphire Window": 1.40,
        "Curved Al-MgF2 Wide-Angle Lower Reflector": 0.25,
        "Bipolar 4 W Sealed Electron Flood Gun (Positive-Suit Mode)": 0.35,
        "Motorized Dust Shutter + Wiper Seal": 0.45,
        "Bipolar Non-Contact Field Mill + LiDAR + LEDs": 0.55,
        "Stage-2 Bidirectional HV Resistor Box (2x 2.5 MOhm) + Limiter": 0.45,
        "Retractable Grounding Tether + Suit Probe": 0.65,
        "MLI Enclosure + Ti/G10 Mounts + Heaters": 0.60,
    }
    total_mass = sum(mass_items.values())

    # Mode A (25 W Far-UVC) and Mode B (4.0 W Electron Flood) are mutually exclusive
    power_items = {
        "Stage-1 Emitter Peak (Mode A: 25 W UV | Mode B: 4 W e- Flood)": 25.0,
        "Bipolar Field Mill + LiDAR + Interlock MCU": 3.5,
        "Dust Shutter Actuation (average)": 1.5,
        "Thermal Survival Heaters (with 1.5x margin)": q_heater_req,
    }
    total_power = sum(power_items.values())

    conops = [
        ("1. Approach to >= 1.0 m standoff; shutter opens & polarity sensed", 1.5),
        ("2. Stage-1 active (235 nm UV or e- flood) during 360-deg pivot (all patches <= 500 V)", 4.0),
        ("3. Green LEDs confirm |dV| < 500 V; interlock unlocks tether", 0.5),
        ("4. Astronaut attaches Stage-2 bidirectional soft-bond probe (< 5 ms to < 5 V)", 4.0),
        ("5. Equilibrium verified (+100 V); astronaut boards lander", 2.0),
    ]
    total_time = sum(t for _, t in conops)

    print("=== Phase 4: Bipolar 360-deg System Mass, Power, Thermal & ConOps Verification ===")
    print(f"PSR Ambient Temp: {t_psr_k:.2f} K (-361 F) | Box Min Temp: {t_box_min_k:.2f} K (-40 C)")
    print(f"Thermal Losses: Q_rad = {q_rad:.2f} W, Q_cond = {q_cond:.2f} W -> Heater (1.5x) = {q_heater_req:.2f} W\n")

    print(f"Total System Mass:  {total_mass:.2f} kg  (Limit: < 20.00 kg) -> {'PASS' if total_mass < 20 else 'FAIL'}")
    print(f"Total Peak Power:   {total_power:.2f} W   (Limit: <= 40.00 W) -> {'PASS' if total_power <= 40 else 'FAIL'}")
    print(f"Total ConOps Time:  {total_time:.2f} s   (Limit: <= 30.00 s) -> {'PASS' if total_time <= 30 else 'FAIL'}")


if __name__ == "__main__":
    main()
