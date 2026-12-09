(() => {
  const actions = new Map([
    ['start', 'size_card_start'],
    ['png_download_requested', 'size_card_png_generated'],
    ['pdf_download_requested', 'size_card_pdf_generated'],
    ['print_requested', 'size_card_print_requested'],
    ['app_store_click', 'app_store_click']
  ]);
  const surfaces = new Map([
    ['/search/', 'universal_search'], ['/guides/', 'help_center'], ['/faq/', 'faq'],
    ['/tools/actor-size-card/', 'actor_size_card']
  ]);
  const path = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  if (!surfaces.has(path)) return;
  const surface = surfaces.get(path);
  const allowedResults = new Set((window.iTFactorResourceIndex || []).map(item => item.url));
  const safeEmit = detail => document.dispatchEvent(new CustomEvent('itfactor:measurement', {detail}));

  document.addEventListener('itfactor:resource-search', event => {
    const { action, route, resultCount } = event.detail || {};
    if (surface === 'actor_size_card') return;
    if (action === 'search_used' && Number.isInteger(resultCount) && resultCount >= 0 && resultCount <= 10) {
      safeEmit({event: 'site_search_used', surface, result_count: resultCount});
    }
    if (action === 'search_result_click' && allowedResults.has(route)) {
      safeEmit({event: 'site_search_result_click', surface, result_id: route});
    }
  });
  document.addEventListener('itfactor:size-card', event => {
    const action = event.detail?.action;
    if (surface !== 'actor_size_card' || !actions.has(action)) return;
    const payload = {event: actions.get(action), surface};
    if (action === 'app_store_click') payload.apple_campaign = 'size_card_web';
    safeEmit(payload);
  });
})();
