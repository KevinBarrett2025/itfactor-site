// Accept older bookmarked searches without forwarding their text to a tag.
(() => {
  const url = new URL(location.href);
  if (!url.searchParams.has('q')) return;
  window.iTFactorLegacySearch = url.searchParams.get('q');
  url.searchParams.delete('q');
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
})();
