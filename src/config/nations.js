// 6 Playable World Powers — Each with Authentic Unique Armor, SAM Air Defense, Strike UAVs, Tactical Missiles & Turrets

export const NATIONS = {
  ru: {
    id: 'ru',
    code: 'RU',
    name: { ru: 'Россия', tr: 'Rusya', az: 'Rusiya', en: 'Russia' },
    shortName: { ru: 'РФ', tr: 'RUS', az: 'RUS', en: 'RUS' },
    homeRegionId: 'russia_west',
    accentColor: '#d99a2a',
    mapColor: '#3b82f6',
    flagStripes: ['#f1f5f9', '#1d4ed8', '#dc2626'],
    flagType: 'h3',
    doctrine: {
      name: { ru: 'Стальной Прорыв', tr: 'Çelik Taarruz', az: 'Polad Yarma', en: 'Iron Breakthrough' },
      desc: {
        ru: '+12% броня всей бронетехники • Усиленные термобарические ракеты',
        tr: 'Tüm araçlarda +%12 zırh • Güçlü termobarik füze hasarı',
        az: 'Bütün texnikada +12% zireh • Güclü termobarik raket zərbəsi',
        en: '+12% armor across all vehicles • Heavy thermobaric missile yield'
      },
      bonuses: {
        armorMult: 1.12,
        damageMult: 1.04,
        speedMult: 1.0,
        reloadMult: 1.0,
        uavDamageMult: 1.05,
        uavCostMult: 1.0,
        cpCostMult: 1.0,
        hqMult: 1.08,
        samRangeMult: 1.08,
        missileDamageMult: 1.15
      }
    },
    sam: {
      id: 'ru_s300',
      name: { ru: 'ЗРК С-300В4', en: 'S-300V4 SAM' },
      shortTag: 'С-300',
      desc: {
        ru: '4 вертикальных контейнера, дальнобойный перехват БПЛА и крылатых ракет + удар по наземным целям.',
        en: '4 vertical cold-launch tubes, long-range interception of UAVs & cruise missiles + surface strike.'
      },
      style: 'tel_vertical',
      radarColor: '#4ade80',
      hullColor: '#334230',
      cost: 120,
      maxActive: 4,
      range: 295,
      cooldown: 1.0,
      missileSpeed: 465,
      hp: 230,
      groundDamage: 46
    },
    uav: {
      id: 'ru_lancet',
      name: { ru: 'БПЛА «Ланцет-3»', en: 'Lancet-3 Loitering' },
      shortTag: 'ЛАНЦЕТ',
      desc: {
        ru: 'Звено из 3 барражирующих боеприпасов Х-крыла. Точное пикирование на тяжёлую броню и РСЗО.',
        en: 'Flight of 3 X-wing loitering munitions. Precision dive strikes against heavy armor & MLRS.'
      },
      archetype: 'lancet',
      cost: 90,
      count: 3,
      speed: 245,
      damage: 112,
      splash: 48,
      loiterShots: 0
    },
    missile: {
      id: 'ru_iskander',
      name: { ru: 'ОТРК «Искандер-М»', en: 'Iskander-M Ballistic' },
      shortTag: 'ИСКАНДЕР',
      desc: {
        ru: 'Квазибаллистическая ракета с тяжёлой термобарической БЧ. Стирает бронеколонны и бетонные укрепления.',
        en: 'Quasi-ballistic missile with heavy thermobaric warhead. Obliterates armor columns & fortifications.'
      },
      profile: 'thermobaric',
      cost: 215,
      delay: 1.4,
      radius: 124,
      damage: 420,
      subStrikes: 1
    },
    turret: {
      id: 'ru_pantsir',
      name: { ru: 'ДОТ «Панцирь / Бережок»', en: 'Berezhok 30mm Pillbox' },
      shortTag: '30ММ ДОТ',
      desc: {
        ru: 'Укреплённый ДОТ со спаренной 30мм пушкой 2А42. Высокая живучесть и плотный огонь.',
        en: 'Reinforced pillbox with twin 30mm 2A42 autocannons. High armor and sustained fire.'
      },
      cost: 100,
      maxActive: 4,
      range: 235,
      cooldown: 0.27,
      damage: 22,
      splash: 0,
      hp: 205,
      barrels: 2,
      weaponType: 'auto'
    },
    reinforcement: {
      name: { ru: 'Танк поддержки Т-90', en: 'T-90 Support Unit' },
      shortTag: 'ПОДКР. Т-90',
      cost: 145,
      maxActive: 3,
      vehicleId: 'ru_t72b3'
    },
    vehicles: [
      {
        id: 'ru_t72b3',
        nationId: 'ru',
        name: { ru: 'Т-72Б3М', en: 'T-72B3M' },
        role: { ru: 'Основной ОБТ', en: 'Main Battle Tank' },
        desc: {
          ru: 'Надёжный модернизированный ОБТ с ДЗ «Реликт» и 125мм гладкоствольной пушкой 2А46М-5.',
          en: 'Battle-hardened MBT with Relikt ERA armor and punchy 125mm smoothbore cannon.'
        },
        cost: 0,
        hp: 132,
        speed: 78,
        damage: 35,
        reload: 0.43,
        bulletSpeed: 415,
        barrels: 1,
        weaponType: 'standard',
        vehicleType: 'tank',
        hullStyle: 'ru_mbt',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13,
        colors: { hull: '#3b4a34', hullDark: '#212b1d', turret: '#4a5c41', accent: '#d99a2a', barrel: '#283324' },
        statBars: { armor: 68, power: 64, speed: 68, reload: 70 }
      },
      {
        id: 'ru_bmpt',
        nationId: 'ru',
        name: { ru: 'БМПТ «Терминатор»', en: 'BMPT Terminator' },
        role: { ru: 'Штурмовая БМПТ', en: 'Tank Support IFV' },
        desc: {
          ru: 'Скоростная машина огневой поддержки со спаренными 30мм пушками 2А42. Подавляет технику и лёгкие укрытия.',
          en: 'High-speed urban combat vehicle armed with twin rapid-fire 30mm autocannons.'
        },
        cost: 1100,
        hp: 112,
        speed: 98,
        damage: 20,
        reload: 0.21,
        bulletSpeed: 470,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'ifv',
        hullStyle: 'ifv',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 12.2,
        colors: { hull: '#384639', hullDark: '#1d271e', turret: '#475948', accent: '#f59e0b', barrel: '#232e24' },
        statBars: { armor: 56, power: 68, speed: 94, reload: 96 }
      },
      {
        id: 'ru_t90m',
        nationId: 'ru',
        name: { ru: 'Т-90М «Прорыв»', en: 'T-90M Proryv' },
        role: { ru: 'Тяжёлый ОБТ', en: 'Heavy Breakthrough MBT' },
        desc: {
          ru: 'Усиленная башня, бронебойные БОПС, разрушающие стальные укрепления, и тяжёлый корпус.',
          en: 'Up-armored turret with steel-breaching APFSDS rounds and reinforced composite hull.'
        },
        cost: 2400,
        hp: 215,
        speed: 70,
        damage: 54,
        reload: 0.48,
        bulletSpeed: 465,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'ru_mbt',
        splashRadius: 18,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.8,
        colors: { hull: '#313f2d', hullDark: '#1a2318', turret: '#3f503a', accent: '#ea580c', barrel: '#222b20' },
        statBars: { armor: 92, power: 86, speed: 60, reload: 66 }
      },
      {
        id: 'ru_pantsir_s1',
        nationId: 'ru',
        name: { ru: 'ЗРПК «Панцирь-С1М»', en: 'Pantsir-S1M SPAAG' },
        role: { ru: 'Зенитная ЗРПК (ПВО)', en: 'Anti-Drone SPAAG' },
        desc: {
          ru: 'Боевая машина ПВО со встроенным радаром (Зенитка Ур.3) и спаренными 30мм пушками 2А38М — сама сбивает дроны и крылатые ракеты в движении!',
          en: 'Mobile anti-drone SPAAG with built-in radar (AA Lv.3) and twin 30mm 2A38M autocannons — intercepts UAVs & cruise missiles on the move!'
        },
        cost: 2950,
        hp: 168,
        speed: 92,
        damage: 22,
        reload: 0.17,
        bulletSpeed: 545,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'spaag',
        hullStyle: 'spaag',
        builtInAaLevel: 3,
        splashRadius: 10,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.4,
        colors: { hull: '#354534', hullDark: '#1b261b', turret: '#465a44', accent: '#4ade80', barrel: '#202b1f' },
        statBars: { armor: 76, power: 80, speed: 84, reload: 98 }
      },
      {
        id: 'ru_tos1a',
        nationId: 'ru',
        name: { ru: 'ТОС-1А «Солнцепёк»', en: 'TOS-1A Solntsepyok' },
        role: { ru: 'Термобарическая РСЗО', en: 'Thermobaric MLRS' },
        desc: {
          ru: 'Тяжёлая огнемётная система на танковом шасси. Выпускает залпы термобарических ракет по площади!',
          en: 'Heavy tracked thermobaric rocket launcher. Fires devastating 3-rocket area salvos!'
        },
        cost: 3900,
        hp: 175,
        speed: 66,
        damage: 46,
        reload: 0.68,
        bulletSpeed: 365,
        barrels: 1,
        salvoCount: 3,
        weaponType: 'rocket',
        vehicleType: 'mlrs',
        hullStyle: 'mlrs',
        splashRadius: 60,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.8,
        colors: { hull: '#4e4232', hullDark: '#2c241b', turret: '#5c3b28', accent: '#ef4444', barrel: '#2a2119' },
        statBars: { armor: 78, power: 96, speed: 56, reload: 48 }
      },
      {
        id: 'ru_t14',
        nationId: 'ru',
        name: { ru: 'Т-14 «Армата»', en: 'T-14 Armata' },
        role: { ru: 'ОБТ 4-го поколения', en: 'Next-Gen MBT' },
        desc: {
          ru: 'Необитаемая башня, КАЗ «Афганит» и гиперскоростной бронебойный стержень, прошивающий 2 танка и сталь!',
          en: 'Unmanned turret, Afghanit APS, and hyper-velocity kinetic penetrator piercing steel and 2 tanks!'
        },
        cost: 6200,
        hp: 225,
        speed: 80,
        damage: 86,
        reload: 0.66,
        bulletSpeed: 760,
        barrels: 1,
        weaponType: 'rail',
        vehicleType: 'tank',
        hullStyle: 'heavy_rail',
        splashRadius: 0,
        pierceSteel: true,
        pierceTanks: 2,
        radius: 14,
        colors: { hull: '#2b332d', hullDark: '#141916', turret: '#39453c', accent: '#38bdf8', barrel: '#1c241e' },
        statBars: { armor: 96, power: 100, speed: 70, reload: 56 }
      },
      {
        id: 'ru_koalitsiya',
        nationId: 'ru',
        name: { ru: '2С35 «Коалиция-СВ» (152мм)', en: '2S35 Koalitsiya-SV 152mm' },
        role: { ru: 'Осадная САУ 152мм', en: 'Heavy 152mm Siege SPG' },
        desc: {
          ru: 'Новейшая 152мм штурмовая гаубица с чудовищной фугасной волной (64px) и пробитием бетона! Стирает укрепрайоны!',
          en: 'Next-gen 152mm assault howitzer unleashing massive 64px bunker-busting high-explosive shells!'
        },
        cost: 8400,
        hp: 255,
        speed: 68,
        damage: 105,
        reload: 0.72,
        bulletSpeed: 540,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'heavy_rail',
        builtInAaLevel: 1,
        splashRadius: 64,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 14.4,
        colors: { hull: '#2d3b2b', hullDark: '#161f15', turret: '#3e523a', accent: '#f59e0b', barrel: '#1b2419' },
        statBars: { armor: 100, power: 100, speed: 60, reload: 54 }
      }
    ]
  },

  us: {
    id: 'us',
    code: 'US',
    name: { ru: 'США', tr: 'ABD', az: 'ABŞ', en: 'USA' },
    shortName: { ru: 'США', tr: 'ABD', az: 'ABŞ', en: 'USA' },
    homeRegionId: 'usa_east',
    accentColor: '#38bdf8',
    mapColor: '#0ea5e9',
    flagStripes: ['#1e3a8a', '#dc2626', '#f8fafc'],
    flagType: 'us',
    doctrine: {
      name: { ru: 'Сетецентрический Удар', tr: 'Hassas Üstünlük', az: 'Dəqiq Zərbə', en: 'Precision Dominance' },
      desc: {
        ru: '+12% скорость снарядов и перезарядка • Кассетные удары HIMARS/ATACMS',
        tr: '+%12 mermi hızı ve hızlı dolum • Çoklu başlık HIMARS/ATACMS vuruşları',
        az: '+12% mərmi sürəti və sürətli dolum • HIMARS/ATACMS kaset zərbələri',
        en: '+12% shell velocity & faster reload • Multi-warhead HIMARS/ATACMS strikes'
      },
      bonuses: {
        armorMult: 1.04,
        damageMult: 1.06,
        speedMult: 1.04,
        reloadMult: 0.92,
        uavDamageMult: 1.08,
        uavCostMult: 1.0,
        cpCostMult: 1.0,
        hqMult: 1.0,
        samRangeMult: 1.06,
        missileDamageMult: 1.0
      }
    },
    sam: {
      id: 'us_patriot',
      name: { ru: 'ЗРК Patriot PAC-3', en: 'MIM-104 Patriot PAC-3' },
      shortTag: 'PATRIOT',
      desc: {
        ru: 'Наклонная пусковая установка с 4 контейнерами и ФАР-радаром. Молниеносный кинетический перехват.',
        en: 'Slanted 4-cell launcher with phased-array radar. Ultra-fast hit-to-kill kinetic interceptors.'
      },
      style: 'patriot_slant',
      radarColor: '#38bdf8',
      hullColor: '#6b604b',
      cost: 125,
      maxActive: 4,
      range: 285,
      cooldown: 0.92,
      missileSpeed: 520,
      hp: 210,
      groundDamage: 38
    },
    uav: {
      id: 'us_reaper',
      name: { ru: 'MQ-9 Reaper + Switchblade', en: 'MQ-9 Reaper + Switchblade' },
      shortTag: 'REAPER',
      desc: {
        ru: 'Ударный БПЛА MQ-9 Reaper барражирует над полем боя, выпуская 4 ракеты Hellfire, + 2 дрона Switchblade.',
        en: 'MQ-9 Reaper loiters overhead firing 4 AGM-114 Hellfire missiles, escorted by 2 Switchblade drones.'
      },
      archetype: 'reaper',
      cost: 105,
      count: 2,
      speed: 225,
      damage: 94,
      splash: 46,
      loiterShots: 4
    },
    missile: {
      id: 'us_himars',
      name: { ru: 'HIMARS / ATACMS', en: 'M142 HIMARS / ATACMS' },
      shortTag: 'HIMARS',
      desc: {
        ru: 'Высокоточный залп из 3 тактических ракет по сектору. Накрывает рассредоточенную технику!',
        en: 'Precision 3-missile tactical salvo saturating an entire combat sector!'
      },
      profile: 'cluster3',
      cost: 210,
      delay: 1.25,
      radius: 92,
      damage: 245,
      subStrikes: 3
    },
    turret: {
      id: 'us_avenger',
      name: { ru: 'Phalanx / Avenger CIWS', en: 'M1097 Avenger / CIWS' },
      shortTag: 'CIWS 20ММ',
      desc: {
        ru: 'Сверхскорострельная пушка M61 Vulcan. Шквальный огонь с минимальной перезарядкой.',
        en: 'High-RPM M61 Vulcan rotary gun emplacement. Relentless suppressive fire.'
      },
      cost: 95,
      maxActive: 4,
      range: 230,
      cooldown: 0.19,
      damage: 16,
      splash: 0,
      hp: 185,
      barrels: 2,
      weaponType: 'auto'
    },
    reinforcement: {
      name: { ru: 'Подкрепление Abrams', en: 'Abrams Reinforce' },
      shortTag: 'ПОДКР. M1A2',
      cost: 145,
      maxActive: 3,
      vehicleId: 'us_m1a2'
    },
    vehicles: [
      {
        id: 'us_m1a2',
        nationId: 'us',
        name: { ru: 'M1A2 Abrams SEP v3', en: 'M1A2 Abrams SEP v3' },
        role: { ru: 'Основной ОБТ', en: 'Main Battle Tank' },
        desc: {
          ru: 'Газотурбинный тяжёлый танк с композитной бронёй Chobham и точной 120мм пушкой M256.',
          en: 'Gas-turbine MBT with depleted-uranium armor package and accurate 120mm M256 cannon.'
        },
        cost: 0,
        hp: 136,
        speed: 80,
        damage: 36,
        reload: 0.42,
        bulletSpeed: 440,
        barrels: 1,
        weaponType: 'standard',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.2,
        colors: { hull: '#73654e', hullDark: '#42392b', turret: '#85755b', accent: '#38bdf8', barrel: '#363026' },
        statBars: { armor: 72, power: 66, speed: 70, reload: 72 }
      },
      {
        id: 'us_bradley',
        nationId: 'us',
        name: { ru: 'M2A4 Bradley', en: 'M2A4 Bradley IFV' },
        role: { ru: 'Боевая БМП', en: 'Cavalry Fighting Vehicle' },
        desc: {
          ru: 'Быстрая БМП с 25мм цепной пушкой Bushmaster. Отлично флангует и перехватывает вражескую технику.',
          en: 'Agile IFV with rapid-fire 25mm Bushmaster chain gun for high-speed flanking.'
        },
        cost: 1100,
        hp: 102,
        speed: 102,
        damage: 19,
        reload: 0.2,
        bulletSpeed: 485,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'ifv',
        hullStyle: 'ifv',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 12,
        colors: { hull: '#6e634e', hullDark: '#3d372b', turret: '#7e725a', accent: '#60a5fa', barrel: '#2e2a22' },
        statBars: { armor: 52, power: 66, speed: 96, reload: 98 }
      },
      {
        id: 'us_stryker',
        nationId: 'us',
        name: { ru: 'M1128 Stryker MGS', en: 'M1128 Stryker MGS' },
        role: { ru: 'Штурмовая 105мм', en: 'Mobile Gun System' },
        desc: {
          ru: 'Колёсный истребитель танков со 105мм бронебойным орудием. Высокая скорость + пробитие стали!',
          en: '8x8 wheeled mobile gun system with 105mm steel-piercing cannon and rapid repositioning.'
        },
        cost: 2300,
        hp: 158,
        speed: 96,
        damage: 52,
        reload: 0.44,
        bulletSpeed: 510,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'wheeled',
        splashRadius: 16,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13,
        colors: { hull: '#50594b', hullDark: '#2c3329', turret: '#5f6959', accent: '#38bdf8', barrel: '#262b24' },
        statBars: { armor: 70, power: 84, speed: 86, reload: 74 }
      },
      {
        id: 'us_mshorad',
        nationId: 'us',
        name: { ru: 'M-SHORAD Stryker AA', en: 'M-SHORAD Stryker AA' },
        role: { ru: 'Зенитная ЗСУ (ПВО)', en: 'Anti-Drone SPAAG' },
        desc: {
          ru: 'Колёсный комплекс ближней ПВО с РЛС (Зенитка Ур.3) и 30мм пушкой XM914. Сбивает вражеские БПЛА и ракеты прямо на марше!',
          en: 'Mobile air-defense Stryker with built-in radar (AA Lv.3) and 30mm XM914 cannon shredding drones & missiles on the move!'
        },
        cost: 2950,
        hp: 158,
        speed: 98,
        damage: 21,
        reload: 0.16,
        bulletSpeed: 555,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'spaag',
        hullStyle: 'spaag',
        builtInAaLevel: 3,
        splashRadius: 10,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.2,
        colors: { hull: '#685f4b', hullDark: '#3b3529', turret: '#7c7159', accent: '#38bdf8', barrel: '#2c2820' },
        statBars: { armor: 72, power: 80, speed: 92, reload: 98 }
      },
      {
        id: 'us_m270',
        nationId: 'us',
        name: { ru: 'M270A2 MLRS', en: 'M270A2 MLRS' },
        role: { ru: 'Гусеничная РСЗО', en: 'Armored Rocket Artillery' },
        desc: {
          ru: 'Бронированная гусеничная пусковая установка с залпом управляемых ракет GMLRS по площади.',
          en: 'Armored rocket launcher unleashing precision-guided GMLRS high-explosive salvos.'
        },
        cost: 3900,
        hp: 170,
        speed: 72,
        damage: 45,
        reload: 0.64,
        bulletSpeed: 385,
        barrels: 1,
        salvoCount: 3,
        weaponType: 'rocket',
        vehicleType: 'mlrs',
        hullStyle: 'mlrs',
        splashRadius: 56,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.6,
        colors: { hull: '#6a5e48', hullDark: '#3b3428', turret: '#7c6e54', accent: '#f59e0b', barrel: '#2b261e' },
        statBars: { armor: 76, power: 94, speed: 62, reload: 54 }
      },
      {
        id: 'us_abramsx',
        nationId: 'us',
        name: { ru: 'AbramsX Next-Gen', en: 'AbramsX Next-Gen' },
        role: { ru: 'Гибридный стелс-ОБТ', en: 'Hybrid Stealth MBT' },
        desc: {
          ru: 'Необитаемая башня, гибридный привод и кинетический электротермический ускоритель. Прошивает всё насквозь!',
          en: 'Hybrid-electric stealth MBT with electrothermal-chemical hyper-velocity cannon piercing armor & steel!'
        },
        cost: 6300,
        hp: 215,
        speed: 84,
        damage: 84,
        reload: 0.62,
        bulletSpeed: 790,
        barrels: 1,
        weaponType: 'rail',
        vehicleType: 'tank',
        hullStyle: 'heavy_rail',
        splashRadius: 0,
        pierceSteel: true,
        pierceTanks: 2,
        radius: 13.8,
        colors: { hull: '#383e42', hullDark: '#1c2023', turret: '#4a5258', accent: '#22d3ee', barrel: '#1f2529' },
        statBars: { armor: 92, power: 100, speed: 76, reload: 62 }
      },
      {
        id: 'us_paladin',
        nationId: 'us',
        name: { ru: 'M109A7 Paladin ERCA (155мм)', en: 'M109A7 Paladin ERCA 155mm' },
        role: { ru: 'Осадная САУ 155мм', en: '155mm Assault Howitzer' },
        desc: {
          ru: 'Удлинённое 155мм орудие ERCA с управляемыми фугасами Excalibur — огромный взрыв 62px + встроенная зенитка!',
          en: 'Extended-range 155mm assault howitzer firing devastating 62px guided Excalibur shells + roof AA!'
        },
        cost: 8400,
        hp: 245,
        speed: 72,
        damage: 102,
        reload: 0.70,
        bulletSpeed: 560,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        builtInAaLevel: 1,
        splashRadius: 62,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 14.2,
        colors: { hull: '#685b45', hullDark: '#383024', turret: '#7c6d54', accent: '#38bdf8', barrel: '#2b251c' },
        statBars: { armor: 96, power: 100, speed: 64, reload: 58 }
      }
    ]
  },

  cn: {
    id: 'cn',
    code: 'CN',
    name: { ru: 'Китай', tr: 'Çin', az: 'Çin', en: 'China' },
    shortName: { ru: 'КНР', tr: 'ÇİN', az: 'ÇİN', en: 'CHN' },
    homeRegionId: 'china_north',
    accentColor: '#f59e0b',
    mapColor: '#ef4444',
    flagStripes: ['#dc2626', '#facc15'],
    flagType: 'cn',
    doctrine: {
      name: { ru: 'Индустриальный Шквал', tr: 'Kitle Saldırı Doktrini', az: 'Kütləvi Zərbə', en: 'Mass Strike Doctrine' },
      desc: {
        ru: '-14% стоимость CP всех приказов • Гиперзвуковые ракеты DF-17 и рой из 4 БПЛА',
        tr: 'Tüm emirlerde -%14 CP maliyeti • Hipersonik DF-17 ve 4’lü İHA sürüsü',
        az: 'Bütün əmrlərdə -14% CP dəyəri • Hipersəs DF-17 və 4-lü PUA sürüsü',
        en: '-14% CP cost on all tactical commands • Hypersonic DF-17 strikes & 4-UAV swarms'
      },
      bonuses: {
        armorMult: 1.03,
        damageMult: 1.04,
        speedMult: 1.04,
        reloadMult: 0.96,
        uavDamageMult: 1.0,
        uavCostMult: 0.88,
        cpCostMult: 0.86,
        hqMult: 1.04,
        samRangeMult: 1.04,
        missileDamageMult: 1.08
      }
    },
    sam: {
      id: 'cn_hq9b',
      name: { ru: 'ЗРК HQ-9B (Хунци)', en: 'HQ-9B Air Defense' },
      shortTag: 'HQ-9B',
      desc: {
        ru: '4 вертикальных контейнера на тяжёлом шасси. Увеличенная дальность и быстрый перехват роев дронов.',
        en: '4 vertical-launch canisters on heavy TEL. Wide engagement dome & rapid drone-swarm tracking.'
      },
      style: 'tel_vertical',
      radarColor: '#facc15',
      hullColor: '#3a4a3f',
      cost: 115,
      maxActive: 4,
      range: 290,
      cooldown: 0.96,
      missileSpeed: 475,
      hp: 215,
      groundDamage: 42
    },
    uav: {
      id: 'cn_wingloong',
      name: { ru: 'Wing Loong II + CH-901', en: 'Wing Loong II + CH-901' },
      shortTag: 'CH-901 x4',
      desc: {
        ru: 'Плотный рой из 4 скоростных барражирующих дронов CH-901 — перегружает оборону врага!',
        en: 'Dense swarm of 4 rapid CH-901 loitering strike drones overwhelming hostile formations!'
      },
      archetype: 'swarm',
      cost: 85,
      count: 4,
      speed: 255,
      damage: 88,
      splash: 42,
      loiterShots: 0
    },
    missile: {
      id: 'cn_df17',
      name: { ru: 'БРСД DF-17 / DF-21D', en: 'DF-17 / DF-21D Hypersonic' },
      shortTag: 'DF-17 ГИПЕР',
      desc: {
        ru: 'Гиперзвуковой планирующий блок. Молниеносный подлёт (0.9с) и сокрушительный удар по броне и боссам!',
        en: 'Hypersonic glide vehicle. Lightning 0.9s impact delay with devastating anti-armor shockwave!'
      },
      profile: 'hypersonic',
      cost: 205,
      delay: 0.92,
      radius: 112,
      damage: 440,
      subStrikes: 1
    },
    turret: {
      id: 'cn_ld2000',
      name: { ru: 'LD-2000 (30мм 7-ств.)', en: 'LD-2000 30mm CIWS' },
      shortTag: 'LD-2000',
      desc: {
        ru: 'Семиствольный зенитно-штурмовой комплекс 30мм с высокой плотностью огня.',
        en: '7-barrel 30mm autocannon turret delivering blistering fire rate against ground waves.'
      },
      cost: 90,
      maxActive: 4,
      range: 230,
      cooldown: 0.22,
      damage: 18,
      splash: 0,
      hp: 195,
      barrels: 2,
      weaponType: 'auto'
    },
    reinforcement: {
      name: { ru: 'Подкрепление Type 99', en: 'Type 99 Reinforce' },
      shortTag: 'ПОДКР. ZTZ',
      cost: 135,
      maxActive: 3,
      vehicleId: 'cn_ztz96'
    },
    vehicles: [
      {
        id: 'cn_ztz96',
        nationId: 'cn',
        name: { ru: 'ZTZ-96B', en: 'ZTZ-96B' },
        role: { ru: 'Основной ОБТ', en: 'Main Battle Tank' },
        desc: {
          ru: 'Быстрый и надёжный основной танк с автоматом заряжания и отличной подвижностью.',
          en: 'Nimble modern MBT with autoloaded 125mm gun and high tactical mobility.'
        },
        cost: 0,
        hp: 126,
        speed: 82,
        damage: 34,
        reload: 0.41,
        bulletSpeed: 425,
        barrels: 1,
        weaponType: 'standard',
        vehicleType: 'tank',
        hullStyle: 'cn_mbt',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 12.8,
        colors: { hull: '#3d4c3e', hullDark: '#212b22', turret: '#4d5e4e', accent: '#f59e0b', barrel: '#273128' },
        statBars: { armor: 64, power: 64, speed: 74, reload: 74 }
      },
      {
        id: 'cn_zbd04',
        nationId: 'cn',
        name: { ru: 'ZBD-04A', en: 'ZBD-04A IFV' },
        role: { ru: 'Скоростная БМП', en: 'Assault IFV' },
        desc: {
          ru: 'Амфибийная штурмовая БМП с высокой скоростью и скорострельной 30мм пушкой.',
          en: 'Fast mechanized assault IFV with rapid-cycling 30mm autocannon.'
        },
        cost: 1050,
        hp: 104,
        speed: 104,
        damage: 19,
        reload: 0.2,
        bulletSpeed: 475,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'ifv',
        hullStyle: 'ifv',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 12,
        colors: { hull: '#384b44', hullDark: '#1c2924', turret: '#475e55', accent: '#ef4444', barrel: '#22302b' },
        statBars: { armor: 52, power: 66, speed: 96, reload: 96 }
      },
      {
        id: 'cn_ztz99a',
        nationId: 'cn',
        name: { ru: 'Type 99A (ZTZ-99A)', en: 'Type 99A MBT' },
        role: { ru: 'Флагманский ОБТ', en: 'Flagship Heavy MBT' },
        desc: {
          ru: 'Флагманский китайский ОБТ с 1500-сильным дизелем, композитной бронёй и пробитием стали.',
          en: 'China flagship 1500hp MBT combining heavy ERA armor, high speed, and steel-piercing rounds.'
        },
        cost: 2400,
        hp: 205,
        speed: 78,
        damage: 53,
        reload: 0.45,
        bulletSpeed: 470,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'cn_mbt',
        splashRadius: 16,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.6,
        colors: { hull: '#344236', hullDark: '#1a241b', turret: '#445446', accent: '#facc15', barrel: '#232c24' },
        statBars: { armor: 88, power: 86, speed: 68, reload: 70 }
      },
      {
        id: 'cn_type625e',
        nationId: 'cn',
        name: { ru: 'Type 625E (CS/SA5)', en: 'Type 625E Anti-Drone' },
        role: { ru: 'Зенитная ЗРПК (ПВО)', en: 'Anti-Drone SPAAG' },
        desc: {
          ru: 'Новейшая 6-ствольная зенитная система с ФАР-радаром (Зенитка Ур.3). Сбивает рои БПЛА и ракеты прямо в движении!',
          en: 'Modern 6-barrel 25mm SPAAG with phased-array radar (AA Lv.3). Shreds drone swarms & cruise missiles on the move!'
        },
        cost: 2900,
        hp: 160,
        speed: 96,
        damage: 20,
        reload: 0.15,
        bulletSpeed: 545,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'spaag',
        hullStyle: 'spaag',
        builtInAaLevel: 3,
        splashRadius: 10,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.2,
        colors: { hull: '#37483e', hullDark: '#1b2620', turret: '#495d50', accent: '#facc15', barrel: '#222e26' },
        statBars: { armor: 72, power: 78, speed: 90, reload: 100 }
      },
      {
        id: 'cn_phl03',
        nationId: 'cn',
        name: { ru: 'PHL-03 / AR3 РСЗО', en: 'PHL-03 / AR3 MLRS' },
        role: { ru: 'Дальнобойная РСЗО', en: 'Heavy Long-Range MLRS' },
        desc: {
          ru: 'Тяжёлая 300мм ракетная система залпового огня — накрывает врага каскадом мощных взрывов!',
          en: '300mm heavy rocket artillery truck saturating enemy lines with 3-missile high-explosive salvos.'
        },
        cost: 3800,
        hp: 160,
        speed: 72,
        damage: 47,
        reload: 0.62,
        bulletSpeed: 375,
        barrels: 1,
        salvoCount: 3,
        weaponType: 'rocket',
        vehicleType: 'mlrs',
        hullStyle: 'mlrs',
        splashRadius: 58,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.6,
        colors: { hull: '#454a3c', hullDark: '#24271f', turret: '#574337', accent: '#f59e0b', barrel: '#292420' },
        statBars: { armor: 72, power: 96, speed: 64, reload: 56 }
      },
      {
        id: 'cn_type100',
        nationId: 'cn',
        name: { ru: 'ZTZ-X «Дракон» EM', en: 'ZTZ-X Rail MBT' },
        role: { ru: 'Рельсовый ОБТ', en: 'Electromagnetic MBT' },
        desc: {
          ru: 'Перспективный танк с электромагнитной пушкой. Пробивает бетон, сталь и 2 вражеские машины одним лучом!',
          en: 'Experimental electromagnetic railgun tank piercing steel bunkers and multiple enemy hulls!'
        },
        cost: 6100,
        hp: 205,
        speed: 82,
        damage: 85,
        reload: 0.64,
        bulletSpeed: 780,
        barrels: 1,
        weaponType: 'rail',
        vehicleType: 'tank',
        hullStyle: 'heavy_rail',
        splashRadius: 0,
        pierceSteel: true,
        pierceTanks: 2,
        radius: 13.8,
        colors: { hull: '#2b3238', hullDark: '#14181c', turret: '#3c454d', accent: '#f59e0b', barrel: '#1b2024' },
        statBars: { armor: 88, power: 100, speed: 74, reload: 60 }
      },
      {
        id: 'cn_plz05',
        nationId: 'cn',
        name: { ru: 'PLZ-05A (155мм САУ)', en: 'PLZ-05A 155mm SPG' },
        role: { ru: 'Осадная САУ 155мм', en: '155mm Siege Howitzer' },
        desc: {
          ru: 'Тяжёлая гусеничная 155мм САУ с автоматом заряжания: сокрушительные фугасы 62px крушат целые рубежи обороны!',
          en: 'Autoloaded 155mm heavy assault howitzer demolishing entire bunker lines with 62px splash blasts!'
        },
        cost: 8300,
        hp: 240,
        speed: 72,
        damage: 100,
        reload: 0.68,
        bulletSpeed: 550,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'cn_mbt',
        builtInAaLevel: 1,
        splashRadius: 62,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 14.2,
        colors: { hull: '#324136', hullDark: '#18211a', turret: '#435748', accent: '#facc15', barrel: '#1f2922' },
        statBars: { armor: 94, power: 100, speed: 64, reload: 60 }
      }
    ]
  },

  eu: {
    id: 'eu',
    code: 'EU',
    name: { ru: 'Европа', tr: 'Avrupa', az: 'Avropa', en: 'Europe' },
    shortName: { ru: 'ЕС', tr: 'AB', az: 'Aİ', en: 'EUR' },
    homeRegionId: 'germany',
    accentColor: '#60a5fa',
    mapColor: '#6366f1',
    flagStripes: ['#1d4ed8', '#facc15'],
    flagType: 'eu',
    doctrine: {
      name: { ru: 'Бронебойная Точность', tr: 'Zırh Delici Hassasiyet', az: 'Zirehdələn Dəqiqlik', en: 'Armor-Piercing Precision' },
      desc: {
        ru: '+15% урон орудий • Высокоточная ПВО IRIS-T и крылатые ракеты Storm Shadow',
        tr: '+%15 top hasarı • Yüksek hassasiyetli IRIS-T hava savunma ve Storm Shadow füzeleri',
        az: '+15% top zərəri • Dəqiq IRIS-T HHM və Storm Shadow qanadlı raketləri',
        en: '+15% main gun damage • High-precision IRIS-T air defense & Storm Shadow stealth strikes'
      },
      bonuses: {
        armorMult: 1.05,
        damageMult: 1.15,
        speedMult: 1.02,
        reloadMult: 0.96,
        uavDamageMult: 1.05,
        uavCostMult: 1.0,
        cpCostMult: 1.0,
        hqMult: 1.0,
        samRangeMult: 1.06,
        missileDamageMult: 1.12
      }
    },
    sam: {
      id: 'eu_irist',
      name: { ru: 'ЗРК IRIS-T SLM', en: 'IRIS-T SLM Air Defense' },
      shortTag: 'IRIS-T',
      desc: {
        ru: 'Европейский комплекс ПВО вертикального пуска с ИК-наведением. Мгновенный захват дронов и ракет.',
        en: 'European vertical-launch SAM with imaging-IR seekers. Rapid engagement of drones & cruise missiles.'
      },
      style: 'patriot_slant',
      radarColor: '#60a5fa',
      hullColor: '#3f493e',
      cost: 120,
      maxActive: 4,
      range: 285,
      cooldown: 0.88,
      missileSpeed: 500,
      hp: 210,
      groundDamage: 40
    },
    uav: {
      id: 'eu_hero',
      name: { ru: 'БПЛА HERO-120', en: 'HERO-120 Loitering' },
      shortTag: 'HERO-120',
      desc: {
        ru: 'Высокоточные противотанковые дроны-камикадзе с тандемной БЧ, наносящие критический урон тяжёлой броне.',
        en: 'Precision anti-tank loitering munitions with tandem HEAT warheads devastating heavy armor.'
      },
      archetype: 'lancet',
      cost: 95,
      count: 3,
      speed: 240,
      damage: 118,
      splash: 46,
      loiterShots: 0
    },
    missile: {
      id: 'eu_stormshadow',
      name: { ru: 'Storm Shadow / SCALP', en: 'Storm Shadow / SCALP-EG' },
      shortTag: 'STORM SHDW',
      desc: {
        ru: 'Малозаметная крылатая ракета с тандемной проникающей боеголовкой BROACH. Сокрушает боссов и бункеры!',
        en: 'Stealth cruise missile with BROACH tandem bunker-buster warhead. Demolishes bosses & steel!'
      },
      profile: 'stealth_cruise',
      cost: 215,
      delay: 1.3,
      radius: 118,
      damage: 455,
      subStrikes: 1
    },
    turret: {
      id: 'eu_skyranger',
      name: { ru: 'Skyranger 35 (AHEAD)', en: 'Skyranger 35 AHEAD' },
      shortTag: 'SKYRANGER',
      desc: {
        ru: '35мм револьверная пушка с программируемыми осколочными снарядами (микро-взрыв по площади!).',
        en: '35mm revolver cannon firing programmable AHEAD airburst shells with explosive splash!'
      },
      cost: 105,
      maxActive: 4,
      range: 245,
      cooldown: 0.34,
      damage: 28,
      splash: 26,
      hp: 195,
      barrels: 1,
      weaponType: 'heavy'
    },
    reinforcement: {
      name: { ru: 'Подкрепление Leopard 2', en: 'Leopard 2 Reinforce' },
      shortTag: 'ПОДКР. LEO2',
      cost: 150,
      maxActive: 3,
      vehicleId: 'eu_leo2a7'
    },
    vehicles: [
      {
        id: 'eu_leo2a7',
        nationId: 'eu',
        name: { ru: 'Leopard 2A7V', en: 'Leopard 2A7V' },
        role: { ru: 'Основной ОБТ', en: 'Main Battle Tank' },
        desc: {
          ru: 'Легендарный немецкий ОБТ с длинноствольной пушкой Rheinmetall L/55A1 и выдающейся точностью.',
          en: 'Iconic German MBT with high-velocity Rheinmetall L/55A1 120mm gun and heavy frontal armor.'
        },
        cost: 0,
        hp: 134,
        speed: 79,
        damage: 38,
        reload: 0.44,
        bulletSpeed: 455,
        barrels: 1,
        weaponType: 'standard',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.2,
        colors: { hull: '#424b3f', hullDark: '#232921', turret: '#505b4c', accent: '#60a5fa', barrel: '#282e26' },
        statBars: { armor: 72, power: 72, speed: 68, reload: 68 }
      },
      {
        id: 'eu_puma',
        nationId: 'eu',
        name: { ru: 'KF41 Lynx / Puma', en: 'KF41 Lynx / Puma' },
        role: { ru: 'Тяжёлая БМП', en: 'Heavy Assault IFV' },
        desc: {
          ru: 'Быстрая европейская БМП с 30мм пушкой MK30-2. Высокая скорость и плотная очередь.',
          en: 'Rapid modern European IFV equipped with stabilized 30mm MK30-2 autocannon.'
        },
        cost: 1150,
        hp: 114,
        speed: 100,
        damage: 21,
        reload: 0.22,
        bulletSpeed: 480,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'ifv',
        hullStyle: 'ifv',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 12.2,
        colors: { hull: '#474f43', hullDark: '#252b23', turret: '#566052', accent: '#93c5fd', barrel: '#2a3028' },
        statBars: { armor: 58, power: 70, speed: 94, reload: 94 }
      },
      {
        id: 'eu_leclerc',
        nationId: 'eu',
        name: { ru: 'Leclerc XLR', en: 'Leclerc XLR' },
        role: { ru: 'Штурмовой ОБТ', en: 'Autoloader Strike MBT' },
        desc: {
          ru: 'Французский ОБТ с автоматом заряжания: высокая скорость, быстрая перезарядка и пробитие стали!',
          en: 'French autoloaded MBT blending brisk mobility, rapid firing cadence, and steel-breaching shells.'
        },
        cost: 2450,
        hp: 190,
        speed: 86,
        damage: 54,
        reload: 0.39,
        bulletSpeed: 500,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        splashRadius: 14,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.4,
        colors: { hull: '#485249', hullDark: '#262d27', turret: '#59655b', accent: '#38bdf8', barrel: '#29302a' },
        statBars: { armor: 82, power: 88, speed: 78, reload: 82 }
      },
      {
        id: 'eu_gepard',
        nationId: 'eu',
        name: { ru: 'Flakpanzer Gepard 1A2', en: 'Flakpanzer Gepard 1A2' },
        role: { ru: 'Зенитная ЗСУ (ПВО)', en: 'Anti-Drone SPAAG' },
        desc: {
          ru: 'Легендарная немецкая ЗСУ со спаренными 35мм пушками Oerlikon и радаром (Зенитка Ур.3). Мгновенно уничтожает дроны и ракеты!',
          en: 'Iconic twin-35mm Oerlikon SPAAG with search radar (AA Lv.3). Annihilates enemy drones, missiles & light armor!'
        },
        cost: 3000,
        hp: 170,
        speed: 92,
        damage: 24,
        reload: 0.17,
        bulletSpeed: 565,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'spaag',
        hullStyle: 'spaag',
        builtInAaLevel: 3,
        splashRadius: 12,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.4,
        colors: { hull: '#3f493d', hullDark: '#20261f', turret: '#505c4d', accent: '#60a5fa', barrel: '#252c24' },
        statBars: { armor: 78, power: 84, speed: 84, reload: 98 }
      },
      {
        id: 'eu_mars2',
        nationId: 'eu',
        name: { ru: 'MARS II / PzH 2000', en: 'MARS II / PzH 2000' },
        role: { ru: 'Тяжёлая РСЗО/САУ', en: 'Heavy Rocket Artillery' },
        desc: {
          ru: 'Европейская тяжёлая ракетная система, накрывающая бронетехнику залпом кассетных фугасов.',
          en: 'European armored rocket system unleashing devastating 3-round explosive salvos.'
        },
        cost: 4000,
        hp: 172,
        speed: 68,
        damage: 48,
        reload: 0.66,
        bulletSpeed: 380,
        barrels: 1,
        salvoCount: 3,
        weaponType: 'rocket',
        vehicleType: 'mlrs',
        hullStyle: 'mlrs',
        splashRadius: 58,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.6,
        colors: { hull: '#464d42', hullDark: '#242922', turret: '#565e51', accent: '#f59e0b', barrel: '#272c25' },
        statBars: { armor: 76, power: 96, speed: 60, reload: 52 }
      },
      {
        id: 'eu_kf51',
        nationId: 'eu',
        name: { ru: 'KF51 Panther (130мм)', en: 'KF51 Panther 130mm' },
        role: { ru: 'Танк прорыва 130мм', en: '130mm Future MBT' },
        desc: {
          ru: 'Новейшая 130мм пушка Future Gun System: невероятная кинетическая энергия, прошивающая сталь и 2 танка!',
          en: 'Next-gen 130mm Future Gun System delivering unmatched kinetic penetration through steel and armor!'
        },
        cost: 6400,
        hp: 210,
        speed: 82,
        damage: 90,
        reload: 0.65,
        bulletSpeed: 810,
        barrels: 1,
        weaponType: 'rail',
        vehicleType: 'tank',
        hullStyle: 'heavy_rail',
        splashRadius: 0,
        pierceSteel: true,
        pierceTanks: 2,
        radius: 13.8,
        colors: { hull: '#39403a', hullDark: '#1b201c', turret: '#4a544b', accent: '#60a5fa', barrel: '#202621' },
        statBars: { armor: 90, power: 100, speed: 74, reload: 58 }
      },
      {
        id: 'eu_pzh2000',
        nationId: 'eu',
        name: { ru: 'PzH 2000 / RCH-155', en: 'PzH 2000 / RCH-155' },
        role: { ru: 'Осадная САУ 155мм', en: '155mm Precision SPG' },
        desc: {
          ru: 'Легендарная европейская 155мм гаубица с высочайшей скорострельностью и точностью фугасного огня!',
          en: 'Iconic German 155mm high-rate-of-fire armored howitzer smashing bunkers with 64px precision blasts!'
        },
        cost: 8600,
        hp: 248,
        speed: 74,
        damage: 106,
        reload: 0.67,
        bulletSpeed: 570,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        builtInAaLevel: 1,
        splashRadius: 64,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 14.2,
        colors: { hull: '#3b443b', hullDark: '#1d221d', turret: '#4c584c', accent: '#60a5fa', barrel: '#222822' },
        statBars: { armor: 96, power: 100, speed: 66, reload: 62 }
      }
    ]
  },

  tr: {
    id: 'tr',
    code: 'TR',
    name: { ru: 'Турция', tr: 'Türkiye', az: 'Türkiyə', en: 'Turkey' },
    shortName: { ru: 'ТУР', tr: 'TR', az: 'TR', en: 'TUR' },
    homeRegionId: 'turkey',
    accentColor: '#fb7185',
    mapColor: '#e11d48',
    flagStripes: ['#dc2626', '#f8fafc'],
    flagType: 'tr',
    doctrine: {
      name: { ru: 'Господство БПЛА', tr: 'SİHA Üstünlüğü', az: 'PUA Üstünlüyü', en: 'Drone Supremacy' },
      desc: {
        ru: '+25% урон БПЛА и -20% цена вызова дронов • Ударный Bayraktar TB2 в небе!',
        tr: '+%25 SİHA hasarı ve -%20 SİHA CP maliyeti • Bayraktar TB2 gökyüzünde!',
        az: '+25% PUA zərəri və -20% PUA CP dəyəri • Bayraktar TB2 səmada!',
        en: '+25% UAV strike damage & -20% UAV CP cost • Bayraktar TB2 armed air support!'
      },
      bonuses: {
        armorMult: 1.02,
        damageMult: 1.04,
        speedMult: 1.06,
        reloadMult: 0.97,
        uavDamageMult: 1.25,
        uavCostMult: 0.80,
        cpCostMult: 0.95,
        hqMult: 1.0,
        samRangeMult: 1.04,
        missileDamageMult: 1.05
      }
    },
    sam: {
      id: 'tr_hisar',
      name: { ru: 'ЗРК HISAR-O+ / Siper', en: 'HISAR-O+ / Siper SAM' },
      shortTag: 'HISAR-O+',
      desc: {
        ru: 'Мобильный ЗРК кругового вертикального пуска с быстрой перезарядкой перехватчиков.',
        en: 'Mobile 360-degree vertical-launch SAM with fast interceptor reload.'
      },
      style: 'compact_sam',
      radarColor: '#fb7185',
      hullColor: '#5c5342',
      cost: 115,
      maxActive: 4,
      range: 280,
      cooldown: 0.94,
      missileSpeed: 485,
      hp: 205,
      groundDamage: 40
    },
    uav: {
      id: 'tr_bayraktar',
      name: { ru: 'Bayraktar TB2 + Kargu-2', en: 'Bayraktar TB2 + Kargu-2' },
      shortTag: 'BAYRAKTAR',
      desc: {
        ru: 'Легендарный Bayraktar TB2 кружит над сектором и сбрасывает 4 умные бомбы MAM-L + 2 дрона Kargu-2!',
        en: 'Iconic Bayraktar TB2 orbits overhead dropping 4 MAM-L smart munitions + 2 Kargu-2 loitering drones!'
      },
      archetype: 'bayraktar',
      cost: 90,
      count: 2,
      speed: 235,
      damage: 102,
      splash: 50,
      loiterShots: 4
    },
    missile: {
      id: 'tr_bora',
      name: { ru: 'ОТРК Bora / Tayfun', en: 'Bora / Tayfun Ballistic' },
      shortTag: 'TAYFUN',
      desc: {
        ru: 'Высокоточная баллистическая ракета большой дальности с мощным фугасным поражением.',
        en: 'Precision tactical ballistic missile delivering a heavy high-explosive shockwave.'
      },
      profile: 'thermobaric',
      cost: 205,
      delay: 1.25,
      radius: 118,
      damage: 410,
      subStrikes: 1
    },
    turret: {
      id: 'tr_korkut',
      name: { ru: 'ЗСУ Korkut 35мм', en: 'Korkut 35mm Emplacement' },
      shortTag: 'KORKUT 35',
      desc: {
        ru: 'Спаренная 35мм скорострельная установка со снарядами воздушного подрыва ATOM.',
        en: 'Twin 35mm rapid-fire gun bunker with ATOM fragmentation shells.'
      },
      cost: 95,
      maxActive: 4,
      range: 238,
      cooldown: 0.28,
      damage: 23,
      splash: 18,
      hp: 195,
      barrels: 2,
      weaponType: 'auto'
    },
    reinforcement: {
      name: { ru: 'Подкрепление Altay', en: 'Altay Reinforce' },
      shortTag: 'ПОДКР. ALTAY',
      cost: 140,
      maxActive: 3,
      vehicleId: 'tr_altay'
    },
    vehicles: [
      {
        id: 'tr_altay',
        nationId: 'tr',
        name: { ru: 'Altay T1', en: 'Altay T1' },
        role: { ru: 'Основной ОБТ', en: 'Main Battle Tank' },
        desc: {
          ru: 'Современный турецкий ОБТ со 120мм пушкой L/55, композитной бронёй и высокой динамикой.',
          en: 'Modern Turkish MBT combining 120mm L/55 firepower with agile chassis mobility.'
        },
        cost: 0,
        hp: 130,
        speed: 82,
        damage: 36,
        reload: 0.42,
        bulletSpeed: 440,
        barrels: 1,
        weaponType: 'standard',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13,
        colors: { hull: '#5e5340', hullDark: '#362f23', turret: '#70634d', accent: '#f43f5e', barrel: '#2e281e' },
        statBars: { armor: 68, power: 68, speed: 74, reload: 72 }
      },
      {
        id: 'tr_kaplan',
        nationId: 'tr',
        name: { ru: 'Tulpar / Kaplan MT', en: 'Tulpar / Kaplan IFV' },
        role: { ru: 'Штурмовая БМП', en: 'Fast Assault Vehicle' },
        desc: {
          ru: 'Сверхбыстрая машина поддержки со спаренной 30мм пушкой для стремительных рейдов.',
          en: 'Ultra-mobile assault vehicle with twin 30mm autocannons for lightning flank raids.'
        },
        cost: 1050,
        hp: 104,
        speed: 104,
        damage: 19,
        reload: 0.2,
        bulletSpeed: 480,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'ifv',
        hullStyle: 'ifv',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 12,
        colors: { hull: '#5a503e', hullDark: '#332d22', turret: '#6b5f4a', accent: '#fb7185', barrel: '#2c271d' },
        statBars: { armor: 54, power: 66, speed: 98, reload: 96 }
      },
      {
        id: 'tr_altayt2',
        nationId: 'tr',
        name: { ru: 'Altay T2 AKKOR', en: 'Altay T2 AKKOR' },
        role: { ru: 'Тяжёлый ОБТ с КАЗ', en: 'APS Heavy MBT' },
        desc: {
          ru: 'Усиленная броня, активная защита AKKOR и тяжёлые бронебойные снаряды, крушащие сталь.',
          en: 'Reinforced hull with AKKOR active protection and heavy steel-breaching rounds.'
        },
        cost: 2350,
        hp: 210,
        speed: 76,
        damage: 53,
        reload: 0.45,
        bulletSpeed: 475,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        splashRadius: 16,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.6,
        colors: { hull: '#4f483a', hullDark: '#2b271f', turret: '#615847', accent: '#ef4444', barrel: '#26221b' },
        statBars: { armor: 90, power: 86, speed: 68, reload: 70 }
      },
      {
        id: 'tr_korkut_spaag',
        nationId: 'tr',
        name: { ru: 'Korkut 35mm SPAAG', en: 'Korkut 35mm SPAAG' },
        role: { ru: 'Зенитная ЗСУ (ПВО)', en: 'Anti-Drone SPAAG' },
        desc: {
          ru: 'Мобильная амфибийная ЗСУ со спаренными 35мм пушками ATOM и радаром (Зенитка Ур.3). Сбивает дроны и ракеты на ходу!',
          en: 'Amphibious twin-35mm ATOM air-defense tank with integrated radar (AA Lv.3) intercepting drones & missiles on the move!'
        },
        cost: 2900,
        hp: 164,
        speed: 95,
        damage: 23,
        reload: 0.16,
        bulletSpeed: 550,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'spaag',
        hullStyle: 'spaag',
        builtInAaLevel: 3,
        splashRadius: 12,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.2,
        colors: { hull: '#584e3d', hullDark: '#302a21', turret: '#6b5e49', accent: '#fb7185', barrel: '#29241c' },
        statBars: { armor: 74, power: 82, speed: 88, reload: 98 }
      },
      {
        id: 'tr_kasirga',
        nationId: 'tr',
        name: { ru: 'T-300 Kasırga', en: 'T-300 Kasirga MLRS' },
        role: { ru: 'Тяжёлая 300мм РСЗО', en: '300mm Rocket Artillery' },
        desc: {
          ru: 'Мобильная 300мм ракетная установка, обрушивающая залп зажигательных ракет по позициям врага.',
          en: 'Heavy 300mm rocket launcher unleashing 3-rocket explosive barrages across enemy cover.'
        },
        cost: 3800,
        hp: 162,
        speed: 74,
        damage: 46,
        reload: 0.63,
        bulletSpeed: 375,
        barrels: 1,
        salvoCount: 3,
        weaponType: 'rocket',
        vehicleType: 'mlrs',
        hullStyle: 'mlrs',
        splashRadius: 58,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.6,
        colors: { hull: '#584c3d', hullDark: '#302920', turret: '#684539', accent: '#f97316', barrel: '#29221c' },
        statBars: { armor: 72, power: 94, speed: 66, reload: 56 }
      },
      {
        id: 'tr_altayx',
        nationId: 'tr',
        name: { ru: 'Altay T3 EM', en: 'Altay T3 EM Rail' },
        role: { ru: 'Перспективный ОБТ', en: 'Next-Gen Rail MBT' },
        desc: {
          ru: 'Новейший тяжёлый танк с электромагнитной пушкой — прошивает стальные укрепления и танки навылет!',
          en: 'Cutting-edge railgun MBT slicing straight through steel bunkers and armored columns!'
        },
        cost: 6150,
        hp: 205,
        speed: 84,
        damage: 84,
        reload: 0.63,
        bulletSpeed: 785,
        barrels: 1,
        weaponType: 'rail',
        vehicleType: 'tank',
        hullStyle: 'heavy_rail',
        splashRadius: 0,
        pierceSteel: true,
        pierceTanks: 2,
        radius: 13.8,
        colors: { hull: '#383432', hullDark: '#1c1a19', turret: '#4b4542', accent: '#fb7185', barrel: '#211e1d' },
        statBars: { armor: 88, power: 100, speed: 76, reload: 60 }
      },
      {
        id: 'tr_firtina',
        nationId: 'tr',
        name: { ru: 'T-155 Fırtına II (155мм)', en: 'T-155 Firtina II SPG' },
        role: { ru: 'Осадная САУ 155мм', en: '155mm Storm Howitzer' },
        desc: {
          ru: 'Турецкая 155мм штурмовая гаубица нового поколения с дистанционным модулем ПВО и мощнейшими фугасами!',
          en: 'Next-gen Turkish 155mm heavy assault SPG with roof anti-drone RWS & 62px blast radius!'
        },
        cost: 8300,
        hp: 242,
        speed: 74,
        damage: 102,
        reload: 0.69,
        bulletSpeed: 555,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        builtInAaLevel: 1,
        splashRadius: 62,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 14.2,
        colors: { hull: '#544a3a', hullDark: '#2c271e', turret: '#685b48', accent: '#fb7185', barrel: '#26211a' },
        statBars: { armor: 94, power: 100, speed: 66, reload: 60 }
      }
    ]
  },

  in: {
    id: 'in',
    code: 'IN',
    name: { ru: 'Индия', tr: 'Hindistan', az: 'Hindistan', en: 'India' },
    shortName: { ru: 'ИНД', tr: 'HND', az: 'HND', en: 'IND' },
    homeRegionId: 'india',
    accentColor: '#fb923c',
    mapColor: '#f97316',
    flagStripes: ['#f97316', '#f8fafc', '#16a34a'],
    flagType: 'h3',
    doctrine: {
      name: { ru: 'Сверхзвуковой Щит', tr: 'Süpersonik Kalkan', az: 'Səsdən Sürətli Qalxan', en: 'Supersonic Bastion' },
      desc: {
        ru: '+20% прочность Штаба и укреплений • Сверхзвуковая ракета BrahMos (подлёт 0.85с!)',
        tr: '+%20 Karargah ve siper dayanıklılığı • Süpersonik BrahMos füzesi (0.85sn vuruş!)',
        az: '+20% Qərargah və istehkam möhkəmliyi • BrahMos səsdən sürətli raket (0.85san!)',
        en: '+20% HQ & fortification durability • Supersonic BrahMos missile (0.85s strike!)'
      },
      bonuses: {
        armorMult: 1.06,
        damageMult: 1.05,
        speedMult: 1.0,
        reloadMult: 0.98,
        uavDamageMult: 1.05,
        uavCostMult: 1.0,
        cpCostMult: 0.96,
        hqMult: 1.20,
        samRangeMult: 1.08,
        missileDamageMult: 1.15
      }
    },
    sam: {
      id: 'in_akash',
      name: { ru: 'ЗРК Akash-NG', en: 'Akash-NG Air Defense' },
      shortTag: 'AKASH-NG',
      desc: {
        ru: 'Маневренный ЗРК нового поколения с прямоточными ракетами-перехватчиками повышенной дальности.',
        en: 'Next-gen mobile SAM with dual-pulse ramjet interceptors and wide air-defense dome.'
      },
      style: 'compact_sam',
      radarColor: '#fb923c',
      hullColor: '#4c523c',
      cost: 115,
      maxActive: 4,
      range: 292,
      cooldown: 0.95,
      missileSpeed: 495,
      hp: 225,
      groundDamage: 42
    },
    uav: {
      id: 'in_tapas',
      name: { ru: 'Tapas-BH + Nagastra-1', en: 'Tapas-BH + Nagastra-1' },
      shortTag: 'NAGASTRA',
      desc: {
        ru: 'Ударное звено из 3 барражирующих боеприпасов Nagastra-1 для охоты на бронетехнику.',
        en: 'Flight of 3 Nagastra-1 loitering attack drones hunting hostile armor & artillery.'
      },
      archetype: 'lancet',
      cost: 90,
      count: 3,
      speed: 242,
      damage: 108,
      splash: 46,
      loiterShots: 0
    },
    missile: {
      id: 'in_brahmos',
      name: { ru: 'КР BrahMos (Сверхзвук)', en: 'BrahMos Supersonic' },
      shortTag: 'BRAHMOS',
      desc: {
        ru: 'Сверхзвуковая ударная ракета (3 Маха): молниеносный удар за 0.85с с колоссальной кинетической волной!',
        en: 'Mach-3 supersonic cruise missile: lightning 0.85s strike with immense kinetic blast wave!'
      },
      profile: 'hypersonic',
      cost: 210,
      delay: 0.85,
      radius: 116,
      damage: 445,
      subStrikes: 1
    },
    turret: {
      id: 'in_sudarshan',
      name: { ru: 'ДОТ 30мм «Сударшан»', en: 'Sudarshan 30mm Bunker' },
      shortTag: '30ММ ДОТ',
      desc: {
        ru: 'Тяжелобронированный форпост со спаренной 30мм пушкой и усиленным бетонным колпаком.',
        en: 'Heavily armored concrete bunker with twin 30mm autocannons.'
      },
      cost: 95,
      maxActive: 4,
      range: 235,
      cooldown: 0.26,
      damage: 21,
      splash: 0,
      hp: 230,
      barrels: 2,
      weaponType: 'auto'
    },
    reinforcement: {
      name: { ru: 'Подкрепление Arjun', en: 'Arjun Reinforce' },
      shortTag: 'ПОДКР. ARJUN',
      cost: 145,
      maxActive: 3,
      vehicleId: 'in_arjun'
    },
    vehicles: [
      {
        id: 'in_arjun',
        nationId: 'in',
        name: { ru: 'Arjun Mk-1A', en: 'Arjun Mk-1A' },
        role: { ru: 'Тяжёлый ОБТ', en: 'Heavy Main Battle Tank' },
        desc: {
          ru: 'Тяжёлый индийский танк с бронёй Kanchan и мощной 120мм нарезной пушкой.',
          en: 'Heavy MBT protected by Kanchan composite armor and hard-hitting 120mm gun.'
        },
        cost: 0,
        hp: 142,
        speed: 75,
        damage: 36,
        reload: 0.44,
        bulletSpeed: 420,
        barrels: 1,
        weaponType: 'standard',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.4,
        colors: { hull: '#50563b', hullDark: '#2b2f20', turret: '#616948', accent: '#fb923c', barrel: '#2e3322' },
        statBars: { armor: 76, power: 68, speed: 64, reload: 68 }
      },
      {
        id: 'in_kestrel',
        nationId: 'in',
        name: { ru: 'WhAP 8x8 Kestrel', en: 'WhAP 8x8 Kestrel' },
        role: { ru: 'Колёсная БМП', en: '8x8 Wheeled IFV' },
        desc: {
          ru: 'Быстрая колёсная бронемашина с 30мм башней — идеальна для захвата складов снабжения.',
          en: 'Rapid 8x8 armored carrier with 30mm autocannon turret built for capturing supply depots.'
        },
        cost: 1050,
        hp: 108,
        speed: 102,
        damage: 19,
        reload: 0.21,
        bulletSpeed: 475,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'ifv',
        hullStyle: 'wheeled',
        splashRadius: 0,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 12.2,
        colors: { hull: '#59553e', hullDark: '#302e21', turret: '#6b664b', accent: '#22c55e', barrel: '#2b291e' },
        statBars: { armor: 56, power: 66, speed: 96, reload: 94 }
      },
      {
        id: 'in_zorawar',
        nationId: 'in',
        name: { ru: 'Zorawar LT (105мм)', en: 'Zorawar Light Tank' },
        role: { ru: 'Горный штурмовой танк', en: 'High-Altitude Assault Tank' },
        desc: {
          ru: 'Сверхманёвренный танк со 105мм пушкой и бронебойными снарядами, пробивающими сталь.',
          en: 'Agile modern assault tank with fast-cycling 105mm steel-breaching cannon.'
        },
        cost: 2300,
        hp: 175,
        speed: 92,
        damage: 52,
        reload: 0.42,
        bulletSpeed: 495,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'cn_mbt',
        splashRadius: 16,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.2,
        colors: { hull: '#4e5842', hullDark: '#293022', turret: '#5f6b50', accent: '#f97316', barrel: '#272e21' },
        statBars: { armor: 76, power: 84, speed: 84, reload: 76 }
      },
      {
        id: 'in_tunguska',
        nationId: 'in',
        name: { ru: 'ЗСУ «Тунгуска-М1»', en: 'Tunguska-M1 SPAAG' },
        role: { ru: 'Зенитная ЗРПК (ПВО)', en: 'Anti-Drone SPAAG' },
        desc: {
          ru: 'Мощная гусеничная ЗРПК с обзорной РЛС (Зенитка Ур.3) и спаренными 30мм автоматами 2А38. Прикрывает колонну от дронов и ракет!',
          en: 'Tracked radar-guided SPAAG (AA Lv.3) with twin 30mm 2A38 cannons shielding armor from drones & cruise missiles!'
        },
        cost: 2950,
        hp: 168,
        speed: 92,
        damage: 22,
        reload: 0.17,
        bulletSpeed: 545,
        barrels: 2,
        weaponType: 'auto',
        vehicleType: 'spaag',
        hullStyle: 'spaag',
        builtInAaLevel: 3,
        splashRadius: 10,
        pierceSteel: false,
        pierceTanks: 0,
        radius: 13.4,
        colors: { hull: '#4a5239', hullDark: '#262b1d', turret: '#5b6647', accent: '#fb923c', barrel: '#24291b' },
        statBars: { armor: 76, power: 80, speed: 84, reload: 98 }
      },
      {
        id: 'in_pinaka',
        nationId: 'in',
        name: { ru: 'Pinaka Mk-II РСЗО', en: 'Pinaka Mk-II MLRS' },
        role: { ru: 'Шквальная РСЗО', en: 'Guided Rocket Launcher' },
        desc: {
          ru: 'Индийская тяжёлая система залпового огня — накрывает врага точными тройными залпами!',
          en: 'Guided multi-barrel rocket launcher saturating targets with explosive 3-rocket salvos.'
        },
        cost: 3850,
        hp: 168,
        speed: 72,
        damage: 47,
        reload: 0.64,
        bulletSpeed: 375,
        barrels: 1,
        salvoCount: 3,
        weaponType: 'rocket',
        vehicleType: 'mlrs',
        hullStyle: 'mlrs',
        splashRadius: 58,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 13.6,
        colors: { hull: '#58513c', hullDark: '#302c20', turret: '#6b5039', accent: '#fb923c', barrel: '#2b251c' },
        statBars: { armor: 74, power: 96, speed: 62, reload: 54 }
      },
      {
        id: 'in_arjun2',
        nationId: 'in',
        name: { ru: 'Arjun Mk-2 «Брахма»', en: 'Arjun Mk-2 Brahma' },
        role: { ru: 'Элитный штурмовой ОБТ', en: 'Elite Rail Assault MBT' },
        desc: {
          ru: 'Тяжёлый штурмовой титан с электромагнитным гиперскоростным орудием и максимальной защитой.',
          en: 'Heavily armored flagship MBT with hyper-velocity rail penetrator slicing through steel & armor!'
        },
        cost: 6200,
        hp: 230,
        speed: 76,
        damage: 86,
        reload: 0.66,
        bulletSpeed: 775,
        barrels: 1,
        weaponType: 'rail',
        vehicleType: 'tank',
        hullStyle: 'heavy_rail',
        splashRadius: 0,
        pierceSteel: true,
        pierceTanks: 2,
        radius: 14,
        colors: { hull: '#383d2e', hullDark: '#1b1e16', turret: '#4a523d', accent: '#fb923c', barrel: '#22261c' },
        statBars: { armor: 98, power: 100, speed: 68, reload: 56 }
      },
      {
        id: 'in_vajra',
        nationId: 'in',
        name: { ru: 'K9 Vajra-T (155мм САУ)', en: 'K9 Vajra-T 155mm SPG' },
        role: { ru: 'Осадная САУ 155мм', en: '155mm Thunder SPG' },
        desc: {
          ru: 'Бронированная 155мм гаубица прорыва: крушит вражеские укрепления и колонны фугасами 64px!',
          en: 'Heavy armored 155mm breakthrough howitzer shattering enemy bunkers and columns with 64px blasts!'
        },
        cost: 8400,
        hp: 256,
        speed: 70,
        damage: 104,
        reload: 0.70,
        bulletSpeed: 550,
        barrels: 1,
        weaponType: 'heavy',
        vehicleType: 'tank',
        hullStyle: 'west_mbt',
        builtInAaLevel: 1,
        splashRadius: 64,
        pierceSteel: true,
        pierceTanks: 0,
        radius: 14.4,
        colors: { hull: '#464d36', hullDark: '#22261a', turret: '#596144', accent: '#fb923c', barrel: '#24291b' },
        statBars: { armor: 100, power: 100, speed: 62, reload: 58 }
      }
    ]
  }
};

export const NATION_LIST = Object.values(NATIONS);

// Flat lookup map of all 42 unique national vehicles (6 nations x 7 authentic machines!)
export const ALL_VEHICLES = {};
for (const nation of NATION_LIST) {
  for (const v of nation.vehicles) {
    ALL_VEHICLES[v.id] = v;
  }
}

// Legacy ID fallback mapping so older saves migrate cleanly without errors
const LEGACY_TANK_MAP = {
  vanguard: 'ru_t72b3',
  panther: 'ru_bmpt',
  juggernaut: 'ru_t90m',
  hellfire: 'ru_tos1a',
  railtitan: 'ru_t14'
};

export function getNation(nationId) {
  return NATIONS[nationId] || NATIONS.ru;
}

export function getVehicleDef(vehicleId, fallbackNationId = 'ru') {
  if (vehicleId && ALL_VEHICLES[vehicleId]) return ALL_VEHICLES[vehicleId];
  if (vehicleId && LEGACY_TANK_MAP[vehicleId]) return ALL_VEHICLES[LEGACY_TANK_MAP[vehicleId]];
  const nat = getNation(fallbackNationId);
  return nat.vehicles[0];
}

// Per-nation special weapon tech upgrades (0..5 each)
export const NATION_TECH_TREE = [
  { id: 'sam', maxLevel: 5, baseCost: 420, costScale: 1.78 },
  { id: 'uav', maxLevel: 5, baseCost: 390, costScale: 1.75 },
  { id: 'missile', maxLevel: 5, baseCost: 480, costScale: 1.82 },
  { id: 'turret', maxLevel: 5, baseCost: 360, costScale: 1.72 }
];

export function getNationTechCost(techId, currentLevel) {
  const def = NATION_TECH_TREE.find((u) => u.id === techId);
  if (!def || currentLevel >= def.maxLevel) return null;
  return Math.round((def.baseCost * Math.pow(def.costScale, currentLevel)) / 10) * 10;
}

// Render clean crisp SVG military flag icon (no broken Windows emoji letters!)
export function renderFlagSvg(nationId, width = 28, height = 18) {
  const nat = getNation(nationId);
  const s = nat.flagStripes;
  if (nat.flagType === 'h3') {
    return `<svg class="flag-svg" viewBox="0 0 30 20" width="${width}" height="${height}" aria-hidden="true">
      <rect width="30" height="6.7" y="0" fill="${s[0]}"/>
      <rect width="30" height="6.7" y="6.65" fill="${s[1]}"/>
      <rect width="30" height="6.7" y="13.3" fill="${s[2]}"/>
      <rect width="30" height="20" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
    </svg>`;
  }
  if (nat.flagType === 'us') {
    return `<svg class="flag-svg" viewBox="0 0 30 20" width="${width}" height="${height}" aria-hidden="true">
      <rect width="30" height="20" fill="#f8fafc"/>
      <rect width="30" height="2.8" y="0" fill="#dc2626"/>
      <rect width="30" height="2.8" y="5.7" fill="#dc2626"/>
      <rect width="30" height="2.8" y="11.4" fill="#dc2626"/>
      <rect width="30" height="2.8" y="17.1" fill="#dc2626"/>
      <rect width="13" height="11" fill="#1e3a8a"/>
      <circle cx="4" cy="3.5" r="1" fill="#fff"/><circle cx="9" cy="3.5" r="1" fill="#fff"/>
      <circle cx="6.5" cy="5.8" r="1" fill="#fff"/>
      <circle cx="4" cy="8.2" r="1" fill="#fff"/><circle cx="9" cy="8.2" r="1" fill="#fff"/>
      <rect width="30" height="20" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
    </svg>`;
  }
  if (nat.flagType === 'cn') {
    return `<svg class="flag-svg" viewBox="0 0 30 20" width="${width}" height="${height}" aria-hidden="true">
      <rect width="30" height="20" fill="#dc2626"/>
      <polygon points="6.5,3.2 7.5,6.2 10.6,6.2 8.1,8 9,11 6.5,9.2 4,11 4.9,8 2.4,6.2 5.5,6.2" fill="#facc15"/>
      <circle cx="13" cy="3.5" r="0.9" fill="#facc15"/>
      <circle cx="14.6" cy="5.8" r="0.9" fill="#facc15"/>
      <circle cx="14.6" cy="8.6" r="0.9" fill="#facc15"/>
      <circle cx="13" cy="10.8" r="0.9" fill="#facc15"/>
      <rect width="30" height="20" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
    </svg>`;
  }
  if (nat.flagType === 'eu') {
    return `<svg class="flag-svg" viewBox="0 0 30 20" width="${width}" height="${height}" aria-hidden="true">
      <rect width="30" height="20" fill="#1d4ed8"/>
      <circle cx="15" cy="4.2" r="1" fill="#facc15"/><circle cx="15" cy="15.8" r="1" fill="#facc15"/>
      <circle cx="9.2" cy="10" r="1" fill="#facc15"/><circle cx="20.8" cy="10" r="1" fill="#facc15"/>
      <circle cx="11" cy="5.8" r="1" fill="#facc15"/><circle cx="19" cy="5.8" r="1" fill="#facc15"/>
      <circle cx="11" cy="14.2" r="1" fill="#facc15"/><circle cx="19" cy="14.2" r="1" fill="#facc15"/>
      <rect width="30" height="20" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
    </svg>`;
  }
  // Turkey
  return `<svg class="flag-svg" viewBox="0 0 30 20" width="${width}" height="${height}" aria-hidden="true">
    <rect width="30" height="20" fill="#dc2626"/>
    <circle cx="12.2" cy="10" r="4.8" fill="#f8fafc"/>
    <circle cx="13.8" cy="10" r="3.8" fill="#dc2626"/>
    <polygon points="19.2,7.6 19.9,9.3 21.8,9.3 20.3,10.4 20.8,12.2 19.2,11.1 17.6,12.2 18.2,10.4 16.7,9.3 18.5,9.3" fill="#f8fafc"/>
    <rect width="30" height="20" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
  </svg>`;
}
