export type CarViewAngle = 'front_34' | 'front' | 'side' | 'rear_34' | 'rear' | 'interior';

export interface CarPhotoCropSpec {
  sheetUrl: string;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  sourcePaintType: 'white_silver' | 'dark_colored';
  isRoundedCard?: boolean;
  hasArchitecturalBg?: boolean;
  hasCheckerboardBg?: boolean;
  noRecolor?: boolean;
  topFade?: boolean;
}

export interface CarBrandDedicatedAsset {
  brand: string;
  displayName: string;
  tagline: string;
  countryCode: string;
  logoUrl: string;
  accentHex: string;
  secondaryHex: string;
  grilleSignature: 'audi' | 'mercedes' | 'bmw' | 'volkswagen' | 'renault' | 'porsche' | 'ferrari' | 'lamborghini' | 'maserati' | 'toyota' | 'rolls-royce' | 'neutral';
}

export const BRAND_LOGO_URLS = {
  audi: '/assets/aistudio/1796405013476_dbed8099.jpg',
  mercedes: '/assets/aistudio/1796405014942_6358db02.jpg',
  bmw: '/assets/cars/logo_bmw.svg',
  volkswagen: '/assets/cars/logo_vw.svg',
  renault: '/assets/cars/logo_renault.svg',
  porsche: '/assets/cars/logo_porsche.svg',
  ferrari: '/assets/aistudio/1796586734887_d431e912.jpg',
  lamborghini: '/assets/aistudio/step_520_media_3.jpg',
  maserati: '/assets/aistudio/step_527_media_1.jpg',
  toyota: '/assets/aistudio/1796596257551_946be0cb.jpg',
  rolls_royce: '/assets/aistudio/step_687_media_5.jpg',
  ford: '/assets/cars/logo_ford.png',
  man: '/assets/cars/logo_man.png',
  iveco: '/assets/cars/logo_iveco.png',
  fiat: '/assets/cars/logo_fiat.png',
  peugeot: '/assets/cars/logo_peugeot.png',
  kia: '/assets/cars/logo_kia.svg',
  maxus: '/assets/cars/logo_maxus.svg',
} as const;

export const CAR_SHEET_URLS = {
  // Audi (4 sheets)
  audi_1: '/assets/aistudio/Screenshot_20261204_182625_ChatGPT_24b1990b.jpg',
  audi_2: '/assets/aistudio/Screenshot_20261204_182642_ChatGPT_e744accd.jpg',
  audi_3: '/assets/aistudio/Screenshot_20261204_182650_ChatGPT_be5236c2.jpg',
  audi_4: '/assets/aistudio/Screenshot_20261204_182658_ChatGPT_222012cc.jpg',
  // Mercedes-Benz (6 sheets)
  mb_1: '/assets/aistudio/Screenshot_20261204_183747_ChatGPT_62dc05e6.jpg',
  mb_2: '/assets/aistudio/Screenshot_20261204_183753_ChatGPT_fd0b070d.jpg',
  mb_3: '/assets/aistudio/Screenshot_20261204_183801_ChatGPT_94beae04.jpg',
  mb_4: '/assets/aistudio/Screenshot_20261204_183809_ChatGPT_ed7f0c64.jpg',
  mb_5: '/assets/aistudio/Screenshot_20261204_183815_ChatGPT_0caa435a.jpg',
  mb_6: '/assets/aistudio/Screenshot_20261204_183823_ChatGPT_333a5ecf.jpg',
  // BMW (6 sheets)
  bmw_1: '/assets/cars/bmw_sheet_1.jpg',
  bmw_2: '/assets/cars/bmw_sheet_2.jpg',
  bmw_3: '/assets/cars/bmw_sheet_3.jpg',
  bmw_4: '/assets/cars/bmw_sheet_4.jpg',
  bmw_5: '/assets/cars/bmw_sheet_5.jpg',
  bmw_6: '/assets/cars/bmw_sheet_6.jpg',
  // Volkswagen (6 sheets)
  vw_1: '/assets/cars/vw_sheet_1.jpg',
  vw_2: '/assets/cars/vw_sheet_2.jpg',
  vw_3: '/assets/cars/vw_sheet_3.jpg',
  vw_4: '/assets/cars/vw_sheet_4.jpg',
  vw_5: '/assets/cars/vw_sheet_5.jpg',
  vw_6: '/assets/cars/vw_sheet_6.jpg',
  // Renault (6 sheets)
  ren_1: '/assets/cars/renault_sheet_1.jpg',
  ren_2: '/assets/cars/renault_sheet_2.jpg',
  ren_3: '/assets/cars/renault_sheet_3.jpg',
  ren_4: '/assets/cars/renault_sheet_4.jpg',
  ren_trafic_combi: '/assets/cars/renault_trafic_combi.jpg',
  ren_trafic_spaceclass: '/assets/cars/renault_trafic_spaceclass.jpg',
  // Porsche (4 sheets)
  por_1: '/assets/cars/porsche_sheet_1.jpg',
  por_2: '/assets/cars/porsche_sheet_2.jpg',
  por_3: '/assets/cars/porsche_sheet_3.jpg',
  por_4: '/assets/cars/porsche_sheet_4.jpg',
  // Ferrari (16 dedicated model studio assets)
  fer_amalfi: '/assets/aistudio/1796586744202_720b601b.jpg',
  fer_amalfi_spider: '/assets/aistudio/1796586742646_38ba76ae.jpg',
  fer_roma_spider: '/assets/aistudio/1796586747602_4a901ea5.jpg',
  fer_purosangue: '/assets/aistudio/1796586750379_afe65912.jpg',
  fer_12cilindri: '/assets/aistudio/1796586752074_076d4ccf.jpg',
  fer_12cilindri_spider: '/assets/aistudio/1796586754069_a54511a1.jpg',
  fer_296_gtb: '/assets/aistudio/1796586755813_29d84a57.jpg',
  fer_296_gts: '/assets/aistudio/1796586758175_e382b0be.jpg',
  fer_296_speciale: '/assets/aistudio/1796586763879_eaa1b98d.jpg',
  fer_296_speciale_a: '/assets/aistudio/1796586765478_2e29fcfd.jpg',
  fer_849_testarossa: '/assets/aistudio/1796586759919_4ff47efd.jpg',
  fer_849_testarossa_spider: '/assets/aistudio/1796586761948_3b5a9b31.jpg',
  fer_sf90_xx_stradale: '/assets/aistudio/1796586766969_2e063bc5.jpg',
  fer_sf90_xx_spider: '/assets/aistudio/1796586769656_b5ac5bb2.jpg',
  fer_f80: '/assets/aistudio/1796586773583_4d8f66f2.jpg',
  fer_daytona_sp3: '/assets/cars/ferrari_daytona_sp3.jpg',
  // Lamborghini (user uploaded + studio sheet)
  lam_1: '/assets/cars/lamborghini_sheet_1.jpg',
  lam_2: '/assets/cars/lamborghini_sheet_2.jpg',
  lam_urus_s: '/assets/aistudio/file_00000000b2ac820a87c6716d8a91af57_d0baf681.png',
  lam_urus_s_sheet2: '/assets/aistudio/file_000000006028820aa12306da8f428e68_c65d313f.png',
  lam_urus_se: '/assets/aistudio/step_520_media_6.jpg',
  lam_temerario: '/assets/aistudio/step_520_media_0.jpg',
  lam_revuelto: '/assets/aistudio/step_520_media_1.jpg',
  lam_fenomeno: '/assets/aistudio/step_520_media_9.jpg',
  lam_fenomeno_roadster: '/assets/aistudio/step_520_media_7.jpg',
  // Maserati (user uploaded + studio sheets)
  mas_1: '/assets/cars/maserati_sheet_1.jpg',
  mas_2: '/assets/cars/maserati_sheet_2.jpg',
  mas_3: '/assets/cars/maserati_sheet_3.jpg',
  mas_4: '/assets/cars/maserati_sheet_4.jpg',
  mas_grecale: '/assets/aistudio/step_527_media_10.jpg',
  mas_grecale_modena: '/assets/aistudio/step_527_media_9.jpg',
  mas_grecale_trofeo: '/assets/aistudio/step_527_media_8.jpg',
  mas_granturismo: '/assets/aistudio/step_527_media_6.jpg',
  mas_granturismo_trofeo: '/assets/aistudio/step_527_media_7.jpg',
  mas_grancabrio: '/assets/aistudio/step_527_media_5.jpg',
  mas_grancabrio_trofeo: '/assets/aistudio/step_527_media_3.jpg',
  mas_mcpura: '/assets/aistudio/step_527_media_4.jpg',
  mas_mcpura_cielo: '/assets/aistudio/step_527_media_0.jpg',
  mas_gt2_stradale: '/assets/aistudio/step_527_media_2.jpg',
  // Toyota (25 user uploaded + studio sheet for GR GT)
  toy_aygo_x: '/assets/aistudio/1796596261962_55cd6009.jpg',
  toy_yaris: '/assets/aistudio/1796596263435_8e962f10.jpg',
  toy_gr_yaris: '/assets/aistudio/1796596265309_9fc8818e.jpg',
  toy_yaris_cross: '/assets/aistudio/1796596267026_127b870e.jpg',
  toy_urban_cruiser: '/assets/aistudio/1796596268748_d25c67f0.jpg',
  toy_corolla_hatchback: '/assets/aistudio/1796596271684_caede03d.jpg',
  toy_corolla_sedan: '/assets/aistudio/1796596273515_ab0a4277.jpg',
  toy_corolla_ts_kombi: '/assets/aistudio/1796596276965_92294b99.jpg',
  toy_corolla_cross: '/assets/aistudio/1796596279066_81222fb0.jpg',
  toy_chr: '/assets/aistudio/1796596281077_c526f18a.jpg',
  toy_chr_plugin: '/assets/aistudio/1796596283536_16be92c8.jpg',
  toy_chr_plus: '/assets/aistudio/1796596285702_51ef617b.jpg',
  toy_bz4x: '/assets/aistudio/1796596287953_2d7cde93.jpg',
  toy_bz4x_touring: '/assets/aistudio/1796596289271_c839d5e4.jpg',
  toy_camry: '/assets/aistudio/1796596292042_bf9df04e.jpg',
  toy_prius_plugin: '/assets/aistudio/1796596296225_d764d760.jpg',
  toy_mirai: '/assets/aistudio/1796596298264_ea7d81fd.jpg',
  toy_rav4: '/assets/aistudio/1796596300059_b228e9f3.jpg',
  toy_land_cruiser: '/assets/aistudio/1796596301869_5d29a7a7.jpg',
  toy_hilux: '/assets/aistudio/1796596303783_f8032324.jpg',
  toy_proace_max: '/assets/aistudio/1796596305923_b98d9948.jpg',
  toy_proace: '/assets/aistudio/1796596307981_b41276a6.jpg',
  toy_proace_verso: '/assets/aistudio/1796596310116_2d043005.jpg',
  toy_proace_city: '/assets/aistudio/1796596312236_1116fc6b.jpg',
  toy_proace_city_verso: '/assets/aistudio/1796596314267_2c6ebde8.jpg',
  // Rolls-Royce (user uploaded + 3 studio sheets)
  rr_1: '/assets/cars/rolls_royce_sheet_1.jpg',
  rr_2: '/assets/cars/rolls_royce_sheet_2.jpg',
  rr_3: '/assets/cars/rolls_royce_sheet_3.jpg',
  rr_phantom_photo: '/assets/aistudio/step_687_media_0.jpg',
  rr_cullinan_photo: '/assets/aistudio/step_687_media_1.jpg',
  rr_nightingale_photo: '/assets/aistudio/step_687_media_2.jpg',
  rr_ghost_photo: '/assets/aistudio/step_687_media_3.jpg',
  rr_spectre_photo: '/assets/aistudio/step_687_media_4.jpg',
  // Commercial Delivery Vans (8 models)
  van_ford_transit: '/assets/cars/van_ford_transit.jpg',
  van_mb_sprinter: '/assets/cars/van_mb_sprinter.jpg',
  van_man_tge: '/assets/cars/van_man_tge.jpg',
  van_iveco_daily: '/assets/cars/van_iveco_daily.jpg',
  van_fiat_ducato: '/assets/cars/van_fiat_ducato.jpg',
  van_peugeot_boxer: '/assets/cars/van_peugeot_boxer.jpg',
  van_renault_master: '/assets/cars/van_renault_master.jpg',
  van_vw_crafter: '/assets/cars/van_vw_crafter.jpg',
  // New Showroom & OLX Commercial Vans (MAN, Toyota Proace, Kia PV5, Maxus Deliver)
  van_man_tge_new: '/assets/aistudio/1796865250736_7860c5ec.jpg',
  van_man_tge_front: '/assets/aistudio/1796865257161_39c3691a.jpg',
  van_man_etge: '/assets/aistudio/1796865252241_b439d728.jpg',
  van_toy_proace_city_new: '/assets/aistudio/1796865235136_afec6ff4.jpg',
  van_toy_proace_city_ev: '/assets/aistudio/1796865241114_72522507.jpg',
  van_toy_proace_new: '/assets/aistudio/1796865236643_b41276a6.jpg',
  van_toy_proace_ev: '/assets/aistudio/1796865242543_b2976b7e.jpg',
  van_toy_proace_max_new: '/assets/aistudio/1796865238632_293f2ad6.jpg',
  van_toy_proace_max_front: '/assets/aistudio/1796865249135_a5dbdb50.jpg',
  van_toy_proace_max_ev: '/assets/aistudio/1796865244958_4f487142.jpg',
  van_kia_pv5_cargo: '/assets/aistudio/1796865230800_10bcd87d.jpg',
  van_kia_pv5_passenger: '/assets/aistudio/1796865232451_dd5fab7d.jpg',
  van_maxus_deliver_3: '/assets/aistudio/1796865217274_9f2742f4.jpg',
  van_maxus_deliver_5: '/assets/aistudio/1796865220192_e5a66e89.jpg',
  van_maxus_deliver_7: '/assets/aistudio/1796865222163_40a8fbda.jpg',
  van_maxus_deliver_9: '/assets/aistudio/1796865224857_45d7419f.jpg',
} as const;

export const CAR_ASSETS: Record<string, CarBrandDedicatedAsset> = {
  audi: {
    brand: 'Audi',
    displayName: 'Audi',
    tagline: 'Vorsprung durch Technik · Modele A, Q, e-tron, S oraz Audi Sport RS',
    countryCode: 'DE',
    logoUrl: BRAND_LOGO_URLS.audi,
    accentHex: '#bb0a30',
    secondaryHex: '#0f172a',
    grilleSignature: 'audi',
  },
  'mercedes-benz': {
    brand: 'Mercedes-Benz',
    displayName: 'Mercedes-Benz',
    tagline: 'Klasa luksusowa, EQ, Maybach oraz Mercedes-AMG',
    countryCode: 'DE',
    logoUrl: BRAND_LOGO_URLS.mercedes,
    accentHex: '#0f172a',
    secondaryHex: '#334155',
    grilleSignature: 'mercedes',
  },
  bmw: {
    brand: 'BMW',
    displayName: 'BMW',
    tagline: 'Radość z jazdy · Modele X, Z, elektryczne i oraz sportowe BMW M',
    countryCode: 'DE',
    logoUrl: BRAND_LOGO_URLS.bmw,
    accentHex: '#1c69d4',
    secondaryHex: '#0f172a',
    grilleSignature: 'bmw',
  },
  volkswagen: {
    brand: 'Volkswagen',
    displayName: 'Volkswagen',
    tagline: 'Modele osobowe, rodzina elektryczna ID. oraz sportowe GTI i R',
    countryCode: 'DE',
    logoUrl: BRAND_LOGO_URLS.volkswagen,
    accentHex: '#001e50',
    secondaryHex: '#00437a',
    grilleSignature: 'volkswagen',
  },
  renault: {
    brand: 'Renault',
    displayName: 'Renault',
    tagline: 'Modele osobowe, gama elektryczna E-Tech oraz modele rodzinne i dostawcze',
    countryCode: 'FR',
    logoUrl: BRAND_LOGO_URLS.renault,
    accentHex: '#111827',
    secondaryHex: '#334155',
    grilleSignature: 'renault',
  },
  porsche: {
    brand: 'Porsche',
    displayName: 'Porsche',
    tagline: '911, Taycan, Panamera, Macan, Cayenne · GT, Turbo S oraz Exclusive Manufaktur',
    countryCode: 'DE',
    logoUrl: BRAND_LOGO_URLS.porsche,
    accentHex: '#b12b28',
    secondaryHex: '#111827',
    grilleSignature: 'porsche',
  },
  ferrari: {
    brand: 'Ferrari',
    displayName: 'Ferrari',
    tagline: 'Maranello · Amalfi, Purosangue, 12Cilindri, 296, 849 Testarossa, SF90 XX, Daytona SP3 & F80',
    countryCode: 'IT',
    logoUrl: BRAND_LOGO_URLS.ferrari,
    accentHex: '#dc2626',
    secondaryHex: '#facc15',
    grilleSignature: 'ferrari',
  },
  lamborghini: {
    brand: 'Lamborghini',
    displayName: 'Lamborghini',
    tagline: 'Sant’Agata Bolognese · Urus S / SE / Performante, Temerario, Revuelto & Fenomeno',
    countryCode: 'IT',
    logoUrl: BRAND_LOGO_URLS.lamborghini,
    accentHex: '#d4af37',
    secondaryHex: '#111827',
    grilleSignature: 'lamborghini',
  },
  maserati: {
    brand: 'Maserati',
    displayName: 'Maserati',
    tagline: 'Modena · Grecale, GranTurismo, GranCabrio, Folgore, MCPura, GT2 Stradale & MCXtrema',
    countryCode: 'IT',
    logoUrl: BRAND_LOGO_URLS.maserati,
    accentHex: '#1e3a8a',
    secondaryHex: '#0f172a',
    grilleSignature: 'maserati',
  },
  toyota: {
    brand: 'Toyota',
    displayName: 'Toyota',
    tagline: 'Let’s Go Places · Hybrid, Plug-in, bZ4X, Land Cruiser, PROACE & Toyota GAZOO Racing',
    countryCode: 'JP',
    logoUrl: BRAND_LOGO_URLS.toyota,
    accentHex: '#eb0a1e',
    secondaryHex: '#111827',
    grilleSignature: 'toyota',
  },
  'rolls-royce': {
    brand: 'Rolls-Royce',
    displayName: 'Rolls-Royce',
    tagline: 'Goodwood · Phantom, Ghost, Cullinan, Spectre, Black Badge & Coachbuild Project Nightingale',
    countryCode: 'GB',
    logoUrl: BRAND_LOGO_URLS.rolls_royce,
    accentHex: '#c084fc',
    secondaryHex: '#09090b',
    grilleSignature: 'rolls-royce',
  },
  ford: {
    brand: 'Ford',
    displayName: 'Ford',
    tagline: 'Ford Pro · Samochody dostawcze Transit oraz pojazdy użytkowe',
    countryCode: 'US',
    logoUrl: BRAND_LOGO_URLS.ford,
    accentHex: '#003478',
    secondaryHex: '#0f172a',
    grilleSignature: 'neutral',
  },
  man: {
    brand: 'MAN',
    displayName: 'MAN',
    tagline: 'MAN Truck & Bus · Samochody dostawcze MAN TGE i elektryczne MAN eTGE',
    countryCode: 'DE',
    logoUrl: BRAND_LOGO_URLS.man,
    accentHex: '#334155',
    secondaryHex: '#0f172a',
    grilleSignature: 'neutral',
  },
  kia: {
    brand: 'Kia',
    displayName: 'Kia PBV',
    tagline: 'Kia Platform Beyond Vehicle · Elektryczne PV5 Cargo oraz PV5 Passenger',
    countryCode: 'KR',
    logoUrl: BRAND_LOGO_URLS.kia,
    accentHex: '#05141f',
    secondaryHex: '#1e293b',
    grilleSignature: 'neutral',
  },
  maxus: {
    brand: 'Maxus',
    displayName: 'MAXUS',
    tagline: 'Maxus Commercial · Deliver 3, Deliver 5, Deliver 7, Deliver 9 oraz eDeliver 9',
    countryCode: 'CN',
    logoUrl: BRAND_LOGO_URLS.maxus,
    accentHex: '#0284c7',
    secondaryHex: '#0f172a',
    grilleSignature: 'neutral',
  },
  iveco: {
    brand: 'IVECO',
    displayName: 'IVECO',
    tagline: 'IVECO Daily · Profesjonalne auta dostawcze na ramie',
    countryCode: 'IT',
    logoUrl: BRAND_LOGO_URLS.iveco,
    accentHex: '#003399',
    secondaryHex: '#0f172a',
    grilleSignature: 'neutral',
  },
  fiat: {
    brand: 'Fiat',
    displayName: 'Fiat Professional',
    tagline: 'Fiat Professional · Ducato oraz flota transportowa',
    countryCode: 'IT',
    logoUrl: BRAND_LOGO_URLS.fiat,
    accentHex: '#9b1126',
    secondaryHex: '#0f172a',
    grilleSignature: 'neutral',
  },
  peugeot: {
    brand: 'Peugeot',
    displayName: 'Peugeot Professional',
    tagline: 'Peugeot Professional · Boxer i pojazdy użytkowe',
    countryCode: 'FR',
    logoUrl: BRAND_LOGO_URLS.peugeot,
    accentHex: '#102a5c',
    secondaryHex: '#0f172a',
    grilleSignature: 'neutral',
  },
};

// Exact crop geometry for 1080px-wide dealership sheets (Audi & Mercedes-Benz)
const CARD_W = 477;
const CARD_H = 383;
const COL_L = 45;
const COL_R = 557;

// Exact crop geometry for 1200x896 pure-white studio 2x2 sheets (BMW, VW, Renault, Porsche, Lamborghini, Maserati)
const Q_TL = { sx: 10, sy: 10, sw: 580, sh: 428 } as const;
const Q_TR = { sx: 610, sy: 10, sw: 580, sh: 428 } as const;
const Q_BL = { sx: 10, sy: 458, sw: 580, sh: 428 } as const;
const Q_BR = { sx: 610, sy: 458, sw: 580, sh: 428 } as const;
const FULL_43 = { sx: 20, sy: 40, sw: 1160, sh: 816 } as const;

/**
 * Strict 1:1 brand-scoped photo crop registry for all 169 models across
 * Audi, Mercedes-Benz, BMW, Volkswagen, Renault, Porsche, Ferrari, Lamborghini, and Maserati.
 */
export const MODEL_PHOTO_CROPS: Record<string, CarPhotoCropSpec> = {
  // =========================================================================
  // AUDI (25 models)
  // =========================================================================
  audi_a5: { sheetUrl: CAR_SHEET_URLS.audi_1, sx: COL_L, sy: 20, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  audi_a6: { sheetUrl: CAR_SHEET_URLS.audi_1, sx: COL_R, sy: 20, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  audi_a6_etron: { sheetUrl: CAR_SHEET_URLS.audi_1, sx: COL_L, sy: 577, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_q3: { sheetUrl: CAR_SHEET_URLS.audi_1, sx: COL_R, sy: 577, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_q4_etron: { sheetUrl: CAR_SHEET_URLS.audi_1, sx: COL_L, sy: 1135, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_q5: { sheetUrl: CAR_SHEET_URLS.audi_1, sx: COL_R, sy: 1135, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  audi_q6_etron: { sheetUrl: CAR_SHEET_URLS.audi_2, sx: COL_L, sy: 4, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  audi_q7: { sheetUrl: CAR_SHEET_URLS.audi_2, sx: COL_R, sy: 4, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  audi_q8: { sheetUrl: CAR_SHEET_URLS.audi_2, sx: COL_L, sy: 562, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, hasArchitecturalBg: true },
  audi_etron_gt: { sheetUrl: CAR_SHEET_URLS.audi_2, sx: COL_R, sy: 562, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_s3: { sheetUrl: CAR_SHEET_URLS.audi_2, sx: COL_L, sy: 1271, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_s5: { sheetUrl: CAR_SHEET_URLS.audi_2, sx: COL_R, sy: 1271, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  audi_s6: { sheetUrl: CAR_SHEET_URLS.audi_3, sx: COL_L, sy: 9, sw: CARD_W, sh: CARD_H, sourcePaintType: 'dark_colored', isRoundedCard: true, topFade: true },
  audi_sq5: { sheetUrl: CAR_SHEET_URLS.audi_3, sx: COL_R, sy: 9, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  audi_sq6_etron: { sheetUrl: CAR_SHEET_URLS.audi_3, sx: COL_L, sy: 567, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, hasArchitecturalBg: true },
  audi_sq7: { sheetUrl: CAR_SHEET_URLS.audi_3, sx: COL_R, sy: 567, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_sq8: { sheetUrl: CAR_SHEET_URLS.audi_3, sx: COL_L, sy: 1124, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, hasArchitecturalBg: true },
  audi_rs3_sportback: { sheetUrl: CAR_SHEET_URLS.audi_3, sx: COL_R, sy: 1124, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_rs3_limousine: { sheetUrl: CAR_SHEET_URLS.audi_3, sx: COL_R, sy: 1124, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  audi_rs5_limousine: { sheetUrl: CAR_SHEET_URLS.audi_4, sx: COL_L, sy: 40, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, hasArchitecturalBg: true },
  audi_rs5_avant: { sheetUrl: CAR_SHEET_URLS.audi_4, sx: COL_L, sy: 40, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, hasArchitecturalBg: true },
  audi_rs6_avant: { sheetUrl: CAR_SHEET_URLS.audi_4, sx: COL_R, sy: 40, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  audi_rs7: { sheetUrl: CAR_SHEET_URLS.audi_4, sx: COL_L, sy: 597, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_rs_q8: { sheetUrl: CAR_SHEET_URLS.audi_4, sx: COL_R, sy: 597, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  audi_rs_etron_gt: { sheetUrl: CAR_SHEET_URLS.audi_4, sx: COL_L, sy: 1154, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  // =========================================================================
  // MERCEDES-BENZ (28 models)
  // =========================================================================
  mb_klasa_a: { sheetUrl: CAR_SHEET_URLS.mb_1, sx: COL_L, sy: 238, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  mb_cla: { sheetUrl: CAR_SHEET_URLS.mb_1, sx: COL_R, sy: 238, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  mb_klasa_c: { sheetUrl: CAR_SHEET_URLS.mb_1, sx: COL_L, sy: 750, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_klasa_e: { sheetUrl: CAR_SHEET_URLS.mb_1, sx: COL_R, sy: 750, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_klasa_s: { sheetUrl: CAR_SHEET_URLS.mb_1, sx: COL_L, sy: 1263, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_gla: { sheetUrl: CAR_SHEET_URLS.mb_1, sx: COL_R, sy: 1263, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  mb_glb: { sheetUrl: CAR_SHEET_URLS.mb_2, sx: COL_L, sy: 21, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  mb_glc: { sheetUrl: CAR_SHEET_URLS.mb_2, sx: COL_R, sy: 21, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  mb_gle: { sheetUrl: CAR_SHEET_URLS.mb_2, sx: COL_L, sy: 534, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_gls: { sheetUrl: CAR_SHEET_URLS.mb_2, sx: COL_R, sy: 534, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_klasa_g: { sheetUrl: CAR_SHEET_URLS.mb_2, sx: COL_L, sy: 1046, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_eqa: { sheetUrl: CAR_SHEET_URLS.mb_2, sx: COL_R, sy: 1046, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  mb_eqb: { sheetUrl: CAR_SHEET_URLS.mb_3, sx: COL_L, sy: 28, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  mb_eqe: { sheetUrl: CAR_SHEET_URLS.mb_3, sx: COL_R, sy: 28, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  mb_eqs: { sheetUrl: CAR_SHEET_URLS.mb_3, sx: COL_L, sy: 541, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_amg_gt: { sheetUrl: CAR_SHEET_URLS.mb_3, sx: COL_R, sy: 541, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_sl: { sheetUrl: CAR_SHEET_URLS.mb_3, sx: COL_L, sy: 1053, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_cle: { sheetUrl: CAR_SHEET_URLS.mb_3, sx: COL_R, sy: 1053, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  mb_maybach_s: { sheetUrl: CAR_SHEET_URLS.mb_4, sx: COL_L, sy: 201, sw: CARD_W, sh: CARD_H, sourcePaintType: 'dark_colored', isRoundedCard: true },
  mb_maybach_gls: { sheetUrl: CAR_SHEET_URLS.mb_4, sx: COL_R, sy: 201, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  mb_amg_a35: { sheetUrl: CAR_SHEET_URLS.mb_5, sx: COL_L, sy: 254, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  mb_amg_a45s: { sheetUrl: CAR_SHEET_URLS.mb_5, sx: COL_R, sy: 254, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_amg_c43: { sheetUrl: CAR_SHEET_URLS.mb_5, sx: COL_L, sy: 766, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true, topFade: true },
  mb_amg_c63: { sheetUrl: CAR_SHEET_URLS.mb_5, sx: COL_R, sy: 766, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  mb_amg_e53: { sheetUrl: CAR_SHEET_URLS.mb_6, sx: COL_L, sy: 29, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_amg_e63: { sheetUrl: CAR_SHEET_URLS.mb_6, sx: COL_R, sy: 29, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_amg_g63: { sheetUrl: CAR_SHEET_URLS.mb_6, sx: COL_L, sy: 541, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },
  mb_amg_gt63: { sheetUrl: CAR_SHEET_URLS.mb_6, sx: COL_R, sy: 541, sw: CARD_W, sh: CARD_H, sourcePaintType: 'white_silver', isRoundedCard: true },

  // =========================================================================
  // BMW (21 models)
  // =========================================================================
  bmw_x5: { sheetUrl: CAR_SHEET_URLS.bmw_1, ...Q_TL, sourcePaintType: 'white_silver' },
  bmw_x6: { sheetUrl: CAR_SHEET_URLS.bmw_1, ...Q_TR, sourcePaintType: 'white_silver' },
  bmw_x7: { sheetUrl: CAR_SHEET_URLS.bmw_1, ...Q_BL, sourcePaintType: 'white_silver' },
  bmw_xm: { sheetUrl: CAR_SHEET_URLS.bmw_1, ...Q_BR, sourcePaintType: 'white_silver' },

  bmw_z4: { sheetUrl: CAR_SHEET_URLS.bmw_2, ...Q_TL, sourcePaintType: 'white_silver' },
  bmw_ix1: { sheetUrl: CAR_SHEET_URLS.bmw_2, ...Q_TR, sourcePaintType: 'white_silver' },
  bmw_ix2: { sheetUrl: CAR_SHEET_URLS.bmw_2, ...Q_BL, sourcePaintType: 'white_silver' },
  bmw_ix3: { sheetUrl: CAR_SHEET_URLS.bmw_2, ...Q_BR, sourcePaintType: 'white_silver' },

  bmw_ix: { sheetUrl: CAR_SHEET_URLS.bmw_3, ...Q_TL, sourcePaintType: 'white_silver' },
  bmw_i4: { sheetUrl: CAR_SHEET_URLS.bmw_3, ...Q_TR, sourcePaintType: 'white_silver' },
  bmw_i5: { sheetUrl: CAR_SHEET_URLS.bmw_3, ...Q_BL, sourcePaintType: 'white_silver' },
  bmw_i7: { sheetUrl: CAR_SHEET_URLS.bmw_3, ...Q_BR, sourcePaintType: 'white_silver' },

  bmw_m2: { sheetUrl: CAR_SHEET_URLS.bmw_4, ...Q_TL, sourcePaintType: 'white_silver' },
  bmw_m3: { sheetUrl: CAR_SHEET_URLS.bmw_4, ...Q_TR, sourcePaintType: 'white_silver' },
  bmw_m4: { sheetUrl: CAR_SHEET_URLS.bmw_4, ...Q_BL, sourcePaintType: 'white_silver' },
  bmw_m5: { sheetUrl: CAR_SHEET_URLS.bmw_4, ...Q_BR, sourcePaintType: 'white_silver' },

  bmw_m8: { sheetUrl: CAR_SHEET_URLS.bmw_5, ...Q_TL, sourcePaintType: 'white_silver' },
  bmw_x3_m: { sheetUrl: CAR_SHEET_URLS.bmw_5, ...Q_TR, sourcePaintType: 'white_silver' },
  bmw_x5_m: { sheetUrl: CAR_SHEET_URLS.bmw_5, ...Q_BL, sourcePaintType: 'white_silver' },
  bmw_x6_m: { sheetUrl: CAR_SHEET_URLS.bmw_5, ...Q_BR, sourcePaintType: 'white_silver' },

  bmw_xm_label: { sheetUrl: CAR_SHEET_URLS.bmw_6, ...FULL_43, sourcePaintType: 'white_silver' },

  // =========================================================================
  // VOLKSWAGEN (24 models)
  // =========================================================================
  vw_polo: { sheetUrl: CAR_SHEET_URLS.vw_1, ...Q_TL, sourcePaintType: 'white_silver' },
  vw_id_polo: { sheetUrl: CAR_SHEET_URLS.vw_1, ...Q_TR, sourcePaintType: 'white_silver' },
  vw_taigo: { sheetUrl: CAR_SHEET_URLS.vw_1, ...Q_BL, sourcePaintType: 'white_silver' },
  vw_tcross: { sheetUrl: CAR_SHEET_URLS.vw_1, ...Q_BR, sourcePaintType: 'white_silver' },

  vw_id_cross: { sheetUrl: CAR_SHEET_URLS.vw_2, ...Q_TL, sourcePaintType: 'white_silver' },
  vw_troc: { sheetUrl: CAR_SHEET_URLS.vw_2, ...Q_TR, sourcePaintType: 'white_silver' },
  vw_id3_neo: { sheetUrl: CAR_SHEET_URLS.vw_2, ...Q_BL, sourcePaintType: 'white_silver' },
  vw_golf: { sheetUrl: CAR_SHEET_URLS.vw_2, ...Q_BR, sourcePaintType: 'white_silver' },

  vw_golf_variant: { sheetUrl: CAR_SHEET_URLS.vw_3, ...Q_TL, sourcePaintType: 'white_silver' },
  vw_touran: { sheetUrl: CAR_SHEET_URLS.vw_3, ...Q_TR, sourcePaintType: 'white_silver' },
  vw_tiguan: { sheetUrl: CAR_SHEET_URLS.vw_3, ...Q_BL, sourcePaintType: 'white_silver' },
  vw_id_tiguan: { sheetUrl: CAR_SHEET_URLS.vw_3, ...Q_BR, sourcePaintType: 'white_silver' },

  vw_id4: { sheetUrl: CAR_SHEET_URLS.vw_4, ...Q_TL, sourcePaintType: 'white_silver' },
  vw_tayron: { sheetUrl: CAR_SHEET_URLS.vw_4, ...Q_TR, sourcePaintType: 'white_silver' },
  vw_passat: { sheetUrl: CAR_SHEET_URLS.vw_4, ...Q_BL, sourcePaintType: 'white_silver' },
  vw_id7: { sheetUrl: CAR_SHEET_URLS.vw_4, ...Q_BR, sourcePaintType: 'white_silver' },

  vw_id7_tourer: { sheetUrl: CAR_SHEET_URLS.vw_5, ...Q_TL, sourcePaintType: 'white_silver' },
  vw_touareg: { sheetUrl: CAR_SHEET_URLS.vw_5, ...Q_TR, sourcePaintType: 'white_silver' },
  vw_golf_gti: { sheetUrl: CAR_SHEET_URLS.vw_5, ...Q_BL, sourcePaintType: 'white_silver' },
  vw_golf_gti_clubsport: { sheetUrl: CAR_SHEET_URLS.vw_5, ...Q_BR, sourcePaintType: 'white_silver' },

  vw_golf_gti_edition50: { sheetUrl: CAR_SHEET_URLS.vw_6, ...Q_TL, sourcePaintType: 'white_silver' },
  vw_golf_r: { sheetUrl: CAR_SHEET_URLS.vw_6, ...Q_TR, sourcePaintType: 'white_silver' },
  vw_golf_variant_r: { sheetUrl: CAR_SHEET_URLS.vw_6, ...Q_BL, sourcePaintType: 'white_silver' },
  vw_troc_r: { sheetUrl: CAR_SHEET_URLS.vw_6, ...Q_BR, sourcePaintType: 'white_silver' },

  // =========================================================================
  // RENAULT (18 models)
  // =========================================================================
  ren_5_etech: { sheetUrl: CAR_SHEET_URLS.ren_1, ...Q_TL, sourcePaintType: 'white_silver' },
  ren_4_etech: { sheetUrl: CAR_SHEET_URLS.ren_1, ...Q_TR, sourcePaintType: 'white_silver' },
  ren_clio: { sheetUrl: CAR_SHEET_URLS.ren_1, ...Q_BL, sourcePaintType: 'white_silver' },
  ren_captur: { sheetUrl: CAR_SHEET_URLS.ren_1, ...Q_BR, sourcePaintType: 'white_silver' },

  ren_megane_etech: { sheetUrl: CAR_SHEET_URLS.ren_2, ...Q_TL, sourcePaintType: 'white_silver' },
  ren_megane_grandcoupe: { sheetUrl: CAR_SHEET_URLS.ren_2, ...Q_TR, sourcePaintType: 'white_silver' },
  ren_symbioz: { sheetUrl: CAR_SHEET_URLS.ren_2, ...Q_BL, sourcePaintType: 'white_silver' },
  ren_arkana: { sheetUrl: CAR_SHEET_URLS.ren_2, ...Q_BR, sourcePaintType: 'white_silver' },

  ren_scenic_etech: { sheetUrl: CAR_SHEET_URLS.ren_3, ...Q_TL, sourcePaintType: 'white_silver' },
  ren_austral: { sheetUrl: CAR_SHEET_URLS.ren_3, ...Q_TR, sourcePaintType: 'white_silver' },
  ren_espace: { sheetUrl: CAR_SHEET_URLS.ren_3, ...Q_BL, sourcePaintType: 'white_silver' },
  ren_rafale: { sheetUrl: CAR_SHEET_URLS.ren_3, ...Q_BR, sourcePaintType: 'white_silver' },

  ren_kangoo: { sheetUrl: CAR_SHEET_URLS.ren_4, ...Q_TL, sourcePaintType: 'white_silver' },
  ren_kangoo_etech: { sheetUrl: CAR_SHEET_URLS.ren_4, ...Q_TR, sourcePaintType: 'white_silver' },
  ren_grand_kangoo: { sheetUrl: CAR_SHEET_URLS.ren_4, ...Q_BL, sourcePaintType: 'white_silver' },
  ren_grand_kangoo_etech: { sheetUrl: CAR_SHEET_URLS.ren_4, ...Q_BR, sourcePaintType: 'white_silver' },

  ren_trafic_combi: { sheetUrl: CAR_SHEET_URLS.ren_trafic_combi, ...FULL_43, sourcePaintType: 'white_silver' },
  ren_trafic_spaceclass: { sheetUrl: CAR_SHEET_URLS.ren_trafic_spaceclass, ...FULL_43, sourcePaintType: 'white_silver' },

  // =========================================================================
  // PORSCHE (16 models)
  // =========================================================================
  por_911: { sheetUrl: CAR_SHEET_URLS.por_1, ...Q_TL, sourcePaintType: 'white_silver' },
  por_taycan: { sheetUrl: CAR_SHEET_URLS.por_1, ...Q_TR, sourcePaintType: 'white_silver' },
  por_panamera: { sheetUrl: CAR_SHEET_URLS.por_1, ...Q_BL, sourcePaintType: 'white_silver' },
  por_macan: { sheetUrl: CAR_SHEET_URLS.por_1, ...Q_BR, sourcePaintType: 'white_silver' },

  por_macan_electric: { sheetUrl: CAR_SHEET_URLS.por_2, ...Q_TL, sourcePaintType: 'white_silver' },
  por_cayenne: { sheetUrl: CAR_SHEET_URLS.por_2, ...Q_TR, sourcePaintType: 'white_silver' },
  por_cayenne_electric: { sheetUrl: CAR_SHEET_URLS.por_2, ...Q_BL, sourcePaintType: 'white_silver' },
  por_911_carrera: { sheetUrl: CAR_SHEET_URLS.por_2, ...Q_BR, sourcePaintType: 'white_silver' },

  por_911_carrera_gts: { sheetUrl: CAR_SHEET_URLS.por_3, ...Q_TL, sourcePaintType: 'white_silver' },
  por_911_turbo_s: { sheetUrl: CAR_SHEET_URLS.por_3, ...Q_TR, sourcePaintType: 'white_silver' },
  por_911_gt3: { sheetUrl: CAR_SHEET_URLS.por_3, ...Q_BL, sourcePaintType: 'white_silver' },
  por_911_gt3_rs: { sheetUrl: CAR_SHEET_URLS.por_3, ...Q_BR, sourcePaintType: 'white_silver' },

  por_taycan_turbo_s: { sheetUrl: CAR_SHEET_URLS.por_4, ...Q_TL, sourcePaintType: 'white_silver' },
  por_panamera_turbo_ehybrid: { sheetUrl: CAR_SHEET_URLS.por_4, ...Q_TR, sourcePaintType: 'white_silver' },
  por_cayenne_turbo_ehybrid: { sheetUrl: CAR_SHEET_URLS.por_4, ...Q_BL, sourcePaintType: 'white_silver' },
  por_macan_gts: { sheetUrl: CAR_SHEET_URLS.por_4, ...Q_BR, sourcePaintType: 'white_silver' },

  // =========================================================================
  // FERRARI (16 models)
  // =========================================================================
  fer_amalfi: { sheetUrl: CAR_SHEET_URLS.fer_amalfi, sx: 0, sy: 0, sw: 930, sh: 620, sourcePaintType: 'white_silver' },
  fer_amalfi_spider: { sheetUrl: CAR_SHEET_URLS.fer_amalfi_spider, sx: 0, sy: 0, sw: 930, sh: 620, sourcePaintType: 'white_silver' },
  fer_roma_spider: { sheetUrl: CAR_SHEET_URLS.fer_roma_spider, sx: 0, sy: 0, sw: 800, sh: 600, sourcePaintType: 'dark_colored' },
  fer_purosangue: { sheetUrl: CAR_SHEET_URLS.fer_purosangue, sx: 0, sy: 0, sw: 925, sh: 724, sourcePaintType: 'white_silver' },
  fer_12cilindri: { sheetUrl: CAR_SHEET_URLS.fer_12cilindri, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver' },
  fer_12cilindri_spider: { sheetUrl: CAR_SHEET_URLS.fer_12cilindri_spider, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'dark_colored' },
  fer_296_gtb: { sheetUrl: CAR_SHEET_URLS.fer_296_gtb, sx: 0, sy: 0, sw: 930, sh: 620, sourcePaintType: 'white_silver' },
  fer_296_gts: { sheetUrl: CAR_SHEET_URLS.fer_296_gts, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver' },
  fer_296_speciale: { sheetUrl: CAR_SHEET_URLS.fer_296_speciale, sx: 0, sy: 0, sw: 1200, sh: 800, sourcePaintType: 'dark_colored', hasArchitecturalBg: true },
  fer_296_speciale_a: { sheetUrl: CAR_SHEET_URLS.fer_296_speciale_a, sx: 0, sy: 0, sw: 1290, sh: 860, sourcePaintType: 'dark_colored' },
  fer_849_testarossa: { sheetUrl: CAR_SHEET_URLS.fer_849_testarossa, sx: 0, sy: 0, sw: 640, sh: 501, sourcePaintType: 'white_silver' },
  fer_849_testarossa_spider: { sheetUrl: CAR_SHEET_URLS.fer_849_testarossa_spider, sx: 0, sy: 0, sw: 800, sh: 500, sourcePaintType: 'dark_colored' },
  fer_sf90_xx_stradale: { sheetUrl: CAR_SHEET_URLS.fer_sf90_xx_stradale, sx: 0, sy: 0, sw: 800, sh: 600, sourcePaintType: 'white_silver' },
  fer_sf90_xx_spider: { sheetUrl: CAR_SHEET_URLS.fer_sf90_xx_spider, sx: 0, sy: 0, sw: 922, sh: 691, sourcePaintType: 'white_silver', hasArchitecturalBg: true },
  fer_f80: { sheetUrl: CAR_SHEET_URLS.fer_f80, sx: 0, sy: 0, sw: 930, sh: 620, sourcePaintType: 'white_silver' },
  fer_daytona_sp3: { sheetUrl: CAR_SHEET_URLS.fer_daytona_sp3, ...FULL_43, sourcePaintType: 'white_silver' },

  // =========================================================================
  // LAMBORGHINI (7 models)
  // =========================================================================
  lam_urus_s: {
    sheetUrl: CAR_SHEET_URLS.lam_urus_s,
    sx: 10,
    sy: 442,
    sw: 550,
    sh: 260,
    sourcePaintType: 'white_silver',
    hasCheckerboardBg: true,
  },
  lam_urus_se: { sheetUrl: CAR_SHEET_URLS.lam_urus_se, sx: 0, sy: 0, sw: 1290, sh: 860, sourcePaintType: 'dark_colored', hasArchitecturalBg: true },
  lam_urus_performante: { sheetUrl: CAR_SHEET_URLS.lam_1, ...Q_BL, sourcePaintType: 'white_silver' },
  lam_temerario: { sheetUrl: CAR_SHEET_URLS.lam_temerario, sx: 0, sy: 0, sw: 640, sh: 390, sourcePaintType: 'white_silver' },

  lam_revuelto: { sheetUrl: CAR_SHEET_URLS.lam_revuelto, sx: 0, sy: 0, sw: 1280, sh: 720, sourcePaintType: 'white_silver' },
  lam_fenomeno: { sheetUrl: CAR_SHEET_URLS.lam_fenomeno, sx: 0, sy: 0, sw: 1292, sh: 860, sourcePaintType: 'dark_colored', hasArchitecturalBg: true },
  lam_fenomeno_roadster: { sheetUrl: CAR_SHEET_URLS.lam_fenomeno_roadster, sx: 0, sy: 0, sw: 1290, sh: 860, sourcePaintType: 'dark_colored', hasArchitecturalBg: true },

  // =========================================================================
  // MASERATI (14 models)
  // =========================================================================
  mas_grecale: { sheetUrl: CAR_SHEET_URLS.mas_grecale, sx: 0, sy: 0, sw: 1200, sh: 630, sourcePaintType: 'white_silver' },
  mas_grecale_modena: { sheetUrl: CAR_SHEET_URLS.mas_grecale_modena, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver' },
  mas_grecale_trofeo: { sheetUrl: CAR_SHEET_URLS.mas_grecale_trofeo, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver' },
  mas_grecale_folgore: { sheetUrl: CAR_SHEET_URLS.mas_1, ...Q_BR, sourcePaintType: 'white_silver' },

  mas_granturismo: { sheetUrl: CAR_SHEET_URLS.mas_granturismo, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver' },
  mas_granturismo_trofeo: { sheetUrl: CAR_SHEET_URLS.mas_granturismo_trofeo, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver' },
  mas_granturismo_folgore: { sheetUrl: CAR_SHEET_URLS.mas_2, ...Q_BL, sourcePaintType: 'white_silver' },
  mas_grancabrio: { sheetUrl: CAR_SHEET_URLS.mas_grancabrio, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver' },

  mas_grancabrio_trofeo: { sheetUrl: CAR_SHEET_URLS.mas_grancabrio_trofeo, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver' },
  mas_grancabrio_folgore: { sheetUrl: CAR_SHEET_URLS.mas_3, ...Q_TR, sourcePaintType: 'white_silver' },
  mas_mcpura: { sheetUrl: CAR_SHEET_URLS.mas_mcpura, sx: 0, sy: 0, sw: 1056, sh: 660, sourcePaintType: 'white_silver' },
  mas_mcpura_cielo: { sheetUrl: CAR_SHEET_URLS.mas_mcpura_cielo, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'dark_colored' },

  mas_gt2_stradale: { sheetUrl: CAR_SHEET_URLS.mas_gt2_stradale, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'dark_colored' },
  mas_mcxtrema: { sheetUrl: CAR_SHEET_URLS.mas_4, ...Q_TR, sourcePaintType: 'white_silver' },

  // =========================================================================
  // TOYOTA (26 models)
  // =========================================================================
  toy_aygo_x: { sheetUrl: CAR_SHEET_URLS.toy_aygo_x, sx: 0, sy: 0, sw: 1000, sh: 533, sourcePaintType: 'white_silver' },
  toy_yaris: { sheetUrl: CAR_SHEET_URLS.toy_yaris, sx: 0, sy: 0, sw: 680, sh: 397, sourcePaintType: 'white_silver' },
  toy_gr_yaris: { sheetUrl: CAR_SHEET_URLS.toy_gr_yaris, sx: 0, sy: 0, sw: 900, sh: 600, sourcePaintType: 'white_silver' },
  toy_yaris_cross: { sheetUrl: CAR_SHEET_URLS.toy_yaris_cross, sx: 0, sy: 0, sw: 669, sh: 424, sourcePaintType: 'white_silver' },
  toy_urban_cruiser: { sheetUrl: CAR_SHEET_URLS.toy_urban_cruiser, sx: 0, sy: 0, sw: 1293, sh: 860, sourcePaintType: 'dark_colored', hasArchitecturalBg: true },
  toy_corolla_hatchback: { sheetUrl: CAR_SHEET_URLS.toy_corolla_hatchback, sx: 0, sy: 0, sw: 1529, sh: 860, sourcePaintType: 'white_silver' },
  toy_corolla_sedan: { sheetUrl: CAR_SHEET_URLS.toy_corolla_sedan, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver' },
  toy_corolla_ts_kombi: { sheetUrl: CAR_SHEET_URLS.toy_corolla_ts_kombi, sx: 0, sy: 0, sw: 1280, sh: 617, sourcePaintType: 'white_silver' },
  toy_corolla_cross: { sheetUrl: CAR_SHEET_URLS.toy_corolla_cross, sx: 0, sy: 0, sw: 768, sh: 328, sourcePaintType: 'white_silver' },
  toy_chr: { sheetUrl: CAR_SHEET_URLS.toy_chr, sx: 0, sy: 0, sw: 1512, sh: 860, sourcePaintType: 'white_silver' },
  toy_chr_plugin: { sheetUrl: CAR_SHEET_URLS.toy_chr_plugin, sx: 0, sy: 0, sw: 1600, sh: 707, sourcePaintType: 'white_silver' },
  toy_chr_plus: { sheetUrl: CAR_SHEET_URLS.toy_chr_plus, sx: 0, sy: 0, sw: 1529, sh: 860, sourcePaintType: 'white_silver' },
  toy_bz4x: { sheetUrl: CAR_SHEET_URLS.toy_bz4x, sx: 0, sy: 0, sw: 1720, sh: 860, sourcePaintType: 'white_silver' },
  toy_bz4x_touring: { sheetUrl: CAR_SHEET_URLS.toy_bz4x_touring, sx: 0, sy: 0, sw: 1000, sh: 533, sourcePaintType: 'white_silver' },
  toy_camry: { sheetUrl: CAR_SHEET_URLS.toy_camry, sx: 0, sy: 0, sw: 1200, sh: 675, sourcePaintType: 'white_silver' },
  toy_prius_plugin: { sheetUrl: CAR_SHEET_URLS.toy_prius_plugin, sx: 0, sy: 0, sw: 1000, sh: 533, sourcePaintType: 'white_silver' },
  toy_mirai: { sheetUrl: CAR_SHEET_URLS.toy_mirai, sx: 0, sy: 0, sw: 800, sh: 450, sourcePaintType: 'white_silver' },
  toy_rav4: { sheetUrl: CAR_SHEET_URLS.toy_rav4, sx: 0, sy: 0, sw: 1090, sh: 482, sourcePaintType: 'white_silver' },
  toy_land_cruiser: { sheetUrl: CAR_SHEET_URLS.toy_land_cruiser, sx: 0, sy: 0, sw: 680, sh: 418, sourcePaintType: 'white_silver' },
  toy_hilux: { sheetUrl: CAR_SHEET_URLS.toy_hilux, sx: 0, sy: 0, sw: 1490, sh: 841, sourcePaintType: 'white_silver' },
  toy_proace_max: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_max_new, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver', noRecolor: true },
  toy_proace_max_electric: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_max_ev, sx: 0, sy: 0, sw: 1529, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  toy_proace: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_new, sx: 0, sy: 0, sw: 1216, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  toy_proace_electric: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_ev, sx: 0, sy: 0, sw: 1360, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  toy_proace_verso: { sheetUrl: CAR_SHEET_URLS.toy_proace_verso, sx: 0, sy: 0, sw: 1512, sh: 860, sourcePaintType: 'white_silver' },
  toy_proace_city: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_city_new, sx: 0, sy: 0, sw: 800, sh: 533, sourcePaintType: 'white_silver', noRecolor: true },
  toy_proace_city_electric: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_city_ev, sx: 0, sy: 0, sw: 1024, sh: 677, sourcePaintType: 'white_silver', noRecolor: true },
  toy_proace_city_verso: { sheetUrl: CAR_SHEET_URLS.toy_proace_city_verso, sx: 0, sy: 0, sw: 1280, sh: 750, sourcePaintType: 'white_silver' },
  toy_gr_gt: { sheetUrl: CAR_SHEET_URLS.rr_3, ...Q_BL, sourcePaintType: 'white_silver' },

  // =========================================================================
  // ROLLS-ROYCE (10 models — user-uploaded photos + studio sheet crops)
  // =========================================================================
  rr_phantom: { sheetUrl: CAR_SHEET_URLS.rr_phantom_photo, sx: 0, sy: 0, sw: 1920, sh: 1080, sourcePaintType: 'white_silver', hasArchitecturalBg: true },
  rr_phantom_extended: { sheetUrl: CAR_SHEET_URLS.rr_1, ...Q_TR, sourcePaintType: 'white_silver' },
  rr_ghost: { sheetUrl: CAR_SHEET_URLS.rr_ghost_photo, sx: 0, sy: 0, sw: 1290, sh: 860, sourcePaintType: 'white_silver' },
  rr_ghost_extended: { sheetUrl: CAR_SHEET_URLS.rr_1, ...Q_BR, sourcePaintType: 'white_silver' },
  rr_bb_ghost: { sheetUrl: CAR_SHEET_URLS.rr_2, ...Q_TL, sourcePaintType: 'white_silver' },
  rr_cullinan: { sheetUrl: CAR_SHEET_URLS.rr_cullinan_photo, sx: 0, sy: 0, sw: 1366, sh: 768, sourcePaintType: 'white_silver' },
  rr_bb_cullinan: { sheetUrl: CAR_SHEET_URLS.rr_2, ...Q_BL, sourcePaintType: 'white_silver' },
  rr_spectre: { sheetUrl: CAR_SHEET_URLS.rr_spectre_photo, sx: 0, sy: 0, sw: 1200, sh: 795, sourcePaintType: 'dark_colored', hasArchitecturalBg: true },
  rr_bb_spectre: { sheetUrl: CAR_SHEET_URLS.rr_3, ...Q_TL, sourcePaintType: 'white_silver' },
  rr_project_nightingale: { sheetUrl: CAR_SHEET_URLS.rr_nightingale_photo, sx: 0, sy: 0, sw: 1539, sh: 860, sourcePaintType: 'dark_colored', hasArchitecturalBg: true },

  // =========================================================================
  // COMMERCIAL DELIVERY VANS (8 OLX models — real photos, no background distortion)
  // =========================================================================
  used_van_ford_transit: { sheetUrl: CAR_SHEET_URLS.van_ford_transit, sx: 0, sy: 0, sw: 449, sh: 263, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_mb_sprinter: { sheetUrl: CAR_SHEET_URLS.van_mb_sprinter, sx: 0, sy: 0, sw: 449, sh: 263, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_man_tge: { sheetUrl: CAR_SHEET_URLS.van_man_tge_new, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_man_etge: { sheetUrl: CAR_SHEET_URLS.van_man_etge, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_iveco_daily: { sheetUrl: CAR_SHEET_URLS.van_iveco_daily, sx: 0, sy: 0, sw: 449, sh: 263, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_fiat_ducato: { sheetUrl: CAR_SHEET_URLS.van_fiat_ducato, sx: 0, sy: 0, sw: 449, sh: 263, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_peugeot_boxer: { sheetUrl: CAR_SHEET_URLS.van_peugeot_boxer, sx: 0, sy: 0, sw: 449, sh: 263, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_renault_master: { sheetUrl: CAR_SHEET_URLS.van_renault_master, sx: 0, sy: 0, sw: 449, sh: 263, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_vw_crafter: { sheetUrl: CAR_SHEET_URLS.van_vw_crafter, sx: 0, sy: 0, sw: 449, sh: 263, sourcePaintType: 'white_silver', noRecolor: true },

  // =========================================================================
  // NEW SHOWROOM & OLX COMMERCIAL VANS (MAN, TOYOTA PROACE, KIA PV5, MAXUS)
  // =========================================================================
  man_tge: { sheetUrl: CAR_SHEET_URLS.van_man_tge_new, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  man_etge: { sheetUrl: CAR_SHEET_URLS.van_man_etge, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_toyota_proace_city: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_city_new, sx: 0, sy: 0, sw: 800, sh: 533, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_toyota_proace_city_ev: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_city_ev, sx: 0, sy: 0, sw: 1024, sh: 677, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_toyota_proace: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_new, sx: 0, sy: 0, sw: 1216, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_toyota_proace_ev: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_ev, sx: 0, sy: 0, sw: 1360, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_toyota_proace_max: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_max_new, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_toyota_proace_max_ev: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_max_ev, sx: 0, sy: 0, sw: 1529, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  kia_pv5_cargo: { sheetUrl: CAR_SHEET_URLS.van_kia_pv5_cargo, sx: 0, sy: 0, sw: 1216, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_kia_pv5_cargo: { sheetUrl: CAR_SHEET_URLS.van_kia_pv5_cargo, sx: 0, sy: 0, sw: 1216, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  kia_pv5_passenger: { sheetUrl: CAR_SHEET_URLS.van_kia_pv5_passenger, sx: 0, sy: 0, sw: 1280, sh: 853, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_kia_pv5_passenger: { sheetUrl: CAR_SHEET_URLS.van_kia_pv5_passenger, sx: 0, sy: 0, sw: 1280, sh: 853, sourcePaintType: 'white_silver', noRecolor: true },
  maxus_deliver_3: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_3, sx: 0, sy: 0, sw: 1144, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_maxus_deliver_3: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_3, sx: 0, sy: 0, sw: 1144, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  maxus_deliver_5: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_5, sx: 0, sy: 0, sw: 1170, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_maxus_deliver_5: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_5, sx: 0, sy: 0, sw: 1170, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  maxus_deliver_7: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_7, sx: 0, sy: 0, sw: 1280, sh: 853, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_maxus_deliver_7: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_7, sx: 0, sy: 0, sw: 1280, sh: 853, sourcePaintType: 'white_silver', noRecolor: true },
  maxus_deliver_9: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_9, sx: 0, sy: 0, sw: 1287, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_maxus_deliver_9: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_9, sx: 0, sy: 0, sw: 1287, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  maxus_edeliver_9: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_9, sx: 0, sy: 0, sw: 1287, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  used_van_maxus_edeliver_9: { sheetUrl: CAR_SHEET_URLS.van_maxus_deliver_9, sx: 0, sy: 0, sw: 1287, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
};

export function getBrandAsset(brand: string): CarBrandDedicatedAsset {
  const key = (brand || '').trim().toLowerCase();
  if (CAR_ASSETS[key]) return CAR_ASSETS[key];
  return {
    brand: brand || 'Pojazd',
    displayName: brand || 'Pojazd',
    tagline: 'Salon samochodowy',
    countryCode: 'PL',
    logoUrl: '',
    accentHex: '#334155',
    secondaryHex: '#0f172a',
    grilleSignature: 'neutral',
  };
}

export const MODEL_VIEW_PHOTO_CROPS: Record<
  string,
  Partial<Record<CarViewAngle, CarPhotoCropSpec>>
> = {
  lam_urus_s: {
    front_34: {
      sheetUrl: CAR_SHEET_URLS.lam_urus_s,
      sx: 10,
      sy: 442,
      sw: 550,
      sh: 260,
      sourcePaintType: 'white_silver',
      hasCheckerboardBg: true,
    },
    front: {
      sheetUrl: CAR_SHEET_URLS.lam_urus_s,
      sx: 515,
      sy: 14,
      sw: 304,
      sh: 212,
      sourcePaintType: 'white_silver',
      hasCheckerboardBg: true,
    },
    side: {
      sheetUrl: CAR_SHEET_URLS.lam_urus_s,
      sx: 90,
      sy: 220,
      sw: 702,
      sh: 234,
      sourcePaintType: 'white_silver',
      hasCheckerboardBg: true,
    },
    rear_34: {
      sheetUrl: CAR_SHEET_URLS.lam_urus_s,
      sx: 572,
      sy: 444,
      sw: 488,
      sh: 262,
      sourcePaintType: 'white_silver',
      hasCheckerboardBg: true,
    },
    rear: {
      sheetUrl: CAR_SHEET_URLS.lam_urus_s,
      sx: 824,
      sy: 8,
      sw: 304,
      sh: 216,
      sourcePaintType: 'white_silver',
      hasCheckerboardBg: true,
    },
    interior: {
      sheetUrl: CAR_SHEET_URLS.lam_urus_s_sheet2,
      sx: 803,
      sy: 449,
      sw: 732,
      sh: 191,
      sourcePaintType: 'dark_colored',
      noRecolor: true,
    },
  },
  man_tge: {
    front_34: { sheetUrl: CAR_SHEET_URLS.van_man_tge_new, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
    front: { sheetUrl: CAR_SHEET_URLS.van_man_tge_front, sx: 0, sy: 0, sw: 1290, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  },
  used_van_man_tge: {
    front_34: { sheetUrl: CAR_SHEET_URLS.van_man_tge_new, sx: 0, sy: 0, sw: 1147, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
    front: { sheetUrl: CAR_SHEET_URLS.van_man_tge_front, sx: 0, sy: 0, sw: 1290, sh: 860, sourcePaintType: 'white_silver', noRecolor: true },
  },
  toy_proace_max: {
    front_34: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_max_new, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver', noRecolor: true },
    front: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_max_front, sx: 0, sy: 0, sw: 640, sh: 360, sourcePaintType: 'white_silver', noRecolor: true },
  },
  used_van_toyota_proace_max: {
    front_34: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_max_new, sx: 0, sy: 0, sw: 640, sh: 480, sourcePaintType: 'white_silver', noRecolor: true },
    front: { sheetUrl: CAR_SHEET_URLS.van_toy_proace_max_front, sx: 0, sy: 0, sw: 640, sh: 360, sourcePaintType: 'white_silver', noRecolor: true },
  },
};

export const MODEL_DEDICATED_SHEETS: Record<
  string,
  Array<{ id: string; label: string; url: string }>
> = {
  lam_urus_s: [
    {
      id: 'sheet_views',
      label: 'Arkusz 1 (Widoki & Maski)',
      url: CAR_SHEET_URLS.lam_urus_s,
    },
    {
      id: 'sheet_colors',
      label: 'Arkusz 2 (Kolory & Detale)',
      url: CAR_SHEET_URLS.lam_urus_s_sheet2,
    },
  ],
};

export function hasDedicatedMultiViewSheet(modelId: string): boolean {
  return Boolean(MODEL_VIEW_PHOTO_CROPS[modelId]);
}

export function getModelPhotoCrop(
  modelId: string,
  view: CarViewAngle = 'front_34'
): CarPhotoCropSpec | null {
  const byView = MODEL_VIEW_PHOTO_CROPS[modelId]?.[view];
  if (byView) return byView;
  if (view === 'front_34') {
    return MODEL_PHOTO_CROPS[modelId] ?? null;
  }
  return null;
}

export type CarViewResolution = {
  kind: 'photo_slice' | 'dedicated_brand_vector';
  brand: string;
  brandAsset: CarBrandDedicatedAsset;
  modelId: string;
  view: CarViewAngle;
  photoCrop: CarPhotoCropSpec | null;
};

export function getCarView(
  brand: string,
  modelId: string,
  view: CarViewAngle = 'front_34',
  _modelName = ''
): CarViewResolution {
  const brandAsset = getBrandAsset(brand);
  const photoCrop = getModelPhotoCrop(modelId, view);
  return {
    kind: photoCrop ? 'photo_slice' : 'dedicated_brand_vector',
    brand: brandAsset.brand.toLowerCase(),
    brandAsset,
    modelId,
    view,
    photoCrop,
  };
}
