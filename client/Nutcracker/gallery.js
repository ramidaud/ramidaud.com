'use strict';

const storageKey = 'nutcracker-2026-shortlist';
const ids = new Set(concepts.map(concept => concept.id));
const gallery = document.querySelector('#gallery');
const template = document.querySelector('#card');
const status = document.querySelector('#status');
const share = document.querySelector('#share');
const allView = document.querySelector('#all');
const favoritesView = document.querySelector('#favorites');
const preview = document.querySelector('#preview');
const cards = new Map();

function savedFavorites() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

const sharedOptions = new URLSearchParams(location.hash.slice(1));
const sharedIds = sharedOptions.get('shortlist');
const favorites = new Set((sharedIds === null ? savedFavorites() : sharedIds.split(',')).filter(id => ids.has(id)));
let showFavorites = sharedIds !== null;

const colorKey = 'nutcracker-2026-apparel-color';
const customColor = document.querySelector('#custom-color');
const swatches = document.querySelector('#swatches');
const presets = [
  ['Neutral', '#dfdcd4'], ['White', '#ffffff'], ['Black', '#111111'],
  ['Heather gray', '#929396'], ['Navy', '#182644'], ['Red', '#bd192d'],
  ['Gold', '#f2bc32'], ['Transparency', 'checkerboard'],
];
const colorButtons = new Map();

function validColor(value) {
  return value === 'checkerboard' || (typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value));
}

function savedColor() {
  try { return localStorage.getItem(colorKey); } catch { return null; }
}

let background;
function applyBackground(value, remember = false) {
  background = validColor(value) ? value.toLowerCase() : presets[0][1];
  const checkerboard = background === 'checkerboard';
  document.documentElement.toggleAttribute('data-checkerboard', checkerboard);
  if (!checkerboard) document.documentElement.style.setProperty('--art-background', background);
  for (const [color, button] of colorButtons) {
    button.setAttribute('aria-pressed', String(background === color));
  }
  const isCustom = !colorButtons.has(background);
  customColor.parentElement.classList.toggle('active', isCustom);
  if (isCustom) customColor.value = background;
  if (remember && !sharedOptions.has('color')) {
    try { localStorage.setItem(colorKey, background); } catch {}
  }
}

for (const [label, value] of presets) {
  const button = document.createElement('button');
  const chip = document.createElement('span');
  button.type = 'button';
  button.className = 'swatch';
  chip.className = value === 'checkerboard' ? 'swatch-chip checkerboard' : 'swatch-chip';
  chip.setAttribute('aria-hidden', 'true');
  if (value !== 'checkerboard') chip.style.setProperty('--swatch', value);
  button.append(chip, label);
  button.addEventListener('click', () => applyBackground(value, true));
  colorButtons.set(value, button);
  swatches.append(button);
}

customColor.addEventListener('input', () => applyBackground(customColor.value, true));
applyBackground(sharedOptions.get('color') ?? savedColor());

function render() {
  allView.setAttribute('aria-pressed', String(!showFavorites));
  favoritesView.setAttribute('aria-pressed', String(showFavorites));
  document.querySelector('#count').textContent = favorites.size;
  document.querySelector('#empty').hidden = !showFavorites || favorites.size !== 0;
  share.disabled = favorites.size === 0;

  for (const [id, {card, heart}] of cards) {
    const selected = favorites.has(id);
    card.hidden = showFavorites && !selected;
    heart.setAttribute('aria-pressed', String(selected));
    heart.firstElementChild.textContent = selected ? '♥' : '♡';
  }
}

for (const {id, title, description} of concepts) {
  const card = template.content.firstElementChild.cloneNode(true);
  const art = 'art/' + id + '.webp';
  const zoom = card.querySelector('.zoom');
  const heart = card.querySelector('.heart');
  const download = card.querySelector('a');

  card.querySelector('h2').textContent = title;
  card.querySelector('p').textContent = description;
  zoom.setAttribute('aria-label', 'View ' + title);
  zoom.firstElementChild.src = art;
  heart.setAttribute('aria-label', 'Favorite ' + title);
  download.href = art;
  download.download = 'nutcracker-2026-' + id + '.webp';

  zoom.addEventListener('click', () => {
    document.querySelector('#preview-title').textContent = title;
    const image = document.querySelector('#preview-image');
    image.src = art;
    image.alt = title + ' logo mockup';
    preview.showModal();
  });

  heart.addEventListener('click', () => {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);

    if (sharedIds === null) {
      try { localStorage.setItem(storageKey, JSON.stringify([...favorites])); } catch {}
    }
    status.textContent = '';
    render();
    if (card.hidden) favoritesView.focus();
  });

  cards.set(id, {card, heart});
  gallery.append(card);
}

allView.addEventListener('click', () => { showFavorites = false; render(); });
favoritesView.addEventListener('click', () => { showFavorites = true; render(); });
share.addEventListener('click', async () => {
  const url = new URL(location.href);
  url.hash = new URLSearchParams({shortlist: [...favorites].join(','), color: background}).toString();
  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent = 'Shortlist link copied. Paste it into a message to Rami.';
  } catch {
    window.prompt('Copy this shortlist link and send it to Rami.', url.href);
  }
});

render();
