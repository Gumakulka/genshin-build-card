/* Eksport aktualnej gabloty Enka do formatu GOOD v2 (Genshin Optimizer).
   Klucze GOOD biorą angielskie nazwy ze store.loc.en. Talenty zapisujemy jako poziomy bazowe. */
const GOOD_SOURCE = 'Genshin Build Card';
const GOOD_TRAVELER_IDS = { 10000005: true, 10000007: true };
const GOOD_ELEMENT_NAME = {
  Wind: 'Anemo', Rock: 'Geo', Electric: 'Electro', Grass: 'Dendro',
  Water: 'Hydro', Fire: 'Pyro', Ice: 'Cryo',
  anemo: 'Anemo', geo: 'Geo', electro: 'Electro', dendro: 'Dendro',
  hydro: 'Hydro', pyro: 'Pyro', cryo: 'Cryo'
};
const GOOD_SLOT = {
  EQUIP_BRACER: 'flower',
  EQUIP_NECKLACE: 'plume',
  EQUIP_SHOES: 'sands',
  EQUIP_RING: 'goblet',
  EQUIP_DRESS: 'circlet'
};
const GOOD_STAT = {
  FIGHT_PROP_HP: 'hp',
  FIGHT_PROP_HP_PERCENT: 'hp_',
  FIGHT_PROP_ATTACK: 'atk',
  FIGHT_PROP_ATTACK_PERCENT: 'atk_',
  FIGHT_PROP_DEFENSE: 'def',
  FIGHT_PROP_DEFENSE_PERCENT: 'def_',
  FIGHT_PROP_ELEMENT_MASTERY: 'eleMas',
  FIGHT_PROP_CHARGE_EFFICIENCY: 'enerRech_',
  FIGHT_PROP_CRITICAL: 'critRate_',
  FIGHT_PROP_CRITICAL_HURT: 'critDMG_',
  FIGHT_PROP_HEAL_ADD: 'heal_',
  FIGHT_PROP_PHYSICAL_ADD_HURT: 'physical_dmg_',
  FIGHT_PROP_FIRE_ADD_HURT: 'pyro_dmg_',
  FIGHT_PROP_ELEC_ADD_HURT: 'electro_dmg_',
  FIGHT_PROP_WATER_ADD_HURT: 'hydro_dmg_',
  FIGHT_PROP_WIND_ADD_HURT: 'anemo_dmg_',
  FIGHT_PROP_ICE_ADD_HURT: 'cryo_dmg_',
  FIGHT_PROP_ROCK_ADD_HURT: 'geo_dmg_',
  FIGHT_PROP_GRASS_ADD_HURT: 'dendro_dmg_'
};
/* Enka locs.json bywa niepełny, więc zestaw i broń mają zapasowe mapowanie po ID. */
const GOOD_SET_BY_ID = {
  10001: 'ResolutionOfSojourner', 10002: 'BraveHeart', 10003: 'DefendersWill', 10004: 'TinyMiracle',
  10005: 'Berserker', 10006: 'MartialArtist', 10007: 'Instructor', 10008: 'Gambler', 10009: 'TheExile',
  10010: 'Adventurer', 10011: 'LuckyDog', 10012: 'Scholar', 10013: 'TravelingDoctor',
  14001: 'BlizzardStrayer', 14002: 'Thundersoother', 14003: 'Lavawalker', 14004: 'MaidenBeloved',
  15001: 'GladiatorsFinale', 15002: 'ViridescentVenerer', 15003: 'WanderersTroupe', 15005: 'ThunderingFury',
  15006: 'CrimsonWitchOfFlames', 15007: 'NoblesseOblige', 15008: 'BloodstainedChivalry',
  15009: 'PrayersForIllumination', 15010: 'PrayersForDestiny', 15011: 'PrayersForWisdom', 15013: 'PrayersToSpringtime',
  15014: 'ArchaicPetra', 15015: 'RetracingBolide', 15016: 'HeartOfDepth', 15017: 'TenacityOfTheMillelith',
  15018: 'PaleFlame', 15019: 'ShimenawasReminiscence', 15020: 'EmblemOfSeveredFate', 15021: 'HuskOfOpulentDreams',
  15022: 'OceanHuedClam', 15023: 'VermillionHereafter', 15024: 'EchoesOfAnOffering', 15025: 'DeepwoodMemories',
  15026: 'GildedDreams', 15027: 'DesertPavilionChronicle', 15028: 'FlowerOfParadiseLost', 15029: 'NymphsDream',
  15030: 'VourukashasGlow', 15031: 'MarechausseeHunter', 15032: 'GoldenTroupe', 15033: 'SongOfDaysPast',
  15034: 'NighttimeWhispersInTheEchoingWoods', 15035: 'FragmentOfHarmonicWhimsy', 15036: 'UnfinishedReverie',
  15037: 'ScrollOfTheHeroOfCinderCity', 15038: 'ObsidianCodex', 15039: 'LongNightsOath',
  15040: 'FinaleOfTheDeepGalleries', 15041: 'NightOfTheSkysUnveiling', 15042: 'SilkenMoonsSerenade',
  15043: 'AubadeOfMorningstarAndMoon', 15044: 'ADayCarvedFromRisingWinds', 15045: 'CelestialGift',
  15046: 'DisenchantmentInDeepShadow', 15047: 'ScarletProof', 15048: 'HeartOfTheFurnace',
  15049: 'EpochalAdvent', 15050: 'EmpyreanSojourn'
};
const GOOD_WEAPON_BY_ID = {
  11101: 'DullBlade', 11201: 'SilverSword', 11301: 'CoolSteel', 11302: 'HarbingerOfDawn', 11303: 'TravelersHandySword',
  11304: 'DarkIronSword', 11305: 'FilletBlade', 11306: 'SkyriderSword', 11401: 'FavoniusSword', 11402: 'TheFlute',
  11403: 'SacrificialSword', 11404: 'RoyalLongsword', 11405: 'LionsRoar', 11406: 'PrototypeRancour', 11407: 'IronSting',
  11408: 'BlackcliffLongsword', 11409: 'TheBlackSword', 11410: 'TheAlleyFlash', 11412: 'SwordOfDescension',
  11413: 'FesteringDesire', 11414: 'AmenomaKageuchi', 11415: 'CinnabarSpindle', 11416: 'KagotsurubeIsshin',
  11417: 'SapwoodBlade', 11418: 'XiphosMoonlight', 11422: 'ToukabouShigure', 11424: 'WolfFang', 11425: 'FinaleOfTheDeep',
  11426: 'FleuveCendreFerryman', 11427: 'TheDockhandsAssistant', 11428: 'SwordOfNarzissenkreuz', 11430: 'SturdyBone',
  11431: 'FluteOfEzpitzal', 11432: 'CalamityOfEshu', 11433: 'SerenitysCall', 11434: 'MoonweaversDawn',
  11435: 'HereticsMoltenBlade', 11436: 'Emberwell', 11437: 'NewBough', 11438: 'SilverLight', 11501: 'AquilaFavonia',
  11502: 'SkywardBlade', 11503: 'FreedomSworn', 11504: 'SummitShaper', 11505: 'PrimordialJadeCutter',
  11509: 'MistsplitterReforged', 11510: 'HaranGeppakuFutsu', 11511: 'KeyOfKhajNisut', 11512: 'LightOfFoliarIncision',
  11513: 'SplendorOfTranquilWaters', 11514: 'UrakuMisugiri', 11515: 'Absolution', 11516: 'PeakPatrolSong',
  11517: 'Azurelight', 11518: 'AthameArtis', 11519: 'LightbearingMoonshard', 11520: 'WhitelakeFrostfeather',
  11521: 'ExaiphanesBlade', 11522: 'BeyondTheChrysalis', 12101: 'WasterGreatsword', 12201: 'OldMercsPal',
  12301: 'FerrousShadow', 12302: 'BloodtaintedGreatsword', 12303: 'WhiteIronGreatsword', 12305: 'DebateClub',
  12306: 'SkyriderGreatsword', 12401: 'FavoniusGreatsword', 12402: 'TheBell', 12403: 'SacrificialGreatsword',
  12404: 'RoyalGreatsword', 12405: 'Rainslasher', 12406: 'PrototypeArchaic', 12407: 'Whiteblind',
  12408: 'BlackcliffSlasher', 12409: 'SerpentSpine', 12410: 'LithicBlade', 12411: 'SnowTombedStarsilver',
  12412: 'LuxuriousSeaLord', 12414: 'KatsuragikiriNagamasa', 12415: 'MakhairaAquamarine', 12416: 'Akuoumaru',
  12417: 'ForestRegalia', 12418: 'MailedFlower', 12424: 'TalkingStick', 12425: 'TidalShadow',
  12426: 'UltimateOverlordsMegaMagicSword', 12427: 'PortablePowerSaw', 12430: 'FruitfulHook', 12431: 'EarthShaker',
  12432: 'FlameForgedInsight', 12433: 'MasterKey', 12435: 'ForgedByTheGoldenMelody', 12436: 'BladeOfAtonement',
  12438: 'BlazingLionfang', 12501: 'SkywardPride', 12502: 'WolfsGravestone', 12503: 'SongOfBrokenPines',
  12504: 'TheUnforged', 12510: 'RedhornStonethresher', 12511: 'BeaconOfTheReedSea', 12512: 'Verdict',
  12513: 'FangOfTheMountainKing', 12514: 'AThousandBlazingSuns', 12515: 'GestOfTheMightyWolf',
  12516: 'ATeaspoonOfTranscendence', 12517: 'TorrentsOfSpring', 13101: 'BeginnersProtector', 13201: 'IronPoint',
  13301: 'WhiteTassel', 13302: 'Halberd', 13303: 'BlackTassel', 13401: 'DragonsBane', 13402: 'PrototypeStarglitter',
  13403: 'CrescentPike', 13404: 'BlackcliffPole', 13405: 'Deathmatch', 13406: 'LithicSpear', 13407: 'FavoniusLance',
  13408: 'RoyalSpear', 13409: 'DragonspineSpear', 13414: 'KitainCrossSpear', 13415: 'TheCatch', 13416: 'WavebreakersFin',
  13417: 'Moonpiercer', 13419: 'MissiveWindspear', 13424: 'BalladOfTheFjords', 13425: 'RightfulReward',
  13426: 'DialoguesOfTheDesertSages', 13427: 'ProspectorsDrill', 13430: 'MountainBracingBolt',
  13431: 'FootprintOfTheRainbow', 13432: 'TamayurateiNoOhanashi', 13433: 'ProspectorsShovel', 13434: 'SacrificersStaff',
  13435: 'Frostbreath', 13436: 'SongOfTheVigil', 13501: 'StaffOfHoma', 13502: 'SkywardSpine', 13504: 'VortexVanquisher',
  13505: 'PrimordialJadeWingedSpear', 13507: 'CalamityQueller', 13509: 'EngulfingLightning',
  13511: 'StaffOfTheScarletSands', 13512: 'CrimsonMoonsSemblance', 13513: 'LumidouceElegy', 13514: 'SymphonistOfScents',
  13515: 'FracturedHalo', 13516: 'BloodsoakedRuins', 13517: 'DisasterAndRemorse', 14101: 'ApprenticesNotes',
  14201: 'PocketGrimoire', 14301: 'MagicGuide', 14302: 'ThrillingTalesOfDragonSlayers', 14303: 'OtherworldlyStory',
  14304: 'EmeraldOrb', 14305: 'TwinNephrite', 14401: 'FavoniusCodex', 14402: 'TheWidsith', 14403: 'SacrificialFragments',
  14404: 'RoyalGrimoire', 14405: 'SolarPearl', 14406: 'PrototypeAmber', 14407: 'MappaMare', 14408: 'BlackcliffAgate',
  14409: 'EyeOfPerception', 14410: 'WineAndSong', 14412: 'Frostbearer', 14413: 'DodocoTales', 14414: 'HakushinRing',
  14415: 'OathswornEye', 14416: 'WanderingEvenstar', 14417: 'FruitOfFulfillment', 14424: 'SacrificialJade',
  14425: 'FlowingPurity', 14426: 'BalladOfTheBoundlessBlue', 14427: 'AshGravenDrinkingHorn', 14430: 'WaveridingWhirl',
  14431: 'RingOfYaxche', 14432: 'EtherlightSpindlelute', 14433: 'BlackmarrowLantern', 14434: 'DawningFrost',
  14435: 'ClashOfKings', 14436: 'EchoesOfTheHeart', 14437: 'WintersHeavyHeart', 14501: 'SkywardAtlas',
  14502: 'LostPrayerToTheSacredWinds', 14504: 'MemoryOfDust', 14505: 'JadefallsSplendor', 14506: 'EverlastingMoonglow',
  14509: 'KagurasVerity', 14511: 'AThousandFloatingDreams', 14512: 'TulaytullahsRemembrance', 14513: 'CashflowSupervision',
  14514: 'TomeOfTheEternalFlow', 14515: 'CranesEchoingCall', 14516: 'SurfsUp', 14517: 'StarcallersWatch',
  14518: 'SunnyMorningSleepIn', 14519: 'VividNotions', 14520: 'NightweaversLookingGlass', 14521: 'ReliquaryOfTruth',
  14522: 'NocturnesCurtainCall', 14523: 'AngelosHeptades', 14524: 'HymnOfTheMaelstrom', 14525: 'StarsealedEdict',
  15101: 'HuntersBow', 15201: 'SeasonedHuntersBow', 15301: 'RavenBow', 15302: 'SharpshootersOath', 15303: 'RecurveBow',
  15304: 'Slingshot', 15305: 'Messenger', 15401: 'FavoniusWarbow', 15402: 'TheStringless', 15403: 'SacrificialBow',
  15404: 'RoyalBow', 15405: 'Rust', 15406: 'PrototypeCrescent', 15407: 'CompoundBow', 15408: 'BlackcliffWarbow',
  15409: 'TheViridescentHunt', 15410: 'AlleyHunter', 15411: 'FadingTwilight', 15412: 'MitternachtsWaltz',
  15413: 'WindblumeOde', 15414: 'Hamayumi', 15415: 'Predator', 15416: 'MouunsMoon', 15417: 'KingsSquire',
  15418: 'EndOfTheLine', 15419: 'IbisPiercer', 15424: 'ScionOfTheBlazingSun', 15425: 'SongOfStillness',
  15426: 'Cloudforged', 15427: 'RangeGauge', 15430: 'FlowerWreathedFeathers', 15431: 'ChainBreaker',
  15432: 'SequenceOfSolitude', 15433: 'SnareHook', 15434: 'RainbowSerpentsRainBow', 15435: 'JadeVista',
  15436: 'CovenantOfFrostAndSnow', 15437: 'BreezeborneRefrain', 15501: 'SkywardHarp', 15502: 'AmosBow',
  15503: 'ElegyForTheEnd', 15507: 'PolarStar', 15508: 'AquaSimulacra', 15509: 'ThunderingPulse', 15511: 'HuntersPath',
  15512: 'TheFirstGreatMagic', 15513: 'SilvershowerHeartstrings', 15514: 'AstralVulturesCrimsonPlumage',
  15515: 'TheDaybreakChronicles', 15516: 'GoldenFrostboundOath', 15517: 'Silverdawn'
};

const goodText = typeof langText === 'function' ? langText : function (pl, en) {
  return state.lang === 'pl' ? pl : en;
};

function goodEnglish(hash, store) {
  const table = store && store.loc && store.loc.en;
  if (!table || hash === undefined || hash === null) return null;
  const value = table[String(hash)];
  return typeof value === 'string' ? value : null;
}

function goodPascalKey(name) {
  return String(name || '')
    .replace(/['’]/g, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

function goodCharacterEnglish(character, store, details) {
  if (!character) return null;
  if (character.SideIconName && /PlayerBoy|PlayerGirl/.test(character.SideIconName)) return 'Traveler';
  const fromLoc = goodEnglish(character.NameTextMapHash, store);
  if (fromLoc) return fromLoc;
  const avatarId = (details && details.avatarId) || character.avatarId || character.id;
  if (typeof BUILD_CATALOGUE === 'object' && BUILD_CATALOGUE && BUILD_CATALOGUE.characters && avatarId && BUILD_CATALOGUE.characters[String(avatarId)]) {
    return BUILD_CATALOGUE.characters[String(avatarId)].name;
  }
  const raw = character.SideIconName ? character.SideIconName.replace('UI_AvatarIcon_Side_', '') : '';
  if (typeof NAME_FIX === 'object' && NAME_FIX[raw]) return NAME_FIX[raw];
  return raw || null;
}

function goodTravelerElement(character, details) {
  const depot = details && details.skillDepotId;
  if (depot && typeof BUILD_CATALOGUE === 'object' && BUILD_CATALOGUE && BUILD_CATALOGUE.travelerDepots) {
    const entry = BUILD_CATALOGUE.travelerDepots[String(depot)];
    if (entry && GOOD_ELEMENT_NAME[entry.element]) return GOOD_ELEMENT_NAME[entry.element];
  }
  const element = character && character.Element;
  return GOOD_ELEMENT_NAME[element] || 'Anemo';
}

function goodCharacterKey(character, store, details) {
  const english = goodCharacterEnglish(character, store, details);
  const avatarId = details && details.avatarId !== undefined ? Number(details.avatarId) : NaN;
  if (GOOD_TRAVELER_IDS[avatarId] || english === 'Traveler') {
    return 'Traveler' + goodTravelerElement(character, details);
  }
  return goodPascalKey(english);
}

function goodPropVal(details, key, fallback) {
  const entry = details && details.propMap && details.propMap[key];
  const value = entry && (entry.val !== undefined ? entry.val : entry.ival);
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function goodAscensionFromLevel(level) {
  if (level >= 80) return 6;
  if (level >= 70) return 5;
  if (level >= 60) return 4;
  if (level >= 50) return 3;
  if (level >= 40) return 2;
  if (level >= 20) return 1;
  return 0;
}

function goodTalentBase(details, character, skillId) {
  const levels = (details && details.skillLevelMap) || {};
  const extra = (details && details.proudSkillExtraLevelMap) || {};
  const proud = (character && character.ProudMap) || {};
  const raw = Number(levels[skillId]);
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const bonus = Number(extra[proud[skillId]]) || 0;
  /* Enka trzyma poziom bazowy w skillLevelMap. Jeśli payload złożył bonus konstelacji do mapy, odejmujemy go. */
  if (bonus > 0 && raw > 10) return Math.max(1, Math.min(15, raw - bonus));
  return Math.max(1, Math.min(15, raw));
}

function goodTalents(details, character) {
  const order = (character && character.SkillOrder) || [];
  const ids = order.slice(0, 3);
  while (ids.length < 3) ids.push(null);
  return {
    auto: goodTalentBase(details, character, ids[0]),
    skill: goodTalentBase(details, character, ids[1]),
    burst: goodTalentBase(details, character, ids[2])
  };
}

function goodStatKey(prop) {
  return GOOD_STAT[prop] || null;
}

function goodStatValue(prop, value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.round(number * 10) / 10;
}

function goodWeaponKey(item, store) {
  const flat = item && item.flat;
  if (!flat) return null;
  const hash = flat.nameTextMapHash !== undefined ? flat.nameTextMapHash : flat.nameTextHashMap;
  const fromLoc = goodPascalKey(goodEnglish(hash, store) || '');
  if (fromLoc) return fromLoc;
  return GOOD_WEAPON_BY_ID[item.itemId] || GOOD_WEAPON_BY_ID[String(item.itemId)] || null;
}

function goodSetId(item) {
  const flat = item && item.flat;
  if (flat && flat.setId) return String(flat.setId);
  const icon = flat && flat.icon ? String(flat.icon) : '';
  const match = /UI_RelicIcon_(\d+)_/.exec(icon);
  return match ? match[1] : '';
}

function goodSetKey(item, store) {
  const flat = item && item.flat;
  if (!flat) return null;
  const hash = flat.setNameTextMapHash !== undefined ? flat.setNameTextMapHash : flat.setNameTextHashMap;
  const fromLoc = goodPascalKey(goodEnglish(hash, store) || '');
  if (fromLoc) return fromLoc;
  const setId = goodSetId(item);
  return GOOD_SET_BY_ID[setId] || null;
}

function goodExportWeapon(item, store, location) {
  const key = goodWeaponKey(item, store);
  if (!key) return null;
  const weapon = item.weapon || {};
  const affix = weapon.affixMap ? Object.values(weapon.affixMap)[0] : 0;
  const level = Number(weapon.level) || 1;
  const ascension = Number.isFinite(Number(weapon.promoteLevel)) ? Number(weapon.promoteLevel) : goodAscensionFromLevel(level);
  return {
    key,
    level,
    ascension,
    refinement: Math.max(1, Math.min(5, (Number(affix) || 0) + 1)),
    location: location || '',
    lock: false
  };
}

function goodExportArtifact(item, store, location) {
  const flat = item && item.flat;
  if (!flat) return null;
  const setKey = goodSetKey(item, store);
  const slotKey = GOOD_SLOT[flat.equipType];
  const main = typeof statLine === 'function' ? statLine(flat.reliquaryMainstat) : null;
  const mainStatKey = main && goodStatKey(main.prop);
  if (!setKey || !slotKey || !mainStatKey) return null;
  const rawLevel = item.reliquary && item.reliquary.level ? Number(item.reliquary.level) : 1;
  const substats = [];
  (flat.reliquarySubstats || []).forEach((entry) => {
    const stat = typeof statLine === 'function' ? statLine(entry) : null;
    const key = stat && goodStatKey(stat.prop);
    if (!key) return;
    substats.push({ key, value: goodStatValue(stat.prop, stat.value) });
  });
  return {
    setKey,
    slotKey,
    level: Math.max(0, Math.min(20, rawLevel - 1)),
    rarity: Number(flat.rankLevel) || 5,
    mainStatKey,
    location: location || '',
    lock: false,
    substats
  };
}

function goodShowcaseList(data) {
  if (!data) return [];
  if (Array.isArray(data.avatarInfoList) && data.avatarInfoList.length) return data.avatarInfoList;
  return [];
}

function goodResolveCharacter(store, details) {
  if (!store || !details) return null;
  if (typeof resolveCharacter === 'function') return resolveCharacter(store, details.avatarId, details.skillDepotId);
  return store.characters ? store.characters[details.avatarId] || store.characters[String(details.avatarId)] || null : null;
}

function goodBuildExport(data, store) {
  const characters = [];
  const weapons = [];
  const artifacts = [];
  goodShowcaseList(data).forEach((details) => {
    if (!details || details.avatarId === undefined) return;
    const character = goodResolveCharacter(store, details);
    const key = goodCharacterKey(character, store, details);
    if (!key) return;
    const level = goodPropVal(details, '4001', 1);
    const ascension = goodPropVal(details, '1002', goodAscensionFromLevel(level));
    characters.push({
      key,
      level,
      constellation: (details.talentIdList || []).length,
      ascension,
      talent: goodTalents(details, character)
    });
    (details.equipList || []).forEach((item) => {
      if (!item || !item.flat) return;
      if (item.flat.itemType === 'ITEM_WEAPON') {
        const weapon = goodExportWeapon(item, store, key);
        if (weapon) weapons.push(weapon);
      } else if (item.flat.itemType === 'ITEM_RELIQUARY') {
        const artifact = goodExportArtifact(item, store, key);
        if (artifact) artifacts.push(artifact);
      }
    });
  });
  return {
    format: 'GOOD',
    version: 2,
    source: GOOD_SOURCE,
    characters,
    weapons,
    artifacts
  };
}

function goodCurrentExport() {
  if (!state.last || !state.last.data) return null;
  return goodBuildExport(state.last.data, state.last.store || {});
}

function goodExportJson(payload) {
  return JSON.stringify(payload, null, 2);
}

function goodDownloadName(data) {
  const uid = data && (data.uid || (data.playerInfo && data.playerInfo.uid));
  return 'genshin-good-' + (uid || (state.cacheUid || 'showcase')) + '.json';
}

async function goodCopyText(text, button, iconName, label) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
    else throw new Error('clipboard');
    button.replaceChildren(icon('check'), document.createTextNode(goodText('Skopiowano!', 'Copied!')));
  } catch (error) {
    button.replaceChildren(document.createTextNode(goodText('Nie udało się skopiować', 'Could not copy')));
  }
  setTimeout(() => {
    button.replaceChildren(icon(iconName), document.createTextNode(label));
  }, 2200);
}

function goodDownload(payload, data) {
  const blob = new Blob([goodExportJson(payload)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = goodDownloadName(data);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function goodActionButton(iconName, label, onClick) {
  const button = el('button', 'action-button');
  button.type = 'button';
  button.append(icon(iconName), document.createTextNode(label));
  button.addEventListener('click', onClick);
  return button;
}

function renderGoodExport() {
  hub.title.textContent = goodText('Eksport GOOD', 'GOOD Export');
  const wrapper = el('div', 'tool tool-wide');
  wrapper.append(el('p', 'hub-intro', goodText(
    'Eksportuje postacie, bronie i artefakty z aktualnej publicznej gabloty do formatu GOOD v2 dla Genshin Optimizer. Enka udostępnia tylko postacie ustawione w wizytówce.',
    'Exports characters, weapons and artifacts from the current public showcase to GOOD v2 JSON for Genshin Optimizer. Enka only includes characters placed on the profile showcase.'
  )));

  if (!state.last || !state.last.data) {
    wrapper.append(el('p', 'hub-intro', goodText(
      'Najpierw wyszukaj gracza z publiczną gablotą.',
      'Search a player with a public showcase first.'
    )));
    hub.body.replaceChildren(wrapper);
    return;
  }

  const payload = goodCurrentExport();
  const summary = el('div', 'panel');
  summary.append(el('h5', '', goodText('Podsumowanie', 'Summary')));
  summary.append(statRow(goodText('Postacie', 'Characters'), String(payload.characters.length)));
  summary.append(statRow(goodText('Bronie', 'Weapons'), String(payload.weapons.length)));
  summary.append(statRow(goodText('Artefakty', 'Artifacts'), String(payload.artifacts.length)));
  summary.append(el('div', 'item-meta', goodText(
    'Eksport obejmuje wyłącznie postacie widoczne w publicznej gablocie Enka, a nie całą kolekcję konta.',
    'The export covers only characters visible on the public Enka showcase, not the full account inventory.'
  )));

  const actions = el('div', 'tool-controls');
  const copyLabel = goodText('Kopiuj JSON', 'Copy JSON');
  const copy = goodActionButton('upload', copyLabel, () => {
    goodCopyText(goodExportJson(payload), copy, 'upload', copyLabel);
  });
  const download = goodActionButton('download', goodText('Pobierz .json', 'Download .json'), () => {
    goodDownload(payload, state.last.data);
  });
  actions.append(copy, download);

  const preview = el('pre', 'good-preview');
  preview.textContent = goodExportJson(payload);
  wrapper.append(summary, actions, preview);
  hub.body.replaceChildren(wrapper);
}

function goodOpenExport() {
  if (typeof openHub === 'function' && typeof hub !== 'undefined' && !hub.open) openHub();
  if (typeof hubGo === 'function') hubGo({ type: 'tool', id: 'good' });
}

function goodAttachQuickExport() {
  if (!state.last || !result) return;
  const actions = result.querySelector('.actions');
  if (!actions || actions.querySelector('.good-quick')) return;
  const button = el('button', 'action-button good-quick');
  button.type = 'button';
  button.append(icon('download'), document.createTextNode(goodText('Eksport GOOD', 'GOOD Export')));
  button.addEventListener('click', () => goodOpenExport());
  actions.append(button);
}

if (typeof render === 'function') {
  const goodBaseRender = render;
  render = function () {
    goodBaseRender();
    goodAttachQuickExport();
  };
}
