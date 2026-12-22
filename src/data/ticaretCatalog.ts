export interface PropertyListing {
  id: string;
  name: string;
  district: string;
  typeLabel: string;
  rooms: string;
  m2: number;
  basePrice: number;
  baseRent: number;
  description: string;
  image: string;
  imgClass: string;
}

export type BrandId =
  | 'all'
  | 'Tofaş'
  | 'Fiat'
  | 'Renault'
  | 'TOGG'
  | 'Volkswagen'
  | 'Tesla'
  | 'Mercedes-Benz'
  | 'Volvo'
  | 'Ford'
  | 'BMW'
  | 'Audi'
  | 'Porsche'
  | 'Ferrari';

export type AnyCarBrand =
  | Exclude<BrandId, 'all'>
  | 'Toyota'
  | 'Honda'
  | 'Hyundai';

export interface BrandMeta {
  code: string;
  country: string;
  badgeBg: string;
  badgeText: string;
  accent: string;
}

export interface CarListing {
  id: string;
  brand: AnyCarBrand;
  name: string;
  year: number;
  engine: string;
  hp: number;
  fuel: string;
  gear: string;
  km: number;
  basePrice: number;
  tag: string;
  turkishMade?: boolean;
  description: string;
  image: string;
  imgClass: string;
  legacy?: boolean;
}

export interface CommodityDef {
  id: string;
  name: string;
  unit: string;
  basePrice: number;
}

// === UNIQUE REAL ESTATE PHOTOS (6/6 DISTINCT ASSETS) ===
const IMG_PROP_1PLUS1 = '/src/assets/images/emlak_1plus1_sahil_1797933524416.jpg';
const IMG_PROP_2PLUS1 = '/src/assets/images/emlak_2plus1_deniz_1797933524254.jpg';
const IMG_PROP_YAYLA = '/src/assets/images/lobby_hero_yayla_1797849431991.jpg';
const IMG_PROP_DUKKAN = '/src/assets/images/emlak_dukkan_cadde_1797933525336.jpg';
const IMG_PROP_VILLA = '/src/assets/images/emlak_villa_1797929492856.jpg';
const IMG_PROP_REZIDANS = '/src/assets/images/emlak_rezidans_1797929491819.jpg';

// === UNIQUE REAL CAR PHOTOS (13/13 DISTINCT BRANDS & MODELS) ===
const IMG_TOFAS_SAHIN = '/src/assets/images/tofas_sahin_1797929490292.jpg';
const IMG_FIAT_EGEA = '/src/assets/images/fiat_egea_1797930730528.jpg';
const IMG_RENAULT_MEGANE = '/src/assets/images/renault_megane_1797933526020.jpg';
const IMG_TOGG_T10X = '/src/assets/images/togg_t10x_1797929491981.jpg';
const IMG_TESLA_Y = '/src/assets/images/tesla_modely_1797930730262.jpg';
const IMG_VW_GOLF_GTI = '/src/assets/images/vw_golf_gti_1797933523373.jpg';
const IMG_MERCEDES_E = '/src/assets/images/mercedes_eclass_1797929490941.jpg';
const IMG_VOLVO_XC90 = '/src/assets/images/volvo_xc90_1797930729832.jpg';
const IMG_FORD_MUSTANG = '/src/assets/images/ford_mustang_gt_1797933526442.jpg';
const IMG_BMW_M4 = '/src/assets/images/bmw_m4_1797929491448.jpg';
const IMG_AUDI_RS6 = '/src/assets/images/audi_rs6_1797930729952.jpg';
const IMG_PORSCHE_911 = '/src/assets/images/porsche_911_1797930730469.jpg';
const IMG_FERRARI_ROMA = '/src/assets/images/ferrari_roma_1797930730203.jpg';

export const BRAND_META: Record<AnyCarBrand, BrandMeta> = {
  Tofaş: {
    code: 'TF',
    country: 'Türkiye',
    badgeBg: 'bg-rose-950/90',
    badgeText: 'text-rose-200',
    accent: 'border-rose-400/40',
  },
  Fiat: {
    code: 'FI',
    country: 'İtalya / TR',
    badgeBg: 'bg-red-950/90',
    badgeText: 'text-red-200',
    accent: 'border-red-400/40',
  },
  Renault: {
    code: 'RN',
    country: 'Fransa',
    badgeBg: 'bg-amber-950/90',
    badgeText: 'text-amber-200',
    accent: 'border-amber-400/40',
  },
  TOGG: {
    code: 'TG',
    country: 'Türkiye',
    badgeBg: 'bg-cyan-950/90',
    badgeText: 'text-cyan-200',
    accent: 'border-cyan-400/40',
  },
  Tesla: {
    code: 'TS',
    country: 'ABD',
    badgeBg: 'bg-red-950/90',
    badgeText: 'text-white',
    accent: 'border-red-400/45',
  },
  Volkswagen: {
    code: 'VW',
    country: 'Almanya',
    badgeBg: 'bg-sky-950/90',
    badgeText: 'text-sky-200',
    accent: 'border-sky-400/40',
  },
  'Mercedes-Benz': {
    code: 'MB',
    country: 'Almanya',
    badgeBg: 'bg-slate-900/95',
    badgeText: 'text-slate-100',
    accent: 'border-slate-300/40',
  },
  Volvo: {
    code: 'VL',
    country: 'İsveç',
    badgeBg: 'bg-blue-950/90',
    badgeText: 'text-blue-200',
    accent: 'border-blue-400/40',
  },
  Ford: {
    code: 'FD',
    country: 'ABD',
    badgeBg: 'bg-indigo-950/90',
    badgeText: 'text-indigo-200',
    accent: 'border-indigo-400/40',
  },
  BMW: {
    code: 'BM',
    country: 'Almanya',
    badgeBg: 'bg-sky-950/90',
    badgeText: 'text-white',
    accent: 'border-sky-300/45',
  },
  Audi: {
    code: 'AU',
    country: 'Almanya',
    badgeBg: 'bg-zinc-900/95',
    badgeText: 'text-zinc-100',
    accent: 'border-zinc-300/40',
  },
  Porsche: {
    code: 'PR',
    country: 'Almanya',
    badgeBg: 'bg-amber-950/95',
    badgeText: 'text-amber-200',
    accent: 'border-amber-400/45',
  },
  Ferrari: {
    code: 'FR',
    country: 'İtalya',
    badgeBg: 'bg-red-900/95',
    badgeText: 'text-[#fde047]',
    accent: 'border-[#fde047]/45',
  },
  Toyota: {
    code: 'TY',
    country: 'Japonya',
    badgeBg: 'bg-red-950/90',
    badgeText: 'text-red-100',
    accent: 'border-red-400/35',
  },
  Honda: {
    code: 'HN',
    country: 'Japonya',
    badgeBg: 'bg-slate-900/90',
    badgeText: 'text-red-200',
    accent: 'border-slate-400/35',
  },
  Hyundai: {
    code: 'HY',
    country: 'Güney Kore',
    badgeBg: 'bg-blue-950/90',
    badgeText: 'text-sky-200',
    accent: 'border-blue-400/35',
  },
};

export const PROPERTIES: PropertyListing[] = [
  {
    id: 'p_1plus1',
    name: '1+1 Modern Sahil Dairesi',
    district: 'Samsun Atakum',
    typeLabel: 'Daire',
    rooms: '1+1',
    m2: 68,
    basePrice: 2450000,
    baseRent: 28000,
    description:
      'Atakum sahil bandına yürüyüş mesafesinde, geniş cam balkonlu, yeni yapım yüksek kira getirili yatırım dairesi.',
    image: IMG_PROP_1PLUS1,
    imgClass: 'object-center',
  },
  {
    id: 'p_2plus1',
    name: '2+1 Deniz Manzaralı Rezidans',
    district: 'Trabzon Ortahisar',
    typeLabel: 'Site İçi',
    rooms: '2+1',
    m2: 115,
    basePrice: 4850000,
    baseRent: 56000,
    description:
      'Karadeniz manzarasına hakim teraslı bahçe düzenlemesi, doğal taş cephe ve geniş balkonlarıyla prestijli aile dairesi.',
    image: IMG_PROP_2PLUS1,
    imgClass: 'object-center',
  },
  {
    id: 'p_yayla',
    name: 'Ayder Yayla Ahşap Konak',
    district: 'Rize Ayder',
    typeLabel: 'Yayla Evi',
    rooms: '4+1',
    m2: 185,
    basePrice: 8200000,
    baseRent: 98000,
    description:
      'Sisli yayla zirvelerine bakan geleneksel Karadeniz ahşap mimarili, butik otele dönüştürmeye uygun yüksek sezon mülkü.',
    image: IMG_PROP_YAYLA,
    imgClass: 'object-center',
  },
  {
    id: 'p_dukkan',
    name: 'Cadde Köşe Mağaza & Dükkan',
    district: 'Ordu Altınordu',
    typeLabel: 'Ticari',
    rooms: 'Dükkan',
    m2: 145,
    basePrice: 11400000,
    baseRent: 148000,
    description:
      'Ana cadde köşe parselinde, yüksek tavanlı boydan boya vitrin camlı, kurumsal kiracıya hazır ticari mağaza.',
    image: IMG_PROP_DUKKAN,
    imgClass: 'object-center',
  },
  {
    id: 'p_villa',
    name: 'Havuzlu Sahil Villa',
    district: 'Giresun Sahil',
    typeLabel: 'Lüks Villa',
    rooms: '5+2',
    m2: 320,
    basePrice: 19500000,
    baseRent: 245000,
    description:
      'Özel yüzme havuzlu, peyzajlı bahçeye ve kesintisiz sahil manzarasına sahip müstakil lüks villa.',
    image: IMG_PROP_VILLA,
    imgClass: 'object-center',
  },
  {
    id: 'p_rezidans',
    name: 'Boğaz Panoramik Rezidans',
    district: 'İstanbul Beşiktaş',
    typeLabel: 'Rezidans',
    rooms: '4+1',
    m2: 260,
    basePrice: 38500000,
    baseRent: 490000,
    description:
      'İstanbul Boğazı manzaralı üst kat akıllı ev sistemli rezidans; portföyün en yüksek değer ve kira üreten amiral mülkü.',
    image: IMG_PROP_REZIDANS,
    imgClass: 'object-center',
  },
];

// Active showroom catalog: 13 real brands, 13 real models, 13 100% unique real photos.
export const CARS: CarListing[] = [
  {
    id: 'c_tofas',
    brand: 'Tofaş',
    name: 'Şahin 1.6',
    year: 1998,
    engine: '1.6 L',
    hp: 83,
    fuel: 'Benzin / LPG',
    gear: '5 İleri Manuel',
    km: 186000,
    basePrice: 340000,
    tag: 'Efsane Klasik',
    turkishMade: true,
    description: 'Bursa fabrikası çıkışlı Türk otomobil kültürünün simgesi; düşük bakım maliyetli ilk giriş klasiği.',
    image: IMG_TOFAS_SAHIN,
    imgClass: 'object-center',
  },
  {
    id: 'c_fiat_egea',
    brand: 'Fiat',
    name: 'Egea Sedan 1.6 MultiJet',
    year: 2024,
    engine: '1.6 MultiJet',
    hp: 130,
    fuel: 'Dizel',
    gear: 'DCT Otomatik',
    km: 11200,
    basePrice: 1280000,
    tag: 'Yerli Üretim',
    turkishMade: true,
    description: 'Türkiye’nin en çok tercih edilen sedanı; ekonomik dizel motoru ve hızlı 2. el likiditesiyle ideal ticaret aracı.',
    image: IMG_FIAT_EGEA,
    imgClass: 'object-center',
  },
  {
    id: 'c_megane',
    brand: 'Renault',
    name: 'Megane Sedan 1.3 TCe',
    year: 2024,
    engine: '1.3 TCe Turbo',
    hp: 140,
    fuel: 'Benzin',
    gear: '7 İleri EDC',
    km: 9500,
    basePrice: 1790000,
    tag: 'Popüler Sedan',
    description: 'C formlu LED far imzası, geniş bagajı ve atik 1.3 TCe turbo motoruyla her dönem alıcısı hazır sedan.',
    image: IMG_RENAULT_MEGANE,
    imgClass: 'object-center',
  },
  {
    id: 'c_suv',
    brand: 'TOGG',
    name: 'T10X V2 Uzun Menzil',
    year: 2024,
    engine: '160 kW EV',
    hp: 218,
    fuel: 'Elektrik',
    gear: 'Otomatik',
    km: 6200,
    basePrice: 2150000,
    tag: 'Yerli & Milli SUV',
    turkishMade: true,
    description: 'Gemlik üretimi tam elektrikli akıllı C-SUV; 523 km menzil, uçtan uca kokpit ekranı ve sıfır egzoz emisyonu.',
    image: IMG_TOGG_T10X,
    imgClass: 'object-center',
  },
  {
    id: 'c_tesla_y',
    brand: 'Tesla',
    name: 'Model Y Long Range AWD',
    year: 2024,
    engine: 'Dual Motor EV',
    hp: 514,
    fuel: 'Elektrik',
    gear: 'Otomatik',
    km: 9800,
    basePrice: 2750000,
    tag: 'Otopilot EV',
    description: 'Çift motorlu dört çeker performans, panoramik cam tavan ve Supercharger ağıyla teknoloji odaklı elektrikli SUV.',
    image: IMG_TESLA_Y,
    imgClass: 'object-center',
  },
  {
    id: 'c_golf_gti',
    brand: 'Volkswagen',
    name: 'Golf 8.5 GTI',
    year: 2024,
    engine: '2.0 TSI',
    hp: 265,
    fuel: 'Benzin',
    gear: '7 İleri DSG',
    km: 6400,
    basePrice: 3450000,
    tag: 'Hot Hatch İkonu',
    description: 'Kırmızı petek ızgarası, elektronik kilitli diferansiyeli ve keskin şasisiyle sınıfını tanımlayan Alman hot-hatch.',
    image: IMG_VW_GOLF_GTI,
    imgClass: 'object-center',
  },
  {
    id: 'c_mercedes',
    brand: 'Mercedes-Benz',
    name: 'E 220 d AMG',
    year: 2024,
    engine: '2.0 Turbo Dizel',
    hp: 197,
    fuel: 'Dizel / Mild Hybrid',
    gear: '9G-Tronic',
    km: 14500,
    basePrice: 6950000,
    tag: 'Makam Lüks',
    description: 'Uzun yol konforu, AMG gövde paketi ve üst düzey kabin yalıtımıyla iş dünyasının vazgeçilmez makam sedanı.',
    image: IMG_MERCEDES_E,
    imgClass: 'object-center',
  },
  {
    id: 'c_volvo_xc90',
    brand: 'Volvo',
    name: 'XC90 Ultimate B6',
    year: 2025,
    engine: '2.0 AWD 7 Kişilik',
    hp: 300,
    fuel: 'Mild Hybrid',
    gear: '8 İleri Otomatik',
    km: 0,
    basePrice: 8450000,
    tag: 'İskandinav Lüks SUV',
    description: 'Sıfır km, 7 koltuklu İskandinav güvenlik amiral gemisi; Bowers & Wilkins ses kalitesi ve dört çeker sürüş.',
    image: IMG_VOLVO_XC90,
    imgClass: 'object-center',
  },
  {
    id: 'c_ford_mustang',
    brand: 'Ford',
    name: 'Mustang GT 5.0 V8',
    year: 2024,
    engine: '5.0 Coyote V8',
    hp: 450,
    fuel: 'Benzin',
    gear: '10 İleri Otomatik',
    km: 3200,
    basePrice: 9250000,
    tag: 'Amerikan V8',
    description: 'Atmosferik 5.0 litre Coyote V8 sesi, uzun kaputu ve arkadan itişli karakteriyle safkan Amerikan spor coupe.',
    image: IMG_FORD_MUSTANG,
    imgClass: 'object-center',
  },
  {
    id: 'c_spor',
    brand: 'BMW',
    name: 'M4 Competition xDrive',
    year: 2024,
    engine: '3.0 BiTurbo Sıralı 6',
    hp: 510,
    fuel: 'Benzin',
    gear: '8 İleri M Steptronic',
    km: 8400,
    basePrice: 9850000,
    tag: 'Süper Spor Coupe',
    description: 'Çift turbolu S58 motoru, karbon detayları ve pist odaklı xDrive çekiş sistemiyle yüksek adrenalinli coupe.',
    image: IMG_BMW_M4,
    imgClass: 'object-center',
  },
  {
    id: 'c_audi_rs6',
    brand: 'Audi',
    name: 'RS6 Avant Performance',
    year: 2024,
    engine: '4.0 V8 TFSI',
    hp: 630,
    fuel: 'Benzin',
    gear: '8 İleri Tiptronic',
    km: 5500,
    basePrice: 14900000,
    tag: 'Süper V8 Wagon',
    description: 'Quattro dört çeker ve 630 HP V8 güçle süper otomobil hızını geniş aile bagajıyla birleştiren koleksiyonluk wagon.',
    image: IMG_AUDI_RS6,
    imgClass: 'object-center',
  },
  {
    id: 'c_porsche_911',
    brand: 'Porsche',
    name: '911 Carrera GTS',
    year: 2024,
    engine: '3.0 Twin-Turbo Boxer',
    hp: 480,
    fuel: 'Benzin',
    gear: '8 İleri PDK',
    km: 4100,
    basePrice: 19800000,
    tag: 'İkonik Spor',
    description: 'Arkadan motorlu efsanevi silüeti, yıldırım hızında PDK şanzımanı ve değerini koruyan prestijiyle tam bir yatırım aracı.',
    image: IMG_PORSCHE_911,
    imgClass: 'object-center',
  },
  {
    id: 'c_ferrari_roma',
    brand: 'Ferrari',
    name: 'Roma 3.9 V8 Twin-Turbo',
    year: 2024,
    engine: '3.9 V8 Twin-Turbo',
    hp: 620,
    fuel: 'Benzin',
    gear: '8 İleri F1 DCT',
    km: 1900,
    basePrice: 36500000,
    tag: 'İtalyan Efsanesi',
    description: 'Maranello imzalı zamansız GT çizgileri, 620 HP çift turbo V8 motoru ve galerinin zirvesindeki koleksiyon eseri.',
    image: IMG_FERRARI_ROMA,
    imgClass: 'object-center',
  },
];

// Backwards-compatible legacy records strictly for older saved garages & open 2. El listings.
// Not shown in the new showroom so every showroom card has a 100% unique real photo.
const LEGACY_CARS: CarListing[] = [
  {
    id: 'c_dogan',
    brand: 'Tofaş',
    name: 'Doğan SLX 1.6 ie',
    year: 1997,
    engine: '1.6 ie',
    hp: 96,
    fuel: 'Benzin / LPG',
    gear: 'Manuel',
    km: 142000,
    basePrice: 580000,
    tag: 'Arşiv Koleksiyon',
    turkishMade: true,
    description: 'Eski seriden garajda saklanan koleksiyon aracı.',
    image: IMG_TOFAS_SAHIN,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_kartal',
    brand: 'Tofaş',
    name: 'Kartal SLX Station',
    year: 1999,
    engine: '1.6 ie',
    hp: 95,
    fuel: 'Benzin / LPG',
    gear: 'Manuel',
    km: 210000,
    basePrice: 495000,
    tag: 'Arşiv Koleksiyon',
    turkishMade: true,
    description: 'Eski seriden garajda saklanan koleksiyon aracı.',
    image: IMG_TOFAS_SAHIN,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_togg_t10f',
    brand: 'TOGG',
    name: 'T10F Fastback AWD',
    year: 2025,
    engine: '320 kW EV',
    hp: 435,
    fuel: 'Elektrik',
    gear: 'Otomatik',
    km: 0,
    basePrice: 2650000,
    tag: 'Arşiv Seri',
    turkishMade: true,
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_TOGG_T10X,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_bmw_320',
    brand: 'BMW',
    name: '320i M Sport',
    year: 2023,
    engine: '1.6 Turbo',
    hp: 170,
    fuel: 'Benzin',
    gear: 'Steptronic',
    km: 29000,
    basePrice: 3950000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_BMW_M4,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_merc_c200',
    brand: 'Mercedes-Benz',
    name: 'C 200 4MATIC AMG',
    year: 2023,
    engine: '1.5 Mild Hybrid',
    hp: 204,
    fuel: 'Benzin',
    gear: '9G-Tronic',
    km: 21000,
    basePrice: 4450000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_MERCEDES_E,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_merc_s580',
    brand: 'Mercedes-Benz',
    name: 'S 580 4MATIC Long',
    year: 2025,
    engine: '4.0 V8 Biturbo',
    hp: 503,
    fuel: 'Benzin',
    gear: '9G-Tronic',
    km: 0,
    basePrice: 16800000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_MERCEDES_E,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_volvo_xc60',
    brand: 'Volvo',
    name: 'XC60 Recharge T8',
    year: 2024,
    engine: '2.0 Hybrid AWD',
    hp: 455,
    fuel: 'Plug-in Hybrid',
    gear: 'Geartronic',
    km: 12000,
    basePrice: 5650000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_VOLVO_XC90,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_audi_a6',
    brand: 'Audi',
    name: 'A6 45 TFSI Quattro',
    year: 2023,
    engine: '2.0 TFSI',
    hp: 265,
    fuel: 'Benzin',
    gear: 'S tronic',
    km: 27000,
    basePrice: 5900000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_AUDI_RS6,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_passat',
    brand: 'Volkswagen',
    name: 'Passat 1.5 eTSI',
    year: 2023,
    engine: '1.5 eTSI',
    hp: 150,
    fuel: 'Benzin',
    gear: 'DSG',
    km: 31000,
    basePrice: 2650000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_VW_GOLF_GTI,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_clio',
    brand: 'Renault',
    name: 'Clio 1.0 TCe Evolution',
    year: 2023,
    engine: '1.0 TCe',
    hp: 90,
    fuel: 'Benzin',
    gear: 'X-Tronic',
    km: 28000,
    basePrice: 1150000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_RENAULT_MEGANE,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_corolla',
    brand: 'Toyota',
    name: 'Corolla 1.8 Hybrid',
    year: 2024,
    engine: '1.8 Hybrid',
    hp: 140,
    fuel: 'Hibrit',
    gear: 'e-CVT',
    km: 14000,
    basePrice: 1890000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_FIAT_EGEA,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_honda_civic',
    brand: 'Honda',
    name: 'Civic FE1 1.5 VTEC Turbo',
    year: 2023,
    engine: '1.5 VTEC',
    hp: 182,
    fuel: 'Benzin',
    gear: 'CVT',
    km: 19800,
    basePrice: 2350000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_MERCEDES_E,
    imgClass: 'object-center',
    legacy: true,
  },
  {
    id: 'c_hyundai_tucson',
    brand: 'Hyundai',
    name: 'Tucson 1.6 T-GDI Elite',
    year: 2024,
    engine: '1.6 T-GDI',
    hp: 180,
    fuel: 'Benzin / Hybrid',
    gear: 'DCT',
    km: 12300,
    basePrice: 2890000,
    tag: 'Arşiv Seri',
    description: 'Eski seriden garajda saklanan araç.',
    image: IMG_VOLVO_XC90,
    imgClass: 'object-center',
    legacy: true,
  },
];

const CAR_MAP = new Map<string, CarListing>([
  ...CARS.map((c) => [c.id, c] as const),
  ...LEGACY_CARS.map((c) => [c.id, c] as const),
]);

const PROP_MAP = new Map<string, PropertyListing>(PROPERTIES.map((p) => [p.id, p] as const));

export function findCarById(id: string): CarListing | undefined {
  return CAR_MAP.get(id);
}

export function findPropertyById(id: string): PropertyListing | undefined {
  return PROP_MAP.get(id);
}

export const BRAND_FILTERS: Array<{ id: BrandId; label: string }> = [
  { id: 'all', label: `Tüm Markalar (${CARS.length})` },
  { id: 'Tofaş', label: 'Tofaş' },
  { id: 'Fiat', label: 'Fiat' },
  { id: 'Renault', label: 'Renault' },
  { id: 'TOGG', label: 'TOGG' },
  { id: 'Tesla', label: 'Tesla' },
  { id: 'Volkswagen', label: 'Volkswagen' },
  { id: 'Mercedes-Benz', label: 'Mercedes-Benz' },
  { id: 'Volvo', label: 'Volvo' },
  { id: 'Ford', label: 'Ford' },
  { id: 'BMW', label: 'BMW' },
  { id: 'Audi', label: 'Audi' },
  { id: 'Porsche', label: 'Porsche' },
  { id: 'Ferrari', label: 'Ferrari' },
];

export const COMMODITIES: CommodityDef[] = [
  { id: 'cay', name: 'Rize Siyah Çay', unit: 'Kasa', basePrice: 1200 },
  { id: 'findik', name: 'Giresun Fındık', unit: 'Çuval', basePrice: 3600 },
  { id: 'zeytin', name: 'Zeytinyağı', unit: 'Teneke', basePrice: 2400 },
  { id: 'kahve', name: 'Kavrulmuş Kahve', unit: 'Koli', basePrice: 4800 },
  { id: 'elektronik', name: 'Akıllı Telefon', unit: 'Adet', basePrice: 18500 },
  { id: 'altin', name: 'Gram Altın', unit: 'Gram', basePrice: 3200 },
];
