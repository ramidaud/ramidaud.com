'use strict';

function embeddedSvg(dataUrl, title) {
  const label = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return new Blob([`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="8in" height="8in" viewBox="0 0 1254 1254">
  <title>${label} | 2026 Nutcracker Hockey Tournament</title>
  <desc>Original transparent PNG embedded at native resolution in an 8-inch square SVG.</desc>
  <image width="1254" height="1254" xlink:href="${dataUrl}"/>
</svg>
`], {type: 'image/svg+xml'});
}

async function downloadEmbeddedSvg(id, title) {
  const response = await fetch('png/' + encodeURIComponent(id) + '.png');
  if (!response.ok) throw new Error('Original PNG unavailable');

  const png = new Blob([await response.arrayBuffer()], {type: 'image/png'});
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(png);
  });

  const url = URL.createObjectURL(embeddedSvg(dataUrl, title));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nutcracker-2026-' + id + '.svg';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
