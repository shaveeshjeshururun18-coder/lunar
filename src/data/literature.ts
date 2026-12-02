export interface LiteratureReference {
  id: string;
  citationKey: string;
  title: string;
  authorsOrAgency: string;
  year: string;
  category: 'PSR Charging' | 'Tribocharging' | 'SPIS-DUST & PIC' | 'ESD Standards' | 'Optical Safety';
  url: string;
  summary: string;
  designImpact: string;
}

export const VERIFIED_LITERATURE: LiteratureReference[] = [
  {
    id: 'arxiv-psr',
    citationKey: 'arXiv:2607.13510v1',
    title: 'Influence of Magnetospheric Plasma Environment on Surface Charging of the Lunar South Pole',
    authorsOrAgency: 'LRO/LOLA 86°S–90°S DEM Plasma Charging Study',
    year: '2026',
    category: 'PSR Charging',
    url: 'https://arxiv.org/html/2607.13510v1',
    summary:
      'Combines LRO/LOLA South Pole topography (0°–2° solar elevation) with FEM/neural-network plasma sheath solvers to quantify wake shielding and severe negative surface charging inside Permanently Shadowed Regions (PSRs) during magnetospheric plasma-sheet crossings.',
    designImpact:
      'Establishes the −100 kV worst-case astronaut suit potential versus +100 V sunlit lander chassis differential (ΔV₀ = −100.1 kV).',
  },
  {
    id: 'ntrs-2022',
    citationKey: 'NASA NTRS 20220007230',
    title: 'Electrostatic Charging of the Lunar Surface (ICES-2022-214)',
    authorsOrAgency: 'J. R. Phillips III, C. R. Buhler, M. R. Johansen, C. I. Calle (NASA KSC); A. R. Dove (UCF)',
    year: '2022',
    category: 'Tribocharging',
    url: 'https://ntrs.nasa.gov/citations/20220007230',
    summary:
      'Investigates vacuum triboelectric charging of lunar regolith interacting with rover wheels, astronaut boots, and space-rated suit polymers, and introduces the lander-mounted Multi-Sensor Instrument (MSI) for in-situ electric field and local ion current measurement.',
    designImpact:
      'Validates triboelectric charge accumulation during PSR walking EVAs and motivates the non-contact electrostatic field-mill interlock.',
  },
  {
    id: 'spis-dust',
    citationKey: 'IEEE 7222486 (SPIS-DUST)',
    title: 'New SPIS Capabilities to Simulate Dust Electrostatic Charging, Transport and Contamination of Lunar Probes',
    authorsOrAgency: 'ESA Contract 4000107327/12/NL/AK — ONERA / Artenum SPIS-DUST Consortium',
    year: '2015',
    category: 'SPIS-DUST & PIC',
    url: 'https://ieeexplore.ieee.org/document/7222486',
    summary:
      'Extends the Spacecraft Plasma Interaction Software (SPIS) Particle-In-Cell (PIC) solver with 3D lunar topography, micrometeorite/electrostatic dust mobilization, dust-grain charging, and surface contamination diagnostics for landers and optical windows.',
    designImpact:
      'Informs the 3D field-mapping geometry, Debye sheath screening, and motorized dust shutter with wiper seal protecting the sapphire UV window.',
  },
  {
    id: 'nasa-4002b',
    citationKey: 'NASA-HDBK-4002B',
    title: 'Mitigating In-Space Charging Effects—A Guideline',
    authorsOrAgency: 'NASA Office of the Chief Engineer (Approved June 2022)',
    year: '2022',
    category: 'ESD Standards',
    url: 'https://standards.nasa.gov/sites/default/files/standards/NASA/B/0/2022-06-07-NASA-HDBK-4002B-Approved.pdf',
    summary:
      'Core NASA standard covering external surface charging, internal deep-dielectric charging, bonding of isolated conductors (Section 5), leaky dielectric bleed paths, and MIL-STD-1541-derived space-plasma ESD qualification test waveforms (Section 6).',
    designImpact:
      'Governs redundant 2 × 2.5 MΩ HV series resistor bleed architecture, isolated-conductor bonding criteria, and two-fault-tolerant current clamping.',
  },
  {
    id: 'ntrs-pcu',
    citationKey: 'NASA NTRS 20150014351',
    title: 'International Space Station (ISS) Plasma Contactor Unit (PCU) Operations',
    authorsOrAgency: 'NASA Glenn Research Center',
    year: '2015',
    category: 'SPIS-DUST & PIC',
    url: 'https://ntrs.nasa.gov/citations/20150014351',
    summary:
      'Documents hollow-cathode xenon plasma contactor performance clamping ISS structural frame potential during EVA airlock egress/ingress.',
    designImpact:
      'Provides the Phase 2 benchmark trade-study candidate (8.5 kg, 35 W, 7.95/10 score) outperformed by consumable-free 260 nm Deep-UV photoemission (8.68/10).',
  },
  {
    id: 'acgih-uvc',
    citationKey: 'ACGIH / ICNIRP 260 nm TLV',
    title: 'Actinic UV-C Occupational Exposure Threshold & Polycarbonate Helmet Visor Attenuation',
    authorsOrAgency: 'ACGIH Physical Agents TLV Committee & Optical Polycarbonate Spectroscopy',
    year: '2024',
    category: 'Optical Safety',
    url: 'https://www.acgih.org',
    summary:
      'Establishes the 8-hour unweighted actinic UV-C threshold limit value of 3.0 mJ/cm² at 260 nm to prevent photokeratitis, alongside optical polycarbonate UV-C transmittance (< 0.02%, OD > 3.7) and cumulative photochemical yellowing thresholds.',
    designImpact:
      'Drives the −15° downward torso-targeted UV cone, ToF LiDAR < 0.90 m proximity cutoff, and helmet-plane optical safety interlock.',
  },
];
