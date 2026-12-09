// Geometry is in PDF points, matching the native 8.5 × 5.5 inch export.
// The four badge rasters contain only the platform glyphs from the reference card.
(() => {
  'use strict';

  const PAGE_W = 612, PAGE_H = 396;
  const family = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
  const socialIds = ['instagram', 'facebook', 'tiktok', 'imdb'];
  const appUrl = 'https://apps.apple.com/us/app/it-factor-self-tape-studio/id6756082184';
  let sprite;

  function badges() {
    if (sprite) return sprite;
    const pixels = atob(badgeRGB);
    sprite = document.createElement('canvas');
    sprite.width = 112;
    sprite.height = 28;
    const context = sprite.getContext('2d');
    const image = context.createImageData(sprite.width, sprite.height);
    for (let i = 0, dest = 0; i < pixels.length; dest += 4) {
      image.data[dest] = pixels.charCodeAt(i++);
      image.data[dest + 1] = pixels.charCodeAt(i++);
      image.data[dest + 2] = pixels.charCodeAt(i++);
      image.data[dest + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    return sprite;
  }

  function rounded(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function font(ctx, size, weight = 400) {
    ctx.font = weight + ' ' + size + 'px ' + family;
  }

  // Given a finite text budget, wrap long names/addresses including unbroken words.
  function linesWithin(ctx, text, width) {
    const lines = [];
    let line = '';
    for (const word of String(text).trim().split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (ctx.measureText(next).width <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const ch of word) {
        if (line && ctx.measureText(line + ch).width > width) {
          lines.push(line);
          line = '';
        }
        line += ch;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function textFit(ctx, text, x, baseline, width, size, weight = 400, color = '#111') {
    font(ctx, size, weight);
    const measured = ctx.measureText(text).width;
    if (measured > width) font(ctx, Math.max(size * .76, size * width / measured), weight);
    ctx.fillStyle = color;
    ctx.fillText(text, x, baseline, width);
  }

  function cellValue(ctx, value, x, baseline, width, size, color) {
    font(ctx, size);
    if (ctx.measureText(value).width <= width * 1.24) {
      textFit(ctx, value, x, baseline, width, size, 400, color);
      return;
    }
    // Long clothing sizes or descriptions get two readable lines within the row.
    let small = 8;
    let parts;
    do {
      font(ctx, small);
      parts = linesWithin(ctx, value, width);
      if (parts.length <= 2 || small <= 6) break;
      small -= .5;
    } while (true);
    ctx.fillStyle = color;
    ctx.fillText(parts[0], x, baseline - 4.5, width);
    if (parts.length > 1) ctx.fillText(parts.slice(1).join(''), x, baseline + 3.2, width);
  }

  function drawPortrait(ctx, photo, model, stats) {
    const x = 24, y = 24, w = 240, h = 348;
    ctx.save();
    rounded(ctx, x, y, w, h, 16);
    ctx.clip();
    if (photo) {
      const zoom = Math.min(3, Math.max(1, Number(model.photoScale) || 1));
      const fx = Math.max(0, Math.min(1, model.photoX ?? .5));
      const fy = Math.max(0, Math.min(1, model.photoY ?? .5));
      const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight) * zoom;
      const sw = Math.min(photo.naturalWidth, w / scale), sh = Math.min(photo.naturalHeight, h / scale);
      ctx.drawImage(photo, (photo.naturalWidth - sw) * fx,
        (photo.naturalHeight - sh) * fy, sw, sh, x, y, w, h);
    }
    if (stats.length) {
      const boxH = 18 + 13 * stats.length;
      const boxY = y + h - boxH;
      // One transparent fill. The outer photo clip supplies the two bottom corners.
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, boxY + 15);
      ctx.quadraticCurveTo(x, boxY, x + 15, boxY);
      ctx.lineTo(x + w - 15, boxY);
      ctx.quadraticCurveTo(x + w, boxY, x + w, boxY + 15);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,.57)';
      ctx.fill();
      stats.forEach(({label, value}, index) => {
        const lineY = boxY + 20 + index * 13;
        textFit(ctx, label + ':', x + 12, lineY, 82, 11, 600, '#eee');
        cellValue(ctx, value, x + 100, lineY, w - 111, 11, '#fff');
      });
    }
    ctx.restore();
  }

  const profileHosts = {
    instagram: new Set(['instagram.com', 'www.instagram.com']),
    facebook: new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com']),
    tiktok: new Set(['tiktok.com', 'www.tiktok.com', 'm.tiktok.com']),
    imdb: new Set(['imdb.com', 'www.imdb.com', 'm.imdb.com'])
  };
  const instagramSections = new Set(['accounts', 'about', 'api', 'developer', 'direct',
    'explore', 'legal', 'oauth', 'p', 'reel', 'reels', 'share', 'stories', 'tv', 'web']);
  const facebookSections = new Set(['about', 'ads', 'business', 'dialog', 'events', 'friends',
    'gaming', 'groups', 'help', 'home.php', 'l.php', 'login', 'login.php', 'marketplace',
    'me', 'messaging', 'notifications', 'oauth', 'pages', 'people', 'permalink.php', 'photo',
    'photo.php', 'plugins', 'privacy', 'recover', 'reel', 'reels', 'search', 'settings',
    'share', 'share.php', 'sharer', 'sharer.php', 'story.php', 'watch']);

  function socialURL(platform, value) {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password || url.port ||
          !profileHosts[platform]?.has(url.hostname)) return null;
      const path = url.pathname;
      const slug = path.replace(/^\/|\/$/g, '');
      if (platform === 'instagram' &&
          (!/^[a-z0-9._]{1,30}$/i.test(slug) || instagramSections.has(slug.toLowerCase()))) return null;
      if (platform === 'tiktok' && !/^\/@[a-z0-9._]{1,24}\/?$/i.test(path)) return null;
      if (platform === 'imdb' && !/^\/name\/nm\d+\/?$/.test(path)) return null;
      if (platform === 'facebook' && path === '/profile.php') {
        const ids = url.searchParams.getAll('id');
        return ids.length === 1 && /^\d+$/.test(ids[0]) ?
          'https://www.facebook.com/profile.php?id=' + ids[0] : null;
      }
      if (platform === 'facebook' &&
          !/^\/(?:people|pages)\/[a-z0-9._-]+\/\d+\/?$/i.test(path) &&
          (!/^[a-z0-9.]+$/i.test(slug) || facebookSections.has(slug.toLowerCase()))) return null;
      return 'https://www.' + platform + '.com' + path;
    } catch { return null; }
  }

  window.sizeCardSocialURL = socialURL;

  const nativeOrder = ['shirt','pants','shoe','waist','inseam','glove','hat','dress','chest',
    'underbust','cup','hips','shoe-width','jacket','sleeve'];

  function wardrobe(ctx, sizeItems, x, right, bottom, logo, links) {
    const rows = Math.ceil(sizeItems.length / 2);
    const top = bottom - Math.max(1, rows) * 16;
    const step = (right - x + 12) / 2;
    const labelWidth = Math.min(56, (step - 9) * .45);
    const colWidth = step - 9;
    // Keep the native mark position when it is clear of text. Long sizes take priority.
    let mark = {x:510.32,y:272.32,w:63.36,h:63.36};
    if (logo && rows) {
      let textRight = 0;
      font(ctx, 11.5);
      sizeItems.forEach((item,i) => {
        const y = top + Math.floor(i / 2) * 16 + 12;
        if (i % 2 && y > mark.y + 4 && y < mark.y + mark.h + 7) {
          const actualWidth = Math.min(colWidth - labelWidth, ctx.measureText(item.value).width);
          textRight = Math.max(textRight, x + step + labelWidth + actualWidth);
        }
      });
      // The authentic logo has transparent padding at its sides. Slide it first,
      // so short wardrobe sizes preserve the native scale and generous margins.
      const desiredLeft = Math.max(mark.x, textRight + 3 - mark.w * .11);
      if (desiredLeft + mark.w <= right + 7) mark.x = desiredLeft;
      else mark = {x:right-30, y:370-30, w:30, h:30};
    }
    if (logo) {
      ctx.save();
      ctx.globalAlpha = .23;
      ctx.drawImage(logo, mark.x, mark.y, mark.w, mark.h);
      ctx.restore();
      links.push({url:appUrl, ...mark});
    }

    sizeItems.forEach(({label,value},i) => {
      const xx = x + (i % 2) * step;
      const baseline = top + Math.floor(i / 2) * 16 + 12;
      const valueX = xx + labelWidth;
      let valueWidth = colWidth - labelWidth;
      if (logo && valueX < mark.x && baseline > mark.y + 2 && baseline < mark.y + mark.h + 5) {
        valueWidth = Math.max(17, Math.min(valueWidth, mark.x + mark.w * .10 - valueX));
      }
      textFit(ctx, label, xx, baseline, labelWidth - 5.5, 11, 600, '#282828');
      cellValue(ctx, value, valueX, baseline, valueWidth, 11.5, '#111');
    });
    return sizeItems.length ? top : bottom;
  }

  function info(ctx, x, right, heightLimit, name, fields, social, links, noPhotoStats) {
    const width = right - x;
    function layout(scale) {
      let y = 40;
      const runs = [];
      function add(text, size, weight, lineH, gap = 0, maxWidth = width) {
        if (!text) return;
        size *= scale;
        y += gap * scale;
        font(ctx, size, weight);
        for (const line of linesWithin(ctx, text, maxWidth)) {
          runs.push({line,size,weight,x,y: y + size,maxWidth});
          y += lineH * scale;
        }
      }
      add(name,30.5,700,34);
      const badgeSpan = social.length ? 14 + (social.length - 1) * 20 : 0;
      const badgeX = Math.min(x + 180, right - badgeSpan);
      const badgeY = y + 8 * scale;
      const identityWidth = social.length ? badgeX - x - 8 : width;
      if (fields.union) add(fields.union,14,600,16,5,identityWidth);
      else if (social.length) y += 21 * scale;
      add(fields['member-id'] ? 'Member #' + fields['member-id'].replace(/^#\s*/, '') : '',10.5,400,14,1);
      add(fields.location ? 'Location: ' + fields.location : '',10.5,400,14,2);
      add(fields.email,12,400,16,2);
      add(fields.phone,12,400,16);
      const repTitle = [fields['rep-type']?.toUpperCase(),fields['rep-name']].filter(Boolean).join(' · ');
      const anyRep = repTitle || fields['rep-agency'] || fields['rep-phone'] || fields['rep-email'];
      if (anyRep) y += 6 * scale;
      add(repTitle,11,650,16);
      add(fields['rep-agency'],12,400,16);
      add(fields['rep-phone'],12,400,16);
      add(fields['rep-email'],12,400,16);
      if (noPhotoStats.length) {
        y += 5 * scale;
        for (const item of noPhotoStats) add(item.label + ': ' + item.value, 11.5, 500, 15);
      }
      return {runs, badgeX,badgeY, bottom:y};
    }
    let scale = 1;
    let rows = layout(scale);
    while (rows.bottom > heightLimit && scale > .4) {
      scale -= .025;
      rows = layout(scale);
    }
    ctx.fillStyle = '#080808';
    for (const run of rows.runs) {
      font(ctx,run.size,run.weight);
      ctx.fillText(run.line,run.x,run.y,run.maxWidth);
    }
    social.forEach(({id,url},i) => {
      const xx = rows.badgeX + i * 20;
      ctx.drawImage(badges(), socialIds.indexOf(id) * 28, 0, 28, 28, xx, rows.badgeY, 14, 14);
      links.push({url, x:xx, y:rows.badgeY, w:14, h:14});
    });
    return rows.bottom;
  }

  window.drawSizeCard = (ctx, model) => {
    const links = [];
    const {photo,items = [],logo,showLogo = true} = model;
    const fields = Object.fromEntries(items.map(i=>[i.id,i.value]));
    const stats = ['height','weight','hair','eyes'].map(id=>items.find(i=>i.id===id)).filter(Boolean);
    const sizes = nativeOrder.map(id=>items.find(i=>i.id===id)).filter(Boolean);
    for (const item of items) if (item.group==='size' && !nativeOrder.includes(item.id)) sizes.push(item);
    const social = socialIds.map(id=>({id, url:socialURL(id,fields[id])})).filter(i=>i.url);
    ctx.save();
    ctx.setTransform(ctx.canvas.width / PAGE_W,0,0,ctx.canvas.height / PAGE_H,0,0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,PAGE_W,PAGE_H);
    ctx.textBaseline = 'alphabetic';
    ctx.imageSmoothingQuality = 'high';
    if (photo) drawPortrait(ctx,photo,model,stats);
    const left = photo ? 288 : 24;
    const rowCount = Math.ceil(sizes.length / 2);
    const naturalTop = 370 - rowCount * 16;
    const socialLinks = [];
    const infoEnd = info(ctx,left,588,naturalTop - 7,model.name || 'Your name',
      fields,social,socialLinks,photo ? [] : stats);
    const compact = rowCount <= 4;
    const gridTop = compact ? Math.min(naturalTop,Math.max(132,infoEnd + 28)) : naturalTop;
    wardrobe(ctx, sizes, left, 588, gridTop + rowCount * 16,
      showLogo && logo?.naturalWidth ? logo : null, links);
    ctx.restore();
    return links.concat(socialLinks);
  };
  const badgeRGB = '//////////////////////////////////7+7s3g14y3xVqXuTuFtDaDszWEtDuJvVqd0Yu7683i//7+/////////////////////////////////////////////////////////////////v7/x938fa/4RI31IXfzG3PyG3PyIXfzRI31fa/4x938/v7/////////////////////////////////////////////////7e3tkpKSQkJCGxsbBwcHAgICAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgICBwcHGxsbQkJCkpKS7e3t/////////////////////////vjk+d579ssw9cYe9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cYe9ssw+d57/vjk/////////////////////////////////vz95a3KxlCPvDR/uTR/tzSAtjSBtDODsjODsDWErzOGrDWHqzSItVCZ3K3Q/vz9////////////////////////////////////////////////+/3/osb6OYb0GXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyOYb0osb6+/3/////////////////////////////////////jY2NDQ0NAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADQ0NjY2N/////////////////O249cgm9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cgm/O24////////////////////////89fkzl+XvzR7vTN8vDR9uTV+uDOAtjSBtDWCszOErzWFrzOGrTSHqjSIqTSKpzOLuV+k7dfo////////////////////////////////////////0eP9S5H1GXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyS5H10eP9////////////////////////////b29vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAb29v/////////vjk9cgm9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cgm/vjk////////////////7LvSx0GCwTR5wTN6vzR8vDR9uzR/uTR/tzWAtDSCsjSEsDSFrjSHqzSIqjOJqDOKpzKLpDKNqkGV4LvZ////////////////////////////////s9D7KXzzGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyKXzzs9D7////////////////////jY2NAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAjY2N////+d579cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX+d57////////////7LvRxzh6xTR3wzR5wTV6wDN7vTV8uzR+uTR/tzSBtDWCsjSErzSFrTOGqzOJqTKJpjSKpTKMozOMojKOozaR37va////////////////////////s9D7H3bzGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyH3bzs9D7////////////7e3tDQ0NAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADQ0N7e3t9ssw9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9ssw////////9dbjzEF+xzN2xzR3wzR3wzR5wTN6vzR7vDR9ujR/tzSAtTOCsjSEsDOGrTSHqjSJqDSLpjOLpDOMojONoTKOoDGOpECX7Nbp////////////////0eP9KXzzGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPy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6mBc62Jb7WRa7WdZ7mpX7mxX8W9W8HBV8nNT8nRS9H9d+9HF////////////////////////////////s9D7KXzzGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyKXzzs9D7////////////////////jY2NAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAjY2N////+d579cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX+d57////////////////////+tzg6neC5VVg51Zg6Fle6Fte6V5d6V9c6mJc7WVZ7GdZ7mlY7WtW8G5W729V8XFU9ZF4/OTd////////////////////////////////////////0eP9S5H1GXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyS5H10eP9////////////////////////////b29vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAb29v/////////vjk9cgm9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cgm/vjk//////////////////////////z99bu/6m5251pf6Fxd6V5d6mBb62Jb7GRa7mda7WhY7mtY72xW8oNs+cW6//38////////////////////////////////////////////////+/3/osb6OYb0GXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyGXPyOYb0osb6+/3/////////////////////////////////////jY2NDQ0NAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADQ0NjY2N/////////////////O249cgm9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cgm/O24//////////////////////////////////////7++dfY8qKj7Xx762Vi62Nb7GZb7Wxf8YN39aug+9vW//7+/////////////////////////////////////////////////////////////////v7/x938fa/4RI31IXfzG3PyG3PyIXfzRI31fa/4x938/v7/////////////////////////////////////////////////7e3tkpKSQkJCGxsbBwcHAgICAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgICBwcHGxsbQkJCkpKS7e3t/////////////////////////vjk+d579ssw9cYe9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cQX9cYe9ssw+d57/vjk////////';
})();
