// The editor lives entirely in this page. The canvas is also the print and PNG source.
(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const form = byId('size-form');
  const nameInput = byId('actor-name');
  const photoInput = byId('headshot');
  const removePhoto = byId('remove-headshot');
  const pngButton = byId('export-png');
  const printButton = byId('export-print');
  const pdfButton = byId('export-pdf');
  const logo = document.querySelector('.brand img');
  const previewDialog = byId('preview-dialog');
  const enlargedImage = byId('enlarged-image');
  const enlargeButton = byId('enlarge-preview');
  const photoStatus = byId('photo-status');
  const status = byId('card-status');
  const afterExport = byId('after-export');
  const canvas = byId('card-canvas');
  const description = byId('card-description');
  const fields = Array.from(form.querySelectorAll('[data-card-label]'));
  const units = byId('units');
  const unitStatus = byId('unit-status');
  const lengths = fields.filter((field) => field.dataset.cardUnitFrom === 'units');
  const centimeters = new Map();
  const optionalGroups = ['identity', 'rep', 'social'];
  const ctx = canvas.getContext('2d');
  const photoHint = photoStatus.textContent.trim();
  const fractions = {'¼':'1/4','½':'1/2','¾':'3/4','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8','⅓':'1/3','⅔':'2/3'};
  const actions = new Set(['start', 'png_download_requested', 'pdf_download_requested', 'print_requested', 'app_store_click']);
  const fileControls = byId('generated-file');
  const fileLink = byId('generated-download');
  const shareButton = byId('generated-share');
  let generatedFile = null;
  let generatedUrl = '';
  let photo = null;
  let photoRequest = 0;
  let photoPending = false;
  let exportRequest = 0;
  let started = false;
  let previousUnits = units.value;

  // Only fixed action names leave this component, even when listeners are attached.
  function action(value) {
    if (actions.has(value)) {
      document.dispatchEvent(new CustomEvent('itfactor:size-card', { detail: { action: value } }));
    }
  }

  function start() {
    if (!started) {
      started = true;
      action('start');
    }
  }

  function clean(value, limit) {
    return Array.from(value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .trim().replace(/\s+/g, ' ')).slice(0, limit).join('');
  }

  // Unit marks belong to the value. The selector supplies a unit only for bare numbers.
  function magnitude(value) {
    if (/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value)) return Number(value.replace(',', '.'));
    const fraction = value.match(/^(?:(\d+)[\s-]+)?(\d+)\s*\/\s*(\d+)$/);
    if (!fraction) return NaN;
    const whole = Number(fraction[1] || 0);
    const numerator = Number(fraction[2]);
    const denominator = Number(fraction[3]);
    if (!denominator || (whole && numerator >= denominator)) return NaN;
    return whole + numerator / denominator;
  }

  function parseLength(raw, defaultUnit) {
    const value = raw.trim().toLowerCase()
      .replace(/[‘’ʼ′]/g, "'").replace(/[“”ʺ″]/g, '"').replace(/''/g, '"')
      .replace(/[¼½¾⅛⅜⅝⅞⅓⅔]/g, (c) => ' ' + fractions[c])
      .replace(/\u2044/g, '/').replace(/\s+/g, ' ').trim();
    const feet = value.match(/^(.+?)\s*(?:'|feet\b|foot\b|ft\.?(?![a-z]))\s*(.*?)$/);
    let cm;
    if (feet) {
      const count = magnitude(feet[1].trim());
      const remainder = feet[2].replace(/(?:"|inches|inch|in\.?)$/, '').trim();
      if (!Number.isFinite(count) || (feet[2] && (!remainder || !Number.isInteger(count)))) return NaN;
      const inches = remainder ? magnitude(remainder) : 0;
      if (!Number.isFinite(inches) || inches >= 12) return NaN;
      cm = (count * 12 + inches) * 2.54;
    } else {
      const marked = value.match(/^(.*?)\s*("|inches|inch|in\.?|cm\.?|centimeters?|centimetres?)$/);
      const amount = magnitude(marked ? marked[1].trim() : value);
      let unit = defaultUnit;
      if (marked) unit = marked[2].startsWith('c') ? 'cm' : 'in';
      cm = amount * (unit === 'in' ? 2.54 : 1);
    }
    return Number.isFinite(cm) && cm > 0 ? cm : NaN;
  }

  function numberText(amount) {
    return amount.toLocaleString('en-US', {
      useGrouping: false,
      maximumFractionDigits: amount > 0 && amount < 0.001 ? 20 : 3
    });
  }

  function lengthText(cm, field) {
    if (units.value === 'cm') return numberText(cm) + ' cm';
    const inches = cm / 2.54;
    if (field.id !== 'height' || inches < 12) return numberText(inches) + '″';
    const rounded = Math.round(inches * 1000) / 1000;
    return Math.floor(rounded / 12) + '′ ' + numberText(rounded % 12) + '″';
  }

  function validateLength(field) {
    const valid = !field.value.trim() || Number.isFinite(parseLength(field.value, units.value));
    const hint = field.id === 'height' ? 'Try 6′ 1″, 73 in, or 185.42 cm.'
      : 'Try 43″, 34 1/2 in, or 86 cm.';
    const message = valid ? '' : 'Check ' + field.dataset.cardLabel.toLowerCase() + '. ' + hint;
    field.setCustomValidity(message);
    const help = byId(field.id + '-format-error');
    if (help) { help.textContent = message; help.hidden = valid; }
    if (valid) field.removeAttribute('aria-invalid');
    else field.setAttribute('aria-invalid', 'true');
    return valid;
  }

  // Preserve the unrounded physical length through repeated unit switches, and detect
  // values inserted by browser autofill without a normal input event.
  function currentCm(field, defaultUnit) {
    const prior = centimeters.get(field);
    return prior?.text === field.value && prior.unit === defaultUnit
      ? prior.cm : parseLength(field.value, defaultUnit);
  }

  function changeUnits() {
    if (units.value === previousUnits) return;
    start();
    const old = previousUnits;
    const next = units.value;
    const invalid = lengths.find((field) => field.value.trim() && !Number.isFinite(currentCm(field, old)));
    if (invalid) {
      units.value = old;
      validateLength(invalid);
      if (unitStatus) unitStatus.textContent = 'Correct ' + invalid.dataset.cardLabel +
        ' before changing units. Your measurements are still in ' + old + '.';
      showProblem(invalid);
      return;
    }
    let didConvert = false;
    for (const field of lengths) {
      if (!field.value.trim()) continue;
      const cm = currentCm(field, old);
      field.value = numberText(next === 'in' ? cm / 2.54 : cm);
      centimeters.set(field, { cm, text: field.value, unit: next });
      validateLength(field);
      didConvert = true;
    }
    previousUnits = next;
    if (unitStatus) unitStatus.textContent = didConvert ? 'Entered measurements converted from ' +
      old + ' to ' + next + '.' : 'Enter measurements in ' + next + '.';
    render();
  }

  function entries() {
    const result = [];
    for (const field of fields) {
      if (field.matches(':disabled')) continue;
      let value = clean(field.value, field.maxLength > 0 ? field.maxLength : 180);
      if (!value) continue;
      if (lengths.includes(field)) {
        const cm = currentCm(field, units.value);
        if (!Number.isFinite(cm)) continue;
        value = lengthText(cm, field);
      } else if (field.dataset.cardUnitFrom) {
        const unit = byId(field.dataset.cardUnitFrom).value;
        if (unit) value += ' ' + unit;
      } else if (field.dataset.cardUnit) {
        value += ' ' + field.dataset.cardUnit;
      }
      result.push({
        id: field.id, label: field.dataset.cardLabel, value,
        group: field.closest('[data-card-group]')?.dataset.cardGroup || 'size'
      });
    }
    return result;
  }

  function render() {
    const name = clean(nameInput.value, 64);
    const items = entries();
    const summary = items.map(({ label, value }) => label + ': ' + value).join('. ');
    description.textContent = [name || 'Name pending', photo ? 'Headshot included' : '', summary]
      .filter(Boolean).join('. ') + '.';
    if (!ctx) return [];
    return window.drawSizeCard(ctx, {
      name, photo, items, logo, showLogo: byId('show-logo').checked,
      photoScale: Number(byId('photo-scale').value), photoX: Number(byId('photo-x').value),
      photoY: Number(byId('photo-y').value)
    }) || [];
  }

  function refreshButtons() {
    removePhoto.disabled = !photo && !photoPending;
    removePhoto.hidden = removePhoto.disabled;
    pngButton.disabled = !ctx || photoPending;
    printButton.disabled = !ctx || photoPending;
    pdfButton.disabled = !ctx || photoPending;
    byId('photo-framing').hidden = !photo;
  }

  // Read intrinsic dimensions before decoding to bound memory for unusually large images.
  function photoInfo(view) {
    const n = view.byteLength;
    const bytes = new Uint8Array(view.buffer, view.byteOffset, n);
    const has = (offset, signature) => signature.every((v, i) => bytes[offset + i] === v);
    if (n >= 33 && has(0, [137,80,78,71,13,10,26,10]) && has(12, [73,72,68,82])) {
      return ['image/png', view.getUint32(16), view.getUint32(20)];
    }
    if (n >= 30 && has(0, [82,73,70,70]) && has(8, [87,69,66,80])) {
      if (has(12, [86,80,56,88])) {
        const uint24 = (off) => bytes[off] + (bytes[off + 1] << 8) + (bytes[off + 2] << 16);
        return ['image/webp', 1 + uint24(24), 1 + uint24(27)];
      }
      if (has(12, [86,80,56,32]) && has(23, [157,1,42])) {
        return ['image/webp', view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff];
      }
      if (has(12, [86,80,56,76]) && bytes[20] === 47) {
        const packed = view.getUint32(21, true);
        return ['image/webp', (packed & 0x3fff) + 1, ((packed >>> 14) & 0x3fff) + 1];
      }
    }
    if (n > 4 && has(0, [255,216])) {
      const frames = new Set([192,193,194,195,197,198,199,201,202,203,205,206,207]);
      let i = 2;
      while (i + 4 <= n && bytes[i] === 255) {
        while (bytes[i] === 255 && i < n) i++;
        const marker = bytes[i++];
        if (i + 2 > n || marker === 218 || marker === 217) break;
        const length = view.getUint16(i);
        if (length < 2 || i + length > n) break;
        if (frames.has(marker) && length >= 8) {
          return ['image/jpeg', view.getUint16(i + 5), view.getUint16(i + 3)];
        }
        i += length;
      }
    }
    return null;
  }

  async function selectPhoto() {
    const file = photoInput.files[0];
    if (!file) return;
    const request = ++photoRequest;
    let url;
    start();
    photoPending = true;
    refreshButtons();
    photoStatus.textContent = 'Preparing your headshot…';
    try {
      if (!file.size || file.size > 8 * 1024 * 1024) {
        throw new Error('Choose a JPEG, PNG or WebP photo up to 8 MB.');
      }
      const info = photoInfo(new DataView(await file.arrayBuffer()));
      if (request !== photoRequest) return;
      if (!info || (file.type && file.type.toLowerCase() !== info[0])) {
        throw new Error('Choose a valid JPEG, PNG or WebP photo.');
      }
      if (!info[1] || !info[2] || info[1] * info[2] > 50_000_000 || Math.max(info[1], info[2]) > 16000) {
        throw new Error('Choose a smaller photo, up to 50 megapixels and 16,000 pixels per side.');
      }
      url = URL.createObjectURL(file);
      const next = new Image();
      await new Promise((resolve, reject) => {
        next.onload = resolve;
        next.onerror = () => reject(new Error('This photo could not be read. Try another image.'));
        next.src = url;
      });
      if (request !== photoRequest) return;
      photo = next;
      resetFraming();
      photoInput.removeAttribute('aria-invalid');
      photoStatus.textContent = 'Headshot added to your card.';
    } catch (error) {
      if (request !== photoRequest) return;
      photoInput.setAttribute('aria-invalid', 'true');
      photoStatus.textContent = (error.message || 'This photo could not be read.') +
        (photo ? ' Your previous headshot is still on the card.' : '');
    } finally {
      if (url) URL.revokeObjectURL(url);
      if (request === photoRequest) {
        photoInput.value = '';
        photoPending = false;
        refreshButtons();
        render();
      }
    }
  }

  function clearPhoto() {
    photoRequest++;
    photo = null;
    resetFraming();
    photoPending = false;
    photoInput.value = '';
    photoInput.removeAttribute('aria-invalid');
    refreshButtons();
  }

  function showProblem(field) {
    for (let parent = field.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
    field.focus();
    field.reportValidity();
  }

  function validateSocial(field) {
    const valid = !field.value.trim() || Boolean(window.sizeCardSocialURL(field.id, field.value.trim()));
    field.setCustomValidity(valid ? '' : 'Enter a direct HTTPS profile link for ' + field.labels[0].textContent + '.');
    if (valid) field.removeAttribute('aria-invalid');
    else field.setAttribute('aria-invalid', 'true');
  }

  function syncOptionalGroups() {
    for (const group of optionalGroups) {
      const fieldset = byId(group + '-fields');
      fieldset.disabled = !byId('include-' + group).checked;
      if (group !== 'social') continue;
      for (const field of fieldset.querySelectorAll('[data-card-label]')) {
        if (fieldset.disabled) {
          field.setCustomValidity('');
          field.removeAttribute('aria-invalid');
        } else {
          validateSocial(field);
        }
      }
    }
  }

  function ready() {
    if (photoPending || !ctx) return false;
    if (byId('show-logo').checked && (!logo?.complete || !logo.naturalWidth)) {
      status.textContent = logo?.complete
        ? 'The official watermark could not load. Reload the creator or turn off the watermark to export.'
        : 'The watermark is loading. Try again in a moment.';
      return false;
    }
    if (!clean(nameInput.value, 64)) {
      nameInput.setCustomValidity('Enter the name you want on your card.');
      nameInput.setAttribute('aria-invalid', 'true');
      status.textContent = 'Enter your name to export your card.';
      nameInput.focus();
      nameInput.reportValidity();
      return false;
    }
    const invalid = lengths.find((field) => !validateLength(field));
    if (invalid) {
      status.textContent = invalid.validationMessage;
      showProblem(invalid);
      return false;
    }
    if (!entries().some(({group, id}) => group === 'size' || id === 'height')) {
      status.textContent = 'Add at least one measurement or clothing size to export your card.';
      byId('height').focus();
      return false;
    }
    syncOptionalGroups();
    const invalidOther = Array.from(form.elements).find((field) => field.willValidate && !field.validity.valid);
    if (invalidOther) {
      status.textContent = invalidOther.validationMessage;
      showProblem(invalidOther);
      return false;
    }
    start();
    render();
    return true;
  }

  function clearGeneratedFile() {
    if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    generatedUrl = '';
    generatedFile = null;
    fileLink.removeAttribute('href');
    fileControls.hidden = true;
  }

  function offerFile(blob, format) {
    clearGeneratedFile();
    const filename = 'actor-size-card.' + format.toLowerCase();
    // Safari can open a PDF blob in its viewer and navigate away from the form.
    // Offer the exact same bytes as a download while keeping the PDF type for Share.
    const downloadBlob = format === 'PDF' ? new Blob([blob], { type: 'application/octet-stream' }) : blob;
    generatedUrl = URL.createObjectURL(downloadBlob);
    generatedFile = new File([blob], filename, { type: blob.type });
    fileLink.href = generatedUrl;
    fileLink.download = filename;
    fileLink.textContent = 'Save ' + format + ' again';
    const canShare = navigator.canShare?.({ files: [generatedFile] }) === true;
    shareButton.hidden = !canShare;
    shareButton.textContent = 'Share ' + format;
    fileControls.hidden = false;
    afterExport.hidden = false;
    action(format.toLowerCase() + '_download_requested');
    // Keep a direct link available if the browser requires a fresh user tap.
    fileLink.click();
    status.textContent = 'Your ' + format + ' is ready. If it opens in a preview, use its Share menu to save the file.';
  }

  shareButton.addEventListener('click', async () => {
    if (!generatedFile) return;
    try {
      await navigator.share({ files: [generatedFile] });
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Sharing was unavailable. Use the save link to open your file.';
    }
  });

  function exportPng() {
    if (!ready()) return;
    const request = ++exportRequest;
    status.textContent = 'Preparing your PNG…';
    try {
      canvas.toBlob((blob) => {
        if (request !== exportRequest) return;
        if (!blob) {
          status.textContent = 'PNG export was unavailable. Try Print / Save PDF.';
          return;
        }
        offerFile(blob, 'PNG');
      }, 'image/png');
    } catch {
      status.textContent = 'PNG export was unavailable. Try Print / Save PDF.';
    }
  }

  function resetFraming() {
    for (const id of ['photo-scale','photo-x','photo-y']) {
      const slider = byId(id);
      slider.value = slider.defaultValue;
    }
  }
  byId('reset-framing').addEventListener('click', () => {
    ++exportRequest;
    resetFraming();
    render();
  });
  logo?.addEventListener('load', render);
  for (const field of lengths) {
    const error = document.createElement('small');
    error.id = field.id + '-format-error';
    error.className = 'field-error';
    error.hidden = true;
    field.insertAdjacentElement('afterend', error);
    const ids = [field.getAttribute('aria-describedby'), error.id].filter(Boolean);
    field.setAttribute('aria-describedby', ids.join(' '));
  }

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', (event) => {
    ++exportRequest;
    if (event.target === photoInput) return;
    if (optionalGroups.some((group) => event.target.id === 'include-' + group)) syncOptionalGroups();
    if (event.target === units) {
      changeUnits();
      return;
    }
    if (lengths.includes(event.target)) {
      const field = event.target;
      centimeters.delete(field);
      validateLength(field);
      if (unitStatus) unitStatus.textContent = '';
    }
    if (event.target.dataset.cardGroup === 'social') validateSocial(event.target);
    if (event.target === nameInput) {
      nameInput.setCustomValidity('');
      nameInput.removeAttribute('aria-invalid');
    }
    start();
    status.textContent = '';
    render();
  });
  units.addEventListener('change', changeUnits);
  photoInput.addEventListener('change', selectPhoto);
  removePhoto.addEventListener('click', () => {
    ++exportRequest;
    clearPhoto();
    photoStatus.textContent = 'Headshot removed.';
    render();
    photoInput.focus();
  });
  function resetEditor() {
    ++exportRequest;
    if (previewDialog.open) previewDialog.close();
    enlargedImage.removeAttribute('src');
    form.reset();
    centimeters.clear();
    previousUnits = units.value;
    lengths.forEach(validateLength);
    syncOptionalGroups();
    if (unitStatus) unitStatus.textContent = '';
    clearPhoto();
    photoStatus.textContent = photoHint;
    nameInput.setCustomValidity('');
    nameInput.removeAttribute('aria-invalid');
    afterExport.hidden = true;
    clearGeneratedFile();
    started = false;
    render();
  }
  byId('reset-card').addEventListener('click', () => {
    if (started && !window.confirm('Clear the name, sizes and headshot from this card?')) return;
    resetEditor();
    status.textContent = 'Card cleared.';
    nameInput.focus();
  });
  window.addEventListener('pagehide', resetEditor);
  window.addEventListener('pageshow', (event) => {
    const navigation = performance.getEntriesByType('navigation')[0];
    if (event.persisted || navigation?.type === 'reload' || navigation?.type === 'back_forward') {
      resetEditor();
      status.textContent = '';
    }
  });
  pngButton.addEventListener('click', exportPng);
  pdfButton.addEventListener('click', async () => {
    if (!ready()) return;
    const request = ++exportRequest;
    status.textContent = 'Preparing your PDF…';
    try {
      const blob = await window.buildSizeCardPDF(canvas, render());
      if (request !== exportRequest) return;
      offerFile(blob, 'PDF');
    } catch {
      if (request === exportRequest) status.textContent = 'PDF download was unavailable. Try Print card.';
    }
  });
  printButton.addEventListener('click', () => {
    if (!ready()) return;
    try {
      action('print_requested');
      window.print();
      afterExport.hidden = false;
      status.textContent = 'Print requested. Choose Save as PDF in the print dialog to keep a copy.';
    } catch {
      status.textContent = 'Printing was unavailable. Try downloading a PNG.';
    }
  });
  afterExport.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) action('app_store_click');
  });
  enlargeButton.addEventListener('click', () => {
    try {
      render();
      enlargedImage.src = canvas.toDataURL('image/png');
      byId('full-resolution').checked = true;
      previewDialog.showModal();
      const scroll = byId('enlarged-scroll');
      scroll.scrollLeft = 0;
      scroll.scrollTop = 0;
    } catch {
      enlargedImage.removeAttribute('src');
      status.textContent = 'The larger preview could not open in this browser.';
    }
  });
  previewDialog.addEventListener('close', () => {
    enlargedImage.removeAttribute('src');
  });
  syncOptionalGroups();
  refreshButtons();
  render();
  if (!ctx) status.textContent = 'This browser cannot draw the size card. Try a browser with canvas support.';
})();
