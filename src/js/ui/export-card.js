/* Eksport karty postaci do obrazka PNG w układzie gabloty (.sc). */
const EXPORT_W = 960;
const EXPORT_H = 640;
const EXPORT_SCALE = 2;
const EXPORT_ELEMENT_ICON = 'https://gi.yatta.moe/assets/UI/UI_Buff_Element_';
const EXPORT_FONT_DISPLAY = '"Cinzel Variable", Cinzel, Georgia, "Times New Roman", serif';
const EXPORT_FONT_BODY = '"Nunito Variable", Nunito, system-ui, sans-serif';

function exportCssVar(name, fallback) {
  try {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || fallback;
  } catch (error) {
    return fallback;
  }
}

function exportSafeImage(img) {
  if (!img) return null;
  try {
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const ctx = probe.getContext('2d');
    ctx.drawImage(img, 0, 0, 1, 1);
    ctx.getImageData(0, 0, 1, 1);
    return img;
  } catch (error) {
    return null;
  }
}

function loadCanvasUrl(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(exportSafeImage(img));
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function loadCanvasImage(iconName) {
  if (!iconName || !/^[A-Za-z0-9_]+$/.test(iconName)) return Promise.resolve(null);
  return loadCanvasUrl(IMG_URL + iconName + '.png');
}

function loadLocalImage(path) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(exportSafeImage(img) || img);
    img.onerror = () => resolve(null);
    img.src = path;
  });
}

async function loadFirstCanvasUrl(urls) {
  for (const url of urls || []) {
    const img = await loadCanvasUrl(url);
    if (img) return img;
  }
  return null;
}

function exportFont(ctx, size, weight, display) {
  ctx.font = (weight ? weight + ' ' : '') + size + 'px ' + (display ? EXPORT_FONT_DISPLAY : EXPORT_FONT_BODY);
}

function drawFitted(ctx, text, x, y, maxWidth, size, weight, display) {
  let current = size;
  const label = String(text || '');
  exportFont(ctx, current, weight, display);
  while (current > 10 && ctx.measureText(label).width > maxWidth) {
    current -= 1;
    exportFont(ctx, current, weight, display);
  }
  ctx.fillText(label, x, y);
}

function drawCover(ctx, img, x, y, w, h) {
  if (!img || !img.width || !img.height) return;
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function exportPipCount(prop, value) {
  const max = typeof MAX_ROLLS !== 'undefined' ? MAX_ROLLS[prop] : 0;
  if (!max) return 0;
  return Math.max(1, Math.min(6, Math.ceil(Number(value) / max - 0.02)));
}

function exportTalentLevels(details, character) {
  const order = (character && character.SkillOrder) || [];
  const levels = details.skillLevelMap || {};
  const proud = (character && character.ProudMap) || {};
  const extra = details.proudSkillExtraLevelMap || {};
  return order.slice(0, 3).map((id) => {
    const base = Number(levels[id]);
    if (!Number.isFinite(base)) return null;
    const bonus = Number(extra[proud[id]]) || 0;
    return { base, bonus, total: base + bonus };
  }).filter(Boolean);
}

function exportStatRows(details) {
  const props = details.fightPropMap || {};
  const bases = [1, 4, 7];
  return getStatLines(details).map((line, index) => {
    let split = '';
    if (index < 3) {
      const base = Math.round(props[bases[index]] || 0);
      const total = Math.round(props[[2000, 2001, 2002][index]] || 0);
      if (base && total >= base) split = base + ' +' + (total - base);
    }
    return { name: line.name, text: line.text, split };
  });
}

function downloadExportBlob(blob, filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

async function exportCard() {
  if (!state.last) return;
  const { data, store } = state.last;
  const details = findDetails(data, state.selectedId);
  if (!details) return;

  try {
    await exportCardDraw(data, store, details);
  } catch (error) {
    console.error(error);
    alert(t('exportFail'));
  }
}

async function exportCardDraw(data, store, details, options) {
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  } catch (error) {
    /* Fallback fonts still render. */
  }

  const character = store.characters[details.avatarId];
  const items = details.equipList || [];
  const weapon = findWeapon(items);
  const artifacts = getArtifacts(items);
  const shown = (data.playerInfo.showAvatarInfoList || []).find((a) => String(a.avatarId) === String(details.avatarId));
  const element = character && character.Element;
  const accent = exportCssVar('--accent', '#e8c872');
  const colors = {
    bg: '#0c0a07',
    card: '#15110b',
    fg: '#ffffff',
    muted: 'rgba(255, 255, 255, 0.72)',
    dim: 'rgba(255, 255, 255, 0.55)',
    accent,
    useful: '#9be7c4',
    gold: '#ffcc4d'
  };

  const artName = typeof showcaseArtName === 'function' ? showcaseArtName(character) : null;
  const splashUrls = artName
    ? [IMG_URL + 'UI_Gacha_AvatarImg_' + artName + '.png', IMG_URL + 'UI_AvatarIcon_' + artName + '.png']
    : [];

  let namecardUrls = [];
  if (typeof loadCodex === 'function' && typeof codexNamecardUrls === 'function') {
    try {
      const codex = await loadCodex(details.avatarId);
      if (codex && codex.namecard) namecardUrls = codexNamecardUrls(codex.namecard.icon);
    } catch (error) {
      namecardUrls = [];
    }
  }

  const [splash, namecard, weaponImg, elementImg, logoImage] = await Promise.all([
    loadFirstCanvasUrl(splashUrls),
    loadFirstCanvasUrl(namecardUrls),
    loadCanvasImage(weapon ? weapon.flat.icon : null),
    element && /^[A-Za-z]+$/.test(element)
      ? loadFirstCanvasUrl([IMG_URL + 'UI_Buff_Element_' + element + '.png', EXPORT_ELEMENT_ICON + element + '.png'])
      : Promise.resolve(null),
    loadLocalImage('build/logo.jpg')
  ]);
  const artifactImgs = await Promise.all(artifacts.map((item) => loadCanvasImage(item.flat.icon)));

  const canvas = document.createElement('canvas');
  canvas.width = EXPORT_W * EXPORT_SCALE;
  canvas.height = EXPORT_H * EXPORT_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    alert(t('exportFail'));
    return;
  }
  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, EXPORT_W, EXPORT_H);

  roundRect(ctx, 16, 16, 928, 608, 18);
  ctx.save();
  ctx.clip();
  const wash = ctx.createRadialGradient(40, 20, 20, 280, 220, 620);
  wash.addColorStop(0, accent);
  wash.addColorStop(1, colors.card);
  ctx.fillStyle = colors.card;
  ctx.fillRect(16, 16, 928, 608);
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = wash;
  ctx.fillRect(16, 16, 928, 608);
  ctx.globalAlpha = 1;
  if (namecard) {
    ctx.globalAlpha = 0.38;
    drawCover(ctx, namecard, 16, 16, 928, 608);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(16, 16, 928, 608);
  if (splash) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(16, 16, 300, 608);
    ctx.clip();
    drawCover(ctx, splash, 8, 16, 320, 608);
    const fade = ctx.createLinearGradient(180, 0, 316, 0);
    fade.addColorStop(0, 'rgba(12, 10, 7, 0)');
    fade.addColorStop(1, 'rgba(12, 10, 7, 0.92)');
    ctx.fillStyle = fade;
    ctx.fillRect(16, 16, 300, 608);
    ctx.restore();
  }
  ctx.restore();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, 16, 16, 928, 608, 18);
  ctx.stroke();

  const name = getCharacterName(character, store);
  const levelValue = details.propMap && details.propMap['4001'] ? details.propMap['4001'].val : (shown ? shown.level : '?');
  const cons = (details.talentIdList || []).length;
  const friendship = details.fetterInfo && details.fetterInfo.expLevel;

  ctx.fillStyle = colors.fg;
  drawFitted(ctx, name, 36, 58, 250, 28, '700', true);

  let metaX = 36;
  if (elementImg) {
    ctx.drawImage(elementImg, 36, 70, 22, 22);
    metaX = 62;
  } else if (element) {
    ctx.beginPath();
    ctx.arc(47, 81, 9, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    metaX = 62;
  }
  ctx.fillStyle = colors.muted;
  exportFont(ctx, 14, '600', false);
  ctx.fillText(t('level') + ' ' + levelValue + '  ·  C' + cons, metaX, 86);
  if (friendship) {
    const friendX = metaX + ctx.measureText(t('level') + ' ' + levelValue + '  ·  C' + cons + '  ·  ').width;
    ctx.fillText('·', friendX - 12, 86);
    ctx.beginPath();
    ctx.fillStyle = accent;
    ctx.moveTo(friendX + 6, 84);
    ctx.bezierCurveTo(friendX + 6, 80, friendX, 78, friendX, 82);
    ctx.bezierCurveTo(friendX, 86, friendX + 6, 90, friendX + 6, 92);
    ctx.bezierCurveTo(friendX + 6, 90, friendX + 12, 86, friendX + 12, 82);
    ctx.bezierCurveTo(friendX + 12, 78, friendX + 6, 80, friendX + 6, 84);
    ctx.fill();
    ctx.fillStyle = colors.muted;
    ctx.fillText(String(friendship), friendX + 16, 86);
  }

  const talents = exportTalentLevels(details, character);
  talents.forEach((talent, index) => {
    const x = 36 + index * 52;
    ctx.beginPath();
    ctx.arc(x + 18, 560, 18, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = colors.fg;
    exportFont(ctx, 13, '700', false);
    ctx.textAlign = 'center';
    ctx.fillText(String(talent.total), x + 18, 565);
    ctx.textAlign = 'left';
  });

  for (let index = 0; index < 6; index += 1) {
    const x = 200 + (index % 3) * 28;
    const y = 528 + Math.floor(index / 3) * 28;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = index < cons ? accent : 'rgba(255, 255, 255, 0.16)';
    ctx.fill();
    ctx.fillStyle = index < cons ? '#15110b' : colors.dim;
    exportFont(ctx, 10, '700', false);
    ctx.textAlign = 'center';
    ctx.fillText(String(index + 1), x, y + 3);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = colors.dim;
  exportFont(ctx, 12, '600', false);
  drawFitted(ctx, (data.playerInfo.nickname || '') + ' · ' + data.uid, 36, 608, 250, 12, '600', false);

  const midX = 322;
  const midRight = 538;
  const midW = midRight - midX;
  let midY = 52;
  ctx.save();
  ctx.beginPath();
  ctx.rect(midX, 28, midW, 580);
  ctx.clip();
  if (weapon) {
    if (weaponImg) ctx.drawImage(weaponImg, midX, midY - 18, 48, 48);
    ctx.fillStyle = colors.fg;
    drawFitted(ctx, getWeaponTitle(weapon, store), midX + 54, midY + 8, midW - 54, 14, '700', true);
    midY += 46;
  }

  exportStatRows(details).forEach((row) => {
    ctx.fillStyle = colors.muted;
    exportFont(ctx, 12, '600', false);
    drawFitted(ctx, row.name, midX, midY, 128, 12, '600', false);
    ctx.fillStyle = colors.fg;
    exportFont(ctx, 13, '700', false);
    ctx.textAlign = 'right';
    ctx.fillText(row.text, midRight, midY);
    ctx.textAlign = 'left';
    if (row.split) {
      ctx.fillStyle = colors.dim;
      exportFont(ctx, 10, '500', false);
      ctx.textAlign = 'right';
      ctx.fillText(row.split, midRight, midY + 12);
      ctx.textAlign = 'left';
      midY += 26;
    } else {
      midY += 20;
    }
  });

  const cv = typeof showcaseCritValue === 'function' ? showcaseCritValue(items) : 0;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  roundRect(ctx, midX, Math.min(midY + 6, 560), midW, 28, 8);
  ctx.fill();
  ctx.fillStyle = colors.muted;
  exportFont(ctx, 12, '600', false);
  ctx.fillText('Crit Value', midX + 10, Math.min(midY + 25, 579));
  ctx.fillStyle = accent;
  exportFont(ctx, 14, '700', false);
  ctx.textAlign = 'right';
  ctx.fillText(cv.toFixed(1), midRight - 10, Math.min(midY + 25, 579));
  ctx.textAlign = 'left';
  ctx.restore();

  const scores = artifacts.map((item) => artifactRv(item.flat));
  const top = scores.length ? Math.max(...scores) : 0;
  const bottom = scores.length ? Math.min(...scores) : 0;
  const ranked = artifacts.length >= 3 && top > bottom;
  const wanted = typeof showcaseWantedProps === 'function' ? showcaseWantedProps(character, store) : new Set();

  artifacts.forEach((item, index) => {
    const topY = 36 + index * 112;
    const flat = item.flat;
    const artX = 556;
    roundRect(ctx, artX, topY, 372, 104, 12);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.fill();
    const isBest = ranked && scores[index] === top;
    const isWeak = ranked && scores[index] === bottom;
    ctx.strokeStyle = isBest ? accent : isWeak ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = isBest ? 2 : 1;
    ctx.stroke();

    if (artifactImgs[index]) ctx.drawImage(artifactImgs[index], artX + 10, topY + 10, 48, 48);
    const main = statLine(flat.reliquaryMainstat);
    ctx.fillStyle = colors.fg;
    if (main && main.prop) {
      exportFont(ctx, 14, '800', false);
      ctx.fillText(formatStat(main.prop, main.value), artX + 10, topY + 74);
      ctx.fillStyle = colors.dim;
      exportFont(ctx, 10, '600', false);
      ctx.fillText(typeof showcaseProp === 'function' ? showcaseProp(main.prop) : propName(main.prop), artX + 10, topY + 88);
    }
    ctx.fillStyle = accent;
    exportFont(ctx, 10, '700', false);
    ctx.fillText('RV ' + scores[index].toFixed(0) + '%', artX + 10, topY + 100);

    if (isBest || isWeak) {
      const tag = isBest
        ? (state.lang === 'pl' ? 'Najlepszy' : 'Best')
        : (state.lang === 'pl' ? 'Do poprawy' : 'Weakest');
      exportFont(ctx, 10, '700', false);
      const tw = ctx.measureText(tag).width + 12;
      roundRect(ctx, 916 - tw, topY - 6, tw, 16, 8);
      ctx.fillStyle = isBest ? accent : 'rgba(255, 255, 255, 0.22)';
      ctx.fill();
      ctx.fillStyle = isBest ? '#15110b' : colors.fg;
      ctx.fillText(tag, 922 - tw, topY + 6);
    }

    (flat.reliquarySubstats || []).slice(0, 4).forEach((raw, subIndex) => {
      const stat = statLine(raw);
      if (!stat || !stat.prop) return;
      const col = subIndex % 2;
      const row = Math.floor(subIndex / 2);
      const sx = artX + 68 + col * 146;
      const sy = topY + 28 + row * 32;
      const kind = typeof showcaseSubClass === 'function' ? showcaseSubClass(stat.prop, wanted) : '';
      ctx.fillStyle = kind === ' crit' ? accent : kind === ' useful' ? colors.useful : colors.muted;
      exportFont(ctx, 11, '600', false);
      const label = typeof showcaseProp === 'function' ? showcaseProp(stat.prop) : propName(stat.prop);
      ctx.fillText(label, sx, sy);
      ctx.fillStyle = kind === ' crit' ? accent : kind === ' useful' ? colors.useful : colors.fg;
      exportFont(ctx, 12, '700', false);
      ctx.fillText('+' + formatStat(stat.prop, stat.value), sx, sy + 14);
      const pips = exportPipCount(stat.prop, stat.value);
      for (let pip = 0; pip < pips; pip += 1) {
        ctx.beginPath();
        ctx.arc(sx + 78 + pip * 7, sy + 10, 2, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
      }
    });
  });

  ctx.fillStyle = colors.dim;
  exportFont(ctx, 11, '600', false);
  ctx.fillText('Genshin Build Card · UID ' + data.uid, 322, 616);
  if (logoImage) ctx.drawImage(logoImage, 900, 586, 28, 28);

  if (options && options.copyOnly) return canvas;

  try {
    const filename = 'genshin-card-' + data.uid + '-' + details.avatarId + '.png';
    canvas.toBlob(async (blob) => {
      if (!blob) {
        alert(t('exportFail'));
        return;
      }
      if (window.gbcDesktop && typeof window.gbcDesktop.savePng === 'function') {
        try {
          const dataUrl = canvas.toDataURL('image/png');
          const result = await window.gbcDesktop.savePng({ dataUrl, defaultName: filename });
          if (result && (result.saved || result.canceled)) return;
        } catch (error) {
          console.error(error);
        }
      }
      downloadExportBlob(blob, filename);
    }, 'image/png');
  } catch (error) {
    alert(t('exportFail'));
  }
  return canvas;
}

async function copyCard() {
  if (!window.gbcDesktop || typeof window.gbcDesktop.copyPng !== 'function') return { ok: false, error: 'unavailable' };
  if (!state.last) return { ok: false, error: 'empty' };
  const { data, store } = state.last;
  const details = findDetails(data, state.selectedId);
  if (!details) return { ok: false, error: 'empty' };
  try {
    const canvas = await exportCardDraw(data, store, details, { copyOnly: true });
    if (!canvas) return { ok: false, error: 'empty' };
    const dataUrl = canvas.toDataURL('image/png');
    return await window.gbcDesktop.copyPng({ dataUrl });
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'copy' };
  }
}
