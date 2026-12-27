// Global Strategic World Map: 50 Real-World Countries & Theaters of War
// Coordinates projected cleanly onto 1000 x 520 Tactical Satellite War Room Canvas

import { buildRegionLayout } from './maps.js';
import { getNation } from './nations.js';

// Simplified realistic military-map continent polygons (1000x520 equirectangular tactical projection)
export const WORLD_CONTINENTS = [
  // North America
  [
    [55, 108], [92, 92], [148, 86], [218, 92], [268, 106], [286, 136],
    [274, 174], [244, 206], [220, 224], [202, 248], [188, 274], [174, 278],
    [152, 250], [134, 218], [116, 184], [95, 146], [62, 132]
  ],
  // Greenland
  [
    [306, 56], [358, 52], [386, 72], [362, 112], [326, 112], [308, 86]
  ],
  // South America
  [
    [214, 286], [254, 288], [296, 314], [324, 344], [312, 386], [284, 424],
    [258, 462], [240, 474], [226, 444], [222, 396], [204, 344], [200, 308]
  ],
  // British Isles
  [
    [438, 128], [454, 124], [460, 150], [442, 156], [434, 142]
  ],
  // Scandinavia
  [
    [486, 76], [534, 70], [552, 98], [530, 128], [504, 126], [486, 106]
  ],
  // Mainland Europe + Eurasia + Asia
  [
    [434, 184], [446, 158], [478, 142], [516, 132], [554, 114], [582, 82],
    [654, 74], [748, 76], [848, 86], [918, 98], [932, 120], [886, 148],
    [852, 178], [840, 212], [818, 242], [786, 266], [768, 304], [750, 294],
    [736, 268], [712, 258], [684, 298], [662, 292], [648, 254], [612, 250],
    [594, 280], [566, 286], [546, 252], [552, 232], [534, 218], [506, 212],
    [486, 198], [456, 206]
  ],
  // Africa
  [
    [442, 224], [486, 218], [534, 232], [556, 258], [578, 296], [598, 312],
    [584, 356], [564, 404], [536, 444], [512, 442], [492, 404], [484, 358],
    [452, 326], [422, 294], [424, 254]
  ],
  // Madagascar
  [
    [596, 378], [610, 376], [608, 412], [594, 414]
  ],
  // Japan
  [
    [872, 174], [892, 166], [896, 194], [876, 216], [864, 208]
  ],
  // Indonesia / SE Asia Islands
  [
    [774, 322], [826, 326], [848, 344], [786, 342]
  ],
  // Australia
  [
    [806, 374], [868, 364], [912, 386], [916, 434], [876, 456], [818, 442], [798, 412]
  ],
  // New Zealand
  [
    [930, 446], [946, 438], [954, 456], [938, 474], [924, 464]
  ]
];

export const THEATERS = {
  eeurope: { id: 'eeurope', name: { ru: 'Восточная Европа и Евразия', en: 'Eastern Europe & Eurasia' } },
  weurope: { id: 'weurope', name: { ru: 'Западная Европа', en: 'Western Europe' } },
  mideast: { id: 'mideast', name: { ru: 'Ближний Восток', en: 'Middle East' } },
  asia: { id: 'asia', name: { ru: 'Азия и Тихий океан', en: 'Asia-Pacific' } },
  africa: { id: 'africa', name: { ru: 'Африка', en: 'Africa' } },
  americas: { id: 'americas', name: { ru: 'Америка и Океания', en: 'Americas & Oceania' } }
};

export const WORLD_REGIONS = [
  // ---- EASTERN EUROPE & EURASIA (6) ----
  {
    id: 'russia_west',
    num: 1,
    theater: 'eeurope',
    x: 590, y: 128,
    name: { ru: 'Центральная Россия', en: 'Central Russia' },
    capital: { ru: 'Москва', en: 'Moscow' },
    biome: 'steppe',
    defenderNation: 'ru',
    difficulty: 2,
    isBoss: false,
    airThreat: 'drones',
    reward: 290,
    income: 35,
    layoutId: 25,
    neighbors: ['belarus', 'nordics', 'caucasus', 'kazakhstan', 'siberia', 'arctic', 'crimea', 'baltics']
  },
  {
    id: 'belarus',
    num: 2,
    theater: 'eeurope',
    x: 544, y: 144,
    name: { ru: 'Восточный Рубеж', en: 'Eastern Frontline' },
    capital: { ru: 'Минск', en: 'Minsk' },
    biome: 'steppe',
    defenderNation: 'ru',
    difficulty: 1,
    isBoss: false,
    airThreat: 'none',
    reward: 230,
    income: 25,
    layoutId: 1,
    neighbors: ['russia_west', 'poland', 'caucasus', 'nordics', 'crimea', 'baltics']
  },
  {
    id: 'caucasus',
    num: 3,
    theater: 'eeurope',
    x: 576, y: 184,
    name: { ru: 'Кавказский Хребет', en: 'Caucasus Ridge' },
    capital: { ru: 'Кавказ-Центр', en: 'Caucasus HQ' },
    biome: 'city',
    defenderNation: 'ru',
    difficulty: 3,
    isBoss: false,
    airThreat: 'drones',
    reward: 320,
    income: 35,
    layoutId: 28,
    neighbors: ['russia_west', 'belarus', 'turkey', 'iran', 'kazakhstan', 'crimea']
  },
  {
    id: 'kazakhstan',
    num: 4,
    theater: 'eeurope',
    x: 644, y: 162,
    name: { ru: 'Казахстан (Степь)', en: 'Kazakhstan Steppe' },
    capital: { ru: 'Байконур', en: 'Baikonur' },
    biome: 'steppe',
    defenderNation: 'ru',
    difficulty: 3,
    isBoss: false,
    airThreat: 'drones',
    reward: 330,
    income: 40,
    layoutId: 5,
    neighbors: ['russia_west', 'caucasus', 'siberia', 'iran', 'china_north', 'india', 'mongolia', 'pakistan']
  },
  {
    id: 'siberia',
    num: 5,
    theater: 'eeurope',
    x: 734, y: 112,
    name: { ru: 'Урал и Сибирь', en: 'Urals & Siberia' },
    capital: { ru: 'Новосибирск', en: 'Novosibirsk' },
    biome: 'winter',
    defenderNation: 'ru',
    difficulty: 5,
    isBoss: true,
    airThreat: 'cruise',
    reward: 520,
    income: 55,
    layoutId: 8,
    neighbors: ['russia_west', 'arctic', 'kazakhstan', 'china_north', 'korea', 'canada', 'alaska', 'mongolia']
  },
  {
    id: 'arctic',
    num: 6,
    theater: 'eeurope',
    x: 632, y: 80,
    name: { ru: 'Арктический Щит', en: 'Arctic Bastion' },
    capital: { ru: 'Мурманск', en: 'Murmansk' },
    biome: 'winter',
    defenderNation: 'ru',
    difficulty: 6,
    isBoss: false,
    airThreat: 'cruise',
    reward: 480,
    income: 50,
    layoutId: 31,
    neighbors: ['russia_west', 'nordics', 'siberia', 'canada', 'greenland']
  },

  // ---- WESTERN & CENTRAL EUROPE (6) ----
  {
    id: 'poland',
    num: 7,
    theater: 'weurope',
    x: 516, y: 148,
    name: { ru: 'Польша', en: 'Poland' },
    capital: { ru: 'Варшава', en: 'Warsaw' },
    biome: 'city',
    defenderNation: 'eu',
    difficulty: 2,
    isBoss: false,
    airThreat: 'none',
    reward: 260,
    income: 30,
    layoutId: 2,
    neighbors: ['belarus', 'germany', 'nordics', 'italy', 'turkey', 'balkans', 'baltics', 'crimea']
  },
  {
    id: 'germany',
    num: 8,
    theater: 'weurope',
    x: 492, y: 152,
    name: { ru: 'Германия (Рейн)', en: 'Germany (Rhine)' },
    capital: { ru: 'Берлин', en: 'Berlin' },
    biome: 'industrial',
    defenderNation: 'eu',
    difficulty: 4,
    isBoss: true,
    airThreat: 'drones',
    reward: 490,
    income: 50,
    layoutId: 30,
    neighbors: ['poland', 'france', 'italy', 'uk', 'nordics']
  },
  {
    id: 'france',
    num: 9,
    theater: 'weurope',
    x: 462, y: 170,
    name: { ru: 'Франция', en: 'France' },
    capital: { ru: 'Париж', en: 'Paris' },
    biome: 'city',
    defenderNation: 'eu',
    difficulty: 4,
    isBoss: false,
    airThreat: 'drones',
    reward: 390,
    income: 45,
    layoutId: 3,
    neighbors: ['germany', 'uk', 'italy', 'maghreb', 'iberia']
  },
  {
    id: 'uk',
    num: 10,
    theater: 'weurope',
    x: 448, y: 140,
    name: { ru: 'Британия', en: 'United Kingdom' },
    capital: { ru: 'Лондон', en: 'London' },
    biome: 'citadel',
    defenderNation: 'eu',
    difficulty: 5,
    isBoss: false,
    airThreat: 'cruise',
    reward: 460,
    income: 50,
    layoutId: 19,
    neighbors: ['france', 'germany', 'nordics', 'canada', 'usa_east', 'greenland', 'iberia']
  },
  {
    id: 'italy',
    num: 11,
    theater: 'weurope',
    x: 498, y: 186,
    name: { ru: 'Италия (Средиземье)', en: 'Italy' },
    capital: { ru: 'Рим', en: 'Rome' },
    biome: 'city',
    defenderNation: 'eu',
    difficulty: 3,
    isBoss: false,
    airThreat: 'drones',
    reward: 340,
    income: 38,
    layoutId: 6,
    neighbors: ['germany', 'france', 'poland', 'turkey', 'egypt', 'maghreb', 'iberia', 'balkans']
  },
  {
    id: 'nordics',
    num: 12,
    theater: 'weurope',
    x: 512, y: 102,
    name: { ru: 'Скандинавия', en: 'Scandinavia' },
    capital: { ru: 'Стокгольм', en: 'Stockholm' },
    biome: 'winter',
    defenderNation: 'eu',
    difficulty: 4,
    isBoss: false,
    airThreat: 'drones',
    reward: 380,
    income: 40,
    layoutId: 7,
    neighbors: ['russia_west', 'arctic', 'belarus', 'poland', 'germany', 'uk', 'greenland', 'baltics']
  },

  // ---- MIDDLE EAST (6) ----
  {
    id: 'turkey',
    num: 13,
    theater: 'mideast',
    x: 544, y: 196,
    name: { ru: 'Турция (Босфор)', en: 'Turkey (Bosphorus)' },
    capital: { ru: 'Анкара', en: 'Ankara' },
    biome: 'city',
    defenderNation: 'tr',
    difficulty: 3,
    isBoss: false,
    airThreat: 'drones',
    reward: 360,
    income: 42,
    layoutId: 4,
    neighbors: ['caucasus', 'poland', 'italy', 'levant', 'iran', 'balkans', 'crimea']
  },
  {
    id: 'levant',
    num: 14,
    theater: 'mideast',
    x: 554, y: 224,
    name: { ru: 'Левант', en: 'Levant Sector' },
    capital: { ru: 'Дамаск', en: 'Damascus' },
    biome: 'desert',
    defenderNation: 'tr',
    difficulty: 3,
    isBoss: false,
    airThreat: 'drones',
    reward: 340,
    income: 35,
    layoutId: 13,
    neighbors: ['turkey', 'egypt', 'saudi', 'iran']
  },
  {
    id: 'egypt',
    num: 15,
    theater: 'mideast',
    x: 526, y: 246,
    name: { ru: 'Египет (Суэц)', en: 'Egypt (Suez)' },
    capital: { ru: 'Каир', en: 'Cairo' },
    biome: 'desert',
    defenderNation: 'tr',
    difficulty: 4,
    isBoss: false,
    airThreat: 'drones',
    reward: 390,
    income: 45,
    layoutId: 26,
    neighbors: ['italy', 'levant', 'saudi', 'maghreb', 'horn']
  },
  {
    id: 'saudi',
    num: 16,
    theater: 'mideast',
    x: 572, y: 258,
    name: { ru: 'Аравийский Сектор', en: 'Arabian Peninsula' },
    capital: { ru: 'Эр-Рияд', en: 'Riyadh' },
    biome: 'desert',
    defenderNation: 'us',
    difficulty: 5,
    isBoss: true,
    airThreat: 'cruise',
    reward: 560,
    income: 60,
    layoutId: 16,
    neighbors: ['levant', 'egypt', 'gulf', 'horn']
  },
  {
    id: 'iran',
    num: 17,
    theater: 'mideast',
    x: 604, y: 214,
    name: { ru: 'Персидский Хребет', en: 'Iranian Plateau' },
    capital: { ru: 'Тегеран', en: 'Tehran' },
    biome: 'desert',
    defenderNation: 'tr',
    difficulty: 5,
    isBoss: false,
    airThreat: 'cruise',
    reward: 450,
    income: 48,
    layoutId: 15,
    neighbors: ['caucasus', 'kazakhstan', 'turkey', 'levant', 'gulf', 'india', 'pakistan']
  },
  {
    id: 'gulf',
    num: 18,
    theater: 'mideast',
    x: 608, y: 248,
    name: { ru: 'Ормузский Пролив', en: 'Strait of Hormuz' },
    capital: { ru: 'Ормуз', en: 'Hormuz Base' },
    biome: 'industrial',
    defenderNation: 'us',
    difficulty: 6,
    isBoss: false,
    airThreat: 'cruise',
    reward: 510,
    income: 55,
    layoutId: 35,
    neighbors: ['iran', 'saudi', 'india', 'pakistan']
  },

  // ---- ASIA-PACIFIC (6) ----
  {
    id: 'india',
    num: 19,
    theater: 'asia',
    x: 678, y: 246,
    name: { ru: 'Индия', en: 'India' },
    capital: { ru: 'Нью-Дели', en: 'New Delhi' },
    biome: 'steppe',
    defenderNation: 'in',
    difficulty: 5,
    isBoss: true,
    airThreat: 'cruise',
    reward: 580,
    income: 60,
    layoutId: 14,
    neighbors: ['kazakhstan', 'iran', 'gulf', 'china_north', 'china_south', 'asean', 'pakistan', 'indochina']
  },
  {
    id: 'china_north',
    num: 20,
    theater: 'asia',
    x: 766, y: 176,
    name: { ru: 'Северный Китай', en: 'Northern China' },
    capital: { ru: 'Пекин', en: 'Beijing' },
    biome: 'citadel',
    defenderNation: 'cn',
    difficulty: 6,
    isBoss: true,
    airThreat: 'cruise',
    reward: 620,
    income: 65,
    layoutId: 20,
    neighbors: ['siberia', 'kazakhstan', 'india', 'china_south', 'korea', 'mongolia']
  },
  {
    id: 'china_south',
    num: 21,
    theater: 'asia',
    x: 786, y: 222,
    name: { ru: 'Южный Китай', en: 'Southern China' },
    capital: { ru: 'Шанхай', en: 'Shanghai' },
    biome: 'city',
    defenderNation: 'cn',
    difficulty: 6,
    isBoss: false,
    airThreat: 'drones',
    reward: 540,
    income: 58,
    layoutId: 22,
    neighbors: ['china_north', 'india', 'asean', 'japan', 'korea', 'taiwan', 'indochina']
  },
  {
    id: 'korea',
    num: 22,
    theater: 'asia',
    x: 836, y: 184,
    name: { ru: 'Корея (ДМЗ)', en: 'Korean Peninsula' },
    capital: { ru: 'Сеул', en: 'Seoul' },
    biome: 'night',
    defenderNation: 'cn',
    difficulty: 7,
    isBoss: false,
    airThreat: 'heavy',
    reward: 590,
    income: 60,
    layoutId: 33,
    neighbors: ['siberia', 'china_north', 'china_south', 'japan']
  },
  {
    id: 'japan',
    num: 23,
    theater: 'asia',
    x: 882, y: 192,
    name: { ru: 'Япония (Тихий Щит)', en: 'Japan Pacific Shield' },
    capital: { ru: 'Токио', en: 'Tokyo' },
    biome: 'citadel',
    defenderNation: 'us',
    difficulty: 8,
    isBoss: true,
    airThreat: 'heavy',
    reward: 740,
    income: 75,
    layoutId: 23,
    neighbors: ['korea', 'china_south', 'asean', 'usa_west', 'australia', 'taiwan', 'new_zealand']
  },
  {
    id: 'asean',
    num: 24,
    theater: 'asia',
    x: 766, y: 280,
    name: { ru: 'Юго-Восточная Азия', en: 'Southeast Asia' },
    capital: { ru: 'Сингапур', en: 'Singapore' },
    biome: 'jungle',
    defenderNation: 'in',
    difficulty: 5,
    isBoss: false,
    airThreat: 'drones',
    reward: 470,
    income: 52,
    layoutId: 27,
    neighbors: ['india', 'china_south', 'japan', 'australia', 'taiwan', 'indochina']
  },

  // ---- AFRICA (6) ----
  {
    id: 'maghreb',
    num: 25,
    theater: 'africa',
    x: 462, y: 234,
    name: { ru: 'Магриб', en: 'Maghreb' },
    capital: { ru: 'Алжир', en: 'Algiers' },
    biome: 'desert',
    defenderNation: 'eu',
    difficulty: 3,
    isBoss: false,
    airThreat: 'none',
    reward: 320,
    income: 35,
    layoutId: 17,
    neighbors: ['france', 'italy', 'egypt', 'sahel', 'iberia']
  },
  {
    id: 'sahel',
    num: 26,
    theater: 'africa',
    x: 476, y: 278,
    name: { ru: 'Сахара и Сахель', en: 'Sahara & Sahel' },
    capital: { ru: 'Форт-Сахель', en: 'Sahel Base' },
    biome: 'desert',
    defenderNation: 'tr',
    difficulty: 4,
    isBoss: false,
    airThreat: 'drones',
    reward: 370,
    income: 38,
    layoutId: 32,
    neighbors: ['maghreb', 'nigeria', 'horn', 'congo']
  },
  {
    id: 'nigeria',
    num: 27,
    theater: 'africa',
    x: 476, y: 318,
    name: { ru: 'Западная Африка', en: 'West Africa' },
    capital: { ru: 'Лагос', en: 'Lagos' },
    biome: 'jungle',
    defenderNation: 'eu',
    difficulty: 5,
    isBoss: false,
    airThreat: 'drones',
    reward: 420,
    income: 44,
    layoutId: 18,
    neighbors: ['sahel', 'congo', 'brazil']
  },
  {
    id: 'horn',
    num: 28,
    theater: 'africa',
    x: 564, y: 314,
    name: { ru: 'Африканский Рог', en: 'Horn of Africa' },
    capital: { ru: 'Джибути', en: 'Djibouti' },
    biome: 'desert',
    defenderNation: 'cn',
    difficulty: 5,
    isBoss: false,
    airThreat: 'cruise',
    reward: 450,
    income: 48,
    layoutId: 11,
    neighbors: ['egypt', 'saudi', 'sahel', 'congo', 'south_africa', 'east_africa']
  },
  {
    id: 'congo',
    num: 29,
    theater: 'africa',
    x: 522, y: 352,
    name: { ru: 'Центральная Африка', en: 'Central Africa' },
    capital: { ru: 'Киншаса', en: 'Kinshasa' },
    biome: 'jungle',
    defenderNation: 'in',
    difficulty: 6,
    isBoss: false,
    airThreat: 'drones',
    reward: 480,
    income: 50,
    layoutId: 9,
    neighbors: ['sahel', 'nigeria', 'horn', 'south_africa', 'east_africa']
  },
  {
    id: 'south_africa',
    num: 30,
    theater: 'africa',
    x: 530, y: 418,
    name: { ru: 'Южная Африка', en: 'South Africa' },
    capital: { ru: 'Кейптаун', en: 'Cape Town' },
    biome: 'steppe',
    defenderNation: 'eu',
    difficulty: 7,
    isBoss: true,
    airThreat: 'cruise',
    reward: 650,
    income: 65,
    layoutId: 12,
    neighbors: ['congo', 'horn', 'brazil', 'australia', 'east_africa', 'argentina']
  },

  // ---- AMERICAS & OCEANIA (6 + 5) ----
  {
    id: 'canada',
    num: 31,
    theater: 'americas',
    x: 196, y: 118,
    name: { ru: 'Канада (Северный Вал)', en: 'Canada NORAD' },
    capital: { ru: 'Оттава', en: 'Ottawa' },
    biome: 'winter',
    defenderNation: 'us',
    difficulty: 7,
    isBoss: false,
    airThreat: 'cruise',
    reward: 600,
    income: 62,
    layoutId: 10,
    neighbors: ['uk', 'arctic', 'siberia', 'usa_east', 'usa_west', 'alaska', 'greenland']
  },
  {
    id: 'usa_east',
    num: 32,
    theater: 'americas',
    x: 234, y: 176,
    name: { ru: 'Восточный Сектор США', en: 'USA East Command' },
    capital: { ru: 'Вашингтон', en: 'Washington' },
    biome: 'citadel',
    defenderNation: 'us',
    difficulty: 9,
    isBoss: true,
    airThreat: 'heavy',
    reward: 860,
    income: 85,
    layoutId: 36,
    neighbors: ['canada', 'uk', 'usa_west', 'mexico', 'brazil']
  },
  {
    id: 'usa_west',
    num: 33,
    theater: 'americas',
    x: 152, y: 180,
    name: { ru: 'Западный Сектор США', en: 'USA Pacific Command' },
    capital: { ru: 'Калифорния', en: 'Pacific HQ' },
    biome: 'desert',
    defenderNation: 'us',
    difficulty: 8,
    isBoss: false,
    airThreat: 'heavy',
    reward: 760,
    income: 75,
    layoutId: 21,
    neighbors: ['canada', 'usa_east', 'mexico', 'japan', 'alaska', 'new_zealand']
  },
  {
    id: 'mexico',
    num: 34,
    theater: 'americas',
    x: 172, y: 234,
    name: { ru: 'Мексика и Карибы', en: 'Mexico & Caribbean' },
    capital: { ru: 'Мехико', en: 'Mexico City' },
    biome: 'desert',
    defenderNation: 'us',
    difficulty: 6,
    isBoss: false,
    airThreat: 'drones',
    reward: 530,
    income: 55,
    layoutId: 29,
    neighbors: ['usa_west', 'usa_east', 'brazil', 'andes']
  },
  {
    id: 'brazil',
    num: 35,
    theater: 'americas',
    x: 274, y: 344,
    name: { ru: 'Бразилия (Амазония)', en: 'Brazil (Amazon)' },
    capital: { ru: 'Бразилиа', en: 'Brasilia' },
    biome: 'jungle',
    defenderNation: 'us',
    difficulty: 7,
    isBoss: true,
    airThreat: 'cruise',
    reward: 680,
    income: 68,
    layoutId: 34,
    neighbors: ['mexico', 'usa_east', 'nigeria', 'south_africa', 'andes', 'argentina']
  },
  {
    id: 'australia',
    num: 36,
    theater: 'americas',
    x: 858, y: 408,
    name: { ru: 'Австралия (Океания)', en: 'Australia & Oceania' },
    capital: { ru: 'Канберра', en: 'Canberra' },
    biome: 'desert',
    defenderNation: 'us',
    difficulty: 8,
    isBoss: true,
    airThreat: 'heavy',
    reward: 780,
    income: 78,
    layoutId: 24,
    neighbors: ['asean', 'japan', 'south_africa', 'new_zealand']
  },

  // ---- V2.3 EXPANSION REGIONS (#37–#50) ----
  {
    id: 'alaska',
    num: 37,
    theater: 'americas',
    x: 108, y: 108,
    name: { ru: 'Аляска (Берингов Вал)', en: 'Alaska (Bering Line)' },
    capital: { ru: 'Анкоридж', en: 'Anchorage' },
    biome: 'winter',
    defenderNation: 'us',
    difficulty: 6,
    isBoss: false,
    airThreat: 'cruise',
    reward: 580,
    income: 60,
    layoutId: 37,
    neighbors: ['canada', 'siberia', 'usa_west']
  },
  {
    id: 'greenland',
    num: 38,
    theater: 'americas',
    x: 344, y: 82,
    name: { ru: 'Гренландия (РЛС Туле)', en: 'Greenland (Thule Radar)' },
    capital: { ru: 'База Туле', en: 'Thule Air Base' },
    biome: 'night',
    defenderNation: 'eu',
    difficulty: 6,
    isBoss: false,
    airThreat: 'cruise',
    reward: 560,
    income: 56,
    layoutId: 38,
    neighbors: ['canada', 'uk', 'nordics', 'arctic']
  },
  {
    id: 'iberia',
    num: 39,
    theater: 'weurope',
    x: 444, y: 192,
    name: { ru: 'Иберия (Гибралтар)', en: 'Iberia (Gibraltar)' },
    capital: { ru: 'Мадрид', en: 'Madrid' },
    biome: 'industrial',
    defenderNation: 'eu',
    difficulty: 3,
    isBoss: false,
    airThreat: 'drones',
    reward: 360,
    income: 42,
    layoutId: 39,
    neighbors: ['france', 'uk', 'maghreb', 'italy']
  },
  {
    id: 'balkans',
    num: 40,
    theater: 'weurope',
    x: 522, y: 178,
    name: { ru: 'Балканы (Дунай)', en: 'Balkans (Danube)' },
    capital: { ru: 'Белград', en: 'Belgrade' },
    biome: 'city',
    defenderNation: 'eu',
    difficulty: 3,
    isBoss: false,
    airThreat: 'drones',
    reward: 350,
    income: 40,
    layoutId: 40,
    neighbors: ['poland', 'italy', 'turkey', 'crimea']
  },
  {
    id: 'crimea',
    num: 41,
    theater: 'eeurope',
    x: 554, y: 168,
    name: { ru: 'Причерноморье', en: 'Black Sea Bastion' },
    capital: { ru: 'Севастополь', en: 'Sevastopol' },
    biome: 'night',
    defenderNation: 'ru',
    difficulty: 4,
    isBoss: true,
    airThreat: 'cruise',
    reward: 470,
    income: 50,
    layoutId: 41,
    neighbors: ['belarus', 'russia_west', 'caucasus', 'turkey', 'balkans', 'poland']
  },
  {
    id: 'baltics',
    num: 42,
    theater: 'eeurope',
    x: 526, y: 128,
    name: { ru: 'Прибалтика (Калининград)', en: 'Baltic Corridor' },
    capital: { ru: 'Балтийск', en: 'Baltic Port' },
    biome: 'industrial',
    defenderNation: 'eu',
    difficulty: 3,
    isBoss: false,
    airThreat: 'drones',
    reward: 340,
    income: 38,
    layoutId: 42,
    neighbors: ['nordics', 'russia_west', 'belarus', 'poland']
  },
  {
    id: 'mongolia',
    num: 43,
    theater: 'asia',
    x: 726, y: 152,
    name: { ru: 'Монголия (Гоби)', en: 'Mongolia (Gobi)' },
    capital: { ru: 'Улан-Батор', en: 'Ulaanbaatar' },
    biome: 'steppe',
    defenderNation: 'cn',
    difficulty: 4,
    isBoss: false,
    airThreat: 'drones',
    reward: 410,
    income: 44,
    layoutId: 43,
    neighbors: ['siberia', 'kazakhstan', 'china_north']
  },
  {
    id: 'taiwan',
    num: 44,
    theater: 'asia',
    x: 824, y: 238,
    name: { ru: 'Тайваньский Пролив', en: 'Taiwan Strait' },
    capital: { ru: 'Тайбэй', en: 'Taipei' },
    biome: 'night',
    defenderNation: 'us',
    difficulty: 7,
    isBoss: true,
    airThreat: 'heavy',
    reward: 690,
    income: 72,
    layoutId: 44,
    neighbors: ['china_south', 'japan', 'asean']
  },
  {
    id: 'indochina',
    num: 45,
    theater: 'asia',
    x: 742, y: 262,
    name: { ru: 'Индокитай (Меконг)', en: 'Indochina (Mekong)' },
    capital: { ru: 'Ханой', en: 'Hanoi' },
    biome: 'jungle',
    defenderNation: 'cn',
    difficulty: 5,
    isBoss: false,
    airThreat: 'drones',
    reward: 460,
    income: 48,
    layoutId: 45,
    neighbors: ['india', 'china_south', 'asean']
  },
  {
    id: 'pakistan',
    num: 46,
    theater: 'mideast',
    x: 644, y: 228,
    name: { ru: 'Индский Коридор', en: 'Indus Corridor' },
    capital: { ru: 'Исламабад', en: 'Islamabad' },
    biome: 'desert',
    defenderNation: 'cn',
    difficulty: 5,
    isBoss: false,
    airThreat: 'cruise',
    reward: 470,
    income: 50,
    layoutId: 46,
    neighbors: ['iran', 'kazakhstan', 'india', 'gulf']
  },
  {
    id: 'andes',
    num: 47,
    theater: 'americas',
    x: 222, y: 342,
    name: { ru: 'Анды (Тихоокеанский Хребет)', en: 'Andes Mountain Line' },
    capital: { ru: 'Лима', en: 'Lima' },
    biome: 'industrial',
    defenderNation: 'us',
    difficulty: 6,
    isBoss: false,
    airThreat: 'drones',
    reward: 540,
    income: 56,
    layoutId: 47,
    neighbors: ['mexico', 'brazil', 'argentina']
  },
  {
    id: 'argentina',
    num: 48,
    theater: 'americas',
    x: 250, y: 422,
    name: { ru: 'Патагония (Южный Фланг)', en: 'Patagonia South Flank' },
    capital: { ru: 'Буэнос-Айрес', en: 'Buenos Aires' },
    biome: 'steppe',
    defenderNation: 'us',
    difficulty: 7,
    isBoss: false,
    airThreat: 'cruise',
    reward: 620,
    income: 64,
    layoutId: 48,
    neighbors: ['brazil', 'andes', 'south_africa']
  },
  {
    id: 'east_africa',
    num: 49,
    theater: 'africa',
    x: 558, y: 356,
    name: { ru: 'Восточная Африка', en: 'East Africa Rift' },
    capital: { ru: 'Найроби', en: 'Nairobi' },
    biome: 'steppe',
    defenderNation: 'cn',
    difficulty: 6,
    isBoss: false,
    airThreat: 'drones',
    reward: 500,
    income: 52,
    layoutId: 49,
    neighbors: ['horn', 'congo', 'south_africa']
  },
  {
    id: 'new_zealand',
    num: 50,
    theater: 'americas',
    x: 938, y: 454,
    name: { ru: 'Новая Зеландия (Бастион Юга)', en: 'New Zealand Southern Bastion' },
    capital: { ru: 'Веллингтон', en: 'Wellington' },
    biome: 'night',
    defenderNation: 'us',
    difficulty: 9,
    isBoss: true,
    airThreat: 'heavy',
    reward: 880,
    income: 90,
    layoutId: 50,
    neighbors: ['australia', 'japan', 'usa_west']
  }
];

export const REGION_BY_ID = Object.fromEntries(WORLD_REGIONS.map((r) => [r.id, r]));

// Compute which regions can currently be attacked (adjacent to any captured territory, OR homeland if starting fresh)
export function getAttackableRegionIds(capturedList, nationId) {
  const captured = new Set(capturedList || []);
  const nat = getNation(nationId);
  if (captured.size === 0) {
    // Homeland starts controlled, so its neighbors are immediately attackable
    captured.add(nat.homeRegionId);
  }
  const attackable = new Set();
  for (const id of captured) {
    const reg = REGION_BY_ID[id];
    if (!reg) continue;
    for (const nb of reg.neighbors) {
      if (!captured.has(nb)) attackable.add(nb);
    }
  }
  // If all regions conquered, allow re-assaulting any region for counter-offensive / prestige
  if (attackable.size === 0) {
    for (const r of WORLD_REGIONS) attackable.add(r.id);
  }
  return attackable;
}

// Build complete multi-echelon mission runtime spec for a World Map region (scales with Escalation Cycle)
export function buildRegionMission(regionId, escalationCycle = 1) {
  const reg = REGION_BY_ID[regionId] || WORLD_REGIONS[0];
  const cycleBonus = Math.max(0, escalationCycle - 1);
  const diff = reg.difficulty + cycleBonus * 3;

  // Structured 3-Echelon Operation: Recon Vanguard -> Armored Push -> Decisive Assault
  const ech1Count = 6 + Math.min(4, Math.floor(diff / 2));
  const ech2Count = 8 + Math.min(5, Math.floor(diff * 0.6));
  const ech3Count = 8 + Math.min(6, Math.floor(diff * 0.7));

  const pickUnit = (phase, idx) => {
    const r = (idx * 41 + phase * 29 + reg.num * 17 + cycleBonus * 19) % 100;
    if (phase === 1) {
      if (diff <= 2) return r < 58 ? 'scout' : r < 86 ? 'bmp' : 'fast';
      if (diff <= 5) return r < 34 ? 'scout' : r < 68 ? 'bmp' : r < 88 ? 'fast' : 'assault';
      return r < 24 ? 'bmp' : r < 52 ? 'fast' : r < 82 ? 'assault' : 'heavy';
    }
    if (phase === 2) {
      if (diff <= 2) return r < 38 ? 'scout' : r < 72 ? 'bmp' : 'assault';
      if (diff <= 4) return r < 22 ? 'bmp' : r < 46 ? 'fast' : r < 82 ? 'assault' : 'heavy';
      return r < 20 ? 'bmp' : r < 48 ? 'assault' : r < 80 ? 'heavy' : 'rocket';
    }
    // Phase 3: Decisive Breakthrough
    if (diff <= 2) return r < 24 ? 'bmp' : r < 74 ? 'assault' : 'heavy';
    if (diff <= 4) return r < 18 ? 'fast' : r < 56 ? 'assault' : r < 86 ? 'heavy' : 'rocket';
    return r < 18 ? 'assault' : r < 62 ? 'heavy' : 'rocket';
  };

  const ech1 = [];
  const ech2 = [];
  const ech3 = [];
  for (let i = 0; i < ech1Count; i++) ech1.push(pickUnit(1, i));
  for (let i = 0; i < ech2Count; i++) ech2.push(pickUnit(2, i));
  for (let i = 0; i < ech3Count; i++) ech3.push(pickUnit(3, i));

  const hasBoss = reg.isBoss || cycleBonus >= 1 || diff >= 6;
  if (hasBoss) {
    ech3.push('boss');
  }

  const echelons = [ech1, ech2, ech3];
  const waves = [...ech1, ...ech2, ...ech3];

  return {
    id: reg.num,
    regionId: reg.id,
    name: reg.name,
    capital: reg.capital,
    biome: reg.biome,
    defenderNation: reg.defenderNation,
    isBoss: hasBoss,
    difficulty: diff,
    airThreat: cycleBonus >= 1 && reg.airThreat === 'none' ? 'drones' : reg.airThreat,
    maxActiveEnemies: Math.min(6, 3 + Math.floor(diff / 3)),
    spawnInterval: Math.max(2.05, 3.65 - diff * 0.14),
    enemyScale: 1 + (diff - 1) * 0.1,
    baseReward: Math.round(reg.reward * (1 + cycleBonus * 0.42)),
    income: reg.income,
    echelons,
    waves,
    buildGrid: () => buildRegionLayout(reg.layoutId)
  };
}
