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

function farmSafeUrl(url) {
  try {
    const parsed = new URL(String(url));
    return parsed.protocol === 'https:' ? parsed.href : '';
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

function farmOpenMap(name) {
  const clean = String(name || '').replace(/[^A-Za-z0-9 ,'\-().:+&!]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (typeof mapDockOpen === 'function') {
    try {
      farmClose();
      if (typeof dock === 'object' && dock) dock.searchNames = clean;
      mapDockOpen();
      if (typeof setMapMode === 'function' && clean) setMapMode('search');
      return;
    } catch (error) {
      console.warn(error);
    }
  }
  const url = farmSafeUrl(clean ? FARM_MAP_SEARCH + encodeURIComponent(clean) : FARM_HOYOLAB_MAP);
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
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
  panel.append(filters, farmTodayCard(day, group));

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
    daily.append(farmCheckRow(!!farm.check.daily[task.id], farmText(task.pl, task.en), farmText(task.tipPl, task.tipEn), () => {
      farm.check.daily[task.id] = !farm.check.daily[task.id];
      if (!farm.check.daily[task.id]) delete farm.check.daily[task.id];
      farmSaveCheck();
      farmRender();
    }));
  });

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
    map.addEventListener('click', () => farmOpenMap(item.name));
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

  panel.append(charCard, weaponCard, books.card, mats.card, gems.card, resinCard);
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
  if (!farm.calc) farmLoadState();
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
