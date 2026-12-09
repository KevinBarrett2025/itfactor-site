(() => {
  const receiver = 'https://itfactor-site.pages.dev';
  const siteOrigins = new Set(['https://itfactor.studio', 'https://www.itfactor.studio']);
  const stream = 'G-TEGGWN4MZD';
  if (location.origin !== receiver || parent === window) return;
  const sources = new Map([
    ['/search/', 'universal_search'], ['/guides/', 'help_center'], ['/faq/', 'faq'],
    ['/tools/actor-size-card/', 'actor_size_card']
  ]);
  const catalog = new Set(window.iTFactorResourceIndex.map(item => item.url));
  const cardEvents = new Set(['size_card_page_visit', 'size_card_start', 'size_card_png_generated',
    'size_card_pdf_generated', 'size_card_print_requested', 'app_store_click']);
  let gaStarted = false;
  window.dataLayer = [];
  function gtag() { window.dataLayer.push(arguments); }

  function start(origin) {
    if (gaStarted) return;
    gaStarted = true;
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('set', {send_page_view: false, allow_google_signals: false});
    gtag('js', new Date());
    gtag('config', stream, {send_page_view: false, allow_google_signals: false,
      allow_ad_personalization_signals: false, page_location: origin + '/resource-measurement/',
      page_referrer: '', ignore_referrer: true});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + stream;
    document.head.append(script);
  }

  window.addEventListener('message', ({data, origin, source}) => {
    if (source !== parent || !siteOrigins.has(origin) || !sources.has(data?.path)) return;
    const {event, path, result_count, result_id} = data;
    const surface = sources.get(path);
    const payload = {send_to: stream, surface, page_location: origin + path,
      page_referrer: '', ignore_referrer: true};
    if (surface === 'actor_size_card') {
      if (!cardEvents.has(event)) return;
      Object.assign(payload, window.iTFactorCardAttribution.accept(data));
      if (event === 'app_store_click') payload.apple_campaign = 'size_card_web';
    } else if (event === 'site_search_used') {
      if (!Number.isInteger(result_count) || result_count < 0 || result_count > 10) return;
      payload.result_count = result_count;
    } else if (event === 'site_search_result_click') {
      if (!catalog.has(result_id)) return;
      payload.result_id = result_id;
    } else return;
    start(origin);
    gtag('event', event, payload);
  });
})();
