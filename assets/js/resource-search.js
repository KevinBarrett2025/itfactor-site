(() => {
  const search = document.querySelector('.rc-search');
  const index = window.iTFactorResourceIndex;
  if (!search || !Array.isArray(index)) return;
  const input = search.querySelector('input');
  const results = search.querySelector('ol');
  const status = search.querySelector('[role=status]');
  const empty = search.querySelector('[data-rc-empty]');
  const normalize = value => value.toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const tokens = value => normalize(value).split(' ').filter(Boolean);
  const documents = index.map(item => ({
    ...item, titleText: normalize(item.title), phrases: (item.keywords || '').split('|').map(normalize).filter(Boolean),
    words: tokens([item.title, item.keywords, item.description, item.category].join(' '))
  }));
  let matches = [];
  let counted = false;

  function signal(action, item) {
    document.dispatchEvent(new CustomEvent('itfactor:resource-search', {
      detail: { action, route: item?.url, resultCount: matches.length }
    }));
  }
  function countSearch() {
    if (!counted && normalize(input.value)) {
      counted = true;
      signal('search_used');
    }
  }
  function render() {
    const query = normalize(input.value);
    const terms = tokens(query);
    const informative = terms.filter(term => !['a', 'i', 'for', 'in', 'the', 'how', 'do', 'to', 'my', 'and'].includes(term));
    matches = query ? documents
      .map(item => {
        const exactPhrase = item.phrases.includes(query);
        const required = informative.length ? informative : terms;
        if (!exactPhrase && !required.every(term => item.words.some(word => word.startsWith(term)))) return null;
        return {item, score: (exactPhrase ? 30 : 0) + (item.titleText.includes(query) ? 12 : 0) +
          required.filter(term => item.titleText.split(' ').some(word => word.startsWith(term))).length * 3};
      })
      .filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 10).map(result => result.item) : [];
    results.replaceChildren();
    status.textContent = query ? matches.length + (matches.length === 1 ? ' result' : ' results') : '';
    empty.hidden = !query || matches.length !== 0;
    for (const item of matches) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = item.url;
      for (const [tag, value] of [['strong', item.title], ['small', item.category], ['span', item.description]]) {
        const element = document.createElement(tag);
        element.textContent = value;
        link.append(element);
      }
      link.addEventListener('click', () => { countSearch(); signal('search_result_click', item); });
      li.append(link);
      results.append(li);
    }
  }

  const saved = window.iTFactorLegacySearch;
  delete window.iTFactorLegacySearch;
  if (saved) input.value = saved.slice(0, input.maxLength);
  search.querySelector('[data-rc-interface]').hidden = false;
  input.addEventListener('input', () => { counted = false; render(); });
  input.addEventListener('change', countSearch);
  search.addEventListener('keydown', event => {
    const links = [...results.querySelectorAll('a')];
    const at = links.indexOf(event.target);
    if (event.target === input && event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      countSearch();
    } else if (event.key === 'ArrowDown' && (at >= 0 || event.target === input) && links.length) {
      event.preventDefault();
      (links[at + 1] || links.at(-1)).focus();
    } else if (event.key === 'ArrowUp' && at >= 0) {
      event.preventDefault();
      (links[at - 1] || input).focus();
    } else if (event.key === 'Escape' && at >= 0) {
      input.focus();
    }
  });
  render();
})();
