(function () {
  const APP_STORE_SELECTOR = "a[data-app-store-link]";
  const SUPPORT_EMAIL_SELECTOR = "a[data-support-email]";
  const VENMO_SELECTOR = 'a[data-support-type="venmo"]';
  const SUPPORT_MODAL_TRIGGER_SELECTOR = '[data-open="venmo"][data-cta-location]';
  const FOUNDER_PROFILE_SELECTOR = "a[data-founder-profile]";
  const TAKE_23_CAMPAIGN = "one_audition_one_app_take23";
  const TAKE_23_SESSION_KEY = "itfactor.take23.expires";
  const TAKE_23_WINDOW_MS = 30 * 60 * 1000;

  function track(eventName, params) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: eventName,
      ...params
    });
  }

  function pageTypeFromPath(pathname) {
    if (pathname === "/") return "home";
    if (/^\/videos\/one-audition-one-app(?:\/index\.html|\/)?$/.test(pathname)) return "video_watch";
    if (pathname === "/pricing" || pathname === "/pricing/" || pathname === "/pricing/index.html") return "pricing";
    if (pathname === "/guides" || pathname === "/guides/") return "guides_hub";
    if (pathname.startsWith("/guides/")) return "guide_article";
    if (
      pathname === "/founder/kevin-barrett" ||
      pathname === "/founder/kevin-barrett/" ||
      pathname === "/founder/kevin-barrett/index.html"
    ) return "founder";
    if (pathname === "/privacy" || pathname === "/privacy/" || pathname === "/privacy/index.html") return "privacy";
    if (pathname === "/terms" || pathname === "/terms/" || pathname === "/terms/index.html") return "terms";
    return "site";
  }

  function ctaLocation(element) {
    return element.getAttribute("data-cta-location") || "unknown";
  }

  function destinationUrl(link) {
    return link.href || "";
  }

  const pageType = pageTypeFromPath(window.location.pathname);
  const landingQuery = new URLSearchParams(window.location.search);
  const isTake23Landing = [
    ["utm_source", "youtube"],
    ["utm_medium", "organic_video"],
    ["utm_campaign", TAKE_23_CAMPAIGN]
  ].every(([key, value]) => {
    const values = landingQuery.getAll(key);
    return values.length === 1 && values[0] === value;
  });

  function readTake23Expiry() {
    try {
      return Number(window.sessionStorage.getItem(TAKE_23_SESSION_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  function take23ExpiryForArrival() {
    const hasCampaignParameters = [...landingQuery.keys()].some(key => key.startsWith("utm_"));
    const cameFromThisSite = document.referrer.startsWith(window.location.origin + "/");
    if (!isTake23Landing && cameFromThisSite && !hasCampaignParameters) {
      return readTake23Expiry();
    }

    const expiry = isTake23Landing ? Date.now() + TAKE_23_WINDOW_MS : 0;
    try {
      if (expiry) window.sessionStorage.setItem(TAKE_23_SESSION_KEY, String(expiry));
      else window.sessionStorage.removeItem(TAKE_23_SESSION_KEY);
    } catch {
      // An exact tagged arrival still qualifies when tab storage is unavailable.
    }
    return expiry;
  }

  let take23Expiry = take23ExpiryForArrival();
  const campaignDestination = pageType === "home"
    ? document.querySelector('a[data-cta-location="homepage_take23_app_store"]')?.href
    : null;
  const homepageDestinations = new Map();

  if (campaignDestination) {
    document.querySelectorAll(
      'a[data-cta-location="homepage_nav_app_store"], a[data-cta-location="homepage_hero_app_store"]'
    ).forEach(link => homepageDestinations.set(link, link.getAttribute("href")));

    let expiryTimer;
    function syncHomepageDestinations() {
      const remaining = take23Expiry - Date.now();
      for (const [link, originalHref] of homepageDestinations) {
        link.setAttribute("href", remaining > 0 ? campaignDestination : originalHref);
      }
      window.clearTimeout(expiryTimer);
      if (remaining > 0) expiryTimer = window.setTimeout(syncHomepageDestinations, remaining);
    }

    syncHomepageDestinations();
    window.addEventListener("pageshow", event => {
      if (!event.persisted) return;
      take23Expiry = readTake23Expiry();
      syncHomepageDestinations();
    });
  }

  if (pageType === "founder") {
    track("founder_page_view", {
      page_type: pageType
    });
  }

  document.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element)) return;

      const modalTrigger = event.target.closest(SUPPORT_MODAL_TRIGGER_SELECTOR);
      if (modalTrigger) {
        track("support_modal_open", {
          cta_location: ctaLocation(modalTrigger),
          page_type: pageType
        });
        return;
      }

      const appStoreLink = event.target.closest(APP_STORE_SELECTOR);
      if (appStoreLink instanceof HTMLAnchorElement) {
        const originalHomepageHref = homepageDestinations.get(appStoreLink);
        const isCampaignHomepageLink = originalHomepageHref && Date.now() < take23Expiry;
        if (originalHomepageHref) {
          appStoreLink.setAttribute("href", isCampaignHomepageLink ? campaignDestination : originalHomepageHref);
        }
        const campaignId = appStoreLink.dataset.campaignId ||
          (Date.now() < take23Expiry && (isCampaignHomepageLink || isTake23Landing) ? TAKE_23_CAMPAIGN : null);
        track("app_store_click", {
          cta_location: ctaLocation(appStoreLink),
          page_type: pageType,
          destination_url: destinationUrl(appStoreLink),
          campaign_id: campaignId
        });
        return;
      }

      const founderProfileLink = event.target.closest(FOUNDER_PROFILE_SELECTOR);
      if (founderProfileLink instanceof HTMLAnchorElement) {
        track("founder_profile_click", {
          profile_name: founderProfileLink.getAttribute("data-profile-name") || "unknown",
          destination_url: destinationUrl(founderProfileLink),
          cta_location: ctaLocation(founderProfileLink),
          page_type: pageType
        });
        return;
      }

      const supportEmailLink = event.target.closest(SUPPORT_EMAIL_SELECTOR);
      if (supportEmailLink instanceof HTMLAnchorElement) {
        track("support_click", {
          support_type: "email",
          cta_location: ctaLocation(supportEmailLink),
          destination_url: destinationUrl(supportEmailLink)
        });
        return;
      }

      const venmoLink = event.target.closest(VENMO_SELECTOR);
      if (venmoLink instanceof HTMLAnchorElement) {
        track("support_click", {
          support_type: "venmo",
          cta_location: ctaLocation(venmoLink),
          destination_url: destinationUrl(venmoLink)
        });
      }
    },
    { capture: true }
  );
})();
