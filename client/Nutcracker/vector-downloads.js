'use strict';

const vectorCache = new Map();
const encoder = new TextEncoder();
const pointsPerInch = 72;
const printInches = 8;
const pageSize = pointsPerInch * printInches;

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

function cmyk(rgb) {
  const [red, green, blue] = rgb.map(value => value / 255);
  const maximum = Math.max(red, green, blue);
  if (!maximum) return ['0', '0', '0', '1'];
  return [
    (maximum - red) / maximum,
    (maximum - green) / maximum,
    (maximum - blue) / maximum,
    1 - maximum,
  ].map(value => String(Number(value.toFixed(4))));
}

function vectorSvg({size, layers}, title) {
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const paths = layers.map(([rgb, data]) => {
    const hex = '#' + rgb.map(value => value.toString(16).padStart(2, '0')).join('');
    return `<path fill="${hex}" data-cmyk="${cmyk(rgb).join(' ')}" d="${data}"/>`;
  });
  return new Blob([
    `<svg xmlns="http://www.w3.org/2000/svg" width="${printInches}in" height="${printInches}in" viewBox="0 0 ${size} ${size}" fill-rule="evenodd">\n`,
    '<title>' + escape(title) + ' | 2026 Nutcracker Hockey Tournament</title>\n',
    '<desc>Vector trace with editable paths, sRGB fills and CMYK reference values. The companion PDF uses DeviceCMYK fills.</desc>\n',
    ...paths, '\n</svg>',
  ], {type: 'image/svg+xml'});
}

function pdfPath(path) {
  const operations = {M:'m', L:'l', C:'c', Z:'h'};
  return path.replace(/[MLCZ][^MLCZ]*/g, token => {
    const command = operations[token[0]];
    if (command === 'h') return 'h\n';
    const values = token.slice(1).trim().split(/[,\s]+/);
    const stride = command === 'c' ? 6 : 2;
    const lines = [];
    for (let i = 0; i < values.length; i += stride) {
      lines.push(values.slice(i, i + stride).join(' ') + ' ' + command + '\n');
    }
    return lines.join('');
  });
}

async function vectorPdf({size, layers}) {
  const scale = pageSize / size;
  const drawing = [
    `q\n${scale.toFixed(9)} 0 0 ${(-scale).toFixed(9)} 0 ${pageSize} cm\n`,
    ...layers.map(([rgb, data]) => cmyk(rgb).join(' ') + ' k\n' + pdfPath(data) + 'f*\n'),
    'Q\n',
  ].join('');
  const compressed = new Uint8Array(await new Response(
    new Blob([drawing]).stream().pipeThrough(new CompressionStream('deflate'))
  ).arrayBuffer());
  const pieces = [];
  let offset = 0;
  const offsets = [0];

  function write(piece) {
    const bytes = typeof piece === 'string' ? encoder.encode(piece) : piece;
    pieces.push(bytes);
    offset += bytes.byteLength;
  }

  function object(body, stream) {
    const id = offsets.length;
    offsets.push(offset);
    write(id + ' 0 obj\n' + body + '\n');
    if (stream) {
      write('stream\n');
      write(stream);
      write('\nendstream\n');
    }
    write('endobj\n');
  }

  write('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageSize} ${pageSize}] /Resources << >> /Contents 4 0 R >>`);
  object('<< /Length ' + compressed.byteLength + ' /Filter /FlateDecode >>', compressed);
  const startxref = offset;
  write('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  for (const position of offsets.slice(1)) write(String(position).padStart(10, '0') + ' 00000 n \n');
  write('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + startxref + '\n%%EOF\n');
  return new Blob(pieces, {type: 'application/pdf'});
}

async function downloadVector(id, title, format) {
  const vector = await getVector(id);
  const blob = format === 'svg' ? vectorSvg(vector, title) : await vectorPdf(vector);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nutcracker-2026-' + id + (format === 'svg' ? '.svg' : '-cmyk.pdf');
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
