(() => {
  const overview = document.querySelector('body.zombly-launch');
  if (!overview) return;

  // Only the overview's primary action is a campaign signal.
  const state = overview.dataset.zomblyAvailability;
  const link = overview.querySelector('[data-zombly-action]');
  if (!(link instanceof HTMLAnchorElement)) return;
  const destination = new URL(link.href);
  const compatibility = state === 'coming-soon' &&
    destination.origin === location.origin &&
    destination.pathname === '/zombly/safety-and-compatibility' &&
    !destination.search && !destination.hash;
  const campaign = destination.searchParams;
  const websiteCampaign = destination.pathname === '/app/apple-store/id6805069958' &&
    campaign.size === 3 && /^\d+$/.test(campaign.get('pt') ?? '') &&
    campaign.get('ct') === 'zombly_web_launch' && campaign.get('mt') === '8';
  const download = state === 'available' &&
    destination.origin === 'https://apps.apple.com' && !destination.hash &&
    ((destination.pathname === '/us/app/id6805069958' && !destination.search) ||
      websiteCampaign);
  if (!compatibility && !download) return;

  link.addEventListener('click', () => {
    // Existing GTM and its consent rules control transmission.
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: compatibility ? 'zombly_compatibility_click' : 'app_store_click',
      product: 'zombly',
      page_state: state,
      page_type: 'zombly',
      cta_location: compatibility ? 'zombly_hero_compatibility' : 'zombly_hero_app_store',
      destination_url: compatibility
        ? 'https://itfactor.studio/zombly/safety-and-compatibility'
        : destination.href,
      campaign_id: download ? destination.searchParams.get('ct') : null,
    });
  });
})();
