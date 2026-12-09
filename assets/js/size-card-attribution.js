(() => {
  const campaign = 'size_card_web';
  const media = new Map(Object.entries({
    philmlist:'referral', instagram:'organic_social', facebook:'organic_social',
    kevin_barrett:'organic_social', acting_educator:'referral', talent_agency:'referral',
    casting:'referral', wardrobe:'referral', acting_program:'referral'
  }));
  const referrers = new Map(Object.entries({
    'itfactor.studio':'internal', 'www.itfactor.studio':'internal',
    'google.com':'google', 'www.google.com':'google', 'bing.com':'bing', 'www.bing.com':'bing',
    'chatgpt.com':'chatgpt', 'www.facebook.com':'facebook', 'l.facebook.com':'facebook',
    'www.instagram.com':'instagram', 'l.instagram.com':'instagram',
    'newsletter.philmlist.com':'philmlist', 'philmlist.com':'philmlist'
  }));
  const sourceLabels = new Set([...referrers.values(), 'other_referral', 'direct_or_unknown']);

  function accept(data) {
    const {card_source, card_medium, card_campaign} = data || {};
    if (card_campaign === campaign && media.has(card_source) && media.get(card_source) === card_medium) {
      return {card_source, card_medium, card_campaign};
    }
    return {card_source: !card_medium && !card_campaign && sourceLabels.has(card_source) ?
      card_source : 'direct_or_unknown'};
  }

  function classify(query, referrer) {
    const params = new URLSearchParams(query);
    const one = key => params.getAll(key).length === 1 ? params.get(key) : null;
    const source = one('utm_source');
    if (one('utm_campaign') === campaign && media.has(source) && one('utm_medium') === media.get(source)) {
      return {card_source:source, card_medium:media.get(source), card_campaign:campaign};
    }
    if (!referrer) return {card_source:'direct_or_unknown'};
    try {
      const url = new URL(referrer);
      if (url.protocol === 'https:' && !url.username && !url.password && !url.port) {
        return {card_source:referrers.get(url.hostname) || 'other_referral'};
      }
    } catch {}
    return {card_source:'other_referral'};
  }
  window.iTFactorCardAttribution = {classify, accept};
})();
