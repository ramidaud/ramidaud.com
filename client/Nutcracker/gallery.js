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

const sharedIds = new URLSearchParams(location.hash.slice(1)).get('shortlist');
const favorites = new Set((sharedIds === null ? savedFavorites() : sharedIds.split(',')).filter(id => ids.has(id)));
let showFavorites = sharedIds !== null;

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
  url.hash = 'shortlist=' + [...favorites].join(',');
  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent = 'Shortlist link copied. Paste it into a message to Rami.';
  } catch {
    window.prompt('Copy this shortlist link and send it to Rami.', url.href);
  }
});

render();
