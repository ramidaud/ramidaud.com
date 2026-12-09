'use strict';

const vectorCache = new Map();
const printInches = 8;

function getVector(id) {
  if (!vectorCache.has(id)) {
    vectorCache.set(id, fetch('vector/' + id + '.json.gz')
      .then(async response => {
        if (!response.ok) throw new Error('Vector source unavailable');
        const data = new Uint8Array(await response.arrayBuffer());
        if (data[0] !== 0x1f || data[1] !== 0x8b) return JSON.parse(new TextDecoder().decode(data));
        const inflated = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(inflated).json();
      })
      .catch(error => {
        vectorCache.delete(id);
        throw error;
      }));
  }
  return vectorCache.get(id);
}

function vectorSvg({size, layers}, title) {
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const paths = layers.map(([rgb, data]) => {
    const hex = '#' + rgb.map(value => value.toString(16).padStart(2, '0')).join('');
    return `<path fill="${hex}" d="${data}"/>`;
  });
  return new Blob([
    `<svg xmlns="http://www.w3.org/2000/svg" width="${printInches}in" height="${printInches}in" viewBox="0 0 ${size} ${size}" fill-rule="evenodd">\n`,
    '<title>' + escape(title) + ' | 2026 Nutcracker Hockey Tournament</title>\n',
    '<desc>Vector trace with editable paths and sRGB fills.</desc>\n',
    ...paths, '\n</svg>',
  ], {type: 'image/svg+xml'});
}

async function downloadVector(id, title) {
  const vector = await getVector(id);
  const blob = vectorSvg(vector, title);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nutcracker-2026-' + id + '.svg';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
