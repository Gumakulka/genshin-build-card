/* Hub farmienia: domeny talentów i broni, lista przypięta, checklisty, specialty 48 h,
   kalkulatory ascenzji / alchemii 3→1 oraz planer żywicy. Dzień w grze zmienia się o 4:00
   czasu serwera; w niedzielę domeny są otwarte dla wszystkich serii. Style są w farm.css. */
const FARM_WIKI_URL = 'https://genshin-impact.fandom.com/wiki/Character_Talent_Material';
const FARM_WEAPON_WIKI_URL = 'https://genshin-impact.fandom.com/wiki/Weapon_Ascension_Material';
const FARM_MAP_HOME = 'https://genshin-impact-map.appsample.com/';
const FARM_MAP_SEARCH = FARM_MAP_HOME + 'location?names=';
const FARM_HOYOLAB_MAP = 'https://act.hoyolab.com/ys/app/interactive-map/index.html';
const FARM_RESET_HOUR = 4;
const FARM_RESIN_MAX = 200;
const FARM_RESIN_MS = 8 * 60 * 1000;
const FARM_RESIN_PER_DAY = 180;
const FARM_DOMAIN_RESIN = 20;
const FARM_BOSS_RESIN = 40;
const FARM_WEEKLY_DISCOUNT = 3;
const FARM_SPECIALTY_MS = 48 * 3600000;
const FARM_PARAMETRIC_MS = (6 * 24 + 22) * 3600000;
const FARM_SERVERS = [
  { id: 'eu', pl: 'Europa (UTC+1)', en: 'Europe (UTC+1)', offset: 1 },
  { id: 'na', pl: 'Ameryka (UTC-5)', en: 'America (UTC-5)', offset: -5 },
  { id: 'asia', pl: 'Azja (UTC+8)', en: 'Asia (UTC+8)', offset: 8 },
  { id: 'tw', pl: 'TW, HK, MO (UTC+8)', en: 'TW, HK, MO (UTC+8)', offset: 8 }
];
const FARM_REGIONS = [
  { name: 'Mondstadt', books: ['Freedom', 'Resistance', 'Ballad'], weapons: ['Decarabian', 'Boreal Wolf', 'Dandelion Gladiator'], domainBooks: 'Forsaken Rift', domainWeapons: 'Cecilia Garden' },
  { name: 'Liyue', books: ['Prosperity', 'Diligence', 'Gold'], weapons: ['Guyun', 'Mist Veiled', 'Aerosiderite'], domainBooks: 'Taishan Mansion', domainWeapons: 'Hidden Palace of Lianshan Formula' },
  { name: 'Inazuma', books: ['Transience', 'Elegance', 'Light'], weapons: ['Distant Sea', 'Narukami', 'Mask'], domainBooks: 'Violet Court', domainWeapons: 'Court of Flowing Sand' },
  { name: 'Sumeru', books: ['Admonition', 'Ingenuity', 'Praxis'], weapons: ['Forest Dew', 'Oasis Garden', 'Scorching Might'], domainBooks: 'Steeple of Ignorance', domainWeapons: 'Tower of Abject Pride' },
  { name: 'Fontaine', books: ['Equity', 'Justice', 'Order'], weapons: ['Ancient Chord', 'Pure Sacred Dewdrop', 'Pristine Sea'], domainBooks: 'Pale Forgotten Glory', domainWeapons: 'Echoes of the Deep Tides' },
  { name: 'Natlan', books: ['Contention', 'Kindling', 'Conflict'], weapons: ['Blazing Heart', 'Sacred Lord', 'Night-Wind'], domainBooks: 'Blazing Ruins', domainWeapons: 'Ancient Watchtower' },
  { name: 'Nod-Krai', books: ['Moonlight', 'Elysium', 'Vagrancy'], weapons: ['Artful Device', 'Long Night Flint', 'Far-North Scions'], domainBooks: 'Lightkeepers\' Oath', domainWeapons: 'Lost Mooncourt' },
  { name: 'Snezhnaya', books: ['Charity', 'Fortitude', 'Glory'], weapons: ['Pale Star Army', 'Cellared Nectar', 'Frost Emperor'], domainBooks: 'Relics of the Fallen Grace', domainWeapons: 'Scars of Cursed Obsession' }
];
const FARM_GROUP_DAYS = [[1, 4], [2, 5], [3, 6]];
const FARM_TABS = [
  { id: 'domains', pl: 'Domeny', en: 'Domains', icon: 'book-open' },
  { id: 'routes', pl: 'Route\'y i timery', en: 'Routes & timers', icon: 'map' },
  { id: 'calc', pl: 'Kalkulatory', en: 'Calculators', icon: 'calculator' }
];
const FARM_FILTERS = [
  { id: 'all', pl: 'Wszystko', en: 'All' },
  { id: 'talents', pl: 'Talenty', en: 'Talents' },
  { id: 'weapons', pl: 'Broń', en: 'Weapons' },
  { id: 'pinned', pl: 'Przypięte', en: 'Pinned' }
];
const FARM_ASC_CAPS = [20, 40, 50, 60, 70, 80, 90];
const FARM_CHAR_ASCEND = [
  null,
  { mora: 20000, gems: [1, 0, 0, 0], boss: 0, specialty: 3, common: [3, 0, 0] },
  { mora: 40000, gems: [0, 3, 0, 0], boss: 2, specialty: 10, common: [15, 0, 0] },
  { mora: 60000, gems: [0, 6, 0, 0], boss: 4, specialty: 20, common: [0, 12, 0] },
  { mora: 80000, gems: [0, 0, 3, 0], boss: 8, specialty: 30, common: [0, 18, 0] },
  { mora: 100000, gems: [0, 0, 6, 0], boss: 12, specialty: 45, common: [0, 0, 12] },
  { mora: 120000, gems: [0, 0, 0, 6], boss: 20, specialty: 60, common: [0, 0, 24] }
];
const FARM_WEAPON_ASCEND = {
  5: [
    null,
    { mora: 10000, mats: [5, 0, 0, 0], elite: [5, 0, 0], common: [3, 0, 0] },
    { mora: 20000, mats: [0, 5, 0, 0], elite: [18, 0, 0], common: [12, 0, 0] },
    { mora: 30000, mats: [0, 9, 0, 0], elite: [0, 9, 0], common: [0, 9, 0] },
    { mora: 45000, mats: [0, 0, 5, 0], elite: [0, 18, 0], common: [0, 14, 0] },
    { mora: 55000, mats: [0, 0, 9, 0], elite: [0, 0, 14], common: [0, 0, 9] },
    { mora: 65000, mats: [0, 0, 0, 6], elite: [0, 0, 27], common: [0, 0, 18] }
  ],
  4: [
    null,
    { mora: 5000, mats: [3, 0, 0, 0], elite: [3, 0, 0], common: [2, 0, 0] },
    { mora: 15000, mats: [0, 3, 0, 0], elite: [12, 0, 0], common: [8, 0, 0] },
    { mora: 20000, mats: [0, 6, 0, 0], elite: [0, 6, 0], common: [0, 6, 0] },
    { mora: 30000, mats: [0, 0, 3, 0], elite: [0, 12, 0], common: [0, 9, 0] },
    { mora: 35000, mats: [0, 0, 6, 0], elite: [0, 0, 9], common: [0, 0, 6] },
    { mora: 45000, mats: [0, 0, 0, 4], elite: [0, 0, 18], common: [0, 0, 12] }
  ]
};
/* EXP potrzebne, żeby wejść z danego poziomu na następny (indeks 0 = poziom 1). */
const FARM_CHAR_TO_NEXT = [
  1000, 1325, 1700, 2150, 2625, 3150, 3725, 4350, 5000, 5700,
  6450, 7225, 8050, 8925, 9825, 10750, 11725, 12725, 13775, 14875,
  16800, 18000, 19250, 20550, 21875, 23250, 24650, 26100, 27575, 29100,
  30650, 32250, 33875, 35550, 37250, 38975, 40750, 42575, 44425, 46300,
  50625, 52700, 54775, 56900, 59075, 61275, 63525, 65800, 68125, 70475,
  76500, 79050, 81650, 84275, 86950, 89650, 92400, 95175, 98000, 100875,
  108950, 112050, 115175, 118325, 121525, 124775, 128075, 131400, 134775, 138175,
  148700, 152375, 156075, 159825, 163600, 167425, 171300, 175225, 179175, 183175,
  216225, 243025, 273100, 306800, 344600, 386950, 434425, 487625, 547200
];
const FARM_WEAPON5_TO_NEXT = [
  600, 950, 1350, 1800, 2325, 2925, 3525, 4200, 4950, 5700,
  6525, 7400, 8300, 9225, 10200, 11250, 12300, 13425, 14600, 15750,
  17850, 19175, 20550, 21975, 23450, 24950, 26475, 28050, 29675, 31350,
  33050, 34800, 36575, 38400, 40250, 42150, 44100, 46100, 48125, 50150,
  54875, 57125, 59400, 61725, 64100, 66500, 68925, 71400, 73950, 76500,
  83075, 85850, 88650, 91550, 94425, 97400, 100350, 103400, 106475, 109575,
  118350, 121700, 125100, 128550, 132050, 135575, 139125, 142725, 146375, 150075,
  161525, 165500, 169500, 173550, 177650, 181800, 186000, 190250, 194525, 198875,
  234725, 263825, 296400, 332975, 373950, 419925, 471375, 529050, 593675
];
const FARM_WEAPON4_TO_NEXT = [
  400, 625, 900, 1200, 1550, 1950, 2350, 2800, 3300, 3800,
  4350, 4925, 5525, 6150, 6800, 7500, 8200, 8950, 9725, 10500,
  11900, 12775, 13700, 14650, 15625, 16625, 17650, 18700, 19775, 20900,
  22025, 23200, 24375, 25600, 26825, 28100, 29400, 30725, 32075, 33425,
  36575, 38075, 39600, 41150, 42725, 44325, 45950, 47600, 49300, 51000,
  55375, 57225, 59100, 61025, 62950, 64925, 66900, 68925, 70975, 73050,
  78900, 81125, 83400, 85700, 88025, 90375, 92750, 95150, 97575, 100050,
  107675, 110325, 113000, 115700, 118425, 121200, 124000, 126825, 129675, 132575,
  156475, 175875, 197600, 221975, 249300, 279950, 314250, 352700, 395775
];
const FARM_DROP_TALENT = [2.2, 1.98, 0.22];
const FARM_DROP_WEAPON = [2.2, 2.418, 0.62, 0.062];
const FARM_DROP_GEM = [2.1607, 1.5961, 0.144, 0.0141];
const FARM_DROP_BOSS = 2.5556;
const FARM_DAILY_TASKS = [
  { id: 'artifacts', pl: 'Route artefaktów / investigation (100+ punktów)', en: 'Artifact fodder / investigation route (100+ spots)', tipPl: 'Skrzynie, błyszczące punkty i investigation wzdłuż jednej pętli regionu.', tipEn: 'Chests, shiny spots, and investigation points along one regional loop.' },
  { id: 'ore', pl: 'Route kryształów i rudy', en: 'Crystal and ore route', tipPl: 'Crystal Chunk, Magical Crystal, White Iron i Iron. Węzły wracają po ok. 72 h, więc zmieniaj region.', tipEn: 'Crystal Chunk, Magical Crystal, White Iron, and Iron. Nodes return after about 72 h, so rotate regions.' },
  { id: 'commissions', pl: 'Codzienne zlecenia', en: 'Daily commissions', tipPl: '4 zlecenia + bonus Katheryne. Zrób je przed resetem 4:00.', tipEn: '4 commissions + Katheryne bonus. Finish them before the 4:00 reset.' },
  { id: 'expeditions', pl: 'Ekspedycje', en: 'Expeditions', tipPl: 'Wyślij 5 postaci na 20 h, najlepiej z bonusem regionu.', tipEn: 'Send 5 characters for 20 h, preferably with the region bonus.' },
  { id: 'teapot', pl: 'Waluta Czarodziejskiego Czajnika', en: 'Teapot realm currency', tipPl: 'Odbierz monetę z czajnika i uzupełnij meble / nasiona, jeśli trzeba.', tipEn: 'Collect teapot currency and restock furnishings or seeds if needed.' }
];
const FARM_WEEKLY_BOSSES = [
  { id: 'dvalin', pl: 'Stormterror Dvalin', en: 'Stormterror Dvalin', region: 'Mondstadt' },
  { id: 'andrius', pl: 'Andrius', en: 'Andrius', region: 'Mondstadt' },
  { id: 'chess', pl: 'Gra przed Bramą', en: 'The Game Before the Gate', region: 'Mondstadt' },
  { id: 'childe', pl: 'Childe', en: 'Childe', region: 'Liyue' },
  { id: 'azhdaha', pl: 'Azhdaha', en: 'Azhdaha', region: 'Liyue' },
  { id: 'signora', pl: 'Signora', en: 'La Signora', region: 'Inazuma' },
  { id: 'raiden', pl: 'Raiden Shogun', en: 'Raiden Shogun', region: 'Inazuma' },
  { id: 'scaramouche', pl: 'Scaramouche', en: 'Scaramouche', region: 'Sumeru' },
  { id: 'apep', pl: 'Strażnik Oazy Apep', en: 'Guardian of Apep\'s Oasis', region: 'Sumeru' },
  { id: 'heretic', pl: 'Mistrz Heretyckiej Ścieżki', en: 'Exalted Master of the Heretical Path', region: 'Sumeru' },
  { id: 'narwhal', pl: 'Pożerający Narwal', en: 'All-Devouring Narwhal', region: 'Fontaine' },
  { id: 'knave', pl: 'Arlecchino', en: 'The Knave', region: 'Fontaine' },
  { id: 'gosoythoth', pl: 'Władca Zerodowanego Pierwotnego Ognia', en: 'Lord of Eroded Primal Fire', region: 'Natlan' },
  { id: 'doctor', pl: 'Heretyk Fałszywego Księżyca', en: 'Heretic of the False Moon', region: 'Nod-Krai' },
  { id: 'matrix', pl: 'Macierz Wiecznych Algorytmów', en: 'Matrix of Eternal Algorithms', region: 'Snezhnaya' }
];
const FARM_SPECIALTIES = [
  { id: 'calla', name: 'Calla Lily', region: 'Mondstadt', yield: 54, tipPl: 'Jeziora przy Springvale i Cider Lake.', tipEn: 'Lakes around Springvale and Cider Lake.' },
  { id: 'cecilia', name: 'Cecilia', region: 'Mondstadt', yield: 16, tipPl: 'Starsnatch Cliff — mało sztuk, zbieraj całą skałę.', tipEn: 'Starsnatch Cliff — few nodes, sweep the whole cliff.' },
  { id: 'dandelion', name: 'Dandelion Seed', region: 'Mondstadt', yield: 50, tipPl: 'Łąki Mondstadt, dużo przy Windrise.', tipEn: 'Mondstadt meadows, many around Windrise.' },
  { id: 'philanemo', name: 'Philanemo Mushroom', region: 'Mondstadt', yield: 54, tipPl: 'Pod okapami w mieście, Springvale i Dawn Winery.', tipEn: 'Under eaves in the city, Springvale, and Dawn Winery.' },
  { id: 'lampgrass', name: 'Small Lamp Grass', region: 'Mondstadt', yield: 62, tipPl: 'Whispering Woods — lepiej w nocy, wtedy świecą.', tipEn: 'Whispering Woods — easier at night when they glow.' },
  { id: 'valberry', name: 'Valberry', region: 'Mondstadt', yield: 50, tipPl: 'Stormbearer Mountains i Stormbearer Point.', tipEn: 'Stormbearer Mountains and Stormbearer Point.' },
  { id: 'windwheel', name: 'Windwheel Aster', region: 'Mondstadt', yield: 54, tipPl: 'Windrise, Dawn Winery i Stormterror\'s Lair.', tipEn: 'Windrise, Dawn Winery, and Stormterror\'s Lair.' },
  { id: 'wolfhook', name: 'Wolfhook', region: 'Mondstadt', yield: 24, tipPl: 'Wolvendom — krótka pętla wokół areny Andriusa.', tipEn: 'Wolvendom — short loop around Andrius\' arena.' },
  { id: 'etherwing', name: 'Etherwing Moth', region: 'Mondstadt', yield: 40, tipPl: 'Mondstadt i Temple of Space.', tipEn: 'Mondstadt and the Temple of Space.' },
  { id: 'jueyun', name: 'Jueyun Chili', region: 'Liyue', yield: 80, tipPl: 'Minlin, Qingce Village i Stone Gate.', tipEn: 'Minlin, Qingce Village, and Stone Gate.' },
  { id: 'noctilucous', name: 'Noctilucous Jade', region: 'Liyue', yield: 40, tipPl: 'Jaskinie Mingyun Village i Tianqiu Valley.', tipEn: 'Caves in Mingyun Village and Tianqiu Valley.' },
  { id: 'silk', name: 'Silk Flower', region: 'Liyue', yield: 40, tipPl: 'Liyue Harbor i Wangshu Inn.', tipEn: 'Liyue Harbor and Wangshu Inn.' },
  { id: 'glaze', name: 'Glaze Lily', region: 'Liyue', yield: 30, tipPl: 'Liyue Harbor i Qingce Village, często przy wodzie.', tipEn: 'Liyue Harbor and Qingce Village, often near water.' },
  { id: 'qingxin', name: 'Qingxin', region: 'Liyue', yield: 60, tipPl: 'Szczyty Minlin, Qingyun Peak i Wuwang Hill.', tipEn: 'Minlin peaks, Qingyun Peak, and Wuwang Hill.' },
  { id: 'starconch', name: 'Starconch', region: 'Liyue', yield: 50, tipPl: 'Plaże Liyue i wybrzeże Dragonspine.', tipEn: 'Liyue beaches and the Dragonspine coast.' },
  { id: 'violetgrass', name: 'Violetgrass', region: 'Liyue', yield: 50, tipPl: 'Klify Liyue — wspinaj się po ścianach Huaguang i Mt. Hulao.', tipEn: 'Liyue cliffs — climb Huaguang and Mt. Hulao walls.' },
  { id: 'corlapis', name: 'Cor Lapis', region: 'Liyue', yield: 50, tipPl: 'Pod klifami, zwłaszcza Mt. Hulao i Tianheng.', tipEn: 'Under cliffs, especially Mt. Hulao and Tianheng.' },
  { id: 'clearwater', name: 'Clearwater Jade', region: 'Liyue', yield: 40, tipPl: 'Chenyu Vale, także na żółwiach Jadestone.', tipEn: 'Chenyu Vale, including Jadestone turtles.' },
  { id: 'onikabuto', name: 'Onikabuto', region: 'Inazuma', yield: 50, tipPl: 'Mikage Furnace, Mt. Yougou i miejsca z Electro.', tipEn: 'Mikage Furnace, Mt. Yougou, and Electro-rich areas.' },
  { id: 'sakura', name: 'Sakura Bloom', region: 'Inazuma', yield: 80, tipPl: 'Narukami Island — drzewa Electro i okoliczne wzgórza.', tipEn: 'Narukami Island — Electro trees and nearby hills.' },
  { id: 'marrow', name: 'Crystal Marrow', region: 'Inazuma', yield: 40, tipPl: 'Kości Orobashi na Yashiori i Tatarasuna.', tipEn: 'Orobashi bones on Yashiori and Tatarasuna.' },
  { id: 'dendrobium', name: 'Dendrobium', region: 'Inazuma', yield: 50, tipPl: 'Kannazuka i Yashiori, pola bitewne.', tipEn: 'Kannazuka and Yashiori battlefields.' },
  { id: 'naku', name: 'Naku Weed', region: 'Inazuma', yield: 60, tipPl: 'Seirai Island i inne miejsca z wysokim Electro.', tipEn: 'Seirai Island and other high-Electro areas.' },
  { id: 'ganoderma', name: 'Sea Ganoderma', region: 'Inazuma', yield: 50, tipPl: 'Plaże i równiny pływowe Inazumy.', tipEn: 'Inazuma beaches and tidal flats.' },
  { id: 'sango', name: 'Sango Pearl', region: 'Inazuma', yield: 40, tipPl: 'Watatsumi Island i Enkanomiya.', tipEn: 'Watatsumi Island and Enkanomiya.' },
  { id: 'amakumo', name: 'Amakumo Fruit', region: 'Inazuma', yield: 40, tipPl: 'Seirai Island — zrywaj z drzew Amakumo.', tipEn: 'Seirai Island — pick from Amakumo trees.' },
  { id: 'fluorescent', name: 'Fluorescent Fungus', region: 'Inazuma', yield: 40, tipPl: 'Tsurumi Island, zwłaszcza we mgle.', tipEn: 'Tsurumi Island, especially in the fog.' },
  { id: 'rukkhashava', name: 'Rukkhashava Mushrooms', region: 'Sumeru', yield: 70, tipPl: 'Ashavan Realm i Lokapala Jungle.', tipEn: 'Ashavan Realm and Lokapala Jungle.' },
  { id: 'padisarah', name: 'Padisarah', region: 'Sumeru', yield: 30, tipPl: 'Sumeru City, Alcazarzaray i prawdziwe Vanarana.', tipEn: 'Sumeru City, Alcazarzaray, and real Vanarana.' },
  { id: 'nilotpala', name: 'Nilotpala Lotus', region: 'Sumeru', yield: 50, tipPl: 'Jeziora i brzegi rzek Sumeru, zbieraj w nocy.', tipEn: 'Sumeru lakes and riverbanks, gather at night.' },
  { id: 'kalpalata', name: 'Kalpalata Lotus', region: 'Sumeru', yield: 50, tipPl: 'Góry Sumeru — klify i tarasy.', tipEn: 'Sumeru mountains — cliffs and terraces.' },
  { id: 'henna', name: 'Henna Berry', region: 'Sumeru', yield: 60, tipPl: 'Pustynia Sumeru, okolice Aaru i oaz.', tipEn: 'Sumeru desert, around Aaru and oases.' },
  { id: 'pupa', name: 'Sand Grease Pupa', region: 'Sumeru', yield: 50, tipPl: 'Pustynia — kopce i ruchome piaski.', tipEn: 'Desert mounds and shifting sands.' },
  { id: 'mourning', name: 'Mourning Flower', region: 'Sumeru', yield: 40, tipPl: 'Pustynia i Asipattravana Swamp.', tipEn: 'The desert and Asipattravana Swamp.' },
  { id: 'trishiraite', name: 'Trishiraite', region: 'Sumeru', yield: 40, tipPl: 'Pustynia i Temir Mountains.', tipEn: 'The desert and Temir Mountains.' },
  { id: 'scarab', name: 'Scarab', region: 'Sumeru', yield: 50, tipPl: 'Ruiny pustyni — szukaj na ścianach i posągach.', tipEn: 'Desert ruins — check walls and statues.' },
  { id: 'beryl', name: 'Beryl Conch', region: 'Fontaine', yield: 40, tipPl: 'Pod wodą w Great Fontaine Lake.', tipEn: 'Underwater in the Great Fontaine Lake.' },
  { id: 'romaritime', name: 'Romaritime Flower', region: 'Fontaine', yield: 50, tipPl: 'Brzegi i płytka woda Fontaine.', tipEn: 'Fontaine shores and shallow water.' },
  { id: 'lumidouce', name: 'Lumidouce Bell', region: 'Fontaine', yield: 40, tipPl: 'Północ od Court of Fontaine.', tipEn: 'North of the Court of Fontaine.' },
  { id: 'rainbow', name: 'Rainbow Rose', region: 'Fontaine', yield: 50, tipPl: 'Beryl Region i Fountain of Lucine.', tipEn: 'Beryl Region and the Fountain of Lucine.' },
  { id: 'lumitoile', name: 'Lumitoile', region: 'Fontaine', yield: 40, tipPl: 'Plaże i dno Liffey Region.', tipEn: 'Liffey Region beaches and seabed.' },
  { id: 'lakelight', name: 'Lakelight Lily', region: 'Fontaine', yield: 40, tipPl: 'Woda w Erinnyes Forest.', tipEn: 'Waters of Erinnyes Forest.' },
  { id: 'subdetection', name: 'Subdetection Unit', region: 'Fontaine', yield: 40, tipPl: 'Fontaine Research Institute i Liffey.', tipEn: 'Fontaine Research Institute and Liffey.' },
  { id: 'dewdrop', name: 'Spring of the First Dewdrop', region: 'Fontaine', yield: 30, tipPl: 'Pod wodą wokół Tower of Ipsissimus.', tipEn: 'Underwater around the Tower of Ipsissimus.' },
  { id: 'sprayfeather', name: 'Sprayfeather Gill', region: 'Natlan', yield: 50, tipPl: 'Wybrzeże People of the Springs.', tipEn: 'People of the Springs coastline.' },
  { id: 'chrysanthemum', name: 'Brilliant Chrysanthemum', region: 'Natlan', yield: 50, tipPl: 'Tereny Children of Echoes.', tipEn: 'Children of Echoes lands.' },
  { id: 'quenepa', name: 'Quenepa Berry', region: 'Natlan', yield: 50, tipPl: 'Natlan — krzewy przy ścieżkach plemion.', tipEn: 'Natlan — bushes along tribal paths.' },
  { id: 'succulent', name: 'Saurian Claw Succulent', region: 'Natlan', yield: 50, tipPl: 'Scenery of the Scions of the Canopy.', tipEn: 'Scions of the Canopy scenery.' },
  { id: 'hornshroom', name: 'Glowing Hornshroom', region: 'Natlan', yield: 40, tipPl: 'Tezcatepetonco Range, Masters of the Night-Wind.', tipEn: 'Tezcatepetonco Range, Masters of the Night-Wind.' },
  { id: 'purpurbloom', name: 'Withering Purpurbloom', region: 'Natlan', yield: 40, tipPl: 'Ochkanatlan — zbieraj przy ruinach.', tipEn: 'Ochkanatlan — gather around the ruins.' },
  { id: 'gembloom', name: 'Skysplit Gembloom', region: 'Natlan', yield: 40, tipPl: 'Natlan — skaliste półki i klify.', tipEn: 'Natlan — rocky ledges and cliffs.' },
  { id: 'dracolite', name: 'Dracolite', region: 'Natlan', yield: 40, tipPl: 'Atocpan — wulkaniczne zbocza.', tipEn: 'Atocpan — volcanic slopes.' }
];

const FARM_WEEKLY_NATURAL = 1260;
const FARM_TRAVELER_IDS = { 10000005: true, 10000007: true };
const FARM_TRAVELER_DEPOTS = {
  502: 'pyro', 503: 'hydro', 504: 'anemo', 505: 'cryo', 506: 'geo', 507: 'electro', 508: 'dendro',
  702: 'pyro', 703: 'hydro', 704: 'anemo', 705: 'cryo', 706: 'geo', 707: 'electro', 708: 'dendro'
};
const FARM_NAME_FIX = {
  Qin: 'Jean', Shougun: 'Raiden Shogun', Tohma: 'Thoma', Hutao: 'Hu Tao', Heizo: 'Shikanoin Heizou',
  Feiyan: 'Yanfei', Ambor: 'Amber', Itto: 'Arataki Itto', Yae: 'Yae Miko', Kazuha: 'Kaedehara Kazuha',
  Sara: 'Kujou Sara', Ayaka: 'Kamisato Ayaka', Ayato: 'Kamisato Ayato', Shinobu: 'Kuki Shinobu',
  Baizhuer: 'Baizhu', Liuyun: 'Xianyun', Alhatham: 'Alhaitham', SkirkNew: 'Skirk',
  PlayerBoy: 'Traveler', PlayerGirl: 'Traveler'
};
const FARM_CHAR_BOOKS = {
  10000002: "Elegance",
  10000003: "Resistance",
  10000006: "Ballad",
  10000014: "Freedom",
  10000015: "Ballad",
  10000016: "Resistance",
  10000020: "Resistance",
  10000021: "Freedom",
  10000022: "Ballad",
  10000023: "Diligence",
  10000024: "Gold",
  10000025: "Gold",
  10000026: "Prosperity",
  10000027: "Prosperity",
  10000029: "Freedom",
  10000030: "Gold",
  10000031: "Ballad",
  10000032: "Resistance",
  10000033: "Freedom",
  10000034: "Resistance",
  10000035: "Prosperity",
  10000036: "Diligence",
  10000037: "Diligence",
  10000038: "Ballad",
  10000039: "Freedom",
  10000041: "Resistance",
  10000042: "Prosperity",
  10000043: "Freedom",
  10000044: "Gold",
  10000045: "Ballad",
  10000046: "Diligence",
  10000047: "Diligence",
  10000048: "Gold",
  10000049: "Transience",
  10000050: "Transience",
  10000051: "Resistance",
  10000052: "Light",
  10000053: "Light",
  10000054: "Transience",
  10000055: "Light",
  10000056: "Elegance",
  10000057: "Elegance",
  10000058: "Light",
  10000059: "Transience",
  10000060: "Prosperity",
  10000061: "Transience",
  10000062: "Freedom",
  10000063: "Prosperity",
  10000064: "Diligence",
  10000065: "Elegance",
  10000066: "Elegance",
  10000067: "Praxis",
  10000068: "Ingenuity",
  10000069: "Admonition",
  10000070: "Praxis",
  10000071: "Admonition",
  10000072: "Admonition",
  10000073: "Ingenuity",
  10000074: "Ingenuity",
  10000075: "Praxis",
  10000076: "Admonition",
  10000077: "Diligence",
  10000078: "Ingenuity",
  10000079: "Praxis",
  10000080: "Ballad",
  10000081: "Ingenuity",
  10000082: "Gold",
  10000083: "Order",
  10000084: "Equity",
  10000085: "Justice",
  10000086: "Order",
  10000087: "Equity",
  10000088: "Justice",
  10000089: "Justice",
  10000090: "Order",
  10000091: "Equity",
  10000092: "Prosperity",
  10000093: "Gold",
  10000094: "Light",
  10000095: "Equity",
  10000096: "Order",
  10000097: "Praxis",
  10000098: "Justice",
  10000099: "Order",
  10000100: "Conflict",
  10000101: "Kindling",
  10000102: "Contention",
  10000103: "Kindling",
  10000104: "Conflict",
  10000105: "Kindling",
  10000106: "Contention",
  10000107: "Kindling",
  10000108: "Diligence",
  10000109: "Transience",
  10000110: "Contention",
  10000111: "Conflict",
  10000112: "Justice",
  10000113: "Conflict",
  10000114: "Contention",
  10000115: "Ballad",
  10000116: "Conflict",
  10000119: "Moonlight",
  10000120: "Vagrancy",
  10000121: "Elysium",
  10000122: "Elysium",
  10000123: "Ballad",
  10000124: "Vagrancy",
  10000125: "Moonlight",
  10000126: "Gold",
  10000127: "Elysium",
  10000128: "Freedom",
  10000129: "Resistance",
  10000130: "Vagrancy",
  10000131: "Elysium",
  10000132: "Resistance",
  10000133: "Vagrancy",
  10000136: "Charity",
  10000137: "Glory",
  10000140: "Fortitude",
  10000143: "Glory",
  10000147: "Glory",
  10000148: "Fortitude",
  10000149: "Charity",
  10000150: "Charity"
};
const FARM_CHAR_BOOKS_NAME = {
  "Kamisato Ayaka": "Elegance",
  "Jean": "Resistance",
  "Lisa": "Ballad",
  "Barbara": "Freedom",
  "Kaeya": "Ballad",
  "Diluc": "Resistance",
  "Razor": "Resistance",
  "Amber": "Freedom",
  "Venti": "Ballad",
  "Xiangling": "Diligence",
  "Beidou": "Gold",
  "Xingqiu": "Gold",
  "Xiao": "Prosperity",
  "Ningguang": "Prosperity",
  "Klee": "Freedom",
  "Zhongli": "Gold",
  "Fischl": "Ballad",
  "Bennett": "Resistance",
  "Tartaglia": "Freedom",
  "Noelle": "Resistance",
  "Qiqi": "Prosperity",
  "Chongyun": "Diligence",
  "Ganyu": "Diligence",
  "Albedo": "Ballad",
  "Diona": "Freedom",
  "Mona": "Resistance",
  "Keqing": "Prosperity",
  "Sucrose": "Freedom",
  "Xinyan": "Gold",
  "Rosaria": "Ballad",
  "Hu Tao": "Diligence",
  "Kaedehara Kazuha": "Diligence",
  "Yanfei": "Gold",
  "Yoimiya": "Transience",
  "Thoma": "Transience",
  "Eula": "Resistance",
  "Raiden Shogun": "Light",
  "Sayu": "Light",
  "Sangonomiya Kokomi": "Transience",
  "Gorou": "Light",
  "Kujou Sara": "Elegance",
  "Arataki Itto": "Elegance",
  "Yae Miko": "Light",
  "Shikanoin Heizou": "Transience",
  "Yelan": "Prosperity",
  "Kirara": "Transience",
  "Aloy": "Freedom",
  "Shenhe": "Prosperity",
  "Yun Jin": "Diligence",
  "Kuki Shinobu": "Elegance",
  "Kamisato Ayato": "Elegance",
  "Collei": "Praxis",
  "Dori": "Ingenuity",
  "Tighnari": "Admonition",
  "Nilou": "Praxis",
  "Cyno": "Admonition",
  "Candace": "Admonition",
  "Nahida": "Ingenuity",
  "Layla": "Ingenuity",
  "Wanderer": "Praxis",
  "Faruzan": "Admonition",
  "Yaoyao": "Diligence",
  "Alhaitham": "Ingenuity",
  "Dehya": "Praxis",
  "Mika": "Ballad",
  "Kaveh": "Ingenuity",
  "Baizhu": "Gold",
  "Lynette": "Order",
  "Lyney": "Equity",
  "Freminet": "Justice",
  "Wriothesley": "Order",
  "Neuvillette": "Equity",
  "Charlotte": "Justice",
  "Furina": "Justice",
  "Chevreuse": "Order",
  "Navia": "Equity",
  "Gaming": "Prosperity",
  "Xianyun": "Gold",
  "Chiori": "Light",
  "Sigewinne": "Equity",
  "Arlecchino": "Order",
  "Sethos": "Praxis",
  "Clorinde": "Justice",
  "Emilie": "Order",
  "Kachina": "Conflict",
  "Kinich": "Kindling",
  "Mualani": "Contention",
  "Xilonen": "Kindling",
  "Chasca": "Conflict",
  "Ororon": "Kindling",
  "Mavuika": "Contention",
  "Citlali": "Kindling",
  "Lan Yan": "Diligence",
  "Yumemizuki Mizuki": "Transience",
  "Iansan": "Contention",
  "Varesa": "Conflict",
  "Escoffier": "Justice",
  "Ifa": "Conflict",
  "Skirk": "Contention",
  "Dahlia": "Ballad",
  "Ineffa": "Conflict",
  "Lauma": "Moonlight",
  "Flins": "Vagrancy",
  "Aino": "Elysium",
  "Nefer": "Elysium",
  "Durin": "Ballad",
  "Jahoda": "Vagrancy",
  "Columbina": "Moonlight",
  "Zibai": "Gold",
  "Illuga": "Elysium",
  "Varka": "Freedom",
  "Lohen": "Resistance",
  "Linnea": "Vagrancy",
  "Nicole": "Elysium",
  "Prune": "Resistance",
  "Sandrone": "Vagrancy",
  "Mitya": "Charity",
  "Valeriy": "Glory",
  "Vodyanitsa": "Fortitude",
  "Vesna": "Glory",
  "Danica": "Glory",
  "Alyosha": "Fortitude",
  "Anastasya": "Charity",
  "Odette": "Charity"
};
const FARM_TRAVELER_BOOKS = {
  "anemo": ["Freedom", "Resistance", "Ballad"],
  "geo": ["Prosperity", "Diligence", "Gold"],
  "electro": ["Transience", "Elegance", "Light"],
  "dendro": ["Admonition", "Ingenuity", "Praxis"],
  "hydro": ["Equity", "Justice", "Order"],
  "pyro": ["Contention", "Kindling", "Conflict"],
  "cryo": ["Charity", "Fortitude", "Glory"]
};
const FARM_WEAPON_SERIES = {
  11101: "Decarabian",
  11201: "Decarabian",
  11301: "Decarabian",
  11302: "Boreal Wolf",
  11303: "Dandelion Gladiator",
  11304: "Guyun",
  11305: "Mist Veiled",
  11306: "Aerosiderite",
  11401: "Decarabian",
  11402: "Boreal Wolf",
  11403: "Dandelion Gladiator",
  11404: "Decarabian",
  11405: "Guyun",
  11406: "Mist Veiled",
  11407: "Aerosiderite",
  11408: "Guyun",
  11409: "Boreal Wolf",
  11410: "Decarabian",
  11412: "Boreal Wolf",
  11413: "Dandelion Gladiator",
  11414: "Distant Sea",
  11415: "Decarabian",
  11416: "Mask",
  11417: "Forest Dew",
  11418: "Forest Dew",
  11422: "Narukami",
  11424: "Decarabian",
  11425: "Pure Sacred Dewdrop",
  11426: "Ancient Chord",
  11427: "Pure Sacred Dewdrop",
  11428: "Ancient Chord",
  11430: "Blazing Heart",
  11431: "Blazing Heart",
  11432: "Sacred Lord",
  11433: "Artful Device",
  11434: "Far-North Scions",
  11435: "Blazing Heart",
  11436: "Pale Star Army",
  11437: "Cellared Nectar",
  11438: "Aerosiderite",
  11501: "Decarabian",
  11502: "Boreal Wolf",
  11503: "Dandelion Gladiator",
  11504: "Guyun",
  11505: "Mist Veiled",
  11509: "Distant Sea",
  11510: "Narukami",
  11511: "Forest Dew",
  11512: "Forest Dew",
  11513: "Pure Sacred Dewdrop",
  11514: "Distant Sea",
  11515: "Ancient Chord",
  11516: "Night-Wind",
  11517: "Night-Wind",
  11518: "Decarabian",
  11519: "Aerosiderite",
  11520: "Cellared Nectar",
  11522: "Pale Star Army",
  12101: "Boreal Wolf",
  12201: "Boreal Wolf",
  12301: "Decarabian",
  12302: "Boreal Wolf",
  12303: "Dandelion Gladiator",
  12305: "Mist Veiled",
  12306: "Aerosiderite",
  12401: "Dandelion Gladiator",
  12402: "Decarabian",
  12403: "Boreal Wolf",
  12404: "Dandelion Gladiator",
  12405: "Mist Veiled",
  12406: "Aerosiderite",
  12407: "Guyun",
  12408: "Mist Veiled",
  12409: "Aerosiderite",
  12410: "Guyun",
  12411: "Decarabian",
  12412: "Aerosiderite",
  12414: "Narukami",
  12415: "Scorching Might",
  12416: "Distant Sea",
  12417: "Forest Dew",
  12418: "Dandelion Gladiator",
  12424: "Oasis Garden",
  12425: "Pristine Sea",
  12426: "Pristine Sea",
  12427: "Pristine Sea",
  12430: "Night-Wind",
  12431: "Blazing Heart",
  12432: "Sacred Lord",
  12433: "Far-North Scions",
  12435: "Pure Sacred Dewdrop",
  12436: "Pale Star Army",
  12438: "Blazing Heart",
  12501: "Boreal Wolf",
  12502: "Dandelion Gladiator",
  12503: "Decarabian",
  12504: "Mist Veiled",
  12510: "Narukami",
  12511: "Scorching Might",
  12512: "Ancient Chord",
  12513: "Sacred Lord",
  12514: "Blazing Heart",
  12515: "Boreal Wolf",
  12516: "Far-North Scions",
  12517: "Pale Star Army",
  13101: "Dandelion Gladiator",
  13201: "Dandelion Gladiator",
  13301: "Guyun",
  13302: "Mist Veiled",
  13303: "Aerosiderite",
  13401: "Mist Veiled",
  13402: "Aerosiderite",
  13403: "Guyun",
  13404: "Mist Veiled",
  13405: "Boreal Wolf",
  13406: "Aerosiderite",
  13407: "Dandelion Gladiator",
  13408: "Mist Veiled",
  13409: "Boreal Wolf",
  13414: "Mask",
  13415: "Mask",
  13416: "Mask",
  13417: "Oasis Garden",
  13419: "Boreal Wolf",
  13424: "Pristine Sea",
  13425: "Pristine Sea",
  13426: "Forest Dew",
  13427: "Ancient Chord",
  13430: "Sacred Lord",
  13431: "Sacred Lord",
  13432: "Mask",
  13433: "Long Night Flint",
  13434: "Long Night Flint",
  13435: "Cellared Nectar",
  13436: "Frost Emperor",
  13501: "Aerosiderite",
  13502: "Dandelion Gladiator",
  13504: "Aerosiderite",
  13505: "Guyun",
  13507: "Mist Veiled",
  13509: "Mask",
  13511: "Oasis Garden",
  13512: "Pristine Sea",
  13513: "Pristine Sea",
  13514: "Pure Sacred Dewdrop",
  13515: "Blazing Heart",
  13516: "Long Night Flint",
  13517: "Decarabian",
  14101: "Decarabian",
  14201: "Decarabian",
  14301: "Decarabian",
  14302: "Boreal Wolf",
  14303: "Dandelion Gladiator",
  14304: "Guyun",
  14305: "Mist Veiled",
  14401: "Decarabian",
  14402: "Boreal Wolf",
  14403: "Dandelion Gladiator",
  14404: "Decarabian",
  14405: "Guyun",
  14406: "Mist Veiled",
  14407: "Aerosiderite",
  14408: "Guyun",
  14409: "Mist Veiled",
  14410: "Boreal Wolf",
  14412: "Dandelion Gladiator",
  14413: "Boreal Wolf",
  14414: "Distant Sea",
  14415: "Distant Sea",
  14416: "Oasis Garden",
  14417: "Oasis Garden",
  14424: "Guyun",
  14425: "Pure Sacred Dewdrop",
  14426: "Boreal Wolf",
  14427: "Night-Wind",
  14430: "Blazing Heart",
  14431: "Sacred Lord",
  14432: "Far-North Scions",
  14433: "Artful Device",
  14434: "Artful Device",
  14435: "Forest Dew",
  14436: "Pale Star Army",
  14437: "Frost Emperor",
  14501: "Boreal Wolf",
  14502: "Dandelion Gladiator",
  14504: "Aerosiderite",
  14505: "Guyun",
  14506: "Distant Sea",
  14509: "Mask",
  14511: "Oasis Garden",
  14512: "Scorching Might",
  14513: "Pristine Sea",
  14514: "Pure Sacred Dewdrop",
  14515: "Mist Veiled",
  14516: "Blazing Heart",
  14517: "Sacred Lord",
  14518: "Narukami",
  14519: "Sacred Lord",
  14520: "Artful Device",
  14521: "Oasis Garden",
  14522: "Far-North Scions",
  14523: "Artful Device",
  14524: "Cellared Nectar",
  14525: "Frost Emperor",
  15101: "Boreal Wolf",
  15201: "Boreal Wolf",
  15301: "Decarabian",
  15302: "Boreal Wolf",
  15303: "Dandelion Gladiator",
  15304: "Guyun",
  15305: "Mist Veiled",
  15401: "Dandelion Gladiator",
  15402: "Decarabian",
  15403: "Boreal Wolf",
  15404: "Dandelion Gladiator",
  15405: "Guyun",
  15406: "Mist Veiled",
  15407: "Aerosiderite",
  15408: "Guyun",
  15409: "Decarabian",
  15410: "Dandelion Gladiator",
  15411: "Aerosiderite",
  15412: "Decarabian",
  15413: "Dandelion Gladiator",
  15414: "Narukami",
  15415: "Narukami",
  15416: "Narukami",
  15417: "Scorching Might",
  15418: "Scorching Might",
  15419: "Forest Dew",
  15424: "Scorching Might",
  15425: "Ancient Chord",
  15426: "Aerosiderite",
  15427: "Ancient Chord",
  15430: "Night-Wind",
  15431: "Night-Wind",
  15432: "Ancient Chord",
  15433: "Long Night Flint",
  15434: "Night-Wind",
  15435: "Aerosiderite",
  15436: "Pale Star Army",
  15437: "Frost Emperor",
  15501: "Boreal Wolf",
  15502: "Dandelion Gladiator",
  15503: "Boreal Wolf",
  15507: "Mask",
  15508: "Guyun",
  15509: "Narukami",
  15511: "Scorching Might",
  15512: "Ancient Chord",
  15513: "Pure Sacred Dewdrop",
  15514: "Night-Wind",
  15515: "Dandelion Gladiator",
  15516: "Long Night Flint",
  15517: "Frost Emperor"
};
const FARM_WEAPON_SERIES_NAME = {
  "Dull Blade": "Decarabian",
  "Silver Sword": "Decarabian",
  "Cool Steel": "Decarabian",
  "Harbinger of Dawn": "Boreal Wolf",
  "Traveler's Handy Sword": "Dandelion Gladiator",
  "Dark Iron Sword": "Guyun",
  "Fillet Blade": "Mist Veiled",
  "Skyrider Sword": "Aerosiderite",
  "Favonius Sword": "Decarabian",
  "The Flute": "Boreal Wolf",
  "Sacrificial Sword": "Dandelion Gladiator",
  "Royal Longsword": "Decarabian",
  "Lion's Roar": "Guyun",
  "Prototype Rancour": "Mist Veiled",
  "Iron Sting": "Aerosiderite",
  "Blackcliff Longsword": "Guyun",
  "The Black Sword": "Boreal Wolf",
  "The Alley Flash": "Decarabian",
  "Sword of Descension": "Boreal Wolf",
  "Festering Desire": "Dandelion Gladiator",
  "Amenoma Kageuchi": "Distant Sea",
  "Cinnabar Spindle": "Decarabian",
  "Kagotsurube Isshin": "Mask",
  "Sapwood Blade": "Forest Dew",
  "Xiphos' Moonlight": "Forest Dew",
  "Toukabou Shigure": "Narukami",
  "Wolf-Fang": "Decarabian",
  "Finale of the Deep": "Pure Sacred Dewdrop",
  "Fleuve Cendre Ferryman": "Ancient Chord",
  "The Dockhand's Assistant": "Pure Sacred Dewdrop",
  "Sword of Narzissenkreuz": "Ancient Chord",
  "Sturdy Bone": "Blazing Heart",
  "Flute of Ezpitzal": "Blazing Heart",
  "Calamity of Eshu": "Sacred Lord",
  "Serenity's Call": "Artful Device",
  "Moonweaver's Dawn": "Far-North Scions",
  "Heretic's Molten Blade": "Blazing Heart",
  "Emberwell": "Pale Star Army",
  "New Bough": "Cellared Nectar",
  "Silver Light": "Aerosiderite",
  "Aquila Favonia": "Decarabian",
  "Skyward Blade": "Boreal Wolf",
  "Freedom-Sworn": "Dandelion Gladiator",
  "Summit Shaper": "Guyun",
  "Primordial Jade Cutter": "Mist Veiled",
  "Mistsplitter Reforged": "Distant Sea",
  "Haran Geppaku Futsu": "Narukami",
  "Key of Khaj-Nisut": "Forest Dew",
  "Light of Foliar Incision": "Forest Dew",
  "Splendor of Tranquil Waters": "Pure Sacred Dewdrop",
  "Uraku Misugiri": "Distant Sea",
  "Absolution": "Ancient Chord",
  "Peak Patrol Song": "Night-Wind",
  "Azurelight": "Night-Wind",
  "Athame Artis": "Decarabian",
  "Lightbearing Moonshard": "Aerosiderite",
  "Whitelake Frostfeather": "Cellared Nectar",
  "Beyond the Chrysalis": "Pale Star Army",
  "Waster Greatsword": "Boreal Wolf",
  "Old Merc's Pal": "Boreal Wolf",
  "Ferrous Shadow": "Decarabian",
  "Bloodtainted Greatsword": "Boreal Wolf",
  "White Iron Greatsword": "Dandelion Gladiator",
  "Debate Club": "Mist Veiled",
  "Skyrider Greatsword": "Aerosiderite",
  "Favonius Greatsword": "Dandelion Gladiator",
  "The Bell": "Decarabian",
  "Sacrificial Greatsword": "Boreal Wolf",
  "Royal Greatsword": "Dandelion Gladiator",
  "Rainslasher": "Mist Veiled",
  "Prototype Archaic": "Aerosiderite",
  "Whiteblind": "Guyun",
  "Blackcliff Slasher": "Mist Veiled",
  "Serpent Spine": "Aerosiderite",
  "Lithic Blade": "Guyun",
  "Snow-Tombed Starsilver": "Decarabian",
  "Luxurious Sea-Lord": "Aerosiderite",
  "Katsuragikiri Nagamasa": "Narukami",
  "Makhaira Aquamarine": "Scorching Might",
  "Akuoumaru": "Distant Sea",
  "Forest Regalia": "Forest Dew",
  "Mailed Flower": "Dandelion Gladiator",
  "Talking Stick": "Oasis Garden",
  "Tidal Shadow": "Pristine Sea",
  "\"Ultimate Overlord's Mega Magic Sword\"": "Pristine Sea",
  "Portable Power Saw": "Pristine Sea",
  "Fruitful Hook": "Night-Wind",
  "Earth Shaker": "Blazing Heart",
  "Flame-Forged Insight": "Sacred Lord",
  "Master Key": "Far-North Scions",
  "Forged by the Golden Melody": "Pure Sacred Dewdrop",
  "Blade of Atonement": "Pale Star Army",
  "Blazing Lionfang": "Blazing Heart",
  "Skyward Pride": "Boreal Wolf",
  "Wolf's Gravestone": "Dandelion Gladiator",
  "Song of Broken Pines": "Decarabian",
  "The Unforged": "Mist Veiled",
  "Redhorn Stonethresher": "Narukami",
  "Beacon of the Reed Sea": "Scorching Might",
  "Verdict": "Ancient Chord",
  "Fang of the Mountain King": "Sacred Lord",
  "A Thousand Blazing Suns": "Blazing Heart",
  "Gest of the Mighty Wolf": "Boreal Wolf",
  "A Teaspoon of Transcendence": "Far-North Scions",
  "Torrents of Spring": "Pale Star Army",
  "Beginner's Protector": "Dandelion Gladiator",
  "Iron Point": "Dandelion Gladiator",
  "White Tassel": "Guyun",
  "Halberd": "Mist Veiled",
  "Black Tassel": "Aerosiderite",
  "Dragon's Bane": "Mist Veiled",
  "Prototype Starglitter": "Aerosiderite",
  "Crescent Pike": "Guyun",
  "Blackcliff Pole": "Mist Veiled",
  "Deathmatch": "Boreal Wolf",
  "Lithic Spear": "Aerosiderite",
  "Favonius Lance": "Dandelion Gladiator",
  "Royal Spear": "Mist Veiled",
  "Dragonspine Spear": "Boreal Wolf",
  "Kitain Cross Spear": "Mask",
  "\"The Catch\"": "Mask",
  "Wavebreaker's Fin": "Mask",
  "Moonpiercer": "Oasis Garden",
  "Missive Windspear": "Boreal Wolf",
  "Ballad of the Fjords": "Pristine Sea",
  "Rightful Reward": "Pristine Sea",
  "Dialogues of the Desert Sages": "Forest Dew",
  "Prospector's Drill": "Ancient Chord",
  "Mountain-Bracing Bolt": "Sacred Lord",
  "Footprint of the Rainbow": "Sacred Lord",
  "Tamayuratei no Ohanashi": "Mask",
  "Prospector's Shovel": "Long Night Flint",
  "Sacrificer's Staff": "Long Night Flint",
  "Frostbreath": "Cellared Nectar",
  "Song of the Vigil": "Frost Emperor",
  "Staff of Homa": "Aerosiderite",
  "Skyward Spine": "Dandelion Gladiator",
  "Vortex Vanquisher": "Aerosiderite",
  "Primordial Jade Winged-Spear": "Guyun",
  "Calamity Queller": "Mist Veiled",
  "Engulfing Lightning": "Mask",
  "Staff of the Scarlet Sands": "Oasis Garden",
  "Crimson Moon's Semblance": "Pristine Sea",
  "Lumidouce Elegy": "Pristine Sea",
  "Symphonist of Scents": "Pure Sacred Dewdrop",
  "Fractured Halo": "Blazing Heart",
  "Bloodsoaked Ruins": "Long Night Flint",
  "Disaster and Remorse": "Decarabian",
  "Apprentice's Notes": "Decarabian",
  "Pocket Grimoire": "Decarabian",
  "Magic Guide": "Decarabian",
  "Thrilling Tales of Dragon Slayers": "Boreal Wolf",
  "Otherworldly Story": "Dandelion Gladiator",
  "Emerald Orb": "Guyun",
  "Twin Nephrite": "Mist Veiled",
  "Favonius Codex": "Decarabian",
  "The Widsith": "Boreal Wolf",
  "Sacrificial Fragments": "Dandelion Gladiator",
  "Royal Grimoire": "Decarabian",
  "Solar Pearl": "Guyun",
  "Prototype Amber": "Mist Veiled",
  "Mappa Mare": "Aerosiderite",
  "Blackcliff Agate": "Guyun",
  "Eye of Perception": "Mist Veiled",
  "Wine and Song": "Boreal Wolf",
  "Frostbearer": "Dandelion Gladiator",
  "Dodoco Tales": "Boreal Wolf",
  "Hakushin Ring": "Distant Sea",
  "Oathsworn Eye": "Distant Sea",
  "Wandering Evenstar": "Oasis Garden",
  "Fruit of Fulfillment": "Oasis Garden",
  "Sacrificial Jade": "Guyun",
  "Flowing Purity": "Pure Sacred Dewdrop",
  "Ballad of the Boundless Blue": "Boreal Wolf",
  "Ash-Graven Drinking Horn": "Night-Wind",
  "Waveriding Whirl": "Blazing Heart",
  "Ring of Yaxche": "Sacred Lord",
  "Etherlight Spindlelute": "Far-North Scions",
  "Blackmarrow Lantern": "Artful Device",
  "Dawning Frost": "Artful Device",
  "Clash of Kings": "Forest Dew",
  "Echoes of the Heart": "Pale Star Army",
  "Winter's Heavy Heart": "Frost Emperor",
  "Skyward Atlas": "Boreal Wolf",
  "Lost Prayer to the Sacred Winds": "Dandelion Gladiator",
  "Memory of Dust": "Aerosiderite",
  "Jadefall's Splendor": "Guyun",
  "Everlasting Moonglow": "Distant Sea",
  "Kagura's Verity": "Mask",
  "A Thousand Floating Dreams": "Oasis Garden",
  "Tulaytullah's Remembrance": "Scorching Might",
  "Cashflow Supervision": "Pristine Sea",
  "Tome of the Eternal Flow": "Pure Sacred Dewdrop",
  "Crane's Echoing Call": "Mist Veiled",
  "Surf's Up": "Blazing Heart",
  "Starcaller's Watch": "Sacred Lord",
  "Sunny Morning Sleep-In": "Narukami",
  "Vivid Notions": "Sacred Lord",
  "Nightweaver's Looking Glass": "Artful Device",
  "Reliquary of Truth": "Oasis Garden",
  "Nocturne's Curtain Call": "Far-North Scions",
  "Angelos' Heptades": "Artful Device",
  "Hymn of the Maelstrom": "Cellared Nectar",
  "Starsealed Edict": "Frost Emperor",
  "Hunter's Bow": "Boreal Wolf",
  "Seasoned Hunter's Bow": "Boreal Wolf",
  "Raven Bow": "Decarabian",
  "Sharpshooter's Oath": "Boreal Wolf",
  "Recurve Bow": "Dandelion Gladiator",
  "Slingshot": "Guyun",
  "Messenger": "Mist Veiled",
  "Favonius Warbow": "Dandelion Gladiator",
  "The Stringless": "Decarabian",
  "Sacrificial Bow": "Boreal Wolf",
  "Royal Bow": "Dandelion Gladiator",
  "Rust": "Guyun",
  "Prototype Crescent": "Mist Veiled",
  "Compound Bow": "Aerosiderite",
  "Blackcliff Warbow": "Guyun",
  "The Viridescent Hunt": "Decarabian",
  "Alley Hunter": "Dandelion Gladiator",
  "Fading Twilight": "Aerosiderite",
  "Mitternachts Waltz": "Decarabian",
  "Windblume Ode": "Dandelion Gladiator",
  "Hamayumi": "Narukami",
  "Predator": "Narukami",
  "Mouun's Moon": "Narukami",
  "King's Squire": "Scorching Might",
  "End of the Line": "Scorching Might",
  "Ibis Piercer": "Forest Dew",
  "Scion of the Blazing Sun": "Scorching Might",
  "Song of Stillness": "Ancient Chord",
  "Cloudforged": "Aerosiderite",
  "Range Gauge": "Ancient Chord",
  "Flower-Wreathed Feathers": "Night-Wind",
  "Chain Breaker": "Night-Wind",
  "Sequence of Solitude": "Ancient Chord",
  "Snare Hook": "Long Night Flint",
  "Rainbow Serpent's Rain Bow": "Night-Wind",
  "Jade Vista": "Aerosiderite",
  "Covenant of Frost and Snow": "Pale Star Army",
  "Breezeborne Refrain": "Frost Emperor",
  "Skyward Harp": "Boreal Wolf",
  "Amos' Bow": "Dandelion Gladiator",
  "Elegy for the End": "Boreal Wolf",
  "Polar Star": "Mask",
  "Aqua Simulacra": "Guyun",
  "Thundering Pulse": "Narukami",
  "Hunter's Path": "Scorching Might",
  "The First Great Magic": "Ancient Chord",
  "Silvershower Heartstrings": "Pure Sacred Dewdrop",
  "Astral Vulture's Crimson Plumage": "Night-Wind",
  "The Daybreak Chronicles": "Dandelion Gladiator",
  "Golden Frostbound Oath": "Long Night Flint",
  "Silverdawn": "Frost Emperor"
};

const farm = {
  overlay: null,
  dialog: null,
  open: false,
  server: 'eu',
  tab: 'domains',
  filter: 'all',
  specialtyQuery: '',
  specialtyRegion: 'all',
  pins: [],
  check: null,
  specialties: {},
  parametricAt: 0,
  inventory: null,
  calc: null,
  week: null,
  notice: null,
  resinGoalFromCalc: 0,
  timer: null,
  lastDay: -1
};

function farmText(pl, en) {
  return state.lang === 'pl' ? pl : en;
}

function farmClamp(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function farmInt(value, min, max) {
  return Math.round(farmClamp(value, min, max));
}

const FARM_SAFE_HOSTS = new Set([
  'genshin-impact-map.appsample.com',
  'act.hoyolab.com',
  'genshin-impact.fandom.com'
]);

function farmSafeUrl(url) {
  try {
    const parsed = new URL(String(url));
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    if (!FARM_SAFE_HOSTS.has(parsed.hostname.toLowerCase())) return '';
    return parsed.href;
  } catch (error) {
    return '';
  }
}

function farmServer(id) {
  return FARM_SERVERS.find((item) => item.id === (id || farm.server)) || FARM_SERVERS[0];
}

function farmShifted(now, offset) {
  return new Date((now == null ? Date.now() : now) + (offset - FARM_RESET_HOUR) * 3600000);
}

function farmGameDay(now, serverId) {
  return farmShifted(now, farmServer(serverId).offset).getUTCDay();
}

function farmGroupOf(day) {
  return FARM_GROUP_DAYS.findIndex((days) => days.includes(day));
}

function farmDayName(day, style) {
  const locale = state.lang === 'pl' ? 'pl-PL' : 'en-GB';
  return new Date(Date.UTC(2024, 0, 7 + day)).toLocaleDateString(locale, { weekday: style, timeZone: 'UTC' });
}

function farmGroupLabel(group) {
  return FARM_GROUP_DAYS[group].map((day) => farmDayName(day, 'short')).join(' / ');
}

function farmIsOpen(group, day) {
  return day === 0 || group === farmGroupOf(day);
}

function farmNextOpenIn(group, day) {
  for (let ahead = 0; ahead < 7; ahead += 1) {
    if (farmIsOpen(group, (day + ahead) % 7)) return ahead;
  }
  return 0;
}

function farmDailyKey(now, serverId) {
  const shifted = farmShifted(now, farmServer(serverId).offset);
  return shifted.getUTCFullYear() + '-' + String(shifted.getUTCMonth() + 1).padStart(2, '0') + '-' + String(shifted.getUTCDate()).padStart(2, '0');
}

function farmWeeklyKey(now, serverId) {
  const shifted = farmShifted(now, farmServer(serverId).offset);
  const day = shifted.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + mondayOffset));
  return monday.getUTCFullYear() + '-' + String(monday.getUTCMonth() + 1).padStart(2, '0') + '-' + String(monday.getUTCDate()).padStart(2, '0');
}

function farmNextResetMs(now, serverId, weekly) {
  const offset = farmServer(serverId).offset;
  const stamp = now == null ? Date.now() : now;
  const serverNow = stamp + offset * 3600000;
  const date = new Date(serverNow);
  let target;
  if (weekly) {
    const ahead = (8 - date.getUTCDay()) % 7;
    target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + ahead, FARM_RESET_HOUR);
    if (target <= serverNow) target += 7 * 86400000;
  } else {
    target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), FARM_RESET_HOUR);
    if (target <= serverNow) target += 86400000;
  }
  return target - serverNow;
}

function farmSpan(ms) {
  const total = Math.max(0, Math.ceil(ms / 60000));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;
  const parts = [];
  if (days) parts.push(days + ' d');
  parts.push(hours + ' h', minutes + ' min');
  return parts.join(' ');
}

function farmSumExp(table, fromLevel, toLevel) {
  const start = farmInt(fromLevel, 1, 90);
  const end = farmInt(toLevel, 1, 90);
  if (end <= start) return 0;
  let total = 0;
  for (let level = start; level < end; level += 1) total += table[level - 1] || 0;
  return total;
}

function farmAscensionCap(ascension) {
  return FARM_ASC_CAPS[farmInt(ascension, 0, 6)];
}

function farmMinAscension(level) {
  const value = farmInt(level, 1, 90);
  if (value <= 20) return 0;
  if (value <= 40) return 1;
  if (value <= 50) return 2;
  if (value <= 60) return 3;
  if (value <= 70) return 4;
  if (value <= 80) return 5;
  return 6;
}

function farmNormalizeProgress(level, ascension) {
  const lv = farmInt(level, 1, 90);
  let asc = farmInt(ascension, 0, 6);
  const minAsc = farmMinAscension(lv);
  if (asc < minAsc) asc = minAsc;
  if (lv > farmAscensionCap(asc)) asc = farmMinAscension(lv);
  return { level: lv, ascension: asc };
}

function farmAddList(target, source) {
  source.forEach((value, index) => { target[index] += value; });
}

function farmCharacterPlan(fromLevel, fromAsc, toLevel, toAsc) {
  const from = farmNormalizeProgress(fromLevel, fromAsc);
  const to = farmNormalizeProgress(toLevel, toAsc);
  if (to.level < from.level || to.ascension < from.ascension) {
    return farmCharacterPlan(to.level, to.ascension, to.level, to.ascension);
  }
  const exp = farmSumExp(FARM_CHAR_TO_NEXT, from.level, to.level);
  const result = {
    exp,
    books: Math.ceil(exp / 20000) || 0,
    mora: Math.floor(exp / 5),
    gems: [0, 0, 0, 0],
    boss: 0,
    specialty: 0,
    common: [0, 0, 0],
    from,
    to
  };
  for (let phase = from.ascension + 1; phase <= to.ascension; phase += 1) {
    const cost = FARM_CHAR_ASCEND[phase];
    result.mora += cost.mora;
    farmAddList(result.gems, cost.gems);
    result.boss += cost.boss;
    result.specialty += cost.specialty;
    farmAddList(result.common, cost.common);
  }
  result.resin = farmCharacterResin(result);
  result.days = result.resin / FARM_RESIN_PER_DAY;
  return result;
}

function farmWeaponPlan(rarity, fromLevel, fromAsc, toLevel, toAsc) {
  const star = rarity === 4 ? 4 : 5;
  const table = star === 4 ? FARM_WEAPON4_TO_NEXT : FARM_WEAPON5_TO_NEXT;
  const from = farmNormalizeProgress(fromLevel, fromAsc);
  const to = farmNormalizeProgress(toLevel, toAsc);
  if (to.level < from.level || to.ascension < from.ascension) {
    return farmWeaponPlan(star, to.level, to.ascension, to.level, to.ascension);
  }
  const exp = farmSumExp(table, from.level, to.level);
  const result = {
    rarity: star,
    exp,
    ores: Math.ceil(exp / 10000) || 0,
    mora: Math.floor(exp / 10),
    mats: [0, 0, 0, 0],
    elite: [0, 0, 0],
    common: [0, 0, 0],
    from,
    to
  };
  for (let phase = from.ascension + 1; phase <= to.ascension; phase += 1) {
    const cost = FARM_WEAPON_ASCEND[star][phase];
    result.mora += cost.mora;
    farmAddList(result.mats, cost.mats);
    farmAddList(result.elite, cost.elite);
    farmAddList(result.common, cost.common);
  }
  result.resin = farmWeaponResin(result);
  result.days = result.resin / FARM_RESIN_PER_DAY;
  return result;
}

function farmTierValue(counts) {
  return counts.reduce((sum, value, index) => sum + farmInt(value, 0, 99999) * (3 ** index), 0);
}

function farmAlchemyCraft(owned) {
  const stock = owned.map((value) => farmInt(value, 0, 99999));
  const crafted = stock.map(() => 0);
  for (let tier = 0; tier < stock.length - 1; tier += 1) {
    crafted[tier + 1] = Math.floor(stock[tier] / 3);
    stock[tier] %= 3;
    stock[tier + 1] += crafted[tier + 1];
  }
  return { crafted, result: stock };
}

function farmAlchemyMissing(need, have) {
  let value = farmTierValue(have);
  const missing = need.map(() => 0);
  for (let tier = need.length - 1; tier >= 0; tier -= 1) {
    const unit = 3 ** tier;
    const want = farmInt(need[tier], 0, 99999);
    const cover = Math.min(want, Math.floor(value / unit));
    value -= cover * unit;
    missing[tier] = want - cover;
  }
  return missing;
}

function farmRunsForValue(missingValue, dropAverages) {
  const perRun = farmTierValue(dropAverages.map((value) => value));
  if (missingValue <= 0 || perRun <= 0) return 0;
  return Math.ceil(missingValue / perRun);
}

function farmCharacterResin(plan) {
  const gemRuns = farmRunsForValue(farmTierValue(plan.gems), FARM_DROP_GEM);
  const bossRuns = plan.boss > 0 ? Math.ceil(plan.boss / FARM_DROP_BOSS) : 0;
  return (gemRuns + bossRuns) * FARM_BOSS_RESIN;
}

function farmWeaponResin(plan) {
  return farmRunsForValue(farmTierValue(plan.mats), FARM_DROP_WEAPON) * FARM_DOMAIN_RESIN;
}

function farmTalentBookResin(need, have) {
  const missing = farmAlchemyMissing(need, have);
  return farmRunsForValue(farmTierValue(missing), FARM_DROP_TALENT) * FARM_DOMAIN_RESIN;
}

function farmResinPlan(input, now) {
  const original = farmInt(input.original, 0, FARM_RESIN_MAX);
  const condensed = farmInt(input.condensed, 0, 5);
  const fragile = farmInt(input.fragile, 0, 999);
  const transient = farmInt(input.transient, 0, 999);
  const target = farmInt(input.target, 0, 9999);
  const extras = condensed * 40 + (fragile + transient) * 60;
  const total = original + extras;
  const originalTarget = Math.min(target, FARM_RESIN_MAX);
  const originalMissing = Math.max(0, originalTarget - original);
  const etaMs = originalMissing * FARM_RESIN_MS;
  const stamp = now == null ? Date.now() : now;
  const remaining = Math.max(0, target - total);
  return {
    original,
    condensed,
    fragile,
    transient,
    target,
    extras,
    total,
    remaining,
    originalMissing,
    etaMs,
    readyAt: stamp + etaMs,
    days: remaining / FARM_RESIN_PER_DAY,
    domainRuns: Math.ceil(remaining / FARM_DOMAIN_RESIN) || 0,
    bossRuns: Math.ceil(remaining / FARM_BOSS_RESIN) || 0,
    reached: total >= target
  };
}

function farmWeeklyDiscount(claimed) {
  const count = farmInt(claimed, 0, 99);
  const discountedLeft = Math.max(0, FARM_WEEKLY_DISCOUNT - count);
  const spent = Math.min(count, FARM_WEEKLY_DISCOUNT) * 30 + Math.max(0, count - FARM_WEEKLY_DISCOUNT) * 60;
  const nextCost = count < FARM_WEEKLY_DISCOUNT ? 30 : 60;
  return { claimed: count, discountedLeft, spent, nextCost };
}

function farmDefaultWeek() {
  return { talent: 0, weapon: 0, world: 0, leyMora: 0, leyExp: 0, artifacts: 0, fragile: 0, transient: 0, condensed: true };
}

function farmSanitizeWeek(value) {
  const base = farmDefaultWeek();
  if (!value || typeof value !== 'object') return base;
  return {
    talent: farmInt(value.talent, 0, 9999),
    weapon: farmInt(value.weapon, 0, 9999),
    world: farmInt(value.world, 0, 9999),
    leyMora: farmInt(value.leyMora, 0, 9999),
    leyExp: farmInt(value.leyExp, 0, 9999),
    artifacts: farmInt(value.artifacts, 0, 9999),
    fragile: farmInt(value.fragile, 0, 999),
    transient: farmInt(value.transient, 0, 999),
    condensed: value.condensed !== false
  };
}

function farmWeeklyBudget(input, claimed, now, serverId) {
  const week = farmSanitizeWeek(input);
  const bosses = farmWeeklyDiscount(claimed);
  const bonus = (week.fragile + week.transient) * 60;
  const budget = FARM_WEEKLY_NATURAL + bonus;
  const allocated = week.talent + week.weapon + week.world + week.leyMora + week.leyExp + week.artifacts;
  const spent = bosses.spent + allocated;
  const remaining = budget - spent;
  const condensedResin = week.talent + week.weapon + week.artifacts;
  const condensedCrafts = condensedResin > 0 ? Math.ceil(condensedResin / 40) : 0;
  const stamp = now == null ? Date.now() : now;
  const daysLeft = Math.max(1, Math.ceil(farmNextResetMs(stamp, serverId, true) / 86400000));
  return {
    natural: FARM_WEEKLY_NATURAL,
    bonus,
    budget,
    bosses,
    allocated,
    spent,
    remaining,
    over: remaining < 0,
    condensed: week.condensed,
    condensedResin,
    condensedCrafts,
    talentRuns20: Math.ceil(week.talent / FARM_DOMAIN_RESIN) || 0,
    talentRuns40: Math.ceil(week.talent / 40) || 0,
    weaponRuns20: Math.ceil(week.weapon / FARM_DOMAIN_RESIN) || 0,
    weaponRuns40: Math.ceil(week.weapon / 40) || 0,
    worldRuns: Math.ceil(week.world / FARM_BOSS_RESIN) || 0,
    leyMoraRuns: Math.ceil(week.leyMora / FARM_DOMAIN_RESIN) || 0,
    leyExpRuns: Math.ceil(week.leyExp / FARM_DOMAIN_RESIN) || 0,
    artifactRuns20: Math.ceil(week.artifacts / FARM_DOMAIN_RESIN) || 0,
    artifactRuns40: Math.ceil(week.artifacts / 40) || 0,
    dailyPace: budget / 7,
    daysLeft,
    remainingPace: remaining / daysLeft,
    week
  };
}

function farmSeriesPin(kind, label) {
  for (let regionIndex = 0; regionIndex < FARM_REGIONS.length; regionIndex += 1) {
    const region = FARM_REGIONS[regionIndex];
    const list = kind === 'w' ? region.weapons : region.books;
    const group = list.indexOf(label);
    if (group >= 0) return farmPinId(kind, region.name, group);
  }
  return '';
}

function farmNormalizeName(value) {
  return String(value || '').replace(/["']/g, '').replace(/\s+/g, ' ').trim();
}

function farmEnglishFromStore(hash, store) {
  const table = store && store.loc ? store.loc.en : null;
  const value = table && hash !== undefined && hash !== null ? table[String(hash)] : null;
  return typeof value === 'string' ? value : '';
}

function farmCharacterEnglishName(character, store) {
  if (!character) return '';
  const english = farmEnglishFromStore(character.NameTextMapHash, store);
  if (english) return english;
  const raw = String(character.SideIconName || '').replace('UI_AvatarIcon_Side_', '');
  return FARM_NAME_FIX[raw] || raw;
}

function farmBooksFromCodex(codex) {
  const found = [];
  const items = codex && codex.items && typeof codex.items === 'object' ? Object.values(codex.items) : [];
  items.forEach((item) => {
    const name = item && typeof item.name === 'string' ? item.name : '';
    const match = /(?:Teachings of|Guide to|Philosophies of) ([A-Za-z][A-Za-z\- ]{1,40})$/.exec(name);
    if (!match) return;
    const book = match[1];
    if (farmSeriesPin('t', book) && !found.includes(book)) found.push(book);
  });
  return found;
}

function farmTravelerElement(entry) {
  const depot = entry && (entry.skillDepotId || entry.depot);
  if (depot && FARM_TRAVELER_DEPOTS[depot]) return FARM_TRAVELER_DEPOTS[depot];
  const element = String((entry && (entry.element || entry.travelerElement)) || '').toLowerCase();
  if (FARM_TRAVELER_BOOKS[element]) return element;
  const aliases = { wind: 'anemo', rock: 'geo', electric: 'electro', grass: 'dendro', water: 'hydro', fire: 'pyro', ice: 'cryo' };
  return aliases[element] || '';
}

function farmLookupCharacterBooks(entry, store) {
  const avatarId = Number(entry && (entry.avatarId || entry.id));
  if (FARM_TRAVELER_IDS[avatarId] || farmNormalizeName(entry && entry.name) === 'Traveler') {
    const element = farmTravelerElement(entry);
    return element ? FARM_TRAVELER_BOOKS[element].slice() : [];
  }
  if (FARM_CHAR_BOOKS[avatarId]) return [FARM_CHAR_BOOKS[avatarId]];
  const name = farmNormalizeName(entry && entry.name);
  if (name && FARM_CHAR_BOOKS_NAME[name]) return [FARM_CHAR_BOOKS_NAME[name]];
  if (store && store.characters && store.characters[avatarId]) {
    const english = farmCharacterEnglishName(store.characters[avatarId], store);
    if (english && FARM_CHAR_BOOKS_NAME[english]) return [FARM_CHAR_BOOKS_NAME[english]];
  }
  if (entry && entry.codex) return farmBooksFromCodex(entry.codex);
  return [];
}

function farmLookupWeaponSeries(entry) {
  const itemId = Number(entry && (entry.itemId || entry.id));
  if (itemId && FARM_WEAPON_SERIES[itemId]) return FARM_WEAPON_SERIES[itemId];
  const name = farmNormalizeName(entry && entry.name);
  if (name && FARM_WEAPON_SERIES_NAME[name]) return FARM_WEAPON_SERIES_NAME[name];
  return '';
}

function farmReadShowcase(source) {
  if (source && typeof source === 'object') {
    return {
      loaded: source.loaded !== false,
      characters: Array.isArray(source.characters) ? source.characters : [],
      weapons: Array.isArray(source.weapons) ? source.weapons : []
    };
  }
  const last = typeof state !== 'undefined' ? state.last : null;
  if (!last || !last.data || !last.data.playerInfo) return { loaded: false, characters: [], weapons: [] };
  const data = last.data;
  const store = last.store || {};
  const shown = Array.isArray(data.playerInfo.showAvatarInfoList) ? data.playerInfo.showAvatarInfoList : [];
  const detailsList = Array.isArray(data.avatarInfoList) ? data.avatarInfoList : [];
  const characters = shown.map((avatar) => {
    const details = detailsList.find((item) => String(item.avatarId) === String(avatar.avatarId)) || {};
    const character = (typeof resolveCharacter === 'function' ? resolveCharacter(store, avatar.avatarId, details.skillDepotId) : null) || (store.characters && store.characters[avatar.avatarId]) || null;
    return {
      avatarId: avatar.avatarId,
      skillDepotId: details.skillDepotId || avatar.skillDepotId,
      name: farmCharacterEnglishName(character, store) || String(avatar.avatarId),
      element: character && character.Element
    };
  });
  const weapons = [];
  detailsList.forEach((details) => {
    const item = (details.equipList || []).find((entry) => entry && entry.flat && entry.flat.itemType === 'ITEM_WEAPON');
    if (!item) return;
    const hash = item.flat.nameTextMapHash !== undefined ? item.flat.nameTextMapHash : item.flat.nameTextHashMap;
    weapons.push({
      itemId: item.itemId,
      name: farmEnglishFromStore(hash, store) || farmNormalizeName(item.flat.icon) || String(item.itemId || '')
    });
  });
  return { loaded: true, characters, weapons };
}

function farmShowcasePins(source) {
  const snapshot = farmReadShowcase(source);
  if (!snapshot.loaded) {
    return { loaded: false, empty: true, pins: [], mapped: [], skipped: [], messagePl: 'Najpierw wczytaj profil gracza (UID), potem przypnij domeny z gabloty.', messageEn: 'Load a player profile (UID) first, then pin domains from the showcase.' };
  }
  if (!snapshot.characters.length && !snapshot.weapons.length) {
    return { loaded: true, empty: true, pins: [], mapped: [], skipped: [], messagePl: 'Gablota jest pusta — nie ma postaci ani broni do przypięcia.', messageEn: 'The showcase is empty — there are no characters or weapons to pin.' };
  }
  const pins = [];
  const mapped = [];
  const skipped = [];
  snapshot.characters.forEach((character) => {
    const books = farmLookupCharacterBooks(character, source && source.store);
    const label = character.name || String(character.avatarId || '');
    if (!books.length) {
      skipped.push(label || farmText('nieznana postać', 'unknown character'));
      return;
    }
    books.forEach((book) => {
      const pin = farmSeriesPin('t', book);
      if (!pin) {
        skipped.push(label + ' / ' + book);
        return;
      }
      if (!pins.includes(pin)) pins.push(pin);
      mapped.push({ kind: 't', name: label, series: book, pin });
    });
  });
  snapshot.weapons.forEach((weapon) => {
    const series = farmLookupWeaponSeries(weapon);
    const label = weapon.name || String(weapon.itemId || '');
    const pin = series ? farmSeriesPin('w', series) : '';
    if (!pin) {
      skipped.push(label || farmText('nieznana broń', 'unknown weapon'));
      return;
    }
    if (!pins.includes(pin)) pins.push(pin);
    mapped.push({ kind: 'w', name: label, series, pin });
  });
  const skippedText = skipped.length ? skipped.slice(0, 8).join(', ') + (skipped.length > 8 ? '…' : '') : '';
  let messagePl = pins.length ? 'Przypięto ' + pins.length + ' serii z profilu.' : 'Nie udało się dopasować domen z tej gabloty.';
  let messageEn = pins.length ? 'Pinned ' + pins.length + ' series from the showcase.' : 'No domains could be matched from this showcase.';
  if (skippedText) {
    messagePl += ' Pominięto: ' + skippedText + '.';
    messageEn += ' Skipped: ' + skippedText + '.';
  }
  return { loaded: true, empty: false, pins, mapped, skipped, messagePl, messageEn };
}

function farmApplyShowcasePins(source) {
  const result = farmShowcasePins(source);
  if (result.pins.length) {
    result.pins.forEach((id) => {
      if (!farm.pins.includes(id)) farm.pins = farm.pins.concat(id);
    });
    farm.pins = farmSanitizePins(farm.pins);
    farmSavePins();
  }
  farm.notice = { kind: result.pins.length ? 'ok' : 'warn', pl: result.messagePl, en: result.messageEn };
  return result;
}

function farmTimerState(startedAt, duration, now) {
  const start = Number(startedAt) || 0;
  if (start <= 0) return { ready: true, left: 0, doneAt: 0 };
  const stamp = now == null ? Date.now() : now;
  const left = start + duration - stamp;
  return { ready: left <= 0, left: Math.max(0, left), doneAt: start + duration };
}

function farmPinId(kind, region, group) {
  return kind + ':' + region + ':' + group;
}

function farmParsePin(id) {
  const parts = String(id || '').split(':');
  if (parts.length !== 3) return null;
  const group = Number(parts[2]);
  if ((parts[0] !== 't' && parts[0] !== 'w') || !Number.isInteger(group) || group < 0 || group > 2) return null;
  const region = FARM_REGIONS.find((item) => item.name === parts[1]);
  if (!region) return null;
  return { id, kind: parts[0], region: region.name, group, label: parts[0] === 't' ? region.books[group] : region.weapons[group] };
}

function farmSanitizePins(value) {
  return (Array.isArray(value) ? value : []).map(farmParsePin).filter(Boolean).map((item) => item.id).filter((id, index, list) => list.indexOf(id) === index).slice(0, 48);
}

function farmEmptyCheck() {
  return { dailyKey: '', weeklyKey: '', daily: {}, weekly: {} };
}

function farmSanitizeCheck(value, now, serverId) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const dailyKey = farmDailyKey(now, serverId);
  const weeklyKey = farmWeeklyKey(now, serverId);
  const daily = {};
  const weekly = {};
  if (source.dailyKey === dailyKey && source.daily && typeof source.daily === 'object') {
    FARM_DAILY_TASKS.forEach((task) => { if (source.daily[task.id]) daily[task.id] = true; });
  }
  if (source.weeklyKey === weeklyKey && source.weekly && typeof source.weekly === 'object') {
    FARM_WEEKLY_BOSSES.forEach((boss) => { if (source.weekly[boss.id]) weekly[boss.id] = true; });
  }
  return { dailyKey, weeklyKey, daily, weekly };
}

function farmSanitizeSpecialties(value) {
  const result = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
  FARM_SPECIALTIES.forEach((item) => {
    const stamp = Number(value[item.id]);
    if (Number.isFinite(stamp) && stamp > 0) result[item.id] = stamp;
  });
  return result;
}

function farmDefaultInventory() {
  return {
    booksNeed: [0, 0, 0], booksHave: [0, 0, 0],
    weaponNeed: [0, 0, 0, 0], weaponHave: [0, 0, 0, 0],
    gemNeed: [0, 0, 0, 0], gemHave: [0, 0, 0, 0]
  };
}

function farmSanitizeInventory(value) {
  const base = farmDefaultInventory();
  if (!value || typeof value !== 'object') return base;
  Object.keys(base).forEach((key) => {
    if (!Array.isArray(value[key])) return;
    base[key] = base[key].map((_, index) => farmInt(value[key][index], 0, 99999));
  });
  return base;
}

function farmDefaultCalc() {
  return {
    charFrom: 1, charFromAsc: 0, charTo: 90, charToAsc: 6,
    weaponStar: 5, weaponFrom: 1, weaponFromAsc: 0, weaponTo: 90, weaponToAsc: 6,
    original: 0, condensed: 0, fragile: 0, transient: 0, target: 160
  };
}

function farmSanitizeCalc(value) {
  const base = farmDefaultCalc();
  if (!value || typeof value !== 'object') return base;
  const charFrom = farmNormalizeProgress(value.charFrom, value.charFromAsc);
  const charTo = farmNormalizeProgress(value.charTo, value.charToAsc);
  const weaponFrom = farmNormalizeProgress(value.weaponFrom, value.weaponFromAsc);
  const weaponTo = farmNormalizeProgress(value.weaponTo, value.weaponToAsc);
  return {
    charFrom: charFrom.level, charFromAsc: charFrom.ascension, charTo: charTo.level, charToAsc: charTo.ascension,
    weaponStar: value.weaponStar === 4 ? 4 : 5,
    weaponFrom: weaponFrom.level, weaponFromAsc: weaponFrom.ascension, weaponTo: weaponTo.level, weaponToAsc: weaponTo.ascension,
    original: farmInt(value.original, 0, 200),
    condensed: farmInt(value.condensed, 0, 5),
    fragile: farmInt(value.fragile, 0, 999),
    transient: farmInt(value.transient, 0, 999),
    target: farmInt(value.target, 0, 9999)
  };
}

function farmNumber(value) {
  return Number(value).toLocaleString(state.lang === 'pl' ? 'pl-PL' : 'en-GB');
}

function farmLoadState() {
  farm.server = FARM_SERVERS.some((item) => item.id === loadSetting('farmServer', 'eu')) ? loadSetting('farmServer', 'eu') : 'eu';
  const tab = loadSetting('farmTab', 'domains');
  farm.tab = FARM_TABS.some((item) => item.id === tab) ? tab : 'domains';
  const filter = loadSetting('farmFilter', 'all');
  farm.filter = FARM_FILTERS.some((item) => item.id === filter) ? filter : 'all';
  farm.pins = farmSanitizePins(typeof loadJsonSetting === 'function' ? loadJsonSetting('farmPins', []) : []);
  farm.check = farmSanitizeCheck(typeof loadJsonSetting === 'function' ? loadJsonSetting('farmCheck', null) : null);
  farm.specialties = farmSanitizeSpecialties(typeof loadJsonSetting === 'function' ? loadJsonSetting('farmSpecialties', {}) : {});
  farm.parametricAt = Number(loadSetting('farmParametric', '0')) || 0;
  farm.inventory = farmSanitizeInventory(typeof loadJsonSetting === 'function' ? loadJsonSetting('farmInventory', null) : null);
  farm.calc = farmSanitizeCalc(typeof loadJsonSetting === 'function' ? loadJsonSetting('farmCalc', null) : null);
  farm.week = farmSanitizeWeek(typeof loadJsonSetting === 'function' ? loadJsonSetting('farmWeek', null) : null);
}

function farmSavePins() {
  if (typeof saveJsonSetting === 'function') saveJsonSetting('farmPins', farm.pins);
}

function farmSaveCheck() {
  if (typeof saveJsonSetting === 'function') saveJsonSetting('farmCheck', farm.check);
}

function farmSaveSpecialties() {
  if (typeof saveJsonSetting === 'function') saveJsonSetting('farmSpecialties', farm.specialties);
}

function farmSaveInventory() {
  if (typeof saveJsonSetting === 'function') saveJsonSetting('farmInventory', farm.inventory);
}

function farmSaveCalc() {
  if (typeof saveJsonSetting === 'function') saveJsonSetting('farmCalc', farm.calc);
}

function farmSaveWeek() {
  if (typeof saveJsonSetting === 'function') saveJsonSetting('farmWeek', farm.week);
}

function farmTogglePin(id) {
  const parsed = farmParsePin(id);
  if (!parsed) return;
  farm.pins = farm.pins.includes(parsed.id) ? farm.pins.filter((item) => item !== parsed.id) : farm.pins.concat(parsed.id);
  farmSavePins();
}

function farmRefreshResets() {
  farm.check = farmSanitizeCheck(farm.check);
}

function farmButton(className, text) {
  const button = el('button', className, text);
  button.type = 'button';
  return button;
}

function farmLink(url, text) {
  const href = farmSafeUrl(url);
  const link = el('a', 'guide-link');
  if (!href) {
    link.append(document.createTextNode(text));
    return link;
  }
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.append(icon('external-link'), document.createTextNode(text));
  return link;
}

function farmOpenMap(name, presetId) {
  const clean = String(name || '').replace(/[^A-Za-z0-9 ,'\-().:+&!]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const preset = String(presetId || '').replace(/[^a-z]/g, '').slice(0, 24);
  if (typeof mapDockOpenPreset === 'function' && preset) {
    try {
      farmClose();
      if (mapDockOpenPreset(preset)) return;
    } catch (error) {
      console.warn(error);
    }
  }
  if (typeof mapDockOpen === 'function') {
    try {
      farmClose();
      if (typeof dock === 'object' && dock) dock.searchNames = clean;
      mapDockOpen(clean ? 'search' : undefined);
      if (typeof setMapMode === 'function' && clean) setMapMode('search');
      return;
    } catch (error) {
      console.warn(error);
    }
  }
  const fallback = farmSafeUrl(FARM_HOYOLAB_MAP) || farmSafeUrl(clean ? FARM_MAP_SEARCH + encodeURIComponent(clean) : FARM_MAP_HOME);
  if (fallback && typeof window !== 'undefined' && window.open) window.open(fallback, '_blank', 'noopener,noreferrer');
}

function farmImportButton() {
  const button = farmButton('farm-action farm-import', farmText('Przypnij z profilu', 'Import from showcase'));
  button.addEventListener('click', () => {
    farmApplyShowcasePins();
    farmRender();
  });
  return button;
}

function farmNoticeNode() {
  if (!farm.notice) return null;
  const node = el('p', farm.notice.kind === 'ok' ? 'farm-ready farm-notice' : 'farm-wait farm-notice', farmText(farm.notice.pl, farm.notice.en));
  node.setAttribute('role', 'status');
  return node;
}

function farmStat(name, value) {
  const row = el('div', 'farm-stat');
  row.append(el('span', '', name), el('b', '', value));
  return row;
}

function farmField(label, input) {
  const wrap = el('label', 'farm-field');
  wrap.append(el('span', '', label), input);
  return wrap;
}

function farmNumberInput(value, min, max, onChange) {
  const input = document.createElement('input');
  input.type = 'number';
  input.min = String(min);
  input.max = String(max);
  input.inputMode = 'numeric';
  input.value = String(value);
  input.addEventListener('change', () => onChange(farmInt(input.value, min, max)));
  return input;
}

function farmSelect(options, value, onChange) {
  const select = document.createElement('select');
  options.forEach(([id, label]) => {
    const option = document.createElement('option');
    option.value = String(id);
    option.textContent = label;
    option.selected = String(id) === String(value);
    select.append(option);
  });
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

function farmLevelOptions() {
  const options = [];
  for (let level = 1; level <= 90; level += 1) options.push([level, String(level)]);
  return options;
}

function farmAscOptions() {
  return [0, 1, 2, 3, 4, 5, 6].map((value) => [value, String(value)]);
}

function farmChip(region, label, index, pinId, open) {
  const chip = el('div', 'farm-chip' + (open ? ' farm-chip-open' : ''));
  chip.style.setProperty('--i', String(index));
  const pin = farmButton('farm-pin' + (farm.pins.includes(pinId) ? ' active' : ''), '');
  pin.setAttribute('aria-pressed', farm.pins.includes(pinId) ? 'true' : 'false');
  pin.setAttribute('aria-label', farmText('Przypnij ', 'Pin ') + label);
  pin.append(icon('star'));
  pin.addEventListener('click', () => {
    farmTogglePin(pinId);
    farmRender();
  });
  chip.append(el('small', '', region), el('b', '', label), pin);
  return chip;
}

function farmTodayCard(day, group) {
  const card = el('div', 'farm-today-card');
  const head = el('div', 'farm-today-head');
  const label = el('div');
  label.append(
    el('div', 'farm-today-day', farmDayName(day, 'long')),
    el('div', 'farm-today-sub', farm.filter === 'pinned'
      ? farmText('Poniżej widać, które przypięte serie są dziś otwarte.', 'Below: which pinned series are open today.')
      : group === -1
        ? farmText('Dziś otwarte są wszystkie serie książek i materiałów broni.', 'Every talent-book and weapon-material series is open today.')
        : farmText('Dziś farmisz te serie:', 'You can farm these series today:'))
  );
  head.append(icon('calendar-days'), label);
  card.append(head);
  const importRow = el('div', 'farm-import-row');
  importRow.append(farmImportButton());
  card.append(importRow);

  if (group !== -1) {
    const chips = el('div', 'farm-chips');
    let index = 0;
    if (farm.filter !== 'weapons' && farm.filter !== 'pinned') {
      FARM_REGIONS.forEach((region) => chips.append(farmChip(region.name, region.books[group], index++, farmPinId('t', region.name, group), true)));
    }
    if (farm.filter !== 'talents' && farm.filter !== 'pinned') {
      FARM_REGIONS.forEach((region) => chips.append(farmChip(region.name, region.weapons[group], index++, farmPinId('w', region.name, group), true)));
    }
    if (chips.children.length) card.append(chips);
  } else if (farm.filter !== 'pinned') {
    card.append(el('p', 'farm-note', farmText('Niedziela: wybierz dowolną serię z tabel poniżej.', 'Sunday: pick any series from the tables below.')));
  }

  const pinned = farm.pins.map(farmParsePin).filter(Boolean);
  const pinBox = el('div', 'farm-pin-status');
  pinBox.append(el('h3', 'farm-section-title', farmText('Moja lista farmienia', 'My farm list')));
  if (!pinned.length) {
    pinBox.append(el('p', 'farm-note', farmText('Przypnij serie gwiazdką. Tutaj zobaczysz, które są dziś dostępne.', 'Pin series with the star. This card then shows which of them are open today.')));
  } else {
    const ready = pinned.filter((item) => farmIsOpen(item.group, day));
    const waiting = pinned.filter((item) => !farmIsOpen(item.group, day));
    if (ready.length) {
      pinBox.append(el('p', 'farm-ready', farmText('Dziś możesz farmić: ', 'Farmable today: ') + ready.map((item) => item.label).join(', ')));
    } else {
      const next = Math.min(...waiting.map((item) => farmNextOpenIn(item.group, day)));
      pinBox.append(el('p', 'farm-wait', farmText('Żadna przypięta seria nie jest dziś otwarta. Najbliższa za ', 'None of the pinned series are open today. Next in ') + next + farmText(' d.', ' d.')));
    }
    waiting.forEach((item) => {
      const ahead = farmNextOpenIn(item.group, day);
      pinBox.append(el('p', 'farm-note', item.label + ' · ' + item.region + ' · ' + farmText('za ', 'in ') + ahead + farmText(' d. (', ' d. (') + farmDayName((day + ahead) % 7, 'long') + ')'));
    });
  }
  card.append(pinBox);
  return card;
}

function farmBuildTable(kind, group) {
  const table = el('table', 'farm-table');
  const head = el('tr');
  head.append(el('th', '', farmText('Region', 'Region')));
  FARM_GROUP_DAYS.forEach((days, index) => {
    const cell = el('th', index === group ? 'farm-today' : '', farmGroupLabel(index));
    if (index === group) cell.append(el('span', 'farm-badge', farmText('dziś', 'today')));
    head.append(cell);
  });
  table.append(head);
  FARM_REGIONS.forEach((region, regionIndex) => {
    const row = el('tr');
    row.style.setProperty('--i', String(regionIndex));
    row.append(el('td', 'farm-region', region.name));
    const labels = kind === 'weapons' ? region.weapons : region.books;
    labels.forEach((label, index) => {
      const open = group === -1 || index === group;
      const cell = el('td', open ? 'farm-today' : '');
      const pinId = farmPinId(kind === 'weapons' ? 'w' : 't', region.name, index);
      const button = farmButton('farm-cell-pin' + (farm.pins.includes(pinId) ? ' active' : ''), label);
      button.setAttribute('aria-pressed', farm.pins.includes(pinId) ? 'true' : 'false');
      button.title = farmText('Przypnij do listy farmienia', 'Pin to farm list');
      button.addEventListener('click', () => {
        farmTogglePin(pinId);
        farmRender();
      });
      cell.append(button);
      row.append(cell);
    });
    table.append(row);
  });
  return table;
}

function farmRenderDomains(day, group) {
  const panel = el('div', 'farm-panel');
  panel.id = 'farm-panel-domains';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'farm-tab-domains');
  const filters = el('div', 'farm-filters');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', farmText('Filtr domen', 'Domain filter'));
  FARM_FILTERS.forEach((item) => {
    const button = farmButton('farm-filter' + (farm.filter === item.id ? ' active' : ''), farmText(item.pl, item.en));
    button.setAttribute('aria-pressed', farm.filter === item.id ? 'true' : 'false');
    button.addEventListener('click', () => {
      farm.filter = item.id;
      saveSetting('farmFilter', farm.filter);
      farmRender();
    });
    filters.append(button);
  });
  const importBar = el('div', 'farm-import-row');
  importBar.append(farmImportButton());
  const notice = farmNoticeNode();
  if (notice) importBar.append(notice);
  panel.append(filters, importBar, farmTodayCard(day, group));

  if (farm.filter !== 'weapons' && farm.filter !== 'pinned') {
    panel.append(el('h3', 'farm-section-title', farmText('Książki talentów', 'Talent books')));
    const books = el('div', 'farm-scroll');
    books.append(farmBuildTable('talents', group));
    panel.append(books);
  }
  if (farm.filter !== 'talents' && farm.filter !== 'pinned') {
    panel.append(el('h3', 'farm-section-title', farmText('Materiały broni', 'Weapon materials')));
    const weapons = el('div', 'farm-scroll');
    weapons.append(farmBuildTable('weapons', group));
    panel.append(weapons);
  }
  if (farm.filter === 'pinned') {
    const list = el('div', 'farm-pin-list');
    const pinned = farm.pins.map(farmParsePin).filter(Boolean);
    if (!pinned.length) list.append(el('p', 'farm-note', farmText('Lista jest pusta. Wróć do filtra Wszystko i przypnij serie.', 'The list is empty. Switch to All and pin series.')));
    pinned.forEach((item) => {
      const row = el('div', 'farm-check-row');
      const open = farmIsOpen(item.group, day);
      row.append(
        el('span', '', (item.kind === 't' ? farmText('Talent', 'Talent') : farmText('Broń', 'Weapon')) + ' · ' + item.region + ' · ' + item.label),
        el('b', open ? 'farm-ready' : 'farm-wait', open ? farmText('dziś', 'today') : farmText('za ', 'in ') + farmNextOpenIn(item.group, day) + farmText(' d.', ' d.'))
      );
      list.append(row);
    });
    panel.append(list);
  }

  panel.append(el('p', 'farm-note', farmText(
    'Dzień w grze zmienia się o 4:00 czasu serwera. Podświetlone komórki są dostępne dziś. Kliknij nazwę, żeby przypiąć serię.',
    'The in-game day changes at 4:00 server time. Highlighted cells are available today. Click a name to pin that series.'
  )));
  panel.append(farmLink(FARM_WIKI_URL, farmText('Które postacie używają której serii (wiki)', 'Which characters use which series (wiki)')));
  panel.append(farmLink(FARM_WEAPON_WIKI_URL, farmText('Materiały broni według regionu (wiki)', 'Weapon materials by region (wiki)')));
  return panel;
}

function farmCheckRow(checked, title, hint, onToggle) {
  const row = el('label', 'farm-check-row');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = checked;
  box.addEventListener('change', onToggle);
  const text = el('span');
  text.append(el('b', '', title));
  if (hint) text.append(el('small', '', hint));
  row.append(box, text);
  return row;
}

function farmRenderRoutes() {
  farmRefreshResets();
  const panel = el('div', 'farm-panel');
  panel.id = 'farm-panel-routes';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'farm-tab-routes');

  const daily = el('section', 'farm-card');
  daily.append(el('h3', 'farm-section-title', farmText('Checklist dnia', 'Daily checklist')));
  FARM_DAILY_TASKS.forEach((task) => {
    const row = farmCheckRow(!!farm.check.daily[task.id], farmText(task.pl, task.en), farmText(task.tipPl, task.tipEn), () => {
      farm.check.daily[task.id] = !farm.check.daily[task.id];
      if (!farm.check.daily[task.id]) delete farm.check.daily[task.id];
      farmSaveCheck();
      farmRender();
    });
    if (task.id === 'artifacts' || task.id === 'ore') {
      const map = farmButton('farm-action', farmText('Mapa', 'Map'));
      map.addEventListener('click', (event) => {
        event.preventDefault();
        farmOpenMap(task.id === 'ore' ? 'Crystal Chunk' : 'Artifact', task.id === 'ore' ? 'ore' : 'artifacts');
      });
      row.append(map);
    }
    daily.append(row);
  });
  const routeMaps = el('div', 'farm-filters');
  [
    ['artifacts', farmText('Fodder artefaktów', 'Artifact fodder')],
    ['ore', farmText('Kryształy i ruda', 'Crystal ore')],
    ['specialties', farmText('Specjały lokalne', 'Local specialties')],
    ['bosses', farmText('Bossowie', 'Bosses')],
    ['domains', farmText('Domeny', 'Domains')]
  ].forEach(([id, label]) => {
    const button = farmButton('farm-filter', label);
    button.addEventListener('click', () => farmOpenMap('', id));
    routeMaps.append(button);
  });
  daily.append(routeMaps);

  const weekly = el('section', 'farm-card');
  const claimed = FARM_WEEKLY_BOSSES.filter((boss) => farm.check.weekly[boss.id]).length;
  const discount = farmWeeklyDiscount(claimed);
  weekly.append(el('h3', 'farm-section-title', farmText('Bossowie tygodniowi', 'Weekly bosses')));
  weekly.append(el('p', 'farm-discount', farmText('Zniżka 3× 30 żywicy: zostało ', '3× 30-resin discount: ') + discount.discountedLeft + farmText(' · wydane w tym tygodniu: ', ' left · spent this week: ') + discount.spent + farmText(' żywicy · następny claim: ', ' resin · next claim: ') + discount.nextCost));
  FARM_WEEKLY_BOSSES.forEach((boss) => {
    weekly.append(farmCheckRow(!!farm.check.weekly[boss.id], farmText(boss.pl, boss.en), boss.region, () => {
      farm.check.weekly[boss.id] = !farm.check.weekly[boss.id];
      if (!farm.check.weekly[boss.id]) delete farm.check.weekly[boss.id];
      farmSaveCheck();
      farmRender();
    }));
  });

  const parametric = el('section', 'farm-card');
  const para = farmTimerState(farm.parametricAt, FARM_PARAMETRIC_MS);
  parametric.append(el('h3', 'farm-section-title', farmText('Parametric Transformer', 'Parametric Transformer')));
  const paraLive = el('p', 'farm-live', para.ready
    ? farmText('Gotowe — możesz użyć transformera.', 'Ready — you can use the transformer.')
    : farmText('Odnowienie za ', 'Ready in ') + farmSpan(para.left));
  paraLive.dataset.farmLive = 'parametric';
  const used = farmButton('farm-action', farmText('Użyto teraz', 'Used now'));
  used.addEventListener('click', () => {
    farm.parametricAt = Date.now();
    saveSetting('farmParametric', String(farm.parametricAt));
    farmRender();
  });
  parametric.append(paraLive, used, el('p', 'farm-note', farmText('Licznik startuje na 6 d 22 h od kliknięcia i zapisuje się w przeglądarce.', 'The timer starts at 6 d 22 h from the click and is saved in the browser.')));

  const specialties = el('section', 'farm-card');
  specialties.append(el('h3', 'farm-section-title', farmText('Specjały lokalne (48 h)', 'Local specialties (48 h)')));
  const tools = el('div', 'farm-toolbar');
  const search = document.createElement('input');
  search.type = 'search';
  search.value = farm.specialtyQuery;
  search.placeholder = farmText('Szukaj specjału…', 'Search a specialty…');
  search.setAttribute('aria-label', farmText('Szukaj specjału', 'Search a specialty'));
  search.addEventListener('input', () => {
    farm.specialtyQuery = search.value.slice(0, 80);
    farmRender();
    const again = farm.dialog.querySelector('.farm-toolbar input[type="search"]');
    if (again) {
      again.focus();
      again.setSelectionRange(again.value.length, again.value.length);
    }
  });
  const regions = [['all', farmText('Wszystkie regiony', 'All regions')]].concat(FARM_REGIONS.filter((region) => FARM_SPECIALTIES.some((item) => item.region === region.name)).map((region) => [region.name, region.name]));
  tools.append(search, farmSelect(regions, farm.specialtyRegion, (value) => {
    farm.specialtyRegion = value;
    farmRender();
  }));
  specialties.append(tools);

  const query = farm.specialtyQuery.trim().toLowerCase();
  FARM_SPECIALTIES.filter((item) => (farm.specialtyRegion === 'all' || item.region === farm.specialtyRegion) && (!query || item.name.toLowerCase().includes(query) || item.region.toLowerCase().includes(query))).forEach((item) => {
    const row = el('div', 'farm-specialty');
    const timer = farmTimerState(farm.specialties[item.id], FARM_SPECIALTY_MS);
    const info = el('div');
    info.append(
      el('b', '', item.name),
      el('small', '', item.region + ' · ~' + item.yield + farmText(' / bieg · ', ' / run · ') + farmText(item.tipPl, item.tipEn))
    );
    const status = el('span', timer.ready ? 'farm-ready' : 'farm-wait', farm.specialties[item.id]
      ? (timer.ready ? farmText('Gotowe', 'Ready') : farmSpan(timer.left))
      : farmText('Niezebrane', 'Not collected'));
    status.dataset.farmLive = 'spec:' + item.id;
    const collect = farmButton('farm-action', farm.specialties[item.id] && !timer.ready ? farmText('Reset', 'Reset') : farmText('Zebrane', 'Collected'));
    collect.addEventListener('click', () => {
      if (farm.specialties[item.id] && !farmTimerState(farm.specialties[item.id], FARM_SPECIALTY_MS).ready) delete farm.specialties[item.id];
      else farm.specialties[item.id] = Date.now();
      farmSaveSpecialties();
      farmRender();
    });
    const map = farmButton('farm-action', farmText('Mapa', 'Map'));
    map.addEventListener('click', () => farmOpenMap(item.name, 'specialties'));
    const actions = el('div', 'farm-specialty-actions');
    actions.append(status, collect, map);
    row.append(info, actions);
    specialties.append(row);
  });

  panel.append(daily, weekly, parametric, specialties);
  return panel;
}

function farmInventoryBlock(title, labels, needKey, haveKey) {
  const card = el('section', 'farm-card');
  card.append(el('h3', 'farm-section-title', title));
  const grid = el('div', 'farm-inv-grid');
  labels.forEach((label, index) => {
    grid.append(farmField(farmText('Potrzeba: ', 'Need: ') + label, farmNumberInput(farm.inventory[needKey][index], 0, 99999, (value) => {
      farm.inventory[needKey][index] = value;
      farmSaveInventory();
      farmRender();
    })));
    grid.append(farmField(farmText('Masz: ', 'Have: ') + label, farmNumberInput(farm.inventory[haveKey][index], 0, 99999, (value) => {
      farm.inventory[haveKey][index] = value;
      farmSaveInventory();
      farmRender();
    })));
  });
  const craft = farmAlchemyCraft(farm.inventory[haveKey]);
  const missing = farmAlchemyMissing(farm.inventory[needKey], farm.inventory[haveKey]);
  card.append(grid);
  card.append(el('p', 'farm-note', farmText('Po alchemii 3→1 możesz mieć: ', 'After 3→1 alchemy you can hold: ') + craft.result.map((value, index) => labels[index] + ' ' + value).join(' · ')));
  card.append(el('p', 'farm-ready', farmText('Brakuje po craftingu: ', 'Still missing after crafting: ') + missing.map((value, index) => labels[index] + ' ' + value).join(' · ')));
  return { card, missing };
}

function farmRenderCalc() {
  const panel = el('div', 'farm-panel');
  panel.id = 'farm-panel-calc';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'farm-tab-calc');

  const character = farmCharacterPlan(farm.calc.charFrom, farm.calc.charFromAsc, farm.calc.charTo, farm.calc.charToAsc);
  const charCard = el('section', 'farm-card');
  charCard.append(el('h3', 'farm-section-title', farmText('Postać: poziom i ascencja 1→90', 'Character: level and ascension 1→90')));
  const charGrid = el('div', 'farm-inv-grid');
  charGrid.append(
    farmField(farmText('Obecny poziom', 'Current level'), farmSelect(farmLevelOptions(), farm.calc.charFrom, (value) => { farm.calc.charFrom = Number(value); farmSaveCalc(); farmRender(); })),
    farmField(farmText('Obecna ascencja', 'Current ascension'), farmSelect(farmAscOptions(), farm.calc.charFromAsc, (value) => { farm.calc.charFromAsc = Number(value); farmSaveCalc(); farmRender(); })),
    farmField(farmText('Cel: poziom', 'Target level'), farmSelect(farmLevelOptions(), farm.calc.charTo, (value) => { farm.calc.charTo = Number(value); farmSaveCalc(); farmRender(); })),
    farmField(farmText('Cel: ascencja', 'Target ascension'), farmSelect(farmAscOptions(), farm.calc.charToAsc, (value) => { farm.calc.charToAsc = Number(value); farmSaveCalc(); farmRender(); }))
  );
  charCard.append(charGrid);
  charCard.append(
    farmStat(farmText('Hero\'s Wit', 'Hero\'s Wit'), farmNumber(character.books)),
    farmStat('Mora', farmNumber(character.mora)),
    farmStat(farmText('Klejnoty (Sliver / Fragment / Chunk / Gem)', 'Gems (Sliver / Fragment / Chunk / Gem)'), character.gems.join(' / ')),
    farmStat(farmText('Dropy bossa świata', 'World boss drops'), farmNumber(character.boss)),
    farmStat(farmText('Specjały lokalne', 'Local specialties'), farmNumber(character.specialty)),
    farmStat(farmText('Zwykłe dropy', 'Common drops'), character.common.join(' / ')),
    farmStat(farmText('Szac. żywica bossów', 'Est. boss resin'), farmNumber(character.resin)),
    farmStat(farmText('Dni naturalnej żywicy', 'Natural resin days'), character.days.toFixed(1))
  );

  const weapon = farmWeaponPlan(farm.calc.weaponStar, farm.calc.weaponFrom, farm.calc.weaponFromAsc, farm.calc.weaponTo, farm.calc.weaponToAsc);
  const weaponCard = el('section', 'farm-card');
  weaponCard.append(el('h3', 'farm-section-title', farmText('Broń: poziom i ascencja 1→90', 'Weapon: level and ascension 1→90')));
  const weaponGrid = el('div', 'farm-inv-grid');
  weaponGrid.append(
    farmField(farmText('Rzadkość', 'Rarity'), farmSelect([[5, '5★'], [4, '4★']], farm.calc.weaponStar, (value) => { farm.calc.weaponStar = Number(value); farmSaveCalc(); farmRender(); })),
    farmField(farmText('Obecny poziom', 'Current level'), farmSelect(farmLevelOptions(), farm.calc.weaponFrom, (value) => { farm.calc.weaponFrom = Number(value); farmSaveCalc(); farmRender(); })),
    farmField(farmText('Obecna ascencja', 'Current ascension'), farmSelect(farmAscOptions(), farm.calc.weaponFromAsc, (value) => { farm.calc.weaponFromAsc = Number(value); farmSaveCalc(); farmRender(); })),
    farmField(farmText('Cel: poziom', 'Target level'), farmSelect(farmLevelOptions(), farm.calc.weaponTo, (value) => { farm.calc.weaponTo = Number(value); farmSaveCalc(); farmRender(); })),
    farmField(farmText('Cel: ascencja', 'Target ascension'), farmSelect(farmAscOptions(), farm.calc.weaponToAsc, (value) => { farm.calc.weaponToAsc = Number(value); farmSaveCalc(); farmRender(); }))
  );
  weaponCard.append(weaponGrid);
  weaponCard.append(
    farmStat(farmText('Mystic Enhancement Ore', 'Mystic Enhancement Ore'), farmNumber(weapon.ores)),
    farmStat('Mora', farmNumber(weapon.mora)),
    farmStat(farmText('Materiały domeny (zielony / niebieski / fiolet / złoty)', 'Domain mats (green / blue / purple / gold)'), weapon.mats.join(' / ')),
    farmStat(farmText('Dropy elitarne', 'Elite drops'), weapon.elite.join(' / ')),
    farmStat(farmText('Zwykłe dropy', 'Common drops'), weapon.common.join(' / ')),
    farmStat(farmText('Szac. żywica domeny', 'Est. domain resin'), farmNumber(weapon.resin)),
    farmStat(farmText('Dni naturalnej żywicy', 'Natural resin days'), weapon.days.toFixed(1))
  );

  const books = farmInventoryBlock(farmText('Książki talentów + alchemia 3→1', 'Talent books + 3→1 alchemy'), [farmText('Nauki', 'Teachings'), farmText('Wskazówki', 'Guides'), farmText('Filozofie', 'Philosophies')], 'booksNeed', 'booksHave');
  const bookRuns = farmRunsForValue(farmTierValue(books.missing), FARM_DROP_TALENT);
  books.card.append(
    farmStat(farmText('Szac. biegi domeny', 'Est. domain runs'), farmNumber(bookRuns)),
    farmStat(farmText('Żywica', 'Resin'), farmNumber(bookRuns * FARM_DOMAIN_RESIN)),
    farmStat(farmText('Dni (180 żywicy)', 'Days (180 resin)'), (bookRuns * FARM_DOMAIN_RESIN / FARM_RESIN_PER_DAY).toFixed(1))
  );

  const mats = farmInventoryBlock(farmText('Materiały broni + alchemia 3→1', 'Weapon materials + 3→1 alchemy'), [farmText('Zielone', 'Green'), farmText('Niebieskie', 'Blue'), farmText('Fioletowe', 'Purple'), farmText('Złote', 'Gold')], 'weaponNeed', 'weaponHave');
  const matRuns = farmRunsForValue(farmTierValue(mats.missing), FARM_DROP_WEAPON);
  mats.card.append(
    farmStat(farmText('Szac. biegi domeny', 'Est. domain runs'), farmNumber(matRuns)),
    farmStat(farmText('Żywica', 'Resin'), farmNumber(matRuns * FARM_DOMAIN_RESIN)),
    farmStat(farmText('Dni (180 żywicy)', 'Days (180 resin)'), (matRuns * FARM_DOMAIN_RESIN / FARM_RESIN_PER_DAY).toFixed(1))
  );

  const gems = farmInventoryBlock(farmText('Klejnoty żywiołu + alchemia 3→1', 'Elemental gems + 3→1 alchemy'), ['Sliver', 'Fragment', 'Chunk', 'Gemstone'], 'gemNeed', 'gemHave');
  const gemRuns = farmRunsForValue(farmTierValue(gems.missing), FARM_DROP_GEM);
  gems.card.append(
    farmStat(farmText('Szac. biegi bossa', 'Est. boss runs'), farmNumber(gemRuns)),
    farmStat(farmText('Żywica', 'Resin'), farmNumber(gemRuns * FARM_BOSS_RESIN)),
    farmStat(farmText('Dni (180 żywicy)', 'Days (180 resin)'), (gemRuns * FARM_BOSS_RESIN / FARM_RESIN_PER_DAY).toFixed(1))
  );

  farm.resinGoalFromCalc = character.resin + weapon.resin + bookRuns * FARM_DOMAIN_RESIN + matRuns * FARM_DOMAIN_RESIN + gemRuns * FARM_BOSS_RESIN;

  const resin = farmResinPlan(farm.calc);
  const resinCard = el('section', 'farm-card');
  resinCard.append(el('h3', 'farm-section-title', farmText('Planer żywicy', 'Resin planner')));
  const resinGrid = el('div', 'farm-inv-grid');
  resinGrid.append(
    farmField(farmText('Original Resin (0–200)', 'Original Resin (0–200)'), farmNumberInput(farm.calc.original, 0, 200, (value) => { farm.calc.original = value; farmSaveCalc(); farmRender(); })),
    farmField(farmText('Condensed (0–5)', 'Condensed (0–5)'), farmNumberInput(farm.calc.condensed, 0, 5, (value) => { farm.calc.condensed = value; farmSaveCalc(); farmRender(); })),
    farmField(farmText('Fragile (×60)', 'Fragile (×60)'), farmNumberInput(farm.calc.fragile, 0, 999, (value) => { farm.calc.fragile = value; farmSaveCalc(); farmRender(); })),
    farmField(farmText('Transient (×60)', 'Transient (×60)'), farmNumberInput(farm.calc.transient, 0, 999, (value) => { farm.calc.transient = value; farmSaveCalc(); farmRender(); })),
    farmField(farmText('Cel żywicy', 'Resin goal'), farmNumberInput(farm.calc.target, 0, 9999, (value) => { farm.calc.target = value; farmSaveCalc(); farmRender(); }))
  );
  const presets = el('div', 'farm-filters');
  [160, 200].forEach((preset) => {
    const button = farmButton('farm-filter', String(preset));
    button.addEventListener('click', () => { farm.calc.target = preset; farmSaveCalc(); farmRender(); });
    presets.append(button);
  });
  const useCalc = farmButton('farm-filter', farmText('Użyj sumy kalkulatora', 'Use calculator total'));
  useCalc.addEventListener('click', () => { farm.calc.target = farm.resinGoalFromCalc; farmSaveCalc(); farmRender(); });
  presets.append(useCalc);
  const readyClock = new Date(resin.readyAt).toLocaleTimeString(state.lang === 'pl' ? 'pl-PL' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  resinCard.append(resinGrid, presets);
  resinCard.append(
    farmStat(farmText('Łączna żywica efektywna', 'Total effective resin'), farmNumber(resin.total)),
    farmStat(farmText('Original Resin osiągnie cel', 'Original Resin reaches the goal'), resin.originalMissing ? farmSpan(resin.etaMs) + ' · ' + readyClock : farmText('już teraz', 'already')),
    farmStat(farmText('Brakuje do celu', 'Still missing for the goal'), farmNumber(resin.remaining)),
    farmStat(farmText('Dni / biegi domen (20) / bossów (40)', 'Days / domain runs (20) / boss runs (40)'), resin.days.toFixed(1) + ' / ' + resin.domainRuns + ' / ' + resin.bossRuns)
  );
  resinCard.append(el('p', 'farm-note', farmText(
    'Szacunki biegów zakładają najwyższy poziom domeny / WL8 i średnie dropy z wiki. Condensed = 40, Fragile i Transient = 60.',
    'Run estimates assume the highest domain level / WL8 and wiki average drops. Condensed = 40, Fragile and Transient = 60.'
  )));

  farmRefreshResets();
  const claimed = FARM_WEEKLY_BOSSES.filter((boss) => farm.check && farm.check.weekly[boss.id]).length;
  const budget = farmWeeklyBudget(farm.week, claimed, Date.now(), farm.server);
  const weekCard = el('section', 'farm-card');
  weekCard.append(el('h3', 'farm-section-title', farmText('Tygodniowy budżet żywicy (1260)', 'Weekly resin budget (1260)')));
  weekCard.append(el('p', 'farm-note', farmText(
    'Naturalna żywica: 1260 / tydzień. Bossowie tygodniowi biorą koszt z checklisty (3×30, potem 60). Resztę rozdzielasz poniżej.',
    'Natural resin: 1260 / week. Weekly bosses use the checklist cost (3×30, then 60). Allocate the rest below.'
  )));
  const weekGrid = el('div', 'farm-inv-grid');
  const weekFields = [
    ['talent', farmText('Domeny talentów (żywica)', 'Talent domains (resin)'), 0, 9999],
    ['weapon', farmText('Domeny broni (żywica)', 'Weapon domains (resin)'), 0, 9999],
    ['world', farmText('Bossowie świata (żywica)', 'World bosses (resin)'), 0, 9999],
    ['leyMora', farmText('Ley Line: Mora', 'Ley Line: Mora'), 0, 9999],
    ['leyExp', farmText('Ley Line: EXP', 'Ley Line: EXP'), 0, 9999],
    ['artifacts', farmText('Domeny artefaktów (żywica)', 'Artifact domains (resin)'), 0, 9999],
    ['fragile', farmText('Fragile Resin (×60)', 'Fragile Resin (×60)'), 0, 999],
    ['transient', farmText('Transient Resin (×60)', 'Transient Resin (×60)'), 0, 999]
  ];
  weekFields.forEach(([key, label, min, max]) => {
    weekGrid.append(farmField(label, farmNumberInput(farm.week[key], min, max, (value) => {
      farm.week[key] = value;
      farmSaveWeek();
      farmRender();
    })));
  });
  const condensedToggle = farmButton('farm-filter' + (farm.week.condensed ? ' active' : ''), farm.week.condensed
    ? farmText('Condensed 40: włączone', 'Condensed 40: on')
    : farmText('Condensed 40: wyłączone', 'Condensed 40: off'));
  condensedToggle.setAttribute('aria-pressed', farm.week.condensed ? 'true' : 'false');
  condensedToggle.addEventListener('click', () => {
    farm.week.condensed = !farm.week.condensed;
    farmSaveWeek();
    farmRender();
  });
  weekCard.append(weekGrid, condensedToggle);
  weekCard.append(
    farmStat(farmText('Budżet tygodnia', 'Weekly budget'), farmNumber(budget.budget) + farmText(' (naturalna ', ' (natural ') + budget.natural + farmText(' + bonus ', ' + bonus ') + budget.bonus + ')'),
    farmStat(farmText('Bossowie tygodniowi (z checklisty)', 'Weekly bosses (from checklist)'), budget.bosses.claimed + ' · ' + farmNumber(budget.bosses.spent) + farmText(' żywicy', ' resin')),
    farmStat(farmText('Przydzielone', 'Allocated'), farmNumber(budget.allocated)),
    farmStat(farmText('Pozostała żywica tygodnia', 'Remaining weekly resin'), farmNumber(budget.remaining)),
    farmStat(farmText('Crafty Condensed Resin', 'Condensed Resin crafts'), farmNumber(budget.condensedCrafts)),
    farmStat(farmText('Tempo dzienne (budżet / 7)', 'Daily pacing (budget / 7)'), budget.dailyPace.toFixed(1)),
    farmStat(farmText('Tempo z pozostałej żywicy', 'Pace from remaining resin'), Math.max(0, budget.remainingPace).toFixed(1) + farmText(' / dzień · zostało ', ' / day · ') + budget.daysLeft + farmText(' d.', ' d left'))
  );
  const runLabel = farm.week.condensed
    ? farmText('Biegi przy Condensed 40: talenty / broń / artefakty / bossowie świata / ley Mora / ley EXP', 'Runs at Condensed 40: talents / weapons / artifacts / world bosses / ley Mora / ley EXP')
    : farmText('Biegi przy 20/40: talenty / broń / artefakty / bossowie świata / ley Mora / ley EXP', 'Runs at 20/40: talents / weapons / artifacts / world bosses / ley Mora / ley EXP');
  weekCard.append(farmStat(runLabel, [
    farm.week.condensed ? budget.talentRuns40 : budget.talentRuns20,
    farm.week.condensed ? budget.weaponRuns40 : budget.weaponRuns20,
    farm.week.condensed ? budget.artifactRuns40 : budget.artifactRuns20,
    budget.worldRuns,
    budget.leyMoraRuns,
    budget.leyExpRuns
  ].join(' / ')));
  if (budget.over) {
    weekCard.append(el('p', 'farm-over', farmText(
      'Przekroczono budżet tygodnia o ' + farmNumber(Math.abs(budget.remaining)) + ' żywicy. Zmniejsz przydział albo dodaj Fragile / Transient.',
      'Weekly budget exceeded by ' + farmNumber(Math.abs(budget.remaining)) + ' resin. Lower an allocation or add Fragile / Transient resin.'
    )));
  }

  panel.append(weekCard, charCard, weaponCard, books.card, mats.card, gems.card, resinCard);
  return panel;
}

function farmTick() {
  if (!farm.open || !farm.dialog) return;
  const day = farmGameDay();
  if (day !== farm.lastDay) {
    farmRender();
    return;
  }
  farmRefreshResets();
  const reset = farm.dialog.querySelector('[data-farm-live="reset"]');
  if (reset) reset.textContent = farmText('Reset dzienny za ', 'Daily reset in ') + farmSpan(farmNextResetMs(Date.now(), farm.server, false));
  const parametric = farm.dialog.querySelector('[data-farm-live="parametric"]');
  if (parametric) {
    const para = farmTimerState(farm.parametricAt, FARM_PARAMETRIC_MS);
    parametric.textContent = para.ready ? farmText('Gotowe — możesz użyć transformera.', 'Ready — you can use the transformer.') : farmText('Odnowienie za ', 'Ready in ') + farmSpan(para.left);
  }
  farm.dialog.querySelectorAll('[data-farm-live^="spec:"]').forEach((node) => {
    const id = node.dataset.farmLive.slice(5);
    if (!farm.specialties[id]) return;
    const timer = farmTimerState(farm.specialties[id], FARM_SPECIALTY_MS);
    node.textContent = timer.ready ? farmText('Gotowe', 'Ready') : farmSpan(timer.left);
    node.className = timer.ready ? 'farm-ready' : 'farm-wait';
  });
}

function farmRender() {
  if (!farm.dialog) return;
  farmLoadKeepUi();
  const day = farmGameDay();
  const group = farmGroupOf(day);
  farm.lastDay = day;
  farm.dialog.textContent = '';

  const header = el('div', 'farm-header');
  const title = el('h2', 'farm-title');
  title.id = 'farm-title';
  title.append(icon('calendar-days'), document.createTextNode(farmText('Plan farmienia', 'Farming plan')));
  const close = farmButton('farm-close', '');
  close.append(icon('x'), document.createTextNode(farmText('Zamknij', 'Close')));
  close.addEventListener('click', farmClose);
  header.append(title, close);

  const sub = el('p', 'farm-subtitle', farmText('Domeny, route\'y, kalkulatory i żywica', 'Domains, routes, calculators, and resin'));

  const serverRow = el('div', 'farm-server');
  const serverLabel = el('label', 'farm-server-label');
  serverLabel.append(icon('server'), el('span', '', farmText('Serwer gry', 'Game server')));
  const select = document.createElement('select');
  select.setAttribute('aria-label', farmText('Serwer gry', 'Game server'));
  FARM_SERVERS.forEach((item) => {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = farmText(item.pl, item.en);
    option.selected = item.id === farm.server;
    select.append(option);
  });
  select.addEventListener('change', () => {
    farm.server = select.value;
    saveSetting('farmServer', farm.server);
    farmRefreshResets();
    farmRender();
  });
  serverLabel.append(select);
  const reset = el('p', 'farm-reset');
  reset.dataset.farmLive = 'reset';
  reset.textContent = farmText('Reset dzienny za ', 'Daily reset in ') + farmSpan(farmNextResetMs(Date.now(), farm.server, false));
  serverRow.append(serverLabel, reset);

  const tabs = el('div', 'farm-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', farmText('Sekcje farmienia', 'Farming sections'));
  FARM_TABS.forEach((tab) => {
    const button = farmButton('farm-tab' + (farm.tab === tab.id ? ' active' : ''), '');
    button.id = 'farm-tab-' + tab.id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', 'farm-panel-' + tab.id);
    button.setAttribute('aria-selected', farm.tab === tab.id ? 'true' : 'false');
    button.tabIndex = farm.tab === tab.id ? 0 : -1;
    button.append(icon(tab.icon), document.createTextNode(farmText(tab.pl, tab.en)));
    button.addEventListener('click', () => {
      farm.tab = tab.id;
      saveSetting('farmTab', farm.tab);
      farmRender();
    });
    button.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const index = FARM_TABS.findIndex((item) => item.id === farm.tab);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? FARM_TABS.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + FARM_TABS.length) % FARM_TABS.length;
      farm.tab = FARM_TABS[next].id;
      saveSetting('farmTab', farm.tab);
      farmRender();
      const focus = farm.dialog.querySelector('#farm-tab-' + farm.tab);
      if (focus) focus.focus();
    });
    tabs.append(button);
  });

  const body = farm.tab === 'routes' ? farmRenderRoutes() : farm.tab === 'calc' ? farmRenderCalc() : farmRenderDomains(day, group);
  farm.dialog.append(header, sub, serverRow, tabs, body);
}

function farmLoadKeepUi() {
  if (!farm.calc || !farm.week) farmLoadState();
  else farmRefreshResets();
}

function farmClose() {
  farm.open = false;
  if (farm.timer) {
    clearInterval(farm.timer);
    farm.timer = null;
  }
  if (farm.overlay) farm.overlay.classList.remove('open');
  document.body.classList.remove('farm-open');
}

function farmOpen() {
  if (!farm.overlay) return;
  farm.open = true;
  farmLoadState();
  farmRender();
  farm.overlay.classList.add('open');
  document.body.classList.add('farm-open');
  const close = farm.dialog.querySelector('.farm-close');
  if (close) close.focus();
  if (farm.timer) clearInterval(farm.timer);
  farm.timer = setInterval(farmTick, 1000);
}

function buildFarm() {
  farmLoadState();
  farm.overlay = el('div', 'farm-overlay');
  farm.dialog = el('div', 'farm-dialog');
  farm.dialog.setAttribute('role', 'dialog');
  farm.dialog.setAttribute('aria-modal', 'true');
  farm.dialog.setAttribute('aria-labelledby', 'farm-title');
  farm.overlay.append(farm.dialog);
  farm.overlay.addEventListener('click', (event) => {
    if (event.target === farm.overlay) farmClose();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && farm.open) farmClose();
  });
  document.body.append(farm.overlay);
  languageHooks.push(() => {
    if (farm.open) farmRender();
  });
}

if (typeof document !== 'undefined' && typeof el === 'function' && typeof languageHooks !== 'undefined') {
  buildFarm();
}
