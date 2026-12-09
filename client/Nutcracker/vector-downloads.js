'use strict';

async function downloadVector(id) {
  const response = await fetch('vector/' + id + '.svg.gz');
  if (!response.ok) throw new Error('Vector source unavailable');

  const bytes = new Uint8Array(await response.arrayBuffer());
  const source = new Blob([bytes]);
  const svg = bytes[0] === 0x1f && bytes[1] === 0x8b
    ? await new Response(source.stream().pipeThrough(new DecompressionStream('gzip'))).text()
    : await source.text();
  if (!svg.includes('<svg ')) throw new Error('Invalid SVG source');

  const url = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nutcracker-2026-' + id + '.svg';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
