(() => {
  const siteHosts = new Set(['itfactor.studio', 'www.itfactor.studio']);
  const receiver = 'https://itfactor-site.pages.dev';
  if (!siteHosts.has(location.hostname)) return;

  const consentKey = 'itfactor-resource-analytics';
  const handoffKey = 'itfactor-search-result';
  const path = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  const sourcePages = new Set(['/search/', '/guides/', '/faq/', '/tools/actor-size-card/']);
  let frame;
  let loaded = false;
  const queue = [];
  let linkClick;
  let allowed = false;
  let arrival;
  try {
    allowed = sessionStorage.getItem(consentKey) === 'yes';
    arrival = JSON.parse(sessionStorage.getItem(handoffKey));
    sessionStorage.removeItem(handoffKey);
  } catch {}

  function send(payload) {
    if (loaded) frame.contentWindow.postMessage(payload, receiver);
    else if (queue.length < 12) queue.push(payload);
  }

  function enable() {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Resource analytics';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.referrerPolicy = 'no-referrer';
    frame.src = receiver + '/resource-measurement/';
    const activeFrame = frame;
    frame.addEventListener('load', () => {
      if (frame !== activeFrame) return;
      loaded = true;
      queue.splice(0).forEach(send);
    }, {once: true});
    document.body.append(frame);
  }

  if (allowed && arrival?.target === path && Date.now() < arrival.expires &&
      arrival.event === 'site_search_result_click') {
    enable();
    send({event: arrival.event, path: arrival.path, result_id: arrival.result_id});
  }
  if (!sourcePages.has(path)) return;
  if (allowed) enable();

  const settings = document.createElement('p');
  settings.className = 'rc-analytics-choice';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Share resource usage with Google Analytics';
  button.setAttribute('aria-pressed', String(allowed));
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  status.textContent = allowed ? ' On' : ' Off';
  settings.append(button, status);
  (document.querySelector('footer') || document.body).append(settings);
  button.addEventListener('click', () => {
    allowed = !allowed;
    try {
      if (allowed) sessionStorage.setItem(consentKey, 'yes');
      else {
        sessionStorage.removeItem(consentKey);
        sessionStorage.removeItem(handoffKey);
      }
    } catch {}
    if (allowed) enable();
    else {
      frame?.remove();
      frame = null;
      loaded = false;
      queue.length = 0;
    }
    button.setAttribute('aria-pressed', String(allowed));
    status.textContent = allowed ? ' On' : ' Off';
  });

  document.addEventListener('itfactor:measurement', ({detail}) => {
    if (!allowed) return;
    const {event, result_count, result_id} = detail || {};
    const payload = {event, path, result_count, result_id};
    if (event !== 'site_search_result_click') {
      send(payload);
      return;
    }
    linkClick = payload;
    setTimeout(() => {
      if (linkClick !== payload) return;
      linkClick = null;
      if (allowed) send(payload);
    }, 0);
  });

  window.addEventListener('click', event => {
    if (!allowed || !linkClick || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('#site-search-results a');
    if (!link || link.origin !== location.origin || link.pathname === path ||
        link.pathname + link.hash !== linkClick.result_id) return;
    try {
      sessionStorage.setItem(handoffKey, JSON.stringify({...linkClick,
        target: link.pathname, expires: Date.now() + 15000}));
      linkClick = null;
    } catch {}
  });
})();
