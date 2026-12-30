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
  state: { lang: 'en', last: null },
  MAX_ROLLS: {
    FIGHT_PROP_CRITICAL: 3.9,
    FIGHT_PROP_CRITICAL_HURT: 7.8,
    FIGHT_PROP_ATTACK_PERCENT: 5.8,
    FIGHT_PROP_HP_PERCENT: 5.8,
    FIGHT_PROP_DEFENSE_PERCENT: 7.3,
    FIGHT_PROP_CHARGE_EFFICIENCY: 6.5,
    FIGHT_PROP_ELEMENT_MASTERY: 23,
    FIGHT_PROP_ATTACK: 19,
    FIGHT_PROP_HP: 299,
    FIGHT_PROP_DEFENSE: 23
  },
  DEFAULT_RV: ['FIGHT_PROP_CRITICAL', 'FIGHT_PROP_CRITICAL_HURT', 'FIGHT_PROP_ATTACK_PERCENT']
});
vm.runInContext(readFileSync(resolve(root, 'src/js/data/constants.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/ui/helpers.js'), 'utf8'), ctx);
ctx.getCharacterName = (character, store) => {
  if (!character || !character.SideIconName) return 'Unknown';
  const raw = character.SideIconName.replace('UI_AvatarIcon_Side_', '');
  const table = (store && store.loc && store.loc[ctx.state.lang]) || (store && store.loc && store.loc.en) || {};
  const value = table[String(character.NameTextMapHash)];
  return typeof value === 'string' ? value : raw;
};
vm.runInContext(readFileSync(resolve(root, 'src/js/features/whatif.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(resolve(root, 'src/js/features/artifact-optimizer.js'), 'utf8'), ctx);
const run = (source) => vm.runInContext(source, ctx);

function artifact(slot, setHash, main, subs, rank) {
  return {
    flat: {
      itemType: 'ITEM_RELIQUARY',
      equipType: slot,
      rankLevel: rank === undefined ? 5 : rank,
      icon: 'UI_RelicIcon_15020_4',
      setNameTextMapHash: setHash,
      reliquaryMainstat: { mainPropId: main[0], statValue: main[1] },
      reliquarySubstats: subs.map(([prop, value]) => ({ appendPropId: prop, statValue: value }))
    },
    reliquary: { level: 21 }
  };
}

function characterDetails(avatarId, setHash, extras) {
  const slots = ['EQUIP_BRACER', 'EQUIP_NECKLACE', 'EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'];
  const mains = [
    ['FIGHT_PROP_HP', 4780],
    ['FIGHT_PROP_ATTACK', 311],
    ['FIGHT_PROP_ATTACK_PERCENT', 46.6],
    ['FIGHT_PROP_FIRE_ADD_HURT', 46.6],
    ['FIGHT_PROP_CRITICAL', 31.1]
  ];
  const equipList = slots.map((slot, index) => artifact(
    slot,
    extras && extras.sets ? extras.sets[index] : setHash,
    extras && extras.mains ? extras.mains[index] : mains[index],
    extras && extras.subs ? extras.subs[index] : [
      ['FIGHT_PROP_CRITICAL', extras && extras.cr ? extras.cr : 3.9],
      ['FIGHT_PROP_CRITICAL_HURT', extras && extras.cd ? extras.cd : 7.8]
    ]
  ));
  return {
    avatarId,
    skillDepotId: avatarId,
    fightPropMap: {
      1: 12000, 4: 800, 7: 700,
      3: 0.2, 6: 0.5, 9: 0.2,
      2000: 18000, 2001: 1600, 2002: 900,
      20: 0.55, 22: 1.2, 23: extras && extras.er ? extras.er : 1.2, 28: 40, 40: 0.466
    },
    equipList
  };
}

const store = {
  loc: { en: { 11: 'Golden Troupe', 12: 'Emblem of Severed Fate', 13: 'Gladiators Finale', 1: 'Furina', 2: 'Xiangling' } },
  characters: {
    10000089: { Element: 'Water', NameTextMapHash: 1, SideIconName: 'UI_AvatarIcon_Side_Furina' },
    10000023: { Element: 'Fire', NameTextMapHash: 2, SideIconName: 'UI_AvatarIcon_Side_Xiangling' }
  }
};

test('Crit Value uses 2x CRIT Rate plus CRIT DMG from substats', () => {
  ctx.flat = artifact('EQUIP_DRESS', 11, ['FIGHT_PROP_CRITICAL', 31.1], [
    ['FIGHT_PROP_CRITICAL', 3.9],
    ['FIGHT_PROP_CRITICAL_HURT', 7.8]
  ]).flat;
  assert.equal(Number(run('optPieceCv(flat)').toFixed(1)), 15.6);
});

test('build-weighted RV counts only wanted substats', () => {
  ctx.flat = artifact('EQUIP_SHOES', 11, ['FIGHT_PROP_HP_PERCENT', 46.6], [
    ['FIGHT_PROP_HP_PERCENT', 5.8],
    ['FIGHT_PROP_ATTACK_PERCENT', 5.8]
  ]).flat;
  const hp = run("optPieceRv(flat, ['FIGHT_PROP_HP_PERCENT'])");
  const atk = run("optPieceRv(flat, ['FIGHT_PROP_ATTACK_PERCENT'])");
  assert.ok(hp > 90);
  assert.ok(atk > 90);
  assert.equal(run("optPieceRv(flat, ['FIGHT_PROP_ELEMENT_MASTERY'])"), 0);
});

test('collector reads every equipped showcase artifact', () => {
  ctx.data = {
    avatarInfoList: [
      characterDetails(10000089, 11),
      characterDetails(10000023, 12)
    ]
  };
  ctx.store = store;
  const pieces = run('optCollectPieces(data, store)');
  assert.equal(pieces.length, 10);
  assert.equal(pieces.filter((piece) => piece.slot === 'EQUIP_BRACER').length, 2);
});

test('borrow off keeps only the target character pieces', () => {
  ctx.data = { avatarInfoList: [characterDetails(10000089, 11), characterDetails(10000023, 12)] };
  ctx.store = store;
  const pieces = run('optCollectPieces(data, store)');
  ctx.pieces = pieces;
  const pool = run('optPool(pieces, 10000089, false, {})');
  assert.equal(pool.length, 5);
  assert.ok(pool.every((piece) => String(piece.ownerId) === '10000089'));
});

test('locked characters cannot be borrowed from', () => {
  ctx.data = { avatarInfoList: [characterDetails(10000089, 11), characterDetails(10000023, 12)] };
  ctx.store = store;
  ctx.pieces = run('optCollectPieces(data, store)');
  const pool = run("optPool(pieces, 10000089, true, { '10000023': true })");
  assert.equal(pool.length, 5);
});

test('recommended 4-pc rejects mixed sets and accepts four matching pieces', () => {
  ctx.build = { sets: [{ name: 'Golden Troupe', pieces: 4 }] };
  ctx.good = [
    { setKey: 'golden troupe' }, { setKey: 'golden troupe' }, { setKey: 'golden troupe' },
    { setKey: 'golden troupe' }, { setKey: 'emblem of severed fate' }
  ];
  ctx.bad = [
    { setKey: 'golden troupe' }, { setKey: 'golden troupe' }, { setKey: 'emblem of severed fate' },
    { setKey: 'emblem of severed fate' }, { setKey: 'emblem of severed fate' }
  ];
  assert.equal(run("optSetRuleOk('four', good, build, good)"), true);
  assert.equal(run("optSetRuleOk('four', bad, build, good)"), false);
});

test('search returns at most three loadouts and prefers higher CV pieces', () => {
  ctx.data = {
    avatarInfoList: [
      characterDetails(10000089, 11, { cr: 2.7, cd: 5.4 }),
      characterDetails(10000023, 12, { cr: 3.9, cd: 7.8 })
    ]
  };
  ctx.store = store;
  ctx.pieces = run('optCollectPieces(data, store)');
  ctx.details = ctx.data.avatarInfoList[0];
  ctx.character = store.characters[10000089];
  const result = run(`optSearch({
    pieces, avatarId: 10000089, details, character, borrow: true, locked: {},
    objective: 'cv', setRule: 'any', erFloor: 0, build: { sets: [{ name: 'Golden Troupe', pieces: 4 }], substats: ['CR', 'CD'] },
    element: 'Water'
  })`);
  assert.ok(result.loadouts.length >= 1 && result.loadouts.length <= 3);
  assert.ok(result.loadouts[0].cv >= result.current.cv);
  assert.ok(result.loadouts[0].pieces.some((piece) => String(piece.ownerId) === '10000023'));
});

test('ER floor drops loadouts below the requested recharge', () => {
  ctx.data = {
    avatarInfoList: [
      characterDetails(10000089, 11, {
        er: 1.0,
        mains: [
          ['FIGHT_PROP_HP', 4780],
          ['FIGHT_PROP_ATTACK', 311],
          ['FIGHT_PROP_ATTACK_PERCENT', 46.6],
          ['FIGHT_PROP_FIRE_ADD_HURT', 46.6],
          ['FIGHT_PROP_CRITICAL', 31.1]
        ]
      })
    ]
  };
  ctx.store = store;
  ctx.pieces = run('optCollectPieces(data, store)');
  ctx.details = ctx.data.avatarInfoList[0];
  ctx.character = store.characters[10000089];
  const result = run(`optSearch({
    pieces, avatarId: 10000089, details, character, borrow: false, locked: {},
    objective: 'rv', setRule: 'any', erFloor: 180, build: { substats: ['ER'] }, element: 'Water'
  })`);
  assert.equal(result.loadouts.length, 0);
});

test('weakest slot audit and leaderboard rank showcase artifacts', () => {
  ctx.data = {
    avatarInfoList: [
      characterDetails(10000089, 11, {
        subs: [
          [['FIGHT_PROP_CRITICAL', 3.9], ['FIGHT_PROP_CRITICAL_HURT', 7.8]],
          [['FIGHT_PROP_CRITICAL', 3.9], ['FIGHT_PROP_CRITICAL_HURT', 7.8]],
          [['FIGHT_PROP_CRITICAL', 3.9], ['FIGHT_PROP_CRITICAL_HURT', 7.8]],
          [['FIGHT_PROP_CRITICAL', 3.9], ['FIGHT_PROP_CRITICAL_HURT', 7.8]],
          [['FIGHT_PROP_HP', 299], ['FIGHT_PROP_DEFENSE', 23]]
        ]
      })
    ]
  };
  ctx.store = store;
  const weak = run("optWeakestSlots(data, store, 'cv')");
  assert.equal(weak[0].slot, 'EQUIP_DRESS');
  const board = run("optLeaderboard(data, store, 'cv')");
  assert.equal(board.length, 5);
  assert.ok(board[0].cv >= board[board.length - 1].cv);
});

test('set names fall back to Enka setId when loc hashes are missing', () => {
  ctx.flat = { setId: 15008, icon: 'UI_RelicIcon_15008_4', setNameTextMapHash: '1541919827' };
  ctx.store = { loc: { en: {} } };
  assert.equal(run('optSetName(flat, store)'), 'Bloodstained Chivalry');
});

test('off-element goblets do not add DMG bonus for the target character', () => {
  ctx.flat = artifact('EQUIP_RING', 11, ['FIGHT_PROP_WATER_ADD_HURT', 46.6], []).flat;
  const stats = run('optPieceStats(flat)');
  assert.ok(stats.hurt.Water > 0.4);
  assert.equal(run("optHurtFor(optPieceStats(flat), 'Fire')"), 0);
  assert.ok(run("optHurtFor(optPieceStats(flat), 'Water')") > 0.4);
});

test('off-element DMG goblets are excluded from the target pool', () => {
  ctx.piece = { slot: 'EQUIP_RING', flat: { reliquaryMainstat: { mainPropId: 'FIGHT_PROP_WATER_ADD_HURT', statValue: 46.6 } } };
  assert.equal(run("optGobletFits(piece, 'Fire')"), false);
  assert.equal(run("optGobletFits(piece, 'Water')"), true);
});

test('60-artifact search stays under 50ms', () => {
  const avatarInfoList = [];
  for (let index = 0; index < 12; index += 1) {
    avatarInfoList.push(characterDetails(10000002 + index, index % 2 ? 11 : 12, { cr: 2.7 + (index % 3) * 0.4, cd: 5.4 }));
  }
  ctx.data = { avatarInfoList };
  ctx.store = {
    loc: { en: { 11: 'Golden Troupe', 12: 'Emblem of Severed Fate' } },
    characters: {}
  };
  ctx.pieces = run('optCollectPieces(data, store)');
  assert.equal(ctx.pieces.length, 60);
  ctx.details = avatarInfoList[0];
  ctx.character = { Element: 'Ice' };
  const result = run(`optSearch({
    pieces, avatarId: 10000002, details, character, borrow: true, locked: {},
    objective: 'dmg', setRule: 'any', erFloor: 0, build: { sands: ['AT'], goblet: ['ED'], circlet: ['CD'], substats: ['CR', 'CD', 'AT'] },
    element: 'Ice'
  })`);
  assert.ok(result.loadouts.length >= 1);
  assert.ok(result.ms < 50, 'search took ' + result.ms + 'ms');
});

console.log('Passed ' + passed + ' artifact optimizer tests.');
