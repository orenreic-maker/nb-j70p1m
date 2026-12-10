import html2canvas from 'html2canvas';
import { esc, nf } from './calc.js';
import { stageFor } from './living.js';
import { CANVAS, SCENES } from './scene-data.js';
import { WORDMARK } from './scene.js';
import {
  LINES,
  activeLineIndex,
  breakLine,
  isMilestoneDay,
  milestoneLabel,
  normalizeStyle,
  shareMoney,
  smokeFreeDays,
  spotName,
  wreathCaption,
  wreathLayout,
} from './share-lines.js';

const W = 1080;
const H = 1920;
let seq = 0;

export function cardModel(st, t, opts = {}) {
  const days = smokeFreeDays(st, t);
  const line = opts.line == null
    ? activeLineIndex(days, opts.shareLine, opts.shareLineDay)
    : activeLineIndex(days, opts.line, days);
  return {
    days,
    showDays: opts.showDays !== false,
    showMoney: opts.showMoney !== false,
    style: normalizeStyle(opts.style),
    line,
    money: shareMoney(st, t),
  };
}

export function cardFromUi(st, t, ui) {
  return cardModel(st, t, {
    style: ui.shareStyle,
    showMoney: ui.shareMoney,
    showDays: ui.shareDays,
    shareLine: ui.shareLine,
    shareLineDay: ui.shareLineDay,
  });
}

function moneyHtml(amount) {
  const n = nf(Math.max(0, Math.round(Number(amount) || 0)), 0);
  return `<bdi dir="ltr" class="num-ltr share-ils">${n} <span class="sh">₪</span></bdi>`;
}

function lineBlock(text, style) {
  const html = esc(breakLine(text)).replace(/\n/g, '<br>');
  return `<div class="line"${style ? ` style="${style}"` : ''}>${html}</div>`;
}

function sceneHtml(days, width, top) {
  const id = stageFor(Math.max(0, days)).id;
  const k = width / CANVAS.w;
  const sceneH = CANVAS.h * k;
  const source = SCENES[id] || [];
  const birds = source.filter((l) => l.role === 'bird');
  const keep = (days % 3) + 1;
  let layers = source.filter((l) => l.role !== 'bird' || birds.indexOf(l) < keep);
  if (isMilestoneDay(days)) {
    const extra = (SCENES['full-bloom'] || []).filter((l) => l.role === 'flowers-fg' || l.role === 'butterfly').slice(0, 4);
    layers = [...layers, ...extra];
  }
  const climb = (days % 14) * 4;
  const imgs = layers.map((l) => {
    const w = l.w || CANVAS.w;
    const h = l.h || CANVAS.h;
    let y = l.y;
    if (l.role === 'sun' || l.role === 'sun-glow') y -= climb;
    return `<img class="ly" alt="" draggable="false" src="art/${l.file}" style="left:${l.x * k}px;top:${y * k}px;width:${w * k}px;height:${h * k}px;opacity:${l.opacity};z-index:${l.z}">`;
  }).join('');
  return `<div class="scene" style="top:${top}px;width:${width}px;height:${sceneH}px">${imgs}</div>`;
}

function medalHtml(label, x, y, size) {
  return `<div class="medal" style="left:${x - size / 2}px;top:${y}px;width:${size}px"><img alt="" src="art/spots/spot-medal.webp" style="width:${size}px;height:${size}px"><div class="chip">${esc(label)}</div></div>`;
}

function leavesHtml(days) {
  const { leaves } = wreathLayout(days);
  return leaves.map((leaf) => {
    const shadow = leaf.done ? 'filter:drop-shadow(0 4px 3px rgba(47,58,43,.25))' : 'opacity:.9';
    return `<img alt="" src="art/leaves/leaf-${leaf.name}.png" style="position:absolute;left:${leaf.x - leaf.w / 2}px;top:${leaf.y - leaf.h}px;width:${leaf.w}px;height:${leaf.h}px;transform:rotate(${leaf.tilt}deg);transform-origin:50% 100%;${shadow}">`;
  }).join('');
}

function brandHtml() {
  return `<div class="brand"><div class="row" dir="ltr"><img alt="" src="art/icon/app-icon-1024.png"><span class="wm">${esc(WORDMARK)}</span></div><div class="hint">אפליקציה לגמילה מעישון · <b>App Store</b> ו־<b>Google Play</b></div></div>`;
}

function grainHtml(id) {
  return `<svg class="grain" width="${W}" height="${H}"><defs><filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .28  0 0 0 .55 0"/></filter></defs><rect width="${W}" height="${H}" filter="url(#${id})"/></svg>`;
}

const CARD_CSS = `
.share-card{position:relative;width:1080px;height:1920px;overflow:hidden;background:#F6EFE3;font-family:Fredoka,sans-serif;color:#2F3A2B;font-variant-numeric:tabular-nums lining-nums;text-align:center}
.share-card *{box-sizing:border-box}
.share-card .num-ltr{direction:ltr;unicode-bidi:isolate}
.share-card .grain{position:absolute;inset:0;z-index:90;pointer-events:none;opacity:.32;mix-blend-mode:multiply}
.share-card .scene{position:absolute;left:0}
.share-card .ly{position:absolute;display:block}
.share-card .share-ils{display:inline-block}
.share-card .sh{font-weight:500;font-size:.56em;color:#6F7468}
.share-card .brand{position:absolute;left:0;right:0;bottom:250px;z-index:20;display:flex;flex-direction:column;align-items:center;gap:14px}
.share-card .brand .row{display:flex;align-items:center;gap:16px}
.share-card .brand img{width:62px;height:62px;border-radius:16px;box-shadow:0 2px 8px rgba(47,58,43,.18)}
.share-card .brand .wm{font:600 40px/1 Fredoka,sans-serif;letter-spacing:-.5px;color:#2F3A2B}
.share-card .brand .hint{font:400 27px/1.2 Fredoka,sans-serif;color:#6F7468}
.share-card .brand .hint b{font-weight:500;color:#2F3A2B}
.share-card .line{font:500 58px/1.32 Fredoka,sans-serif;color:#2F3A2B;text-align:center;text-wrap:balance}
.share-card .eyebrow{font:500 28px/1 Fredoka,sans-serif;letter-spacing:.06em;color:#6E8768;text-align:center}
.share-card .stat .n{font:600 96px/1 Fredoka,sans-serif;letter-spacing:-1px}
.share-card .stat .k{font:400 30px/1.2 Fredoka,sans-serif;color:#6F7468;margin-top:12px}
.share-card .medal{position:absolute;z-index:30;display:flex;flex-direction:column;align-items:center;width:auto;height:auto;border-radius:0}
.share-card .medal .chip{margin-top:-30px;background:#C4623F;color:#FFF6EC;font:600 34px/1 Fredoka,sans-serif;padding:16px 34px 18px;border-radius:999px;box-shadow:0 4px 0 rgba(122,52,30,.25)}
.share-card .fade{position:absolute;left:0;right:0;top:0;height:1060px;-webkit-mask-image:linear-gradient(#000 0,#000 800px,transparent 1040px);mask-image:linear-gradient(#000 0,#000 800px,transparent 1040px)}
`;

function shell(gid, inner) {
  return `<div class="share-card" dir="rtl"><style>${CARD_CSS}</style>${inner}${brandHtml()}${grainHtml(gid)}</div>`;
}

function cardA(model) {
  const { days, showDays, showMoney, money } = model;
  const text = LINES[model.line];
  const mil = milestoneLabel(days);
  const blockTop = showDays ? 880 : 1000;
  return `
    <div class="fade">${sceneHtml(days, W, -170)}</div>
    ${mil ? medalHtml(mil, 540, 520, 300) : ''}
    <div style="position:absolute;left:0;right:0;top:${blockTop}px;z-index:10">
      ${showDays ? `<div style="font:600 250px/.9 Fredoka,sans-serif;letter-spacing:-6px">${days}</div><div style="font:500 42px/1.2 Fredoka,sans-serif;margin-top:10px;color:#4A5545">ימים בלי סיגריה</div>` : ''}
      ${lineBlock(text, `margin:${showDays ? 60 : 0}px auto 0;max-width:900px;font-size:56px`)}
      ${showMoney ? `<div style="margin:50px auto 0;display:inline-flex;align-items:center;gap:22px;padding:20px 44px;border-radius:999px;background:rgba(110,135,104,.12)"><span style="font:600 56px/1 Fredoka,sans-serif">${moneyHtml(money)}</span><span style="font:400 32px/1 Fredoka,sans-serif;color:#6F7468">נשארו בכיס</span></div>` : ''}
    </div>`;
}

function cardB(model) {
  const { days, showDays, showMoney, money } = model;
  const text = LINES[model.line];
  const mil = milestoneLabel(days);
  const { cx, cy, R } = wreathLayout(days);
  const caption = wreathCaption(days);
  return `
    <div style="position:absolute;inset:0;background:linear-gradient(#EFE3CC 0,#F6EFE3 46%)"></div>
    <div class="eyebrow" style="position:absolute;left:0;right:0;top:260px">${mil ? 'יום של ציון דרך' : 'הזר של היום'}</div>
    ${lineBlock(text, 'position:absolute;left:110px;right:110px;top:320px')}
    <svg width="${W}" height="${H}" style="position:absolute;inset:0;z-index:4"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#D9CBB2" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round"/></svg>
    <div style="position:absolute;inset:0;z-index:5">${leavesHtml(days)}</div>
    <div style="position:absolute;left:0;right:0;top:${cy - 150}px;z-index:6">
      ${mil
        ? `<img alt="" src="art/spots/spot-medal.webp" style="width:170px;height:170px;margin:-60px auto 0;display:block">`
        : `<img alt="" src="art/spots/spot-sprout.webp" style="width:120px;height:120px;margin:-30px auto 0;display:block">`}
      ${showDays ? `<div style="font:600 200px/.9 Fredoka,sans-serif;letter-spacing:-5px;margin-top:${mil ? -10 : 0}px">${days}</div><div style="font:500 40px/1.2 Fredoka,sans-serif;margin-top:10px">ימים בלי סיגריה</div>` : ''}
    </div>
    <div style="position:absolute;left:0;right:0;top:${cy + R + 110}px;z-index:6">
      <div style="font:500 34px/1.3 Fredoka,sans-serif;color:${mil ? '#C4623F' : '#6F7468'}">${esc(caption)}</div>
      ${showMoney ? `<div style="margin-top:26px;font:600 64px/1 Fredoka,sans-serif">${moneyHtml(money)} <span style="font:400 32px/1 Fredoka,sans-serif;color:#6F7468">נשארו בכיס</span></div>` : ''}
    </div>`;
}

function cardC(model) {
  const { days, showDays, showMoney, money } = model;
  const text = LINES[model.line];
  const mil = milestoneLabel(days);
  const spot = spotName(days, !!mil);
  const both = showDays && showMoney;
  return `
    <div style="position:absolute;inset:0;background:radial-gradient(900px 700px at 50% 30%,#FBF3E4 0,#F3E8D5 70%)"></div>
    <div style="position:absolute;left:0;right:0;top:250px"><div class="eyebrow">${showDays ? `יום ${days}` : 'המשפט של היום'}</div></div>
    <div style="position:absolute;left:0;right:0;top:330px;display:flex;justify-content:center"><img alt="" src="art/spots/spot-${spot}.webp" style="width:${mil ? 400 : 440}px;height:${mil ? 400 : 440}px"></div>
    ${mil ? `<div style="position:absolute;left:0;right:0;top:720px;display:flex;justify-content:center"><div class="medal" style="position:static"><div class="chip" style="margin-top:0">${esc(mil)} בלי עישון</div></div></div>` : ''}
    <div style="position:absolute;left:120px;right:120px;top:${mil ? 830 : 820}px">${lineBlock(text, 'font:600 80px/1.25 Fredoka,sans-serif')}</div>
    <div style="position:absolute;left:110px;right:110px;top:1300px;display:flex;justify-content:center;border-top:2px solid #E4D8C4;padding-top:46px">
      ${showDays ? `<div class="stat" style="flex:1"><div class="n">${days}</div><div class="k">ימים בלי סיגריה</div></div>` : ''}
      ${both ? '<div style="width:2px;background:#E4D8C4;margin:6px 0"></div>' : ''}
      ${showMoney ? `<div class="stat" style="flex:1"><div class="n">${moneyHtml(money)}</div><div class="k">נשארו בכיס</div></div>` : ''}
    </div>`;
}

export function shareCardHtml(model) {
  const gid = `sg${seq += 1}`;
  const style = normalizeStyle(model.style);
  const body = style === 'A' ? cardA(model) : style === 'C' ? cardC(model) : cardB(model);
  return shell(gid, body);
}

function waitImages(root) {
  return Promise.all([...root.querySelectorAll('img')].map((img) => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise((resolve) => {
      img.addEventListener('load', () => resolve(), { once: true });
      img.addEventListener('error', () => resolve(), { once: true });
    });
  }));
}

let grainCanvas = null;

/** Paper grain sits above the card. SVG filters cannot ride a foreignObject into a PNG, so it is painted after. */
async function grainLayer() {
  if (grainCanvas) return grainCanvas;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <filter id="sharegrain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .28  0 0 0 .55 0"/></filter>
  <rect width="${W}" height="${H}" filter="url(#sharegrain)"/>
</svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('grain'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    canvas.getContext('2d').drawImage(img, 0, 0, W, H);
    grainCanvas = canvas;
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The living scene fades into paper. html2canvas does not match that mask, so the scene is drawn here. */
function drawMaskedScene(fade) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const origin = fade.closest('.share-card').getBoundingClientRect();
  const imgs = [...fade.querySelectorAll('img')];
  for (const img of imgs) {
    if (!img.naturalWidth) continue;
    const box = img.getBoundingClientRect();
    const opacity = Number(getComputedStyle(img).opacity);
    g.globalAlpha = Number.isFinite(opacity) ? opacity : 1;
    g.drawImage(img, box.left - origin.left, box.top - origin.top, box.width, box.height);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  const grad = g.createLinearGradient(0, 0, 0, 1060);
  grad.addColorStop(0, '#000');
  grad.addColorStop(800 / 1060, '#000');
  grad.addColorStop(1040 / 1060, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, 1060);
  g.globalCompositeOperation = 'source-over';
  return canvas;
}

/** The card is laid out in the DOM. html2canvas paints that layout; the grain overlay matches the paper. */
export async function rasterizeCard(card) {
  const grain = card.querySelector('.grain');
  const fade = card.querySelector('.fade');
  const scene = fade ? drawMaskedScene(fade) : null;
  if (grain) grain.style.display = 'none';
  if (fade) {
    fade.style.visibility = 'hidden';
    card.style.background = 'transparent';
  }
  let painted;
  try {
    painted = await html2canvas(card, {
      scale: 1,
      width: W,
      height: H,
      backgroundColor: fade ? null : '#F6EFE3',
      useCORS: true,
      logging: false,
    });
  } finally {
    if (grain) grain.style.display = '';
    if (fade) {
      fade.style.visibility = '';
      card.style.background = '';
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  g.fillStyle = '#F6EFE3';
  g.fillRect(0, 0, W, H);
  if (scene) g.drawImage(scene, 0, 0);
  g.drawImage(painted, 0, 0, W, H);
  const noise = await grainLayer();
  g.globalAlpha = 0.32;
  g.globalCompositeOperation = 'multiply';
  g.drawImage(noise, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  return canvas;
}

export async function drawCard(st, t, opts = {}) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;left:-8000px;top:0;width:1080px;height:1920px;pointer-events:none';
  host.innerHTML = shareCardHtml(cardModel(st, t, opts));
  document.body.appendChild(host);
  try {
    try { await document.fonts.load('600 200px Fredoka'); } catch { /* system fallback */ }
    await document.fonts.ready;
    await waitImages(host);
    const card = host.querySelector('.share-card');
    if (!card) throw new Error('card missing');
    return rasterizeCard(card);
  } finally {
    host.remove();
  }
}
