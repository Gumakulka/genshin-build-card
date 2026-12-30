import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
function test(name, run) {
  run();
  passed += 1;
  console.log('OK ' + name);
}

const ctx = vm.createContext({
  console,
  state: { lang: 'en', last: null, cacheUid: null },
  NAME_FIX: {
    Hutao: 'Hu Tao',
    Kazuha: 'Kaedehara Kazuha',
    Shougun: 'Raiden Shogun'
  },
  BUILD_CATALOGUE: {
    travelerDepots: {
      503: { element: 'hydro', avatarId: 10000005 }
    }
  },
  statLine: (stat) => {
    if (!stat) return null;
    const prop = stat.appendPropId || stat.appendPropID || stat.mainPropId;
    const value = stat.statValue !== undefined ? stat.statValue : stat.propValue;
    return { prop, value };
  }
});

vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/features/good-export.js'), 'utf8'), ctx);
const run = (source) => vm.runInContext(source, ctx);

test('PascalCase GOOD keys strip spaces, apostrophes and hyphens', () => {
  assert.equal(run("goodPascalKey('Hu Tao')"), 'HuTao');
  assert.equal(run("goodPascalKey('Kaedehara Kazuha')"), 'KaedeharaKazuha');
  assert.equal(run("goodPascalKey(\"Gladiator's Finale\")"), 'GladiatorsFinale');
  assert.equal(run("goodPascalKey('Staff of Homa')"), 'StaffOfHoma');
  assert.equal(run("goodPascalKey('Key of Khaj-Nisut')"), 'KeyOfKhajNisut');
  assert.equal(run("goodPascalKey('Crimson Witch of Flames')"), 'CrimsonWitchOfFlames');
});

const store = {
  loc: {
    en: {
      11: 'Hu Tao',
      12: 'Traveler',
      13: 'Kaedehara Kazuha',
      21: 'Staff of Homa',
      22: 'Favonius Sword',
      31: "Gladiator's Finale",
      32: 'Crimson Witch of Flames',
      33: 'Shimenawa\'s Reminiscence'
    }
  },
  characters: {
    10000046: {
      NameTextMapHash: 11,
      SideIconName: 'UI_AvatarIcon_Side_Hutao',
      Element: 'Fire',
      SkillOrder: [10001, 10002, 10003],
      ProudMap: { 10001: 1, 10002: 2, 10003: 3 }
    },
    10000005: {
      NameTextMapHash: 12,
      SideIconName: 'UI_AvatarIcon_Side_PlayerBoy',
      Element: 'Water',
      SkillOrder: [501, 502, 503],
      ProudMap: { 501: 11, 502: 12, 503: 13 }
    },
    10000047: {
      NameTextMapHash: 13,
      SideIconName: 'UI_AvatarIcon_Side_Kazuha',
      Element: 'Wind',
      SkillOrder: [10471, 10472, 10473],
      ProudMap: { 10471: 41, 10472: 42, 10473: 43 }
    }
  }
};

const hutao = {
  avatarId: 10000046,
  skillDepotId: 4601,
  talentIdList: [1, 2, 3],
  propMap: { 4001: { val: 90 }, 1002: { val: 6 } },
  skillLevelMap: { 10001: 9, 10002: 10, 10003: 13 },
  proudSkillExtraLevelMap: { 3: 3 },
  equipList: [
    {
      flat: { itemType: 'ITEM_WEAPON', nameTextMapHash: 21 },
      weapon: { level: 90, promoteLevel: 6, affixMap: { 1: 0 } }
    },
    {
      flat: {
        itemType: 'ITEM_RELIQUARY',
        equipType: 'EQUIP_BRACER',
        rankLevel: 5,
        setNameTextMapHash: 32,
        reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP', propValue: 4780 },
        reliquarySubstats: [
          { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 3.9 },
          { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 7.8 },
          { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 5.8 },
          { appendPropId: 'FIGHT_PROP_ELEMENT_MASTERY', statValue: 23 }
        ]
      },
      reliquary: { level: 21 }
    },
    {
      flat: {
        itemType: 'ITEM_RELIQUARY',
        equipType: 'EQUIP_RING',
        rankLevel: 5,
        setNameTextMapHash: 31,
        reliquaryMainstat: { mainPropId: 'FIGHT_PROP_FIRE_ADD_HURT', propValue: 46.6 },
        reliquarySubstats: [
          { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 5.8 },
          { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 6.5 }
        ]
      },
      reliquary: { level: 17 }
    }
  ]
};

const traveler = {
  avatarId: 10000005,
  skillDepotId: 503,
  propMap: { 4001: { val: 80 }, 1002: { val: 5 } },
  skillLevelMap: { 501: 6, 502: 6, 503: 6 },
  equipList: [
    {
      flat: { itemType: 'ITEM_WEAPON', nameTextHashMap: 22 },
      weapon: { level: 80, promoteLevel: 5, affixMap: { 2: 4 } }
    }
  ]
};

const kazuha = {
  avatarId: 10000047,
  propMap: { 4001: { val: '90' }, 1002: { val: '6' } },
  skillLevelMap: { 10471: 8, 10472: 9, 10473: 9 },
  talentIdList: [1],
  equipList: []
};

ctx.store = store;
ctx.data = { uid: '760720445', avatarInfoList: [hutao, traveler, kazuha] };

test('GOOD export uses format v2 and showcase counts', () => {
  const payload = run('goodBuildExport(data, store)');
  assert.equal(payload.format, 'GOOD');
  assert.equal(payload.version, 2);
  assert.equal(payload.source, 'Genshin Build Card');
  assert.equal(payload.characters.length, 3);
  assert.equal(payload.weapons.length, 2);
  assert.equal(payload.artifacts.length, 2);
});

test('character keys handle Hu Tao, Kazuha and Traveler Hydro', () => {
  const payload = run('goodBuildExport(data, store)');
  assert.equal(payload.characters.map((item) => item.key).join(','), 'HuTao,TravelerHydro,KaedeharaKazuha');
  assert.equal(payload.characters[0].level, 90);
  assert.equal(payload.characters[0].constellation, 3);
  assert.equal(payload.characters[0].ascension, 6);
});

test('GOOD talents stay at base levels and peel folded constellation bonuses', () => {
  const payload = run('goodBuildExport(data, store)');
  assert.equal(payload.characters[0].talent.auto, 9);
  assert.equal(payload.characters[0].talent.skill, 10);
  assert.equal(payload.characters[0].talent.burst, 10);
  assert.equal(payload.characters[1].talent.auto, 6);
  assert.equal(payload.characters[1].talent.skill, 6);
  assert.equal(payload.characters[1].talent.burst, 6);
});

test('weapons export GOOD keys, refinement and character location', () => {
  const payload = run('goodBuildExport(data, store)');
  assert.equal(payload.weapons[0].key, 'StaffOfHoma');
  assert.equal(payload.weapons[0].refinement, 1);
  assert.equal(payload.weapons[0].location, 'HuTao');
  assert.equal(payload.weapons[0].lock, false);
  assert.equal(payload.weapons[1].key, 'FavoniusSword');
  assert.equal(payload.weapons[1].refinement, 5);
  assert.equal(payload.weapons[1].location, 'TravelerHydro');
});

test('artifacts map slots, sets, main stats and substats', () => {
  const payload = run('goodBuildExport(data, store)');
  assert.equal(payload.artifacts[0].setKey, 'CrimsonWitchOfFlames');
  assert.equal(payload.artifacts[0].slotKey, 'flower');
  assert.equal(payload.artifacts[0].level, 20);
  assert.equal(payload.artifacts[0].mainStatKey, 'hp');
  assert.equal(payload.artifacts[0].location, 'HuTao');
  assert.equal(payload.artifacts[0].substats.map((item) => item.key).join(','), 'critRate_,critDMG_,atk_,eleMas');
  assert.equal(payload.artifacts[1].slotKey, 'goblet');
  assert.equal(payload.artifacts[1].setKey, 'GladiatorsFinale');
  assert.equal(payload.artifacts[1].mainStatKey, 'pyro_dmg_');
  assert.equal(payload.artifacts[1].level, 16);
  assert.equal(payload.artifacts[1].substats.map((item) => item.key).join(','), 'hp_,enerRech_');
});

test('artifact setId fallback works when English loc is missing', () => {
  const payload = run(`goodBuildExport({
    avatarInfoList: [{
      avatarId: 10000046,
      propMap: { 4001: { val: 90 }, 1002: { val: 6 } },
      skillLevelMap: { 10001: 8, 10002: 8, 10003: 8 },
      equipList: [{
        itemId: 15008,
        flat: {
          itemType: 'ITEM_RELIQUARY',
          equipType: 'EQUIP_SHOES',
          rankLevel: 5,
          setId: 15008,
          icon: 'UI_RelicIcon_15008_4',
          reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 46.6 },
          reliquarySubstats: []
        },
        reliquary: { level: 21 }
      }]
    }]
  }, { loc: { en: {} }, characters: store.characters })`);
  assert.equal(payload.artifacts.length, 1);
  assert.equal(payload.artifacts[0].setKey, 'BloodstainedChivalry');
  assert.equal(payload.artifacts[0].slotKey, 'sands');
  assert.equal(payload.artifacts[0].mainStatKey, 'hp_');
});

test('empty showcase exports empty GOOD lists', () => {
  const payload = run('goodBuildExport({ avatarInfoList: [] }, store)');
  assert.equal(payload.characters.length, 0);
  assert.equal(payload.weapons.length, 0);
  assert.equal(payload.artifacts.length, 0);
});

test('Traveler Hydro key uses the resolved skill depot variant', () => {
  ctx.resolveCharacter = (store, avatarId, skillDepotId) => {
    if (store.characterVariants && store.characterVariants[String(avatarId) + '-' + skillDepotId]) {
      return store.characterVariants[String(avatarId) + '-' + skillDepotId];
    }
    return store.characters[avatarId];
  };
  store.characterVariants = {
    '10000005-503': {
      NameTextMapHash: 12,
      SideIconName: 'UI_AvatarIcon_Side_PlayerBoy',
      Element: 'Water',
      SkillOrder: [501, 502, 503],
      ProudMap: { 501: 11, 502: 12, 503: 13 }
    }
  };
  ctx.traveler = traveler;
  const payload = run('goodBuildExport({ avatarInfoList: [traveler] }, store)');
  assert.equal(payload.characters[0].key, 'TravelerHydro');
  delete ctx.resolveCharacter;
  delete store.characterVariants;
});

test('download filename includes the UID', () => {
  assert.equal(run("goodDownloadName({ uid: '760720445' })"), 'genshin-good-760720445.json');
});

console.log('Passed ' + passed + ' GOOD export tests.');
