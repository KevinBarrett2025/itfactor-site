// The native card is a single half-letter landscape page with an image and optional links.
(() => {
  'use strict';
  const pageWidth = 612;
  const pageHeight = 396;
  const encoder = new TextEncoder();

  function linkAnnotation(link) {
    const { x, y, w, h } = link;
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
    let destination;
    try {
      destination = new URL(link.url);
    } catch {
      return null;
    }
    if (!['https:', 'http:'].includes(destination.protocol)) return null;
    const left = Math.max(0, x);
    const right = Math.min(pageWidth, x + w);
    const bottom = Math.max(0, pageHeight - y - h);
    const top = Math.min(pageHeight, pageHeight - y);
    if (right <= left || top <= bottom) return null;
    const rectangle = [left, bottom, right, top].map(value => value.toFixed(2)).join(' ');
    // A hex string keeps literal parentheses and punctuation in profile URLs intact.
    const uri = Array.from(encoder.encode(destination.href), b => b.toString(16).padStart(2, '0')).join('');
    return '<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [' + rectangle +
      '] /A << /S /URI /URI <' + uri + '> >> >>';
  }

  async function buildCardPDF(canvas, links) {
    const { width, height } = canvas;
    const rgba = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    const rgb = new Uint8Array(width * height * 3);
    for (let source = 0, target = 0; source < rgba.length; source += 4) {
      rgb[target++] = rgba[source];
      rgb[target++] = rgba[source + 1];
      rgb[target++] = rgba[source + 2];
    }
    let image = rgb;
    let filter = '';
    if (typeof CompressionStream === 'function' && typeof Blob.prototype.stream === 'function') {
      const stream = new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
      image = new Uint8Array(await new Response(stream).arrayBuffer());
      filter = ' /Filter /FlateDecode';
    }
    const annotations = links.map(linkAnnotation).filter(Boolean);
    const annotationRefs = annotations.map((_, i) => (i + 6) + ' 0 R').join(' ');
    const chunks = [];
    const offsets = [0];
    let position = 0;
    function append(value) {
      const bytes = typeof value === 'string' ? encoder.encode(value) : value;
      chunks.push(bytes);
      position += bytes.byteLength;
    }
    function object(...parts) {
      const id = offsets.length;
      offsets.push(position);
      append(id + ' 0 obj\n');
      parts.forEach(append);
      append('\nendobj\n');
    }
    append('%PDF-1.4\n');
    append(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    object('<< /Type /Catalog /Pages 2 0 R >>');
    object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 396] ' +
      '/Resources << /XObject << /Card 4 0 R >> >> /Contents 5 0 R ' +
      '/Annots [' + annotationRefs + '] >>');
    object('<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8' + filter + ' /Length ' + image.byteLength +
      ' >>\nstream\n', image, '\nendstream');
    const paint = 'q\n612 0 0 396 0 0 cm\n/Card Do\nQ\n';
    object('<< /Length ' + paint.length + ' >>\nstream\n' + paint + 'endstream');
    annotations.forEach(annotation => object(annotation));
    const xref = position;
    append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
    offsets.slice(1).forEach(offset => append(String(offset).padStart(10, '0') + ' 00000 n \n'));
    append('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(chunks, { type: 'application/pdf' });
  }

  window.buildSizeCardPDF = buildCardPDF;
})();
