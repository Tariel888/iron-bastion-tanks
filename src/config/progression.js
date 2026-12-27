// Military Ranks (15 Tiers), In-Battle Power Draft Cards (Roguelite Build Crafting),
// Hangar Chassis Loadout Modules (4 Slots), Daily Contracts & Login Streak Economy

export const MILITARY_RANKS = [
  { id: 1, xp: 0, code: 'I', ru: 'Рядовой', tr: 'Er', az: 'Əsgər', en: 'Private' },
  { id: 2, xp: 250, code: 'II', ru: 'Ефрейтор', tr: 'Onbaşı', az: 'Baş əsgər', en: 'Corporal' },
  { id: 3, xp: 650, code: 'III', ru: 'Мл. сержант', tr: 'Çavuş', az: 'Kiçik çavuş', en: 'Jr. Sergeant' },
  { id: 4, xp: 1250, code: 'IV', ru: 'Сержант', tr: 'Uzman Çavuş', az: 'Çavuş', en: 'Sergeant' },
  { id: 5, xp: 2100, code: 'V', ru: 'Старшина', tr: 'Astsubay', az: 'Baş çavuş', en: 'Master Sergeant' },
  { id: 6, xp: 3300, code: 'VI', ru: 'Лейтенант', tr: 'Teğmen', az: 'Leytenant', en: 'Lieutenant' },
  { id: 7, xp: 4900, code: 'VII', ru: 'Ст. лейтенант', tr: 'Üsteğmen', az: 'Baş leytenant', en: 'Sr. Lieutenant' },
  { id: 8, xp: 7000, code: 'VIII', ru: 'Капитан', tr: 'Yüzbaşı', az: 'Kapitan', en: 'Captain' },
  { id: 9, xp: 9800, code: 'IX', ru: 'Майор', tr: 'Binbaşı', az: 'Mayor', en: 'Major' },
  { id: 10, xp: 13500, code: 'X', ru: 'Подполковник', tr: 'Yarbay', az: 'Polkovnik-leytenant', en: 'Lt. Colonel' },
  { id: 11, xp: 18200, code: 'XI', ru: 'Полковник', tr: 'Albay', az: 'Polkovnik', en: 'Colonel' },
  { id: 12, xp: 24000, code: 'XII', ru: 'Генерал-майор', tr: 'Tuğgeneral', az: 'General-mayor', en: 'Major General' },
  { id: 13, xp: 31000, code: 'XIII', ru: 'Генерал-лейтенант', tr: 'Tümgeneral', az: 'General-leytenant', en: 'Lt. General' },
  { id: 14, xp: 39500, code: 'XIV', ru: 'Генерал армии', tr: 'Orgeneral', az: 'Ordu generalı', en: 'Army General' },
  { id: 15, xp: 50000, code: 'XV', ru: 'Маршал Победы', tr: 'Mareşal', az: 'Qələbə Marşalı', en: 'Marshal of Victory' }
];

export function getRankInfo(xp = 0) {
  let cur = MILITARY_RANKS[0];
  let next = MILITARY_RANKS[1] || null;
  for (let i = 0; i < MILITARY_RANKS.length; i++) {
    if (xp >= MILITARY_RANKS[i].xp) {
      cur = MILITARY_RANKS[i];
      next = MILITARY_RANKS[i + 1] || null;
    }
  }
  const rankIdx = cur.id - 1;
  const progress = next
    ? Math.max(0, Math.min(1, (xp - cur.xp) / Math.max(1, next.xp - cur.xp)))
    : 1;
  return {
    rank: cur,
    next,
    progress,
    // Permanent combat mastery bonuses earned by ranking up!
    dmgBonus: rankIdx * 0.02,      // up to +28% dmg at Marshal
    goldBonus: rankIdx * 0.03,     // up to +42% war budget
    startCpBonus: rankIdx * 6      // up to +84 extra starting CP
  };
}

// 4 Customizable Chassis Loadout Slots in Hangar (Players mix-and-match modules to craft power builds!)
export const CHASSIS_MODULES = {
  ammo: [
    {
      id: 'ammo_std',
      slot: 'ammo',
      cost: 0,
      code: 'STD',
      name: { ru: 'Штатный БК', tr: 'Standart Mühimmat', az: 'Standart Sursat', en: 'Standard Shells' },
      desc: { ru: 'Сбалансированный боекомплект', tr: 'Dengeli standart mühimmat', az: 'Balanslı standart sursat', en: 'Balanced standard ammunition' },
      mods: {}
    },
    {
      id: 'ammo_he',
      slot: 'ammo',
      cost: 750,
      code: 'HE-F',
      name: { ru: 'Осколочно-фугас ОФС', tr: 'Yüksek Patlayıcı HE', az: 'Qəlpəli-Fugas HE', en: 'HE-Frag Warheads' },
      desc: { ru: '+34px взрывной сплэш и +10% урон', tr: '+34px patlama alanı ve +%10 hasar', az: '+34px partlayış sahəsi və +10% zərər', en: '+34px explosive splash & +10% dmg' },
      mods: { splashBonus: 34, dmgMult: 1.1 }
    },
    {
      id: 'ammo_sabot',
      slot: 'ammo',
      cost: 1650,
      code: 'DU-AP',
      name: { ru: 'Урановый БОПС', tr: 'Uranyum Zırh Delici', az: 'Uran Zirehdələn', en: 'Depleted-U Sabot' },
      desc: { ru: '+22% урон, +20% скорость снаряда, пробитие стали', tr: '+%22 hasar, +%20 mermi hızı, çelik delici', az: '+22% zərər, +20% sürət, polad deşir', en: '+22% dmg, +20% velocity, pierces steel' },
      mods: { dmgMult: 1.22, bulletSpeedMult: 1.2, pierceSteel: true }
    }
  ],
  defense: [
    {
      id: 'def_std',
      slot: 'defense',
      cost: 0,
      code: 'ERA-1',
      name: { ru: 'Базовая ДЗ', tr: 'Standart ERA', az: 'Standart ERA', en: 'Standard ERA' },
      desc: { ru: 'Штатная навесная броня', tr: 'Fabrika reaktif zırh blokları', az: 'Standart reaktiv zireh', en: 'Factory reactive armor blocks' },
      mods: {}
    },
    {
      id: 'def_aps',
      slot: 'defense',
      cost: 850,
      code: 'APS',
      name: { ru: 'КАЗ «Афганит / Trophy»', tr: 'Aktif Koruma (APS)', az: 'Aktiv Qoruma (APS)', en: 'Active Protection APS' },
      desc: { ru: '+75 щит поглощения на старте боя', tr: 'Savaş başında +75 koruma kalkanı', az: 'Döyüş başında +75 qoruma qalxanı', en: '+75 active protection shield HP' },
      mods: { shieldBonus: 75 }
    },
    {
      id: 'def_repair',
      slot: 'defense',
      cost: 1450,
      code: 'AUTO-R',
      name: { ru: 'Авто-ремкомплект', tr: 'Otomatik Onarım', az: 'Avto-Təmir Kiti', en: 'Field Auto-Repair' },
      desc: { ru: 'Авторемонт +8 HP/с вне огня и +14% HP', tr: 'Çatışma dışı +8 HP/sn onarım ve +%14 HP', az: 'Döyüşdən kənarda +8 HP/san və +14% HP', en: 'Auto-repairs +8 HP/s + 14% max HP' },
      mods: { autoRepair: 8, hpMult: 1.14 }
    }
  ],
  engine: [
    {
      id: 'eng_std',
      slot: 'engine',
      cost: 0,
      code: 'V12',
      name: { ru: 'Дизель В-92', tr: 'Standart V12 Dizel', az: 'Standart V12 Dizel', en: 'Standard V12' },
      desc: { ru: 'Надёжная ходовая часть', tr: 'Dayanıklı standart motor', az: 'Etibarlı standart mühərrik', en: 'Reliable standard diesel drive' },
      mods: {}
    },
    {
      id: 'eng_heavy',
      slot: 'engine',
      cost: 700,
      code: 'ARM+',
      name: { ru: 'Тяжёлые экраны', tr: 'Ağır Yan Etek Zırhı', az: 'Ağır Yan Zireh', en: 'Heavy Side Skirts' },
      desc: { ru: '+24% прочности корпуса', tr: '+%24 gövde dayanıklılığı', az: '+24% gövdə möhkəmliyi', en: '+24% hull durability' },
      mods: { hpMult: 1.24 }
    },
    {
      id: 'eng_turbo',
      slot: 'engine',
      cost: 1300,
      code: 'GTD',
      name: { ru: 'Газотурбина Форсаж', tr: 'Gaz Türbin Motor', az: 'Qaz Turbini Forsaj', en: 'Gas Turbine Drive' },
      desc: { ru: '+16% скорость и полная тяга на льду', tr: '+%16 hız ve buzda tam çekiş', az: '+16% sürət və buzda tam tutuş', en: '+16% speed & superior ice traction' },
      mods: { speedMult: 1.16, iceGripBonus: 0.45 }
    }
  ],
  optics: [
    {
      id: 'opt_std',
      slot: 'optics',
      cost: 0,
      code: 'EO',
      name: { ru: 'Штатная оптика', tr: 'Standart Optik', az: 'Standart Optika', en: 'Standard Optics' },
      desc: { ru: 'Стандартный прицельный комплекс', tr: 'Standart atış kontrol optiği', az: 'Standart nişangah sistemi', en: 'Factory fire-control optics' },
      mods: {}
    },
    {
      id: 'opt_cp',
      slot: 'optics',
      cost: 900,
      code: 'SAT+',
      name: { ru: 'Командный терминал CP', tr: 'Taktik CP Terminali', az: 'Taktiki CP Terminalı', en: 'Tactical CP Uplink' },
      desc: { ru: '+35% приток CP и +50 CP на старте', tr: '+%35 CP geliri ve başlangıçta +50 CP', az: '+35% CP gəliri və başlanğıcda +50 CP', en: '+35% CP income & +50 start CP' },
      mods: { cpIncomeMult: 1.35, startCpBonus: 50 }
    },
    {
      id: 'opt_cuas',
      slot: 'optics',
      cost: 1600,
      code: 'C-UAS',
      name: { ru: 'Бортовая РЛС анти-дрон', tr: 'Anti-Dron Radar (C-UAS)', az: 'Anti-Dron Radar (C-UAS)', en: 'Onboard C-UAS Radar' },
      desc: { ru: '+1 ур. Зенитки ПВО на башне и -10% перезарядка', tr: '+1 Kule Uçaksavar seviyesi ve -%10 dolum', az: '+1 Qüllə Zenit səviyyəsi və -10% dolum', en: '+1 Roof AA Level & -10% reload time' },
      mods: { aaBonus: 1, reloadMult: 0.90 }
    }
  ]
};

export const ALL_CHASSIS_MODULES = Object.fromEntries(
  Object.values(CHASSIS_MODULES).flat().map((m) => [m.id, m])
);

// 12 Stackable In-Battle Power-Up Cards (Roguelite 1-of-3 Draft during Breakthrough & Waves!)
export const POWER_CARDS = [
  {
    id: 'twin_barrel',
    rarity: 'epic',
    tag: 'ОГНЕВАЯ МОЩЬ',
    tagEn: 'FIREPOWER',
    name: { ru: 'Спаренное Орудие', en: 'Twin Cannon Mount' },
    desc: { ru: '2 ствола одновременно! (Если уже 2 ствола: +28% урона)', en: 'Fires 2 barrels at once! (If already twin: +28% dmg)' }
  },
  {
    id: 'he_splash',
    rarity: 'rare',
    tag: 'ФУГАС',
    tagEn: 'EXPLOSIVE',
    name: { ru: 'Осколочный Взрыв', en: 'High-Explosive Shells' },
    desc: { ru: 'Снаряды взрываются по площади (+38px сплэш) и крушат укрытия!', en: 'Shells detonate with +38px area splash & blast cover!' }
  },
  {
    id: 'apfsds_core',
    rarity: 'rare',
    tag: 'ПРОБИТИЕ',
    tagEn: 'PENETRATOR',
    name: { ru: 'Вольфрамовый БОПС', en: 'Tungsten APFSDS' },
    desc: { ru: '+32% к урону пушки и пробитие стальных бункеров!', en: '+32% cannon damage & breaches steel bunkers!' }
  },
  {
    id: 'autoloader_oc',
    rarity: 'common',
    tag: 'ТЕМП ОГНЯ',
    tagEn: 'CADENCE',
    name: { ru: 'Форсаж Заряжания', en: 'Overclocked Autoloader' },
    desc: { ru: '-22% ко времени перезарядки орудия!', en: '-22% main gun reload time!' }
  },
  {
    id: 'era_plate',
    rarity: 'common',
    tag: 'БРОНЯ',
    tagEn: 'ARMOR',
    name: { ru: 'Бронеплиты «Реликт»', en: 'Relikt Heavy ERA' },
    desc: { ru: '+75 макс. HP корпуса и мгновенный ремонт +60% HP!', en: '+75 max hull HP & instant +60% repair!' }
  },
  {
    id: 'field_repair',
    rarity: 'common',
    tag: 'РЕМОНТ',
    tagEn: 'REPAIR',
    name: { ru: 'Инженерный Взвод', en: 'Combat Engineers' },
    desc: { ru: 'Авторемонт танка +10 HP/с и ремонт Штаба на +30%!', en: 'Tank auto-repairs +10 HP/s & restores +30% HQ HP!' }
  },
  {
    id: 'cuas_boost',
    rarity: 'rare',
    tag: 'ПВО / РЭБ',
    tagEn: 'ANTI-DRONE',
    name: { ru: 'Зенитный Комплекс +1', en: 'Roof C-UAS +1 Level' },
    desc: { ru: 'Повышает зенитку на башне (+1 ур.) и даёт +70 CP!', en: 'Upgrades Roof Anti-Drone AA (+1 Lv) & grants +70 CP!' }
  },
  {
    id: 'drone_escort',
    rarity: 'epic',
    tag: 'БПЛА',
    tagEn: 'AIR SUPPORT',
    name: { ru: 'Авто-БПЛА Прикрытия', en: 'Auto-UAV Escort' },
    desc: { ru: 'Каждые 20с БЕСПЛАТНО запускает ударный дрон вашей страны!', en: 'Launches a FREE national strike drone every 20s!' }
  },
  {
    id: 'cp_logistics',
    rarity: 'common',
    tag: 'ЛОГИСТИКА',
    tagEn: 'LOGISTICS',
    name: { ru: 'Командный Штаб +CP', en: 'Frontline Logistics' },
    desc: { ru: '+45% к притоку CP в секунду + мгновенно +110 CP!', en: '+45% CP income rate + instant +110 CP drop!' }
  },
  {
    id: 'rail_pierce',
    rarity: 'epic',
    tag: 'КИНЕТИКА',
    tagEn: 'KINETIC',
    name: { ru: 'Гиперзвуковой Пробой', en: 'Hyper-Velocity Pierce' },
    desc: { ru: 'Снаряды прошивают +1 вражеский танк навылет и летят на 25% быстрее!', en: 'Shells pierce +1 extra tank & fly 25% faster!' }
  },
  {
    id: 'turbo_drive',
    rarity: 'common',
    tag: 'МАНЁВР',
    tagEn: 'MOBILITY',
    name: { ru: 'Турбонаддув V12', en: 'V12 Turbocharger' },
    desc: { ru: '+16% к скорости на всех передачах и +50 щит КАЗ!', en: '+16% speed across all gears & +50 APS shield!' }
  },
  {
    id: 'allied_squad',
    rarity: 'rare',
    tag: 'ПОДКРЕПЛЕНИЕ',
    tagEn: 'REINFORCE',
    name: { ru: 'Бронегруппа Эскорта', en: 'Armored Escort Squad' },
    desc: { ru: 'Немедленно вызывает союзный танк рядом с вами + +90 CP!', en: 'Immediately deploys an allied escort tank beside you + 90 CP!' }
  }
];

export function pickRandomPowerCards(count = 3) {
  const pool = [...POWER_CARDS];
  const out = [];
  while (out.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

// Persistent Military Contracts (Engagement & Monetization Retention Loop!)
export const CONTRACT_TEMPLATES = [
  { id: 'c_kills', stat: 'kills', target: 15, gold: 420, xp: 240, ru: 'Уничтожить 15 единиц бронетехники', tr: '15 düşman zırhlı aracını imha et', az: '15 düşmən zirehli texnikasını məhv et', en: 'Destroy 15 hostile armored units' },
  { id: 'c_sectors', stat: 'sectors', target: 2, gold: 560, xp: 340, ru: 'Захватить 2 рубежа / сектора в Прорыве', tr: 'İleri Taarruzda 2 hat / sektör ele geçir', az: 'İrəli Yarmada 2 xətt / sektor tut', en: 'Capture 2 Breakthrough sectors or lines' },
  { id: 'c_repair', stat: 'repairs', target: 2, gold: 380, xp: 220, ru: 'Провести 2 полевых ремонта Штаба [H]', tr: '2 kez Karargah Onarımı [H] yap', az: '2 dəfə Qərargah Təmiri [H] et', en: 'Perform 2 HQ Field Repairs [H]' },
  { id: 'c_air', stat: 'airKills', target: 4, gold: 480, xp: 280, ru: 'Сбить 4 вражеских БПЛА или ракеты', tr: '4 düşman İHA veya füzesini vur', az: '4 düşmən PUA və ya raketini vur', en: 'Intercept 4 enemy UAVs or missiles' },
  { id: 'c_barrels', stat: 'barrels', target: 5, gold: 360, xp: 200, ru: 'Подорвать 5 топливных цистерн врага', tr: '5 düşman yakıt tankını patlat', az: '5 düşmən yanacaq çənini partlat', en: 'Detonate 5 hostile fuel cisterns' },
  { id: 'c_wins', stat: 'wins', target: 2, gold: 650, xp: 380, ru: 'Выиграть 2 боевые операции', tr: '2 savaş operasyonu kazan', az: '2 döyüş əməliyyatı qazan', en: 'Win 2 combat operations' }
];

// 7-Day Escalating War Supply Streak
export const DAILY_STREAK_REWARDS = [
  { day: 1, gold: 350, xp: 120 },
  { day: 2, gold: 550, xp: 180 },
  { day: 3, gold: 800, xp: 260 },
  { day: 4, gold: 1100, xp: 340 },
  { day: 5, gold: 1450, xp: 450 },
  { day: 6, gold: 1850, xp: 580 },
  { day: 7, gold: 2600, xp: 900 }
];

// 12 Permanent Offline Combat Medals / Achievements (Big one-time War Budget & XP payouts!)
export const MILITARY_MEDALS = [
  {
    id: 'm_first_blood',
    code: 'I',
    stat: 'lifetimeKills',
    target: 5,
    gold: 250,
    xp: 120,
    ru: 'Крещение Огнём',
    tr: 'Ateşle Vaftiz',
    az: 'Odla İmtahan',
    en: 'Baptism of Fire',
    descRu: 'Уничтожить 5 вражеских машин',
    descTr: '5 düşman aracını imha et',
    descAz: '5 düşmən texnikasını məhv et',
    descEn: 'Destroy 5 hostile vehicles'
  },
  {
    id: 'm_tank_hunter',
    code: 'II',
    stat: 'lifetimeKills',
    target: 50,
    gold: 700,
    xp: 380,
    ru: 'Истребитель Танков',
    tr: 'Tank Avcısı',
    az: 'Tank Ovçusu',
    en: 'Armor Hunter',
    descRu: 'Уничтожить 50 единиц бронетехники',
    descTr: '50 düşman zırhlı aracını imha et',
    descAz: '50 zirehli texnikanı məhv et',
    descEn: 'Destroy 50 armored vehicles'
  },
  {
    id: 'm_armored_legend',
    code: 'III',
    stat: 'lifetimeKills',
    target: 200,
    gold: 1650,
    xp: 900,
    ru: 'Стальная Легенда',
    tr: 'Çelik Efsane',
    az: 'Polad Əfsanə',
    en: 'Steel Legend',
    descRu: 'Уничтожить 200 вражеских танков',
    descTr: '200 düşman tankını imha et',
    descAz: '200 düşmən tankını məhv et',
    descEn: 'Destroy 200 enemy tanks'
  },
  {
    id: 'm_ace_combo',
    code: '5X',
    stat: 'bestCombo',
    target: 5,
    gold: 800,
    xp: 450,
    ru: 'Огневой Шквал 5X',
    tr: '5X Ateş Fırtınası',
    az: '5X Atəş Fırtınası',
    en: '5X Kill-Streak Ace',
    descRu: 'Набрать комбо-серию x5 в бою',
    descTr: 'Savaşta x5 kombo serisine ulaş',
    descAz: 'Döyüşdə x5 kombo seriyasına çat',
    descEn: 'Reach a x5 combat kill-streak'
  },
  {
    id: 'm_drone_slayer',
    code: 'AA',
    stat: 'lifetimeAirKills',
    target: 12,
    gold: 680,
    xp: 360,
    ru: 'Чистое Небо',
    tr: 'Temiz Gökyüzü',
    az: 'Təmiz Səma',
    en: 'Clear Skies',
    descRu: 'Сбить 12 вражеских БПЛА или ракет',
    descTr: '12 düşman İHA veya füzesini vur',
    descAz: '12 düşmən PUA və ya raketini vur',
    descEn: 'Intercept 12 enemy UAVs or missiles'
  },
  {
    id: 'm_pyro',
    code: 'FUEL',
    stat: 'lifetimeBarrels',
    target: 12,
    gold: 560,
    xp: 300,
    ru: 'Диверсант-Подрывник',
    tr: 'Yakıt Sabotajcısı',
    az: 'Təxribatçı-Partladıcı',
    en: 'Fuel Saboteur',
    descRu: 'Подорвать 12 топливных цистерн / мин',
    descTr: '12 yakıt tankı veya mayın patlat',
    descAz: '12 yanacaq çəni və ya mina partlat',
    descEn: 'Detonate 12 fuel cisterns or mines'
  },
  {
    id: 'm_engineer',
    code: 'HQ',
    stat: 'lifetimeRepairs',
    target: 5,
    gold: 620,
    xp: 320,
    ru: 'Железный Щит Штаба',
    tr: 'Karargah Mühendisi',
    az: 'Qərargah Mühəndisi',
    en: 'Iron HQ Engineer',
    descRu: 'Провести 5 полевых ремонтов Штаба [H]',
    descTr: '5 kez Karargah onarımı [H] yap',
    descAz: '5 dəfə Qərargah təmiri [H] et',
    descEn: 'Perform 5 HQ field repairs [H]'
  },
  {
    id: 'm_conqueror',
    code: 'N+',
    stat: 'bestBreakthroughSector',
    target: 4,
    gold: 1100,
    xp: 600,
    ru: 'Северный Штурм',
    tr: 'Kuzey Fatihi',
    az: 'Şimal Fatehi',
    en: 'Northern Conqueror',
    descRu: 'Дойти до Сектора 4 в Прорыве Вперёд',
    descTr: 'İleri Taarruzda Sektör 4’e ulaş',
    descAz: 'İrəli Yarmada Sektor 4-ə çat',
    descEn: 'Reach Sector 4 in Forward Breakthrough'
  },
  {
    id: 'm_marshal_win',
    code: 'HC',
    stat: 'marshalWins',
    target: 1,
    gold: 1500,
    xp: 850,
    ru: 'Герой Хардкора',
    tr: 'Mareşal Kahramanı',
    az: 'Marşal Qəhrəmanı',
    en: 'Marshal Hardcore Victor',
    descRu: 'Победить на сложности «МАРШАЛ»',
    descTr: 'MAREŞAL zorluğunda savaş kazan',
    descAz: 'MARŞAL çətinliyində qələbə qazan',
    descEn: 'Win an operation on MARSHAL difficulty'
  },
  {
    id: 'm_world_10',
    code: '10★',
    stat: 'capturedCount',
    target: 10,
    gold: 950,
    xp: 520,
    ru: 'Региональная Держава',
    tr: 'Bölgesel Süper Güç',
    az: 'Regional Supergüc',
    en: 'Regional Superpower',
    descRu: 'Захватить 10 стран на Карте Мира',
    descTr: 'Dünya Haritasında 10 ülke fethet',
    descAz: 'Dünya Xəritəsində 10 ölkə tut',
    descEn: 'Capture 10 countries on World Map'
  },
  {
    id: 'm_world_25',
    code: '25★',
    stat: 'capturedCount',
    target: 25,
    gold: 1950,
    xp: 1100,
    ru: 'Глобальный Гегемон',
    tr: 'Küresel Hegemon',
    az: 'Qlobal Hegemon',
    en: 'Global Hegemon',
    descRu: 'Захватить 25 стран на Карте Мира',
    descTr: 'Dünya Haritasında 25 ülke fethet',
    descAz: 'Dünya Xəritəsində 25 ölkə tut',
    descEn: 'Capture 25 countries on World Map'
  },
  {
    id: 'm_arsenal',
    code: 'ARM',
    stat: 'unlockedTanksCount',
    target: 10,
    gold: 1250,
    xp: 650,
    ru: 'Коллекционер Арсенала',
    tr: 'Cephanelik Komutanı',
    az: 'Arsenal Komandiri',
    en: 'Arsenal Commander',
    descRu: 'Открыть 10 боевых машин в Ангаре',
    descTr: 'Hangarda 10 zırhlı araç aç',
    descAz: 'Anqarda 10 döyüş texnikası aç',
    descEn: 'Unlock 10 armored vehicles in Hangar'
  }
];
