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
const sheetNav = document.querySelector('#sheet-nav');
const bottomShare = document.querySelector('#share-bottom');
const reviewPicks = document.querySelector('#review-picks');
const shortlistSummary = document.querySelector('#shortlist-summary');
const reviewSection = document.querySelector('.review');
const shortlistSection = document.querySelector('#shortlist');
const siteNav = document.querySelector('.site-nav');
const navLinks = [...document.querySelectorAll('.nav-links a')];
const sheets = [];
const groups = new Map([
  ['original', ['hockey-mascots', 'Hockey mascots']],
  ['heritage-patch', ['breakaway-styles', 'Breakaway styles']],
  ['wordmark', ['crest-and-wordmark', 'Crest and wordmark']],
  ['center-ice-original', ['rink-graphics', 'Rink graphics']],
  ['ticket', ['ticket-and-faceoff', 'Ticket and face-off']],
  ['cracked-ice', ['wild-variations', 'Wild variations']],
]);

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
const colorInputs = [...document.querySelectorAll('input[type=color]')];
const swatchGroups = [...document.querySelectorAll('#swatches, #preview-swatches')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const presets = [
  ['Neutral', '#dfdcd4'], ['White', '#ffffff'], ['Black', '#111111'],
  ['Heather gray', '#929396'], ['Navy', '#182644'], ['Red', '#bd192d'],
  ['Gold', '#f2bc32'], ['Transparency', 'checkerboard'],
];
const colorButtons = new Map();
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const modes = new Set(['flat', 'tee', 'hoodie']);
const modeKey = 'nutcracker-2026-preview-mode';
const previewImage = document.querySelector('#preview-image');
const previewTitle = document.querySelector('#preview-title');
const previewPosition = document.querySelector('#preview-position');
const previewDescription = document.querySelector('#preview-description');
const previewFavorite = document.querySelector('#preview-favorite');
const previewStatus = document.querySelector('#preview-status');
const previousPreview = document.querySelector('#previous-preview');
const nextPreview = document.querySelector('#next-preview');
let mode = 'flat';
let previewIds = [];
let previewIndex = 0;

function storedMode() {
  try { return localStorage.getItem(modeKey); } catch { return null; }
}

function applyMode(value, remember = false) {
  mode = modes.has(value) ? value : 'flat';
  if (mode === 'flat') document.documentElement.removeAttribute('data-garment');
  else {
    document.documentElement.setAttribute('data-garment', mode);
    if (background === 'checkerboard') applyBackground(presets[0][1], remember);
  }
  for (const button of modeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  if (remember && !sharedOptions.has('mode')) {
    try { localStorage.setItem(modeKey, mode); } catch {}
  }
  if (preview.open) updatePreview();
}

function updatePreview() {
  const item = cards.get(previewIds[previewIndex]);
  if (!item) return;
  previewTitle.textContent = item.title;
  previewDescription.textContent = item.description;
  if (previewImage.getAttribute('src') !== item.art) {
    previewImage.src = item.art;
    animateArtwork(previewImage);
  }
  const selected = favorites.has(previewIds[previewIndex]);
  previewFavorite.setAttribute('aria-pressed', String(selected));
  previewFavorite.textContent = selected ? '♥ Favorited' : '♡ Favorite';
  const garment = mode === 'tee' ? ' shown on a T-shirt' : mode === 'hoodie' ? ' shown on a hoodie' : '';
  previewImage.alt = item.title + ' logo' + garment;
  previewPosition.textContent = `${previewIndex + 1} / ${previewIds.length}`;
  previousPreview.disabled = previewIndex === 0;
  nextPreview.disabled = previewIndex === previewIds.length - 1;
}

function stepPreview(offset) {
  const next = previewIndex + offset;
  if (next < 0 || next >= previewIds.length) return;
  previewIndex = next;
  previewStatus.textContent = '';
  updatePreview();
}

previousPreview.addEventListener('click', () => stepPreview(-1));
nextPreview.addEventListener('click', () => stepPreview(1));
preview.addEventListener('keydown', event => {
  if (event.target?.matches('input, select, textarea')) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  stepPreview(event.key === 'ArrowLeft' ? -1 : 1);
});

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
  if (checkerboard && mode !== 'flat') applyMode('flat', remember);
  document.documentElement.toggleAttribute('data-checkerboard', checkerboard);
  if (!checkerboard) document.documentElement.style.setProperty('--art-background', background);
  for (const [color, buttons] of colorButtons) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(background === color));
  }
  const isCustom = !colorButtons.has(background);
  for (const input of colorInputs) {
    input.parentElement.classList.toggle('active', isCustom);
    if (isCustom) input.value = background;
  }
  if (remember && !sharedOptions.has('color')) {
    try { localStorage.setItem(colorKey, background); } catch {}
  }
}

for (const [label, value] of presets) {
  const buttons = [];
  for (const group of swatchGroups) {
    const button = document.createElement('button');
    const chip = document.createElement('span');
    button.type = 'button';
    button.className = 'swatch';
    chip.className = value === 'checkerboard' ? 'swatch-chip checkerboard' : 'swatch-chip';
    chip.setAttribute('aria-hidden', 'true');
    if (value !== 'checkerboard') chip.style.setProperty('--swatch', value);
    button.append(chip, label);
    button.addEventListener('click', () => applyBackground(value, true));
    group.append(button);
    buttons.push(button);
  }
  colorButtons.set(value, buttons);
}

for (const input of colorInputs) input.addEventListener('input', () => applyBackground(input.value, true));
applyBackground(sharedOptions.get('color') ?? savedColor());
for (const button of modeButtons) {
  button.addEventListener('click', () => applyMode(button.dataset.mode, true));
}
applyMode(sharedOptions.get('mode') ?? storedMode());

function render() {
  allView.setAttribute('aria-pressed', String(!showFavorites));
  favoritesView.setAttribute('aria-pressed', String(showFavorites));
  document.querySelector('#count').textContent = favorites.size;
  document.querySelector('#empty').hidden = !showFavorites || favorites.size !== 0;
  share.disabled = bottomShare.disabled = reviewPicks.disabled = favorites.size === 0;
  shortlistSummary.textContent = favorites.size
    ? `${favorites.size} ${favorites.size === 1 ? 'concept' : 'concepts'} selected. Copy the link to send your picks and preview color to Rami.`
    : 'Heart any concept to add it to your shortlist.';

  for (const [id, {card, heart}] of cards) {
    const selected = favorites.has(id);
    card.hidden = showFavorites && !selected;
    heart.setAttribute('aria-pressed', String(selected));
    heart.firstElementChild.textContent = selected ? '♥' : '♡';
  }
  for (const {section, grid, link} of sheets) {
    section.hidden = ![...grid.children].some(card => !card.hidden);
    link.hidden = section.hidden;
  }
  sheetNav.hidden = sheets.every(({section}) => section.hidden);
  updateNavigation();
}

for (const {id, title, description} of concepts) {
  if (groups.has(id)) {
    const [anchor, name] = groups.get(id);
    const section = document.createElement('section');
    const number = String(sheets.length + 1).padStart(2, '0');
    const heading = document.createElement('header');
    const label = document.createElement('p');
    const titleEl = document.createElement('h2');
    const grid = document.createElement('div');
    const link = document.createElement('a');

    section.id = anchor;
    section.className = 'sheet';
    section.setAttribute('aria-labelledby', anchor + '-heading');
    heading.className = 'sheet-heading';
    label.className = 'mono eyebrow';
    label.textContent = 'Sheet ' + number;
    titleEl.id = anchor + '-heading';
    titleEl.textContent = name;
    grid.className = 'sheet-grid';
    link.href = '#' + anchor;
    link.textContent = name;

    heading.append(label, titleEl);
    section.append(heading, grid);
    gallery.append(section);
    sheetNav.append(link);
    sheets.push({section, grid, link});
  }
  const card = template.content.firstElementChild.cloneNode(true);
  const art = 'art/' + id + '.webp';
  const zoom = card.querySelector('.zoom');
  const heart = card.querySelector('.heart');
  const download = card.querySelector('a');

  card.querySelector('h3').textContent = title;
  card.querySelector('p').textContent = description;
  zoom.setAttribute('aria-label', 'View ' + title);
  zoom.querySelector('img').src = art;
  heart.setAttribute('aria-label', 'Favorite ' + title);
  download.href = art;
  download.download = 'nutcracker-2026-' + id + '.webp';
  download.setAttribute('aria-label', 'Download ' + title + ' as WebP');
  for (const formatButton of card.querySelectorAll('[data-format]')) {
    const format = formatButton.dataset.format;
    const downloadStatus = card.querySelector('.download-status');
    formatButton.setAttribute('aria-label', 'Download ' + title + ' as ' + formatButton.textContent);
    formatButton.addEventListener('click', async () => {
      formatButton.disabled = true;
      downloadStatus.textContent = 'Preparing download…';
      try {
        await downloadVector(id, title, format);
        downloadStatus.textContent = '';
      } catch {
        downloadStatus.textContent = 'Download unavailable. Please try again.';
      } finally {
        formatButton.disabled = false;
      }
    });
  }

  zoom.addEventListener('click', () => openPreview(id));
  heart.addEventListener('click', () => {
    toggleFavorite(id);
    if (card.hidden) favoritesView.focus();
  });

  cards.set(id, {card, heart, title, description, art});
  sheets.at(-1).grid.append(card);
}

function animateArtwork(image) {
  if (reducedMotion.matches || !image.animate) return;
  for (const animation of image.getAnimations()) animation.cancel();
  image.animate([{opacity: .45}, {opacity: 1}], {duration: 360, easing: 'ease-out'});
}

function openPreview(id, allConcepts = false) {
  previewIds = [...cards].filter(([, item]) => allConcepts || !item.card.hidden).map(([key]) => key);
  previewIndex = previewIds.indexOf(id);
  if (previewIndex === -1) return;
  previewStatus.textContent = '';
  updatePreview();
  preview.showModal();
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  if (sharedIds === null) {
    try { localStorage.setItem(storageKey, JSON.stringify([...favorites])); } catch {}
  }
  status.textContent = document.querySelector('#shortlist-status').textContent = '';
  render();
  if (preview.open) updatePreview();
}

previewFavorite.addEventListener('click', () => {
  const id = previewIds[previewIndex];
  toggleFavorite(id);
  previewStatus.textContent = favorites.has(id) ? 'Added to your shortlist.' : 'Removed from your shortlist.';
});
document.querySelector('#preview-share').addEventListener('click', () => {
  copyReviewLink({concept: previewIds[previewIndex]}, previewStatus, 'Preview link copied.');
});

function changeView(favoritesOnly) {
  showFavorites = favoritesOnly;
  render();
}

allView.addEventListener('click', () => changeView(false));
favoritesView.addEventListener('click', () => changeView(true));
document.querySelector('#nav-concepts').addEventListener('click', () => changeView(false));
reviewPicks.addEventListener('click', () => {
  changeView(true);
  document.querySelector('#concepts').scrollIntoView();
});

async function copyReviewLink(selection, output, message) {
  const url = new URL(location.href);
  url.hash = new URLSearchParams({...selection, color: background, mode}).toString();
  try {
    await navigator.clipboard.writeText(url.href);
    output.textContent = message;
  } catch {
    window.prompt('Copy this review link.', url.href);
  }
}
function copyShortlist(output) {
  return copyReviewLink({shortlist: [...favorites].join(',')}, output, 'Shortlist link copied. Paste it into a message to Rami.');
}
share.addEventListener('click', () => copyShortlist(status));
bottomShare.addEventListener('click', () => copyShortlist(document.querySelector('#shortlist-status')));

function updateNavigation() {
  const line = siteNav.offsetHeight + 28;
  const reviewBounds = reviewSection.getBoundingClientRect();
  const onReview = reviewBounds.top <= line && reviewBounds.bottom > line;
  siteNav.classList.toggle('on-light', onReview);
  const active = shortlistSection.getBoundingClientRect().top <= line
    ? '#shortlist' : reviewBounds.top <= line ? '#concepts' : '#overview';

  for (const link of navLinks) {
    if (link.hash === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }

  let current;
  for (const entry of sheets) {
    if (!entry.section.hidden && entry.section.getBoundingClientRect().top <= line) current = entry;
  }
  for (const entry of sheets) {
    if (entry === current && onReview) entry.link.setAttribute('aria-current', 'location');
    else entry.link.removeAttribute('aria-current');
  }
}

let scrollFrame;
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null;
    updateNavigation();
  });
}, {passive: true});
window.addEventListener('resize', updateNavigation);

render();
if (sharedIds !== null) document.querySelector('#concepts').scrollIntoView({behavior: 'instant'});

const featured = document.querySelector('.featured');
const featuredImage = document.querySelector('#featured-image');
const featuredTitle = document.querySelector('#featured-title');
const featuredPlay = document.querySelector('#featured-play');
let featuredIndex = Math.max(0, concepts.findIndex(concept => concept.id === 'art-deco'));
let featuredPlaying = !reducedMotion.matches;
let featuredVisible = true;

function moveFeatured(offset) {
  featuredIndex = (featuredIndex + offset + concepts.length) % concepts.length;
  const {id, title} = concepts[featuredIndex];
  featuredImage.src = 'art/' + id + '.webp';
  featuredImage.alt = title + ' logo concept';
  featuredTitle.textContent = title;
  animateArtwork(featuredImage);
}

function setFeaturedPlayback(playing) {
  featuredPlaying = playing;
  featuredPlay.textContent = playing ? 'Pause' : 'Play';
  featuredPlay.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
}

document.querySelector('#featured-prev').addEventListener('click', () => {
  setFeaturedPlayback(false);
  moveFeatured(-1);
});
document.querySelector('#featured-next').addEventListener('click', () => {
  setFeaturedPlayback(false);
  moveFeatured(1);
});
featuredPlay.addEventListener('click', () => setFeaturedPlayback(!featuredPlaying));
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => { featuredVisible = entry.isIntersecting; }).observe(featured);
}
reducedMotion.addEventListener?.('change', event => {
  if (event.matches) setFeaturedPlayback(false);
});
setFeaturedPlayback(featuredPlaying);
setInterval(() => {
  if (featuredPlaying && featuredVisible && !preview.open && !document.hidden && !featured.matches(':hover, :focus-within')) {
    moveFeatured(1);
  }
}, 6500);

document.querySelector('#featured-review').addEventListener('click', () => {
  openPreview(concepts[featuredIndex].id, true);
});
const sharedConcept = sharedOptions.get('concept');
if (cards.has(sharedConcept)) {
  document.querySelector('#concepts').scrollIntoView({behavior: 'instant'});
  openPreview(sharedConcept, true);
}
