import type { BrandCatalogConfig, CarModelSpec } from './cars';

// ============================================================================
// 3. BMW — EXACT CONFIGURATOR PRICING CATALOG
// ============================================================================
export const BMW_CATALOG: BrandCatalogConfig = {
  brand: 'BMW',
  paints: [
    { id: 'bmw_alpine_white', name: 'Biały Alpine White', hex: '#f5f6f8', metalness: 0.2, roughness: 0.22, price: 0 },
    { id: 'bmw_black_sapphire', name: 'Czarny Black Sapphire', hex: '#111419', metalness: 0.82, roughness: 0.18, price: 4500 },
    { id: 'bmw_brooklyn_grey', name: 'Szary Brooklyn Grey', hex: '#8b95a1', metalness: 0.55, roughness: 0.22, price: 4500 },
    { id: 'bmw_portimao_blue', name: 'Niebieski Portimao Blue', hex: '#1449a8', metalness: 0.82, roughness: 0.18, price: 4500 },
    { id: 'bmw_toronto_red', name: 'Czerwony Toronto Red', hex: '#c81e24', metalness: 0.78, roughness: 0.2, price: 4500 },
    { id: 'bmw_skyscraper_grey', name: 'Srebrny Skyscraper Grey', hex: '#9ca3af', metalness: 0.85, roughness: 0.18, price: 4500 },
    { id: 'bmw_frozen_matte', name: 'Matowy Frozen', hex: '#3b4654', metalness: 0.45, roughness: 0.62, price: 14000, isMatte: true, allowCustomHue: true },
    { id: 'bmw_individual', name: 'BMW Individual', hex: '#14532d', metalness: 0.86, roughness: 0.18, price: 18000, allowCustomHue: true },
  ],
  wheelSizes: [
    { sizeInch: 18, label: '18 cali', price: 0 },
    { sizeInch: 19, label: '19 cali', price: 2500 },
    { sizeInch: 20, label: '20 cali', price: 4500 },
    { sizeInch: 21, label: '21 cali', price: 6500 },
    { sizeInch: 22, label: '22 cale', price: 9000 },
  ],
  wheelPatterns: [
    { id: 'bmw_aero', name: 'Aerodynamiczne Bicolor', spokeStyle: 'classic', price: 0 },
    { id: 'bmw_vspoke', name: 'V-Spoke Luxury', spokeStyle: 'multispoke', price: 0 },
    { id: 'bmw_m_double', name: 'M Double-Spoke', spokeStyle: 'mesh', price: 0 },
    { id: 'bmw_m_forged', name: 'Kute BMW M Performance', spokeStyle: 'sport', price: 0 },
  ],
  wheelFinishes: [
    { id: 'bmw_wf_silver', name: 'Srebrne standardowe', hex: '#cbd5e1', price: 0 },
    { id: 'bmw_wf_black', name: 'Czarne wykończenie felg', hex: '#18181b', price: 1000 },
    { id: 'bmw_wf_m_perf', name: 'BMW M Performance', hex: '#27272a', price: 3500, isSportAccent: true },
  ],
  upholsteries: [
    { id: 'bmw_cloth_black', name: 'Materiałowa czarna', hex: '#1f2329', accentHex: '#475569', material: 'cloth', price: 0 },
    { id: 'bmw_veganza', name: 'Skóra Veganza', hex: '#262930', accentHex: '#64748b', material: 'eco_leather', price: 3500 },
    { id: 'bmw_vernasca', name: 'Skóra Vernasca', hex: '#181a1f', accentHex: '#94a3b8', material: 'leather', price: 6000 },
    { id: 'bmw_merino', name: 'Skóra Merino', hex: '#5c2d16', accentHex: '#c27849', material: 'leather', price: 10000 },
    { id: 'bmw_merino_indiv', name: 'Skóra Merino Individual', hex: '#2d1c2e', accentHex: '#d4af37', material: 'exclusive', price: 14000, allowCustomColor: true },
    { id: 'bmw_m_sport_uph', name: 'Tapicerka sportowa M', hex: '#16181f', accentHex: '#dc2626', material: 'alcantara', price: 7000 },
    { id: 'bmw_bicolor', name: 'Wnętrze dwukolorowe', hex: '#9a3412', accentHex: '#18181b', material: 'leather', price: 3000 },
  ],
  extras: [
    { id: 'bmw_pkg_msport', name: 'Pakiet M Sport', price: 14000, category: 'exterior', exclusiveGroup: 'bmw_m_pkg' },
    { id: 'bmw_pkg_msport_pro', name: 'Pakiet M Sport Pro', price: 19000, category: 'exterior', exclusiveGroup: 'bmw_m_pkg' },
    { id: 'bmw_shadow_line', name: 'Pakiet Shadow Line', price: 4000, category: 'exterior' },
    { id: 'bmw_pkg_carbon', name: 'Pakiet Carbon', price: 12000, category: 'exterior' },
    { id: 'bmw_pano_roof', name: 'Panoramiczny dach', price: 7000, category: 'exterior', exclusiveGroup: 'bmw_roof' },
    { id: 'bmw_sky_lounge', name: 'Szklany dach Sky Lounge', price: 12000, category: 'exterior', exclusiveGroup: 'bmw_roof' },
    { id: 'bmw_led_adapt', name: 'Reflektory adaptacyjne LED', price: 4500, category: 'tech', exclusiveGroup: 'bmw_lights' },
    { id: 'bmw_laserlight', name: 'Reflektory BMW Laserlight', price: 8000, category: 'tech', exclusiveGroup: 'bmw_lights' },
    { id: 'bmw_cam_360', name: 'Kamery 360°', price: 4500, category: 'tech' },
    { id: 'bmw_park_plus', name: 'Asystent parkowania Plus', price: 3500, category: 'tech' },
    { id: 'bmw_acc', name: 'Adaptacyjny tempomat', price: 4500, category: 'tech', exclusiveGroup: 'bmw_assist' },
    { id: 'bmw_drive_pro', name: 'Asystent jazdy Professional', price: 7000, category: 'tech', exclusiveGroup: 'bmw_assist' },
    { id: 'bmw_hud', name: 'Wyświetlacz Head-Up', price: 4000, category: 'tech' },
    { id: 'bmw_harman', name: 'System audio Harman Kardon', price: 5000, category: 'tech', exclusiveGroup: 'bmw_audio' },
    { id: 'bmw_bw', name: 'System audio Bowers & Wilkins', price: 10000, category: 'tech', exclusiveGroup: 'bmw_audio' },
    { id: 'bmw_ambient', name: 'Oświetlenie ambient', price: 1500, category: 'interior' },
    { id: 'bmw_m_seats', name: 'Fotele sportowe M', price: 4000, category: 'comfort', exclusiveGroup: 'bmw_seat_type' },
    { id: 'bmw_comfort_massage', name: 'Fotele komfortowe z masażem', price: 7000, category: 'comfort', exclusiveGroup: 'bmw_seat_type' },
    { id: 'bmw_vent_seats', name: 'Wentylowane fotele', price: 3000, category: 'comfort' },
    { id: 'bmw_heated_all', name: 'Podgrzewane fotele przednie i tylne', price: 3000, category: 'comfort' },
    { id: 'bmw_m_wheel', name: 'Kierownica M', price: 2000, category: 'interior' },
    { id: 'bmw_adapt_susp', name: 'Zawieszenie adaptacyjne', price: 6000, category: 'tech' },
    { id: 'bmw_m_brakes', name: 'Sportowy układ hamulcowy M', price: 8000, category: 'exterior' },
    { id: 'bmw_towbar', name: 'Hak holowniczy elektryczny', price: 4000, category: 'exterior' },
  ],
  extrasSectionTitle: 'Dodatkowe wyposażenie BMW',
};

// ============================================================================
// 4. VOLKSWAGEN — EXACT CONFIGURATOR PRICING CATALOG
// ============================================================================
export const VOLKSWAGEN_CATALOG: BrandCatalogConfig = {
  brand: 'Volkswagen',
  paints: [
    { id: 'vw_pure_white', name: 'Biały Pure', hex: '#f4f6f8', metalness: 0.18, roughness: 0.24, price: 0 },
    { id: 'vw_urano_grey', name: 'Szary Urano', hex: '#4a5058', metalness: 0.22, roughness: 0.26, price: 0 },
    { id: 'vw_grenadilla_black', name: 'Czarny Grenadilla metalik', hex: '#14171c', metalness: 0.78, roughness: 0.2, price: 3500 },
    { id: 'vw_oyster_silver', name: 'Srebrny Oyster metalik', hex: '#c2c8d0', metalness: 0.84, roughness: 0.18, price: 3500 },
    { id: 'vw_blue_metallic', name: 'Niebieski metalik', hex: '#1d4ed8', metalness: 0.76, roughness: 0.2, price: 3500 },
    { id: 'vw_dolphin_grey', name: 'Szary Dolphin metalik', hex: '#5f6975', metalness: 0.74, roughness: 0.22, price: 3500 },
    { id: 'vw_kings_red', name: "Czerwony King's Red metalik", hex: '#b91c1c', metalness: 0.78, roughness: 0.2, price: 4500 },
    { id: 'vw_oryx_white', name: 'Biały Oryx perłowy', hex: '#eef1f6', metalness: 0.58, roughness: 0.16, price: 5500 },
    { id: 'vw_rline_special', name: 'Lakier specjalny R-Line', hex: '#0259b5', metalness: 0.84, roughness: 0.18, price: 7000, allowCustomHue: true },
    { id: 'vw_matte', name: 'Lakier matowy', hex: '#374151', metalness: 0.45, roughness: 0.62, price: 10000, isMatte: true, allowCustomHue: true },
  ],
  wheelSizes: [
    { sizeInch: 16, label: '16 cali', price: 0 },
    { sizeInch: 17, label: '17 cali', price: 1500 },
    { sizeInch: 18, label: '18 cali', price: 2800 },
    { sizeInch: 19, label: '19 cali', price: 4500 },
    { sizeInch: 20, label: '20 cali', price: 6000 },
    { sizeInch: 21, label: '21 cali', price: 8000 },
    { sizeInch: 22, label: '22 cale', price: 10000 },
  ],
  wheelPatterns: [
    { id: 'vw_aero', name: 'Aero Classic', spokeStyle: 'classic', price: 0 },
    { id: 'vw_diamond', name: 'Diamond-Cut Multi', spokeStyle: 'multispoke', price: 0 },
    { id: 'vw_rline_pattern', name: 'R-Line Valencia / Coventry', spokeStyle: 'mesh', price: 0 },
    { id: 'vw_r_estori', name: 'Volkswagen R Estoril / Warmenau', spokeStyle: 'sport', price: 0 },
  ],
  wheelFinishes: [
    { id: 'vw_wf_silver', name: 'Srebrne standardowe', hex: '#cbd5e1', price: 0 },
    { id: 'vw_wf_black', name: 'Felgi czarne', hex: '#18181b', price: 800 },
    { id: 'vw_wf_black_pol', name: 'Felgi czarne polerowane', hex: '#27272a', price: 1500 },
    { id: 'vw_wf_rline', name: 'Felgi sportowe R-Line', hex: '#334155', price: 2500 },
    { id: 'vw_wf_r', name: 'Felgi Volkswagen R', hex: '#1e3a8a', price: 3500, isSportAccent: true },
  ],
  upholsteries: [
    { id: 'vw_cloth_black', name: 'Tapicerka materiałowa czarna', hex: '#1f2329', accentHex: '#475569', material: 'cloth', price: 0 },
    { id: 'vw_cloth_grey', name: 'Tapicerka materiałowa szara', hex: '#525866', accentHex: '#94a3b8', material: 'cloth', price: 0 },
    { id: 'vw_artvelours', name: 'Tapicerka ArtVelours', hex: '#272a34', accentHex: '#64748b', material: 'alcantara', price: 3500 },
    { id: 'vw_vienna', name: 'Skóra Vienna', hex: '#181a1f', accentHex: '#6b7280', material: 'leather', price: 6000 },
    { id: 'vw_nappa', name: 'Skóra Nappa', hex: '#121418', accentHex: '#a1a1aa', material: 'exclusive', price: 9000 },
    { id: 'vw_gti_sport', name: 'Tapicerka sportowa GTI', hex: '#1c1e24', accentHex: '#dc2626', material: 'cloth', price: 5000 },
    { id: 'vw_rline_uph', name: 'Tapicerka R-Line', hex: '#1a1d24', accentHex: '#2563eb', material: 'alcantara', price: 4500 },
    { id: 'vw_bicolor', name: 'Wnętrze dwukolorowe', hex: '#7c2d12', accentHex: '#1e293b', material: 'leather', price: 3000 },
    { id: 'vw_black_trim', name: 'Czarne wykończenie wnętrza', hex: '#14161a', accentHex: '#334155', material: 'eco_leather', price: 1500 },
  ],
  extras: [
    // Trim packages (mutually exclusive to prevent double counting)
    { id: 'vw_pkg_life_plus', name: 'Pakiet Life Plus', price: 4000, category: 'exterior', exclusiveGroup: 'vw_trim_pkg' },
    { id: 'vw_pkg_style', name: 'Pakiet Style', price: 7000, category: 'exterior', exclusiveGroup: 'vw_trim_pkg' },
    { id: 'vw_pkg_rline', name: 'Pakiet R-Line', price: 12000, category: 'exterior', exclusiveGroup: 'vw_trim_pkg' },
    { id: 'vw_pkg_gti', name: 'Pakiet sportowy GTI', price: 9000, category: 'exterior', exclusiveGroup: 'vw_trim_pkg' },
    { id: 'vw_pkg_r', name: 'Pakiet sportowy R', price: 14000, category: 'exterior', exclusiveGroup: 'vw_trim_pkg' },
    { id: 'vw_pkg_black_style', name: 'Pakiet Black Style', price: 5000, category: 'exterior', exclusiveGroup: 'vw_black_pkg' },
    { id: 'vw_pkg_black_ed', name: 'Pakiet Black Edition', price: 8000, category: 'exterior', exclusiveGroup: 'vw_black_pkg' },

    // Standard / Comfort / Tech / Sport extras
    { id: 'vw_pano_roof', name: 'Dach panoramiczny', price: 6000, category: 'exterior', exclusiveGroup: 'vw_roof' },
    { id: 'vw_iq_light', name: 'Reflektory IQ.LIGHT LED Matrix', price: 5500, category: 'tech' },
    { id: 'vw_led_rear', name: 'Tylne światła LED z dynamicznymi kierunkowskazami', price: 2000, category: 'exterior' },
    { id: 'vw_tinted', name: 'Przyciemniane szyby', price: 1500, category: 'exterior' },
    { id: 'vw_elec_tailgate', name: 'Elektrycznie otwierana klapa bagażnika', price: 2500, category: 'comfort' },
    { id: 'vw_towbar', name: 'Hak holowniczy elektryczny', price: 4000, category: 'exterior' },
    { id: 'vw_cam_rear', name: 'Kamera cofania', price: 1500, category: 'tech', exclusiveGroup: 'vw_cam' },
    { id: 'vw_cam_360', name: 'Kamery 360°', price: 4000, category: 'tech', exclusiveGroup: 'vw_cam' },
    { id: 'vw_park_assist', name: 'Asystent parkowania', price: 2500, category: 'tech' },
    { id: 'vw_acc', name: 'Adaptacyjny tempomat ACC', price: 2500, category: 'tech', exclusiveGroup: 'vw_assist' },
    { id: 'vw_travel_assist', name: 'Travel Assist', price: 3500, category: 'tech', exclusiveGroup: 'vw_assist' },
    { id: 'vw_hud', name: 'Wyświetlacz Head-Up', price: 3000, category: 'tech' },
    { id: 'vw_digital_cockpit', name: 'Cyfrowe zegary Digital Cockpit Pro', price: 2000, category: 'tech' },
    { id: 'vw_harman', name: 'System audio Harman Kardon', price: 5000, category: 'tech', exclusiveGroup: 'vw_audio' },
    { id: 'vw_ambient', name: 'Oświetlenie ambient', price: 1500, category: 'interior' },
    { id: 'vw_ergoactive', name: 'Fotele ergoActive z masażem', price: 5000, category: 'comfort' },
    { id: 'vw_heated_front', name: 'Podgrzewane fotele przednie', price: 1500, category: 'comfort' },
    { id: 'vw_heated_rear', name: 'Podgrzewane fotele tylne', price: 1500, category: 'comfort' },
    { id: 'vw_vent_seats', name: 'Wentylowane fotele', price: 2500, category: 'comfort' },
    { id: 'vw_sport_wheel', name: 'Kierownica sportowa', price: 1500, category: 'interior' },
    { id: 'vw_dcc', name: 'Zawieszenie adaptacyjne DCC', price: 5000, category: 'tech' },
    { id: 'vw_sport_brakes', name: 'Sportowy układ hamulcowy', price: 6000, category: 'exterior' },
    { id: 'vw_sport_exhaust', name: 'Sportowy układ wydechowy', price: 5000, category: 'exterior' },

    // Dedicated ID. electric extras (separate UI section!)
    { id: 'vw_id_heatpump', name: 'Pompa ciepła', price: 5000, category: 'ev' },
    { id: 'vw_id_obc', name: 'Ładowarka pokładowa o zwiększonej mocy', price: 3000, category: 'ev' },
    { id: 'vw_id_cable', name: 'Kabel do ładowania', price: 1000, category: 'ev' },
    { id: 'vw_id_comfort_heat', name: 'Pakiet komfortowego ogrzewania', price: 2500, category: 'ev' },
    { id: 'vw_id_audio_prem', name: 'System audio Premium', price: 5000, category: 'ev', exclusiveGroup: 'vw_audio' },
    { id: 'vw_id_smart_glass', name: 'Panoramiczny dach Smart Glass', price: 8000, category: 'ev', exclusiveGroup: 'vw_roof' },
    { id: 'vw_id_design_plus', name: 'Pakiet Design Plus', price: 7000, category: 'ev' },
  ],
  extrasSectionTitle: 'Dodatkowe wyposażenie Volkswagen',
  evSectionTitle: 'Dodatki do samochodów elektrycznych ID.',
};

// ============================================================================
// 5. RENAULT — EXACT CONFIGURATOR PRICING CATALOG
// ============================================================================
export const RENAULT_CATALOG: BrandCatalogConfig = {
  brand: 'Renault',
  paints: [
    { id: 'ren_glacier_white', name: 'Biały Glacier', hex: '#f4f6f8', metalness: 0.18, roughness: 0.24, price: 0 },
    { id: 'ren_pearl_white', name: 'Biały Pearl', hex: '#eef2f6', metalness: 0.58, roughness: 0.16, price: 3500 },
    { id: 'ren_etoile_black', name: 'Czarny Etoilé', hex: '#14171c', metalness: 0.8, roughness: 0.2, price: 3500 },
    { id: 'ren_cassiopee_grey', name: 'Szary Cassiopée', hex: '#5b636e', metalness: 0.76, roughness: 0.22, price: 3500 },
    { id: 'ren_rafale_grey', name: 'Szary Rafale', hex: '#8c96a4', metalness: 0.65, roughness: 0.22, price: 3500 },
    { id: 'ren_iron_blue', name: 'Niebieski Iron', hex: '#1254a8', metalness: 0.82, roughness: 0.18, price: 3500 },
    { id: 'ren_flame_red', name: 'Czerwony Flame', hex: '#c81e24', metalness: 0.8, roughness: 0.2, price: 4500 },
    { id: 'ren_special_green', name: 'Zielony specjalny', hex: '#1f6f54', metalness: 0.78, roughness: 0.2, price: 4500 },
    { id: 'ren_matte', name: 'Lakier matowy', hex: '#3e4756', metalness: 0.45, roughness: 0.62, price: 9000, isMatte: true, allowCustomHue: true },
  ],
  wheelSizes: [
    { sizeInch: 16, label: '16 cali', price: 0 },
    { sizeInch: 17, label: '17 cali', price: 1500 },
    { sizeInch: 18, label: '18 cali', price: 2800 },
    { sizeInch: 19, label: '19 cali', price: 4000 },
    { sizeInch: 20, label: '20 cali', price: 5500 },
    { sizeInch: 21, label: '21 cali', price: 7000 },
    { sizeInch: 22, label: '22 cale', price: 9000 },
  ],
  wheelPatterns: [
    { id: 'ren_aero', name: 'Aero Evolution', spokeStyle: 'classic', price: 0 },
    { id: 'ren_techno', name: 'Diamentowane Techno', spokeStyle: 'multispoke', price: 0 },
    { id: 'ren_alpine', name: 'Sportowe esprit Alpine', spokeStyle: 'sport', price: 0 },
  ],
  wheelFinishes: [
    { id: 'ren_wf_silver', name: 'Srebrne standardowe', hex: '#cbd5e1', price: 0 },
    { id: 'ren_wf_black', name: 'Felgi czarne', hex: '#18181b', price: 800 },
    { id: 'ren_wf_black_pol', name: 'Felgi czarne polerowane', hex: '#27272a', price: 1500 },
    { id: 'ren_wf_alpine', name: 'Felgi sportowe esprit Alpine', hex: '#1e3a8a', price: 2500, isSportAccent: true },
  ],
  upholsteries: [
    { id: 'ren_cloth_black', name: 'Tapicerka materiałowa czarna', hex: '#1f2329', accentHex: '#475569', material: 'cloth', price: 0 },
    { id: 'ren_cloth_grey', name: 'Tapicerka materiałowa szara', hex: '#525866', accentHex: '#94a3b8', material: 'cloth', price: 0 },
    { id: 'ren_cloth_prem', name: 'Tapicerka materiałowa premium', hex: '#2c313b', accentHex: '#94a3b8', material: 'cloth', price: 2000 },
    { id: 'ren_eco', name: 'Tapicerka ekologiczna', hex: '#1e2228', accentHex: '#64748b', material: 'eco_leather', price: 3000 },
    { id: 'ren_leather', name: 'Skóra naturalna', hex: '#17191e', accentHex: '#71717a', material: 'leather', price: 6000 },
    { id: 'ren_nappa', name: 'Skóra Nappa', hex: '#111318', accentHex: '#d4af37', material: 'exclusive', price: 8500 },
    { id: 'ren_alpine_uph', name: 'Tapicerka esprit Alpine', hex: '#171c28', accentHex: '#2563eb', material: 'alcantara', price: 5000 },
    { id: 'ren_bicolor', name: 'Wnętrze dwukolorowe', hex: '#6f4228', accentHex: '#18181b', material: 'leather', price: 2500 },
    { id: 'ren_black_trim', name: 'Czarne wykończenie wnętrza', hex: '#14161a', accentHex: '#334155', material: 'eco_leather', price: 1200 },
  ],
  extras: [
    // Trim packages (mutually exclusive)
    { id: 'ren_pkg_evo_plus', name: 'Pakiet Evolution Plus', price: 4000, category: 'exterior', exclusiveGroup: 'ren_trim_pkg' },
    { id: 'ren_pkg_techno', name: 'Pakiet Techno', price: 7000, category: 'exterior', exclusiveGroup: 'ren_trim_pkg' },
    { id: 'ren_pkg_alpine', name: 'Pakiet Esprit Alpine', price: 12000, category: 'exterior', exclusiveGroup: 'ren_trim_pkg' },
    { id: 'ren_pkg_sport_design', name: 'Pakiet Sport Design', price: 5000, category: 'exterior' },
    { id: 'ren_pkg_black', name: 'Pakiet Black', price: 3500, category: 'exterior' },
    { id: 'ren_pkg_comfort', name: 'Pakiet Comfort', price: 4500, category: 'comfort' },
    { id: 'ren_pkg_safety', name: 'Pakiet Safety', price: 5000, category: 'tech' },

    // Standard equipment
    { id: 'ren_pano_roof', name: 'Panoramiczny dach', price: 6000, category: 'exterior', exclusiveGroup: 'ren_roof' },
    { id: 'ren_solarbay', name: 'Dach panoramiczny Solarbay', price: 8000, category: 'exterior', exclusiveGroup: 'ren_roof' },
    { id: 'ren_matrix_led', name: 'Reflektory LED Matrix Vision', price: 5000, category: 'tech' },
    { id: 'ren_led_rear', name: 'Tylne światła LED', price: 1500, category: 'exterior' },
    { id: 'ren_tinted', name: 'Przyciemniane szyby', price: 1200, category: 'exterior' },
    { id: 'ren_elec_tailgate', name: 'Elektryczna klapa bagażnika', price: 2500, category: 'comfort' },
    { id: 'ren_cam_rear', name: 'Kamera cofania', price: 1500, category: 'tech', exclusiveGroup: 'ren_cam' },
    { id: 'ren_cam_360', name: 'Kamery 360°', price: 3500, category: 'tech', exclusiveGroup: 'ren_cam' },
    { id: 'ren_sensors_360', name: 'Czujniki parkowania 360°', price: 2000, category: 'tech' },
    { id: 'ren_park_assist', name: 'Asystent parkowania', price: 2500, category: 'tech' },
    { id: 'ren_acc', name: 'Adaptacyjny tempomat', price: 2500, category: 'tech' },
    { id: 'ren_lane_keep', name: 'System utrzymywania pasa ruchu', price: 1500, category: 'tech' },
    { id: 'ren_blind_spot', name: 'System monitorowania martwego pola', price: 1800, category: 'tech' },
    { id: 'ren_hud', name: 'Wyświetlacz Head-Up', price: 2500, category: 'tech' },
    { id: 'ren_digital_cluster', name: 'Cyfrowe zegary', price: 1500, category: 'tech' },
    { id: 'ren_harman', name: 'System audio Harman Kardon', price: 5000, category: 'tech', exclusiveGroup: 'ren_audio' },
    { id: 'ren_ambient', name: 'Oświetlenie ambient', price: 1500, category: 'interior' },
    { id: 'ren_wireless_charger', name: 'Bezprzewodowa ładowarka telefonu', price: 800, category: 'comfort' },
    { id: 'ren_heated_front', name: 'Podgrzewane fotele przednie', price: 1500, category: 'comfort' },
    { id: 'ren_heated_wheel', name: 'Podgrzewana kierownica', price: 900, category: 'comfort' },
    { id: 'ren_vent_seats', name: 'Wentylowane fotele', price: 2500, category: 'comfort' },
    { id: 'ren_massage_seats', name: 'Fotele z masażem', price: 3500, category: 'comfort' },
    { id: 'ren_sport_wheel', name: 'Kierownica sportowa', price: 1500, category: 'interior' },
    { id: 'ren_adapt_susp', name: 'Zawieszenie adaptacyjne', price: 5000, category: 'tech' },
    { id: 'ren_towbar', name: 'Hak holowniczy', price: 3000, category: 'utility' },

    // Dedicated E-Tech electric options (separate UI section!)
    { id: 'ren_ev_heatpump', name: 'Pompa ciepła', price: 4500, category: 'ev' },
    { id: 'ren_ev_obc', name: 'Ładowarka pokładowa o zwiększonej mocy', price: 3000, category: 'ev' },
    { id: 'ren_ev_cable', name: 'Kabel do ładowania', price: 1000, category: 'ev' },
    { id: 'ren_ev_battery_temp', name: 'System zarządzania temperaturą akumulatora', price: 2000, category: 'ev' },
    { id: 'ren_ev_winter', name: 'Pakiet zimowy', price: 2500, category: 'ev' },
    { id: 'ren_ev_v2l', name: 'Ładowanie dwukierunkowe V2L', price: 2500, category: 'ev' },
    { id: 'ren_ev_pano', name: 'Panoramiczny dach E-Tech', price: 6000, category: 'ev', exclusiveGroup: 'ren_roof' },
    { id: 'ren_ev_audio_prem', name: 'System audio Premium', price: 4500, category: 'ev', exclusiveGroup: 'ren_audio' },

    // Practical family & commercial van options (Kangoo / Grand Kangoo / Trafic)
    { id: 'ren_util_extra_seats', name: 'Dodatkowy rząd siedzeń (7–9 miejsc)', price: 4500, category: 'utility' },
    { id: 'ren_util_dual_sliding', name: 'Podwójne drzwi przesuwne (lewe i prawe)', price: 2800, category: 'utility', exclusiveGroup: 'ren_sliding' },
    { id: 'ren_util_elec_sliding', name: 'Elektryczne drzwi przesuwne', price: 4200, category: 'utility', exclusiveGroup: 'ren_sliding' },
    { id: 'ren_util_modular_rails', name: 'Modułowe relingi dachowe i przegroda bagażu', price: 1600, category: 'utility' },
    { id: 'ren_util_vip_table', name: 'Przesuwne fotele na szynach ze stolikiem VIP', price: 3800, category: 'utility' },
  ],
  extrasSectionTitle: 'Dodatkowe wyposażenie Renault',
  evSectionTitle: 'Dodatki do modeli elektrycznych E-Tech',
  utilitySectionTitle: 'Opcje praktyczne (rodzinne i dostawcze)',
};

// ============================================================================
// BMW ELIGIBILITY & 21 MODELS
// ============================================================================
const BMW_WF_STD = ['bmw_wf_silver', 'bmw_wf_black'];
const BMW_WF_SPORT = ['bmw_wf_silver', 'bmw_wf_black', 'bmw_wf_m_perf'];
const BMW_WF_M = ['bmw_wf_black', 'bmw_wf_m_perf'];

const BMW_UPH_COMPACT = ['bmw_cloth_black', 'bmw_veganza', 'bmw_vernasca', 'bmw_bicolor'];
const BMW_UPH_LUX = ['bmw_veganza', 'bmw_vernasca', 'bmw_merino', 'bmw_merino_indiv', 'bmw_bicolor'];
const BMW_UPH_M = ['bmw_vernasca', 'bmw_merino', 'bmw_merino_indiv', 'bmw_m_sport_uph', 'bmw_bicolor'];

const BMW_EXT_COMPACT = [
  'bmw_pkg_msport', 'bmw_pkg_msport_pro', 'bmw_shadow_line', 'bmw_pano_roof',
  'bmw_led_adapt', 'bmw_cam_360', 'bmw_park_plus', 'bmw_acc', 'bmw_drive_pro',
  'bmw_hud', 'bmw_harman', 'bmw_ambient', 'bmw_m_seats', 'bmw_heated_all',
  'bmw_m_wheel', 'bmw_adapt_susp', 'bmw_towbar',
];
const BMW_EXT_EXECUTIVE = [
  'bmw_pkg_msport', 'bmw_pkg_msport_pro', 'bmw_shadow_line', 'bmw_pano_roof', 'bmw_sky_lounge',
  'bmw_led_adapt', 'bmw_laserlight', 'bmw_cam_360', 'bmw_park_plus', 'bmw_acc', 'bmw_drive_pro',
  'bmw_hud', 'bmw_harman', 'bmw_bw', 'bmw_ambient', 'bmw_m_seats', 'bmw_comfort_massage',
  'bmw_vent_seats', 'bmw_heated_all', 'bmw_m_wheel', 'bmw_adapt_susp', 'bmw_m_brakes', 'bmw_towbar',
];
const BMW_EXT_Z4 = [
  'bmw_pkg_msport', 'bmw_pkg_msport_pro', 'bmw_shadow_line', 'bmw_led_adapt',
  'bmw_cam_360', 'bmw_park_plus', 'bmw_acc', 'bmw_hud', 'bmw_harman',
  'bmw_ambient', 'bmw_m_seats', 'bmw_m_wheel', 'bmw_adapt_susp', 'bmw_m_brakes',
];
const BMW_EXT_M_COUPE = [
  'bmw_shadow_line', 'bmw_pkg_carbon', 'bmw_led_adapt', 'bmw_laserlight',
  'bmw_cam_360', 'bmw_park_plus', 'bmw_acc', 'bmw_drive_pro', 'bmw_hud',
  'bmw_harman', 'bmw_bw', 'bmw_ambient', 'bmw_m_seats', 'bmw_vent_seats',
  'bmw_m_wheel', 'bmw_adapt_susp', 'bmw_m_brakes',
];
const BMW_EXT_M_SUV = [
  'bmw_shadow_line', 'bmw_pkg_carbon', 'bmw_pano_roof', 'bmw_sky_lounge',
  'bmw_led_adapt', 'bmw_laserlight', 'bmw_cam_360', 'bmw_park_plus', 'bmw_acc',
  'bmw_drive_pro', 'bmw_hud', 'bmw_harman', 'bmw_bw', 'bmw_ambient',
  'bmw_m_seats', 'bmw_comfort_massage', 'bmw_vent_seats', 'bmw_heated_all',
  'bmw_m_wheel', 'bmw_adapt_susp', 'bmw_m_brakes', 'bmw_towbar',
];

export const BMW_MODELS: CarModelSpec[] = [
  // Standard X / Z
  {
    id: 'bmw_x5', brand: 'BMW', series: 'standard', seriesLabel: 'Modele BMW', model: 'X5',
    segment: 'Duży SUV', powertrain: '3.0 R6 / PHEV xDrive', drive: 'AWD', bodyType: 'suv',
    basePrice: 440000, baseHp: 298, monthlyUpkeep: 2800,
    trimLabels: ['Standard', 'xLine', 'M Sport', 'M Sport Pro'],
    description: 'Luksusowy SUV z napędem xDrive, zakrzywionym ekranem BMW Curved Display i wybitną dynamiką.',
    allowedWheelSizes: [19, 20, 21, 22], allowedWheelPatterns: ['bmw_aero', 'bmw_vspoke', 'bmw_m_double'],
    allowedWheelFinishes: BMW_WF_SPORT, allowedUpholsteryIds: BMW_UPH_LUX, allowedExtraIds: BMW_EXT_EXECUTIVE,
  },
  {
    id: 'bmw_x6', brand: 'BMW', series: 'standard', seriesLabel: 'Modele BMW', model: 'X6',
    segment: 'SUV Coupé', powertrain: '3.0 R6 MHEV xDrive', drive: 'AWD', bodyType: 'suv',
    basePrice: 460000, baseHp: 381, monthlyUpkeep: 2950,
    trimLabels: ['M Sport', 'M Sport Pro', 'Shadow Line', 'Individual'],
    description: 'Atletyczny Sports Activity Coupé z podświetlanym grillem Iconic Glow i opadającą linią dachu.',
    allowedWheelSizes: [20, 21, 22], allowedWheelPatterns: ['bmw_vspoke', 'bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_SPORT, allowedUpholsteryIds: BMW_UPH_LUX, allowedExtraIds: BMW_EXT_EXECUTIVE,
  },
  {
    id: 'bmw_x7', brand: 'BMW', series: 'standard', seriesLabel: 'Modele BMW', model: 'X7',
    segment: 'Pełnowymiarowy SUV', powertrain: '3.0 R6 / V8 xDrive', drive: 'AWD', bodyType: 'suv',
    basePrice: 530000, baseHp: 381, monthlyUpkeep: 3450,
    trimLabels: ['Design Pure', 'M Sport', 'M Sport Pro', 'Individual'],
    description: 'Flagowy 7-osobowy SUV BMW z dwuczęściowymi reflektorami i pneumatycznym zawieszeniem obu osi.',
    allowedWheelSizes: [21, 22], allowedWheelPatterns: ['bmw_vspoke', 'bmw_m_double'],
    allowedWheelFinishes: BMW_WF_SPORT, allowedUpholsteryIds: BMW_UPH_LUX, allowedExtraIds: BMW_EXT_EXECUTIVE,
  },
  {
    id: 'bmw_xm', brand: 'BMW', series: 'sport', seriesLabel: 'Modele BMW', model: 'XM',
    segment: 'Super-SUV PHEV', powertrain: '4.4 V8 M Hybrid xDrive', drive: 'AWD', bodyType: 'suv',
    basePrice: 690000, baseHp: 653, monthlyUpkeep: 4600,
    trimLabels: ['XM', 'Shadow Line', 'Carbon', 'Individual'],
    description: 'Ekstrawagancki hybrydowy SUV dywizji M z silnikiem V8 o łącznej mocy 653 KM.',
    allowedWheelSizes: [21, 22], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_SUV,
  },
  {
    id: 'bmw_z4', brand: 'BMW', series: 'sport', seriesLabel: 'Modele BMW', model: 'Z4',
    segment: 'Roadster', powertrain: '2.0 R4 / 3.0 R6 Turbo', drive: 'RWD', bodyType: 'coupe',
    basePrice: 245000, baseHp: 258, monthlyUpkeep: 1850,
    trimLabels: ['Advantage', 'M Sport', 'M Sport Pro', 'Final Edition'],
    description: 'Klasyczny dwuosobowy roadster z tylnym napędem, idealnym rozkładem mas 50:50 i miękkim dachem.',
    allowedWheelSizes: [18, 19], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_SPORT, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_Z4,
  },
  // Electric BMW i
  {
    id: 'bmw_ix1', brand: 'BMW', series: 'standard', seriesLabel: 'BMW i Elektryczne', model: 'iX1',
    segment: 'Kompaktowy SUV BEV', powertrain: 'Elektryczny (BEV)', drive: 'AWD', bodyType: 'suv',
    basePrice: 224000, baseHp: 204, monthlyUpkeep: 1150,
    trimLabels: ['Standard', 'xLine', 'M Sport', 'M Sport Pro'],
    description: 'Kompaktowy elektryczny SUV łączący zwinność miejską z nowoczesnym wnętrzem BMW OS 9.',
    allowedWheelSizes: [18, 19, 20], allowedWheelPatterns: ['bmw_aero', 'bmw_m_double'],
    allowedWheelFinishes: BMW_WF_STD, allowedUpholsteryIds: BMW_UPH_COMPACT, allowedExtraIds: BMW_EXT_COMPACT,
  },
  {
    id: 'bmw_ix2', brand: 'BMW', series: 'standard', seriesLabel: 'BMW i Elektryczne', model: 'iX2',
    segment: 'Kompaktowy SUV Coupé BEV', powertrain: 'Elektryczny (BEV)', drive: 'AWD', bodyType: 'suv',
    basePrice: 233000, baseHp: 204, monthlyUpkeep: 1200,
    trimLabels: ['Standard', 'M Sport', 'M Sport Pro', 'Shadow Line'],
    description: 'Dynamiczny elektryczny SUV Coupé o sportowej sylwetce i niskim współczynniku oporu powietrza.',
    allowedWheelSizes: [18, 19, 20], allowedWheelPatterns: ['bmw_aero', 'bmw_m_double'],
    allowedWheelFinishes: BMW_WF_STD, allowedUpholsteryIds: BMW_UPH_COMPACT, allowedExtraIds: BMW_EXT_COMPACT,
  },
  {
    id: 'bmw_ix3', brand: 'BMW', series: 'standard', seriesLabel: 'BMW i Elektryczne', model: 'iX3',
    segment: 'Średni SUV BEV', powertrain: 'Elektryczny (BEV)', drive: 'RWD', bodyType: 'suv',
    basePrice: 275000, baseHp: 286, monthlyUpkeep: 1400,
    trimLabels: ['Inspiring', 'Impressive', 'M Sport', 'Neue Klasse'],
    description: 'Elektryczny SUV klasy średniej o świetnym zasięgu i dopracowanym prowadzeniu BMW.',
    allowedWheelSizes: [19, 20, 21], allowedWheelPatterns: ['bmw_aero', 'bmw_m_double'],
    allowedWheelFinishes: BMW_WF_STD, allowedUpholsteryIds: BMW_UPH_COMPACT, allowedExtraIds: BMW_EXT_COMPACT,
  },
  {
    id: 'bmw_ix', brand: 'BMW', series: 'standard', seriesLabel: 'BMW i Elektryczne', model: 'iX',
    segment: 'Luksusowy SUV BEV', powertrain: 'Dual-Motor BEV xDrive', drive: 'AWD', bodyType: 'suv',
    basePrice: 376000, baseHp: 523, monthlyUpkeep: 2100,
    trimLabels: ['xDrive40', 'xDrive50', 'Sport', 'Individual'],
    description: 'Technologiczny okręt flagowy BMW i z minimalistycznym salonowym wnętrzem i kryształowym sterowaniem.',
    allowedWheelSizes: [20, 21, 22], allowedWheelPatterns: ['bmw_aero', 'bmw_vspoke'],
    allowedWheelFinishes: BMW_WF_STD, allowedUpholsteryIds: BMW_UPH_LUX, allowedExtraIds: BMW_EXT_EXECUTIVE,
  },
  {
    id: 'bmw_i4', brand: 'BMW', series: 'standard', seriesLabel: 'BMW i Elektryczne', model: 'i4',
    segment: 'Gran Coupé BEV', powertrain: 'Elektryczny (BEV)', drive: 'RWD', bodyType: 'coupe',
    basePrice: 248000, baseHp: 340, monthlyUpkeep: 1350,
    trimLabels: ['eDrive35', 'eDrive40', 'M Sport', 'M50 Style'],
    description: 'Elektryczne czterodrzwiowe Gran Coupé o nisko położonym środku ciężkości i precyzyjnym układzie kierowniczym.',
    allowedWheelSizes: [18, 19, 20], allowedWheelPatterns: ['bmw_aero', 'bmw_m_double'],
    allowedWheelFinishes: BMW_WF_SPORT, allowedUpholsteryIds: BMW_UPH_COMPACT, allowedExtraIds: BMW_EXT_COMPACT,
  },
  {
    id: 'bmw_i5', brand: 'BMW', series: 'standard', seriesLabel: 'BMW i Elektryczne', model: 'i5',
    segment: 'Klasa wyższa BEV', powertrain: 'Elektryczny (BEV)', drive: 'RWD', bodyType: 'sedan',
    basePrice: 337000, baseHp: 340, monthlyUpkeep: 1800,
    trimLabels: ['Standard', 'M Sport', 'M Sport Pro', 'Executive'],
    description: 'Biznesowa limuzyna elektryczna nowej generacji z paskiem interakcji BMW Interaction Bar.',
    allowedWheelSizes: [19, 20, 21], allowedWheelPatterns: ['bmw_aero', 'bmw_vspoke', 'bmw_m_double'],
    allowedWheelFinishes: BMW_WF_SPORT, allowedUpholsteryIds: BMW_UPH_LUX, allowedExtraIds: BMW_EXT_EXECUTIVE,
  },
  {
    id: 'bmw_i7', brand: 'BMW', series: 'luxury', seriesLabel: 'BMW i Elektryczne', model: 'i7',
    segment: 'Limuzyna luksusowa BEV', powertrain: 'Dual-Motor BEV xDrive', drive: 'AWD', bodyType: 'sedan',
    basePrice: 569000, baseHp: 544, monthlyUpkeep: 3200,
    trimLabels: ['eDrive50', 'xDrive60', 'M Sport', 'Executive Lounge'],
    description: 'Absolutnie bezgłośna limuzyna klasy luksusowej z kinowym komfortem drugiego rzędu i kryształowymi światłami.',
    allowedWheelSizes: [20, 21], allowedWheelPatterns: ['bmw_aero', 'bmw_vspoke', 'bmw_m_double'],
    allowedWheelFinishes: BMW_WF_STD, allowedUpholsteryIds: BMW_UPH_LUX, allowedExtraIds: BMW_EXT_EXECUTIVE,
  },
  // BMW M Sport Performance (9)
  {
    id: 'bmw_m2', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'M2',
    segment: 'Sportowe Coupé M', powertrain: '3.0 R6 Biturbo M', drive: 'RWD', bodyType: 'coupe',
    basePrice: 373000, baseHp: 480, monthlyUpkeep: 2800,
    trimLabels: ['M2', 'M Track', 'M Carbon', 'M Performance'],
    description: 'Kompaktowa legenda driftu z rzędową szóstką S58 o mocy 480 KM i czystym tylnym napędem.',
    allowedWheelSizes: [19, 20], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_COUPE,
  },
  {
    id: 'bmw_m3', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'M3',
    segment: 'Sportowy Sedan M', powertrain: '3.0 R6 Biturbo M xDrive', drive: 'AWD', bodyType: 'sedan',
    basePrice: 468000, baseHp: 530, monthlyUpkeep: 3350,
    trimLabels: ['M3', 'Competition', 'M Carbon', 'M Performance'],
    description: 'Wzór sportowego sedana: 530 KM, napęd M xDrive z trybem 2WD i karbonowy dach w standardzie.',
    allowedWheelSizes: [19, 20], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_COUPE,
  },
  {
    id: 'bmw_m4', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'M4',
    segment: 'Sportowe Coupé M', powertrain: '3.0 R6 Biturbo M xDrive', drive: 'AWD', bodyType: 'coupe',
    basePrice: 478000, baseHp: 530, monthlyUpkeep: 3450,
    trimLabels: ['M4', 'Competition', 'M Carbon', 'M Track'],
    description: 'Dwudrzwiowe coupé o torowej precyzji, agresywnych proporcjach i brutalnej elastyczności silnika S58.',
    allowedWheelSizes: [19, 20], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_COUPE,
  },
  {
    id: 'bmw_m5', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'M5',
    segment: 'Super-Sedan M V8', powertrain: '4.4 V8 M Hybrid xDrive', drive: 'AWD', bodyType: 'sedan',
    basePrice: 695000, baseHp: 727, monthlyUpkeep: 4800,
    trimLabels: ['M5', 'M Carbon', 'M Performance', 'Individual'],
    description: 'Nowa era ikony M5: podwójnie doładowane V8 wspomagane silnikiem elektrycznym — potężne 727 KM.',
    allowedWheelSizes: [20, 21], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_COUPE,
  },
  {
    id: 'bmw_m8', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'M8',
    segment: 'Super-GT Coupé M V8', powertrain: '4.4 V8 Biturbo M xDrive', drive: 'AWD', bodyType: 'supercar',
    basePrice: 750000, baseHp: 625, monthlyUpkeep: 5100,
    trimLabels: ['M8 Competition', 'M Carbon', 'M Performance', 'Individual'],
    description: 'Flagowe luksusowe Gran Turismo dywizji M z 625-konnym V8 i sprintem 0–100 km/h w 3,2 s.',
    allowedWheelSizes: [20], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_COUPE,
  },
  {
    id: 'bmw_x3_m', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'X3 M',
    segment: 'Kompaktowy SUV M', powertrain: '3.0 R6 Biturbo M xDrive', drive: 'AWD', bodyType: 'suv',
    basePrice: 650000, baseHp: 510, monthlyUpkeep: 4100,
    trimLabels: ['X3 M', 'Competition', 'M Carbon', 'M Performance'],
    description: 'Bezkompromisowy SUV średniej wielkości napędzany 510-konną rzędową szóstką M TwinPower Turbo.',
    allowedWheelSizes: [20, 21], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_SUV,
  },
  {
    id: 'bmw_x5_m', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'X5 M',
    segment: 'Super-SUV M V8', powertrain: '4.4 V8 Biturbo M xDrive', drive: 'AWD', bodyType: 'suv',
    basePrice: 770000, baseHp: 625, monthlyUpkeep: 5200,
    trimLabels: ['X5 M Competition', 'M Carbon', 'M Performance', 'Individual'],
    description: 'Potężny SUV o osiągach auta sportowego z silnikiem V8 625 KM i aktywnym dyferencjałem M.',
    allowedWheelSizes: [21, 22], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_SUV,
  },
  {
    id: 'bmw_x6_m', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'X6 M',
    segment: 'Super-SUV Coupé M V8', powertrain: '4.4 V8 Biturbo M xDrive', drive: 'AWD', bodyType: 'suv',
    basePrice: 770000, baseHp: 625, monthlyUpkeep: 5250,
    trimLabels: ['X6 M Competition', 'M Carbon', 'M Performance', 'Individual'],
    description: 'Najbardziej agresywny SUV Coupé BMW z 625-konnym V8, czterema wydechami M i karbonowymi detalami.',
    allowedWheelSizes: [21, 22], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_SUV,
  },
  {
    id: 'bmw_xm_label', brand: 'BMW', series: 'performance', seriesLabel: 'BMW M', model: 'XM Label',
    segment: 'Flagowy Super-SUV M', powertrain: '4.4 V8 M Hybrid Label', drive: 'AWD', bodyType: 'suv',
    basePrice: 750000, baseHp: 748, monthlyUpkeep: 5400,
    trimLabels: ['XM Label', 'Label Red', 'M Carbon', 'Individual'],
    description: 'Najmocniejszy seryjny samochód w historii BMW M — 748 KM i 1000 Nm momentu obrotowego.',
    allowedWheelSizes: [21, 22], allowedWheelPatterns: ['bmw_m_double', 'bmw_m_forged'],
    allowedWheelFinishes: BMW_WF_M, allowedUpholsteryIds: BMW_UPH_M, allowedExtraIds: BMW_EXT_M_SUV,
  },
];

// ============================================================================
// VOLKSWAGEN ELIGIBILITY & 24 MODELS
// ============================================================================
const VW_WF_SMALL = ['vw_wf_silver', 'vw_wf_black', 'vw_wf_black_pol'];
const VW_WF_STD = ['vw_wf_silver', 'vw_wf_black', 'vw_wf_black_pol', 'vw_wf_rline'];
const VW_WF_SPORT_R = ['vw_wf_black', 'vw_wf_black_pol', 'vw_wf_rline', 'vw_wf_r'];

const VW_UPH_SMALL = ['vw_cloth_black', 'vw_cloth_grey', 'vw_artvelours', 'vw_rline_uph', 'vw_black_trim'];
const VW_UPH_MID = ['vw_cloth_black', 'vw_cloth_grey', 'vw_artvelours', 'vw_vienna', 'vw_rline_uph', 'vw_bicolor', 'vw_black_trim'];
const VW_UPH_LUX = ['vw_artvelours', 'vw_vienna', 'vw_nappa', 'vw_rline_uph', 'vw_bicolor', 'vw_black_trim'];
const VW_UPH_GTI = ['vw_gti_sport', 'vw_artvelours', 'vw_vienna', 'vw_black_trim'];
const VW_UPH_R = ['vw_artvelours', 'vw_vienna', 'vw_nappa', 'vw_rline_uph', 'vw_black_trim'];

const VW_EXT_COMPACT = [
  'vw_pkg_life_plus', 'vw_pkg_style', 'vw_pkg_rline', 'vw_pkg_black_style',
  'vw_pano_roof', 'vw_iq_light', 'vw_led_rear', 'vw_tinted', 'vw_cam_rear',
  'vw_park_assist', 'vw_acc', 'vw_travel_assist', 'vw_digital_cockpit',
  'vw_harman', 'vw_ambient', 'vw_heated_front', 'vw_sport_wheel',
];
const VW_EXT_FAMILY = [
  'vw_pkg_life_plus', 'vw_pkg_style', 'vw_pkg_rline', 'vw_pkg_black_style', 'vw_pkg_black_ed',
  'vw_pano_roof', 'vw_iq_light', 'vw_led_rear', 'vw_tinted', 'vw_elec_tailgate', 'vw_towbar',
  'vw_cam_rear', 'vw_cam_360', 'vw_park_assist', 'vw_acc', 'vw_travel_assist', 'vw_hud',
  'vw_digital_cockpit', 'vw_harman', 'vw_ambient', 'vw_ergoactive', 'vw_heated_front',
  'vw_heated_rear', 'vw_vent_seats', 'vw_sport_wheel', 'vw_dcc',
];
const VW_EXT_ID_EV = [
  'vw_pkg_life_plus', 'vw_pkg_style', 'vw_pkg_black_style',
  'vw_iq_light', 'vw_led_rear', 'vw_tinted', 'vw_elec_tailgate', 'vw_towbar',
  'vw_cam_rear', 'vw_cam_360', 'vw_park_assist', 'vw_acc', 'vw_travel_assist', 'vw_hud',
  'vw_ambient', 'vw_ergoactive', 'vw_heated_front', 'vw_heated_rear', 'vw_vent_seats', 'vw_dcc',
  'vw_id_heatpump', 'vw_id_obc', 'vw_id_cable', 'vw_id_comfort_heat',
  'vw_id_audio_prem', 'vw_id_smart_glass', 'vw_id_design_plus',
];
const VW_EXT_GTI = [
  'vw_pkg_gti', 'vw_pkg_black_style', 'vw_pkg_black_ed',
  'vw_pano_roof', 'vw_iq_light', 'vw_led_rear', 'vw_tinted',
  'vw_cam_rear', 'vw_cam_360', 'vw_park_assist', 'vw_acc', 'vw_travel_assist', 'vw_hud',
  'vw_digital_cockpit', 'vw_harman', 'vw_ambient', 'vw_heated_front',
  'vw_sport_wheel', 'vw_dcc', 'vw_sport_brakes', 'vw_sport_exhaust',
];
const VW_EXT_R = [
  'vw_pkg_r', 'vw_pkg_black_style', 'vw_pkg_black_ed',
  'vw_pano_roof', 'vw_iq_light', 'vw_led_rear', 'vw_tinted', 'vw_elec_tailgate',
  'vw_cam_rear', 'vw_cam_360', 'vw_park_assist', 'vw_acc', 'vw_travel_assist', 'vw_hud',
  'vw_digital_cockpit', 'vw_harman', 'vw_ambient', 'vw_heated_front', 'vw_heated_rear',
  'vw_vent_seats', 'vw_sport_wheel', 'vw_dcc', 'vw_sport_brakes', 'vw_sport_exhaust',
];

export const VW_MODELS: CarModelSpec[] = [
  {
    id: 'vw_polo', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Polo',
    segment: 'Miejski Hatchback', powertrain: '1.0 TSI Benzyna', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 76590, baseHp: 95, monthlyUpkeep: 650,
    trimLabels: ['Life', 'Style', 'R-Line', 'Black'],
    description: 'Niezawodny miejski hatchback z oszczędnym silnikiem TSI i nowoczesnymi systemami bezpieczeństwa.',
    allowedWheelSizes: [16, 17], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_SMALL, allowedUpholsteryIds: VW_UPH_SMALL, allowedExtraIds: VW_EXT_COMPACT,
  },
  {
    id: 'vw_id_polo', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Elektryczne ID.', model: 'ID. Polo',
    segment: 'Miejski BEV', powertrain: 'Elektryczny (BEV)', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 99990, baseHp: 170, monthlyUpkeep: 620,
    trimLabels: ['ID. Life', 'ID. Style', 'Design Plus', 'Black'],
    description: 'Nowoczesny elektryczny hatchback miejski z rodziny ID. — zero emisji i świetna zwrotność.',
    allowedWheelSizes: [16, 17, 18], allowedWheelPatterns: ['vw_aero', 'vw_diamond'],
    allowedWheelFinishes: VW_WF_SMALL, allowedUpholsteryIds: VW_UPH_SMALL, allowedExtraIds: VW_EXT_ID_EV,
  },
  {
    id: 'vw_taigo', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Taigo',
    segment: 'Miejski SUV Coupé', powertrain: '1.0 / 1.5 TSI', drive: 'FWD', bodyType: 'suv',
    basePrice: 97190, baseHp: 115, monthlyUpkeep: 780,
    trimLabels: ['Life', 'Style', 'R-Line', 'Black Style'],
    description: 'Stylowy crossover o opadającej linii coupé z cyfrowym kokpitem i przestronnym bagażnikiem.',
    allowedWheelSizes: [16, 17, 18], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_SMALL, allowedExtraIds: VW_EXT_COMPACT,
  },
  {
    id: 'vw_tcross', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'T-Cross',
    segment: 'Kompaktowy Crossover', powertrain: '1.0 / 1.5 TSI', drive: 'FWD', bodyType: 'suv',
    basePrice: 104190, baseHp: 115, monthlyUpkeep: 800,
    trimLabels: ['Life', 'Style', 'R-Line', 'Black'],
    description: 'Wszechstronny miejski SUV z przesuwną tylną kanapą i doskonałą widocznością w mieście.',
    allowedWheelSizes: [16, 17, 18], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_SMALL, allowedExtraIds: VW_EXT_COMPACT,
  },
  {
    id: 'vw_id_cross', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Elektryczne ID.', model: 'ID. Cross',
    segment: 'Kompaktowy Crossover BEV', powertrain: 'Elektryczny (BEV)', drive: 'FWD', bodyType: 'suv',
    basePrice: 126190, baseHp: 204, monthlyUpkeep: 750,
    trimLabels: ['ID. Pro', 'Style', 'Design Plus', 'Black'],
    description: 'Kompaktowy crossover elektryczny łączący podwyższone nadwozie SUV z technologią ID.',
    allowedWheelSizes: [17, 18, 19], allowedWheelPatterns: ['vw_aero', 'vw_diamond'],
    allowedWheelFinishes: VW_WF_SMALL, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_ID_EV,
  },
  {
    id: 'vw_troc', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'T-Roc',
    segment: 'Kompaktowy SUV', powertrain: '1.5 TSI / 2.0 TDI', drive: 'FWD', bodyType: 'suv',
    basePrice: 131690, baseHp: 150, monthlyUpkeep: 980,
    trimLabels: ['Life', 'Style', 'R-Line', 'Black Edition'],
    description: 'Bestsellerowy SUV Volkswagena o wyrazistym designie i pewnym prowadzeniu na każdej drodze.',
    allowedWheelSizes: [17, 18, 19], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_FAMILY,
  },
  {
    id: 'vw_id3_neo', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Elektryczne ID.', model: 'ID.3 Neo',
    segment: 'Kompakt BEV', powertrain: 'Elektryczny (BEV)', drive: 'RWD', bodyType: 'hatchback',
    basePrice: 152990, baseHp: 204, monthlyUpkeep: 820,
    trimLabels: ['Pro', 'Pro S', 'Design Plus', 'Black'],
    description: 'Elektryczny kompakt nowej generacji z tylnym napędem, błyskawiczną reakcją i długim zasięgiem.',
    allowedWheelSizes: [18, 19, 20], allowedWheelPatterns: ['vw_aero', 'vw_diamond'],
    allowedWheelFinishes: VW_WF_SMALL, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_ID_EV,
  },
  {
    id: 'vw_golf', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Golf',
    segment: 'Kompakt', powertrain: '1.5 eTSI / 2.0 TDI', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 122090, baseHp: 150, monthlyUpkeep: 920,
    trimLabels: ['Life', 'Style', 'R-Line', 'Black Edition'],
    description: 'Ikona europejskiego segmentu C z dopracowanym zawieszeniem, reflektorami IQ.LIGHT i ergonomią.',
    allowedWheelSizes: [16, 17, 18], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_FAMILY,
  },
  {
    id: 'vw_golf_variant', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Golf Variant',
    segment: 'Kombi', powertrain: '1.5 eTSI / 2.0 TDI', drive: 'FWD', bodyType: 'sedan',
    basePrice: 125590, baseHp: 150, monthlyUpkeep: 950,
    trimLabels: ['Life', 'Style', 'R-Line', 'Black Edition'],
    description: 'Rodzinne kombi na bazie Golfa oferujące ponad 610 litrów bagażnika i niskie spalanie.',
    allowedWheelSizes: [16, 17, 18], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_FAMILY,
  },
  {
    id: 'vw_touran', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Touran',
    segment: 'Rodzinny Van MPV', powertrain: '1.5 TSI / 2.0 TDI', drive: 'FWD', bodyType: 'suv',
    basePrice: 145000, baseHp: 150, monthlyUpkeep: 1050,
    trimLabels: ['Comfortline', 'Highline', 'R-Line', 'Family'],
    description: 'Praktyczny 7-osobowy minivan z niezależnymi fotelami w drugim rzędzie i ogromną funkcjonalnością.',
    allowedWheelSizes: [16, 17, 18], allowedWheelPatterns: ['vw_aero', 'vw_diamond'],
    allowedWheelFinishes: VW_WF_SMALL, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_FAMILY,
  },
  {
    id: 'vw_tiguan', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Tiguan',
    segment: 'Średni SUV', powertrain: '1.5 eTSI / 2.0 TDI 4MOTION', drive: 'AWD', bodyType: 'suv',
    basePrice: 150790, baseHp: 150, monthlyUpkeep: 1180,
    trimLabels: ['Life', 'Elegance', 'R-Line', 'Black Edition'],
    description: 'Nowa generacja Tiguana z zawieszeniem DCC Pro, matrycowymi światłami HD i ogromnym komfortem.',
    allowedWheelSizes: [17, 18, 19, 20], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_FAMILY,
  },
  {
    id: 'vw_id_tiguan', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Elektryczne ID.', model: 'ID. Tiguan',
    segment: 'Średni SUV BEV', powertrain: 'Elektryczny (BEV)', drive: 'AWD', bodyType: 'suv',
    basePrice: 163390, baseHp: 286, monthlyUpkeep: 1050,
    trimLabels: ['ID. Life', 'ID. Style', 'Design Plus', 'Black'],
    description: 'Bezemisyjna odsłona najpopularniejszego SUV-a Volkswagena z szybkim ładowaniem i pompą ciepła.',
    allowedWheelSizes: [18, 19, 20], allowedWheelPatterns: ['vw_aero', 'vw_diamond'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_ID_EV,
  },
  {
    id: 'vw_id4', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Elektryczne ID.', model: 'ID.4',
    segment: 'Średni SUV BEV', powertrain: 'Elektryczny (BEV) GTX/Pro', drive: 'AWD', bodyType: 'suv',
    basePrice: 180000, baseHp: 286, monthlyUpkeep: 1100,
    trimLabels: ['Pro', 'Pro 4MOTION', 'Design Plus', 'Black'],
    description: 'Przestronny elektryczny SUV rodzinny na platformie MEB o zasięgu przekraczającym 540 km WLTP.',
    allowedWheelSizes: [19, 20, 21], allowedWheelPatterns: ['vw_aero', 'vw_diamond'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_MID, allowedExtraIds: VW_EXT_ID_EV,
  },
  {
    id: 'vw_tayron', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Tayron',
    segment: 'Duży SUV (7-os.)', powertrain: '2.0 TSI / TDI 4MOTION', drive: 'AWD', bodyType: 'suv',
    basePrice: 188190, baseHp: 193, monthlyUpkeep: 1450,
    trimLabels: ['Life', 'Elegance', 'R-Line', 'Black Edition'],
    description: 'Nowy, duży rodzinny SUV plasujący się między Tiguanem a Touaregiem — przestrzeń i klasa.',
    allowedWheelSizes: [18, 19, 20], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_LUX, allowedExtraIds: VW_EXT_FAMILY,
  },
  {
    id: 'vw_passat', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Passat',
    segment: 'Klasa średnia Kombi', powertrain: '1.5 eTSI / 2.0 TDI', drive: 'FWD', bodyType: 'sedan',
    basePrice: 175190, baseHp: 150, monthlyUpkeep: 1320,
    trimLabels: ['Business', 'Elegance', 'R-Line', 'Black Edition'],
    description: 'Król flot i tras autostradowych z fotelami ergoActive, zawieszeniem DCC i rekordowym bagażnikiem.',
    allowedWheelSizes: [17, 18, 19], allowedWheelPatterns: ['vw_aero', 'vw_diamond', 'vw_rline_pattern'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_LUX, allowedExtraIds: VW_EXT_FAMILY,
  },
  {
    id: 'vw_id7', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Elektryczne ID.', model: 'ID.7',
    segment: 'Klasa wyższa BEV', powertrain: 'Elektryczny (BEV)', drive: 'RWD', bodyType: 'sedan',
    basePrice: 197890, baseHp: 286, monthlyUpkeep: 1250,
    trimLabels: ['Pro', 'Pro S', 'Design Plus', 'Black'],
    description: 'Aerodynamiczna elektryczna limuzyna z zasięgiem ponad 620 km i elektrochromatycznym dachem Smart Glass.',
    allowedWheelSizes: [19, 20], allowedWheelPatterns: ['vw_aero', 'vw_diamond'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_LUX, allowedExtraIds: VW_EXT_ID_EV,
  },
  {
    id: 'vw_id7_tourer', brand: 'Volkswagen', series: 'standard', seriesLabel: 'Elektryczne ID.', model: 'ID.7 Tourer',
    segment: 'Klasa wyższa Kombi BEV', powertrain: 'Elektryczny (BEV)', drive: 'RWD', bodyType: 'sedan',
    basePrice: 201790, baseHp: 286, monthlyUpkeep: 1280,
    trimLabels: ['Pro', 'Pro S', 'Design Plus', 'Black'],
    description: 'Elektryczne kombi klasy wyższej łączące zasięg dalekodystansowy z ogromną przestrzenią bagażową.',
    allowedWheelSizes: [19, 20], allowedWheelPatterns: ['vw_aero', 'vw_diamond'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_LUX, allowedExtraIds: VW_EXT_ID_EV,
  },
  {
    id: 'vw_touareg', brand: 'Volkswagen', series: 'luxury', seriesLabel: 'Modele osobowe', model: 'Touareg',
    segment: 'Luksusowy Duży SUV', powertrain: '3.0 V6 TDI / eHybrid 4MOTION', drive: 'AWD', bodyType: 'suv',
    basePrice: 330000, baseHp: 286, monthlyUpkeep: 2450,
    trimLabels: ['Elegance', 'R-Line', 'Black Edition', 'Executive'],
    description: 'Flagowy luksusowy SUV z silnikiem V6, pneumatyką i reflektorami IQ.LIGHT HD Matrix.',
    allowedWheelSizes: [19, 20, 21, 22], allowedWheelPatterns: ['vw_diamond', 'vw_rline_pattern', 'vw_r_estori'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_LUX, allowedExtraIds: VW_EXT_FAMILY,
  },
  // Sport GTI & R (6)
  {
    id: 'vw_golf_gti', brand: 'Volkswagen', series: 'sport', seriesLabel: 'Sportowe GTI / R', model: 'Golf GTI',
    segment: 'Hot-Hatch GTI', powertrain: '2.0 TSI DSG', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 156990, baseHp: 265, monthlyUpkeep: 1380,
    trimLabels: ['GTI', 'GTI Sport', 'Black Style', 'Track'],
    description: 'Ikoniczny hot-hatch z czerwoną listwą w grillu, szperą VAQ i kultową kratą GTI w kabinie.',
    allowedWheelSizes: [18, 19], allowedWheelPatterns: ['vw_rline_pattern', 'vw_r_estori'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_GTI, allowedExtraIds: VW_EXT_GTI,
  },
  {
    id: 'vw_golf_gti_clubsport', brand: 'Volkswagen', series: 'sport', seriesLabel: 'Sportowe GTI / R', model: 'Golf GTI Clubsport',
    segment: 'Hot-Hatch Track GTI', powertrain: '2.0 TSI 300 KM DSG', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 175000, baseHp: 300, monthlyUpkeep: 1580,
    trimLabels: ['Clubsport', 'GTI Sport', 'Black Edition', 'Nürburgring'],
    description: 'Najostrzejszy przednionapędowy Golf — 300 KM, tryb jazdy Special na Nürburgring i wyczynowe hamulce.',
    allowedWheelSizes: [18, 19], allowedWheelPatterns: ['vw_rline_pattern', 'vw_r_estori'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_GTI, allowedExtraIds: VW_EXT_GTI,
  },
  {
    id: 'vw_golf_gti_edition50', brand: 'Volkswagen', series: 'performance', seriesLabel: 'Sportowe GTI / R', model: 'Golf GTI Edition 50',
    segment: 'Limitowany Hot-Hatch GTI', powertrain: '2.0 TSI 325 KM DSG', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 195000, baseHp: 325, monthlyUpkeep: 1750,
    trimLabels: ['Edition 50', 'GTI Sport', 'Black Edition', 'Collector'],
    description: 'Jubileuszowa, kolekcjonerska edycja 50-lecia Golfa GTI z czarnym dachem i ekstremalną dynamiką.',
    allowedWheelSizes: [19], allowedWheelPatterns: ['vw_r_estori'],
    allowedWheelFinishes: VW_WF_STD, allowedUpholsteryIds: VW_UPH_GTI, allowedExtraIds: VW_EXT_GTI,
  },
  {
    id: 'vw_golf_r', brand: 'Volkswagen', series: 'performance', seriesLabel: 'Sportowe GTI / R', model: 'Golf R',
    segment: 'Hot-Hatch AWD R', powertrain: '2.0 TSI 333 KM 4MOTION', drive: 'AWD', bodyType: 'hatchback',
    basePrice: 220000, baseHp: 333, monthlyUpkeep: 1950,
    trimLabels: ['Golf R', 'R Performance', 'Black Edition', 'Drift Mode'],
    description: 'Napęd 4MOTION z wektorowaniem momentu R-Performance Torque Vectoring, 333 KM i tryb Drift.',
    allowedWheelSizes: [18, 19], allowedWheelPatterns: ['vw_rline_pattern', 'vw_r_estori'],
    allowedWheelFinishes: VW_WF_SPORT_R, allowedUpholsteryIds: VW_UPH_R, allowedExtraIds: VW_EXT_R,
  },
  {
    id: 'vw_golf_variant_r', brand: 'Volkswagen', series: 'performance', seriesLabel: 'Sportowe GTI / R', model: 'Golf Variant R',
    segment: 'Sportowe Kombi AWD R', powertrain: '2.0 TSI 333 KM 4MOTION', drive: 'AWD', bodyType: 'sedan',
    basePrice: 230000, baseHp: 333, monthlyUpkeep: 2050,
    trimLabels: ['Variant R', 'R Performance', 'Black Edition', 'Track'],
    description: 'Superszybkie rodzinne kombi 4MOTION — 333 KM, niebieskie zaciski R i ogromna praktyczność.',
    allowedWheelSizes: [18, 19], allowedWheelPatterns: ['vw_rline_pattern', 'vw_r_estori'],
    allowedWheelFinishes: VW_WF_SPORT_R, allowedUpholsteryIds: VW_UPH_R, allowedExtraIds: VW_EXT_R,
  },
  {
    id: 'vw_troc_r', brand: 'Volkswagen', series: 'performance', seriesLabel: 'Sportowe GTI / R', model: 'T-Roc R',
    segment: 'Sportowy SUV AWD R', powertrain: '2.0 TSI 300 KM 4MOTION', drive: 'AWD', bodyType: 'suv',
    basePrice: 245000, baseHp: 300, monthlyUpkeep: 2150,
    trimLabels: ['T-Roc R', 'R Performance', 'Black Style', 'Carbon'],
    description: 'Kompaktowy SUV z sercem Golfa R: 300 KM, napęd 4MOTION, Launch Control i sportowy wydech.',
    allowedWheelSizes: [18, 19], allowedWheelPatterns: ['vw_rline_pattern', 'vw_r_estori'],
    allowedWheelFinishes: VW_WF_SPORT_R, allowedUpholsteryIds: VW_UPH_R, allowedExtraIds: VW_EXT_R,
  },
];

// ============================================================================
// RENAULT ELIGIBILITY & 18 MODELS
// ============================================================================
const REN_WF_STD = ['ren_wf_silver', 'ren_wf_black', 'ren_wf_black_pol'];
const REN_WF_ALPINE = ['ren_wf_silver', 'ren_wf_black', 'ren_wf_black_pol', 'ren_wf_alpine'];
const REN_WF_VAN = ['ren_wf_silver', 'ren_wf_black'];

const REN_UPH_SMALL = ['ren_cloth_black', 'ren_cloth_grey', 'ren_cloth_prem', 'ren_eco', 'ren_alpine_uph', 'ren_black_trim'];
const REN_UPH_SUV = ['ren_cloth_black', 'ren_cloth_prem', 'ren_eco', 'ren_leather', 'ren_nappa', 'ren_alpine_uph', 'ren_bicolor', 'ren_black_trim'];
const REN_UPH_VAN = ['ren_cloth_black', 'ren_cloth_grey', 'ren_cloth_prem', 'ren_eco', 'ren_leather', 'ren_black_trim'];

const REN_EXT_SMALL = [
  'ren_pkg_evo_plus', 'ren_pkg_techno', 'ren_pkg_alpine', 'ren_pkg_sport_design', 'ren_pkg_black',
  'ren_pkg_comfort', 'ren_pkg_safety', 'ren_led_rear', 'ren_tinted', 'ren_cam_rear', 'ren_cam_360',
  'ren_sensors_360', 'ren_park_assist', 'ren_acc', 'ren_lane_keep', 'ren_blind_spot', 'ren_digital_cluster',
  'ren_harman', 'ren_ambient', 'ren_wireless_charger', 'ren_heated_front', 'ren_heated_wheel', 'ren_sport_wheel',
];
const REN_EXT_SUV = [
  'ren_pkg_evo_plus', 'ren_pkg_techno', 'ren_pkg_alpine', 'ren_pkg_sport_design', 'ren_pkg_black',
  'ren_pkg_comfort', 'ren_pkg_safety', 'ren_pano_roof', 'ren_solarbay', 'ren_matrix_led', 'ren_led_rear',
  'ren_tinted', 'ren_elec_tailgate', 'ren_cam_rear', 'ren_cam_360', 'ren_sensors_360', 'ren_park_assist',
  'ren_acc', 'ren_lane_keep', 'ren_blind_spot', 'ren_hud', 'ren_digital_cluster', 'ren_harman', 'ren_ambient',
  'ren_wireless_charger', 'ren_heated_front', 'ren_heated_wheel', 'ren_vent_seats', 'ren_massage_seats',
  'ren_sport_wheel', 'ren_adapt_susp', 'ren_towbar',
];
const REN_EXT_ETECH = [
  'ren_pkg_evo_plus', 'ren_pkg_techno', 'ren_pkg_alpine', 'ren_pkg_black', 'ren_pkg_comfort', 'ren_pkg_safety',
  'ren_solarbay', 'ren_matrix_led', 'ren_led_rear', 'ren_tinted', 'ren_elec_tailgate', 'ren_cam_rear',
  'ren_cam_360', 'ren_sensors_360', 'ren_park_assist', 'ren_acc', 'ren_lane_keep', 'ren_blind_spot', 'ren_hud',
  'ren_digital_cluster', 'ren_harman', 'ren_ambient', 'ren_wireless_charger', 'ren_heated_front',
  'ren_heated_wheel', 'ren_massage_seats', 'ren_sport_wheel',
  // E-Tech dedicated options
  'ren_ev_heatpump', 'ren_ev_obc', 'ren_ev_cable', 'ren_ev_battery_temp',
  'ren_ev_winter', 'ren_ev_v2l', 'ren_ev_pano', 'ren_ev_audio_prem',
];
const REN_EXT_VAN_ICE = [
  'ren_pkg_evo_plus', 'ren_pkg_techno', 'ren_pkg_comfort', 'ren_pkg_safety',
  'ren_tinted', 'ren_cam_rear', 'ren_sensors_360', 'ren_park_assist', 'ren_acc',
  'ren_lane_keep', 'ren_blind_spot', 'ren_digital_cluster', 'ren_wireless_charger',
  'ren_heated_front', 'ren_heated_wheel', 'ren_towbar',
  // Practical family / van options
  'ren_util_extra_seats', 'ren_util_dual_sliding', 'ren_util_elec_sliding', 'ren_util_modular_rails', 'ren_util_vip_table',
];
const REN_EXT_VAN_EV = [
  'ren_pkg_evo_plus', 'ren_pkg_techno', 'ren_pkg_comfort', 'ren_pkg_safety',
  'ren_tinted', 'ren_cam_rear', 'ren_sensors_360', 'ren_park_assist', 'ren_acc',
  'ren_lane_keep', 'ren_blind_spot', 'ren_digital_cluster', 'ren_wireless_charger',
  'ren_heated_front', 'ren_heated_wheel', 'ren_towbar',
  // E-Tech options
  'ren_ev_heatpump', 'ren_ev_obc', 'ren_ev_cable', 'ren_ev_battery_temp', 'ren_ev_winter', 'ren_ev_v2l',
  // Practical options
  'ren_util_extra_seats', 'ren_util_dual_sliding', 'ren_util_elec_sliding', 'ren_util_modular_rails',
];

export const RENAULT_MODELS: CarModelSpec[] = [
  // Passenger & E-Tech (12)
  {
    id: 'ren_5_etech', brand: 'Renault', series: 'standard', seriesLabel: 'Elektryczne E-Tech', model: '5 E-Tech',
    segment: 'Miejski Retro BEV', powertrain: 'Elektryczny E-Tech (BEV)', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 122300, baseHp: 150, monthlyUpkeep: 720,
    trimLabels: ['Evolution', 'Techno', 'Iconic', 'Roland-Garros'],
    description: 'Ikona designu powraca jako 100% elektryczny hatchback miejski z technologią V2L i openR link.',
    allowedWheelSizes: [17, 18], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_STD, allowedUpholsteryIds: REN_UPH_SMALL, allowedExtraIds: REN_EXT_ETECH,
  },
  {
    id: 'ren_4_etech', brand: 'Renault', series: 'standard', seriesLabel: 'Elektryczne E-Tech', model: '4 E-Tech',
    segment: 'Kompaktowy Crossover BEV', powertrain: 'Elektryczny E-Tech (BEV)', drive: 'FWD', bodyType: 'suv',
    basePrice: 131300, baseHp: 150, monthlyUpkeep: 760,
    trimLabels: ['Evolution', 'Techno', 'Iconic', 'Plein Sud'],
    description: 'Wszechstronny elektryczny crossover inspirowany legendarną czwórką — praktyczny i pełen charakteru.',
    allowedWheelSizes: [17, 18], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_STD, allowedUpholsteryIds: REN_UPH_SMALL, allowedExtraIds: REN_EXT_ETECH,
  },
  {
    id: 'ren_clio', brand: 'Renault', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Clio',
    segment: 'Miejski Hatchback', powertrain: 'TCe / E-Tech Full Hybrid', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 85500, baseHp: 145, monthlyUpkeep: 650,
    trimLabels: ['Evolution', 'Techno', 'Esprit Alpine', 'Full Hybrid'],
    description: 'Zwinny i oszczędny bestseller segmentu B dostępny z wyrazistą linią stylistyczną esprit Alpine.',
    allowedWheelSizes: [16, 17], allowedWheelPatterns: ['ren_aero', 'ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SMALL, allowedExtraIds: REN_EXT_SMALL,
  },
  {
    id: 'ren_captur', brand: 'Renault', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Captur',
    segment: 'Miejski SUV', powertrain: 'TCe / E-Tech Full Hybrid', drive: 'FWD', bodyType: 'suv',
    basePrice: 95600, baseHp: 145, monthlyUpkeep: 740,
    trimLabels: ['Evolution', 'Techno', 'Esprit Alpine', 'Hybrid'],
    description: 'Kompaktowy crossover z przesuwną tylną kanapą, dwukolorowym nadwoziem i systemem Google w standardzie.',
    allowedWheelSizes: [17, 18, 19], allowedWheelPatterns: ['ren_aero', 'ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SMALL, allowedExtraIds: REN_EXT_SMALL,
  },
  {
    id: 'ren_megane_etech', brand: 'Renault', series: 'standard', seriesLabel: 'Elektryczne E-Tech', model: 'Megane E-Tech',
    segment: 'Kompakt BEV', powertrain: 'Elektryczny E-Tech 220 KM', drive: 'FWD', bodyType: 'hatchback',
    basePrice: 179900, baseHp: 220, monthlyUpkeep: 940,
    trimLabels: ['Equilibre', 'Techno', 'Iconic', 'Esprit Alpine'],
    description: 'Dynamiczny elektryczny kompakt z ultracienkim akumulatorem, świetnym prowadzeniem i systemem openR.',
    allowedWheelSizes: [18, 19, 20], allowedWheelPatterns: ['ren_aero', 'ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SUV, allowedExtraIds: REN_EXT_ETECH,
  },
  {
    id: 'ren_megane_grandcoupe', brand: 'Renault', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Megane GrandCoupe',
    segment: 'Kompaktowy Sedan', powertrain: '1.3 TCe Benzyna', drive: 'FWD', bodyType: 'sedan',
    basePrice: 130000, baseHp: 140, monthlyUpkeep: 890,
    trimLabels: ['Evolution', 'Techno', 'Comfort', 'Executive'],
    description: 'Elegancki czterodrzwiowy sedan z przestronnym bagażnikiem 550 l i wysokim komfortem resorowania.',
    allowedWheelSizes: [16, 17, 18], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_STD, allowedUpholsteryIds: REN_UPH_SMALL, allowedExtraIds: REN_EXT_SMALL,
  },
  {
    id: 'ren_symbioz', brand: 'Renault', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Symbioz',
    segment: 'Kompaktowy SUV Hybrydowy', powertrain: 'E-Tech Full Hybrid 145', drive: 'FWD', bodyType: 'suv',
    basePrice: 109900, baseHp: 145, monthlyUpkeep: 860,
    trimLabels: ['Evolution', 'Techno', 'Esprit Alpine', 'Iconic'],
    description: 'Rodzinny SUV segmentu C łączący oszczędną pełną hybrydę z dachem Solarbay i funkcjonalnym wnętrzem.',
    allowedWheelSizes: [17, 18, 19], allowedWheelPatterns: ['ren_aero', 'ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SUV, allowedExtraIds: REN_EXT_SUV,
  },
  {
    id: 'ren_arkana', brand: 'Renault', series: 'sport', seriesLabel: 'Modele osobowe', model: 'Arkana',
    segment: 'SUV Coupé', powertrain: 'Mild / E-Tech Full Hybrid', drive: 'FWD', bodyType: 'suv',
    basePrice: 129500, baseHp: 145, monthlyUpkeep: 960,
    trimLabels: ['Evolution', 'Techno', 'Esprit Alpine', 'Black'],
    description: 'Sportowy SUV Coupé o dynamicznej sylwetce i oszczędnym napędzie hybrydowym E-Tech.',
    allowedWheelSizes: [17, 18, 19], allowedWheelPatterns: ['ren_aero', 'ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SUV, allowedExtraIds: REN_EXT_SUV,
  },
  {
    id: 'ren_scenic_etech', brand: 'Renault', series: 'standard', seriesLabel: 'Elektryczne E-Tech', model: 'Scenic E-Tech',
    segment: 'Rodzinny SUV BEV', powertrain: 'Elektryczny E-Tech 220 KM', drive: 'FWD', bodyType: 'suv',
    basePrice: 211000, baseHp: 220, monthlyUpkeep: 1080,
    trimLabels: ['Evolution', 'Techno', 'Esprit Alpine', 'Iconic'],
    description: 'Samochód Roku 2024: elektryczny SUV z zasięgiem ponad 620 km i dachem panoramicznym Solarbay.',
    allowedWheelSizes: [19, 20], allowedWheelPatterns: ['ren_aero', 'ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SUV, allowedExtraIds: REN_EXT_ETECH,
  },
  {
    id: 'ren_austral', brand: 'Renault', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Austral',
    segment: 'Średni SUV', powertrain: 'E-Tech Full Hybrid 200 KM', drive: 'FWD', bodyType: 'suv',
    basePrice: 141700, baseHp: 200, monthlyUpkeep: 1090,
    trimLabels: ['Evolution', 'Techno', 'Esprit Alpine', 'Iconic'],
    description: 'Atletyczny SUV z czterema kołami skrętnymi 4Control Advanced i wybitną kulturą jazdy hybrydowej.',
    allowedWheelSizes: [18, 19, 20], allowedWheelPatterns: ['ren_aero', 'ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SUV, allowedExtraIds: REN_EXT_SUV,
  },
  {
    id: 'ren_espace', brand: 'Renault', series: 'standard', seriesLabel: 'Modele osobowe', model: 'Espace',
    segment: 'Duży SUV Rodzinny', powertrain: 'E-Tech Full Hybrid 200 KM', drive: 'FWD', bodyType: 'suv',
    basePrice: 184800, baseHp: 200, monthlyUpkeep: 1320,
    trimLabels: ['Techno', 'Esprit Alpine', 'Iconic', '7-osobowy'],
    description: 'Przestronny grand-tourer SUV dla 5 lub 7 osób z ogromnym zasięgiem do 1100 km na jednym tankowaniu.',
    allowedWheelSizes: [19, 20], allowedWheelPatterns: ['ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SUV, allowedExtraIds: REN_EXT_SUV,
  },
  {
    id: 'ren_rafale', brand: 'Renault', series: 'sport', seriesLabel: 'Modele osobowe', model: 'Rafale',
    segment: 'Flagowy SUV Coupé', powertrain: 'E-Tech 4x4 300 KM PHEV', drive: 'AWD', bodyType: 'suv',
    basePrice: 195300, baseHp: 300, monthlyUpkeep: 1580,
    trimLabels: ['Techno', 'Esprit Alpine', 'Atelier Alpine', '4x4 300'],
    description: 'Flagowe coupé-SUV marki Renault z zawieszeniem predykcyjnym, dachem Solarbay i linią Atelier Alpine.',
    allowedWheelSizes: [20, 21, 22], allowedWheelPatterns: ['ren_techno', 'ren_alpine'],
    allowedWheelFinishes: REN_WF_ALPINE, allowedUpholsteryIds: REN_UPH_SUV, allowedExtraIds: REN_EXT_SUV,
  },

  // Family & Commercial Vans (6)
  {
    id: 'ren_kangoo', brand: 'Renault', series: 'utility', seriesLabel: 'Rodzinne i dostawcze', model: 'Kangoo',
    segment: 'Rodzinny Kombivan', powertrain: '1.3 TCe / 1.5 Blue dCi', drive: 'FWD', bodyType: 'boxy_suv',
    basePrice: 122700, baseHp: 130, monthlyUpkeep: 890,
    trimLabels: ['Authentic', 'Equilibre', 'Techno', 'Family'],
    description: 'Praktyczny kombivan z drzwiami przesuwnymi, modułowymi relingami dachowymi i ogromnym bagażnikiem.',
    allowedWheelSizes: [16, 17], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_VAN, allowedUpholsteryIds: REN_UPH_VAN, allowedExtraIds: REN_EXT_VAN_ICE,
  },
  {
    id: 'ren_kangoo_etech', brand: 'Renault', series: 'utility', seriesLabel: 'Rodzinne i dostawcze', model: 'Kangoo E-Tech',
    segment: 'Kombivan / Van BEV', powertrain: 'Elektryczny E-Tech (BEV)', drive: 'FWD', bodyType: 'boxy_suv',
    basePrice: 144900, baseHp: 122, monthlyUpkeep: 780,
    trimLabels: ['Advance', 'Extra', 'E-Tech Fleet', 'Comfort'],
    description: 'Zeroemisyjny kombivan i dostawczak z bezgłośnym napędem E-Tech do stref czystego transportu.',
    allowedWheelSizes: [16, 17], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_VAN, allowedUpholsteryIds: REN_UPH_VAN, allowedExtraIds: REN_EXT_VAN_EV,
  },
  {
    id: 'ren_grand_kangoo', brand: 'Renault', series: 'utility', seriesLabel: 'Rodzinne i dostawcze', model: 'Grand Kangoo',
    segment: 'Kombivan 7-os.', powertrain: '1.3 TCe / 1.5 Blue dCi', drive: 'FWD', bodyType: 'boxy_suv',
    basePrice: 134700, baseHp: 130, monthlyUpkeep: 960,
    trimLabels: ['Authentic', 'Techno', 'Family 7', 'Grand'],
    description: 'Wydłużony rodzinny Grand Kangoo oferujący aż 7 pełnowymiarowych miejsc i ponad 1000 kombinacji wnętrza.',
    allowedWheelSizes: [16, 17], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_VAN, allowedUpholsteryIds: REN_UPH_VAN, allowedExtraIds: REN_EXT_VAN_ICE,
  },
  {
    id: 'ren_grand_kangoo_etech', brand: 'Renault', series: 'utility', seriesLabel: 'Rodzinne i dostawcze', model: 'Grand Kangoo E-Tech',
    segment: 'Kombivan 7-os. BEV', powertrain: 'Elektryczny E-Tech (BEV)', drive: 'FWD', bodyType: 'boxy_suv',
    basePrice: 162900, baseHp: 122, monthlyUpkeep: 850,
    trimLabels: ['Authentic E-Tech', 'Techno E-Tech', 'Family 7', 'Winter'],
    description: 'Elektryczny 7-osobowy kombivan z drzwiami przesuwnymi i cichą podróżą dla całej rodziny.',
    allowedWheelSizes: [16, 17], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_VAN, allowedUpholsteryIds: REN_UPH_VAN, allowedExtraIds: REN_EXT_VAN_EV,
  },
  {
    id: 'ren_trafic_combi', brand: 'Renault', series: 'utility', seriesLabel: 'Rodzinne i dostawcze', model: 'Trafic Combi',
    segment: 'Minibus 9-os.', powertrain: '2.0 Blue dCi 150 KM', drive: 'FWD', bodyType: 'boxy_suv',
    basePrice: 180150, baseHp: 150, monthlyUpkeep: 1350,
    trimLabels: ['Equilibre', 'Techno', 'Grand Combi', 'Long 9'],
    description: 'Wytrzymały 9-osobowy bus pasażerski z oszczędnym dieslem Blue dCi i ogromną przestrzenią bagażową.',
    allowedWheelSizes: [16, 17], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_VAN, allowedUpholsteryIds: REN_UPH_VAN, allowedExtraIds: REN_EXT_VAN_ICE,
  },
  {
    id: 'ren_trafic_spaceclass', brand: 'Renault', series: 'utility', seriesLabel: 'Rodzinne i dostawcze', model: 'Trafic SpaceClass',
    segment: 'Luksusowy Shuttle VIP', powertrain: '2.0 Blue dCi 170 KM EDC', drive: 'FWD', bodyType: 'boxy_suv',
    basePrice: 228250, baseHp: 170, monthlyUpkeep: 1650,
    trimLabels: ['SpaceClass', 'Signature', 'Escapade', 'VIP Lounge'],
    description: 'Mobilny salon biznesowy VIP z obrotowymi skórzanymi fotelami na szynach, stolikiem i przyciemnianymi szybami.',
    allowedWheelSizes: [17, 18], allowedWheelPatterns: ['ren_aero', 'ren_techno'],
    allowedWheelFinishes: REN_WF_STD, allowedUpholsteryIds: REN_UPH_VAN, allowedExtraIds: REN_EXT_VAN_ICE,
  },
];
