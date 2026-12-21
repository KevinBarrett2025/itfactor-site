(() => {
  const receiver = 'https://itfactor-site.pages.dev';
  const siteOrigins = new Set(['https://itfactor.studio', 'https://www.itfactor.studio']);
  const stream = 'G-TEGGWN4MZD';
  if (location.origin !== receiver || parent === window) return;
  const sources = new Map([
    ['/search/', 'universal_search'], ['/guides/', 'help_center'], ['/faq/', 'faq'],
    ['/tools/actor-size-card/', 'actor_size_card']
  ]);
  sources.set('/bingocompanion/', 'bingocompanion');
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
    if (path === '/bingocompanion/') {
      if (origin !== 'https://itfactor.studio' || data.phase !== 'prelaunch') return;
      const slots = new Map([['page_view','guide'],['bingocompanion_practice_open','practice_pdf'],
        ['bingocompanion_answer_reveal','answer'],['app_store_click','app_store']]);
      if (!slots.has(event) || (event === 'app_store_click' && data.phase !== 'available')) return;
      const {source, medium, campaign} = data;
      const allowed = new Map([['youtube','organic_video'],['instagram','organic_social'],
        ['facebook','organic_social'],['reddit','referral']]);
      const route = origin + '/bingocompanion';
      const payload = {send_to:stream, page_location:route, page_referrer:'', ignore_referrer:true,
        product:'bingocompanion', page_state:data.phase, page_type:'paper_guide', content_id:'paper12',
        cta_location:'bingocompanion_' + slots.get(event), guide_source:source};
      if (campaign || medium) {
        if (campaign !== 'bingocompanion_prelaunch' || !allowed.has(source) || allowed.get(source) !== medium) return;
        Object.assign(payload,{campaign_id:campaign,campaign_name:campaign,campaign_source:source,
          campaign_medium:medium,campaign_content:'paper12'});
        payload.page_location += '?utm_source='+source+'&utm_medium='+medium+'&utm_campaign='+campaign+'&utm_content=paper12';
      } else if (!['direct_or_unknown','internal','other_referral','google','bing','chatgpt','perplexity',
                    'youtube','instagram','facebook','reddit'].includes(source)) return;
      if (event === 'app_store_click') payload.destination_url = '';
      if (event === 'bingocompanion_practice_open') payload.destination_url = route + '/practice.pdf';
      start(origin);
      gtag('event',event,payload);
      return;
    }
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
