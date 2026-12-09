import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { groups, features, tool, resources } from './resource-catalog.mjs';

const esc = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const fileFor = route => '.' + route + 'index.html';
const read = file => readFileSync(file, 'utf8');
const write = (file, content) => { if (!existsSync(file) || read(file) !== content) writeFileSync(file, content); };
const entries = groups.flatMap(([category, links]) => links.map(([title, url, description, keywords = '']) => ({title, url, description, keywords, category})));
const articles = entries.filter(entry => entry.url.startsWith('/guides/'));
const appStore = '<a class="rc-download" href="https://apps.apple.com/us/app/it-factor-self-tape-studio/id6756082184">Download on the App Store</a>';
const primary = [['The App', '/'], ['Free Tools', '/tools/'], ['Actor Resources', resources], ['Help Center', '/guides/'], ['Pricing', '/pricing/'], ['About', '/founder/kevin-barrett/']];
const active = (route, url) => route === url ? ' aria-current="page"' : '';
const groupFor = route => entries.find(entry => entry.url === route)?.category;
function primaryLinks(route) {
  const section = groupFor(route) === 'Actor Resources' ? resources : route === tool ? '/tools/' : route.startsWith('/guides/') || route === '/faq/' ? '/guides/' : route;
  return primary.map(([title, url]) => '<a href="' + url + '"' + active(section, url) + '>' + title + '</a>').join('\n');
}
function nav(route, download = appStore) {
  const links = primaryLinks(route);
  return `<div class="rc-primary">
    <nav aria-label="Primary" class="rc-desktop-nav">${links}</nav>
    <details class="rc-mobile-menu"><summary>Menu</summary><nav aria-label="Primary">${links}</nav></details>
    <a class="rc-search-link" href="/search/"${active(route, '/search/')}><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span>Search</span></a>
${download ? '\n    ' + download : ''}
  </div>`;
}
function sidebar(route) {
  const lists = groups.map(([name, links], i) => `<details class="rc-side-group"${links.some(([, url]) => url === route) || route === resources || (route === '/tools/' && i === 0) || (route === '/guides/' && i === 2) ? ' open' : ''}>
    <summary>${esc(name)}</summary><ul>${links.map(([title, url]) => `<li><a href="${url}"${active(route, url)}>${esc(title)}</a></li>`).join('')}</ul>
  </details>`).join('\n');
  return `<aside class="rc-sidebar"><nav class="rc-sidebar-nav" aria-label="Resource Center"><a class="rc-side-home" href="/resources/"${active(route, resources)}>Resource Center</a>${lists}</nav>
  <details class="rc-resource-drawer"><summary>Browse resources</summary><nav aria-label="Resource Center"><a class="rc-side-home" href="/resources/"${active(route, resources)}>Resource Center</a>${lists}</nav></details></aside>`;
}
const searchBox = `<div class="rc-search" role="search" aria-label="Search iT Factor">
  <div data-rc-interface hidden>
    <label for="site-search-input">Search iT Factor</label>
    <input id="site-search-input" type="search" placeholder="Try “size card” or “PIP slate”" autocomplete="off" spellcheck="false" maxlength="120" aria-controls="site-search-results">
    <p class="rc-search-status" role="status"></p>
    <ol id="site-search-results"></ol>
    <p data-rc-empty hidden>Try a shorter phrase such as “slate,” “export,” or “size card.” You can also <a href="/resources/">browse resources</a> or <a href="/faq/">open the FAQ</a>.</p>
  </div>
  <noscript><p>Browse <a href="/resources/">actor resources</a>, <a href="/guides/">app guides</a>, or <a href="/faq/">frequently asked questions</a>.</p></noscript>
</div>`;
function crumbs(route, title) {
  const section = groupFor(route) === 'Actor Resources' ? [resources, 'Actor Resources'] :
    route === tool ? ['/tools/', 'Free Tools'] : route.startsWith('/guides/') && route !== '/guides/' ? ['/guides/', 'Help Center'] : null;
  return `<nav class="rc-crumb" aria-label="Breadcrumb"><a href="/">Home</a>${section ? `<span aria-hidden="true">/</span><a href="${section[0]}">${section[1]}</a>` : ''}<span aria-hidden="true">/</span><span aria-current="page">${esc(title)}</span></nav>`;
}
function wrap(route, content) { return `<div class="rc-layout">${sidebar(route)}<div class="rc-content">${content}</div></div>`; }
const css = '<link rel="stylesheet" href="/assets/css/resource-center.css">';
const searchScripts = '<script defer src="/assets/js/resource-index.js"></script>\n<script defer src="/assets/js/resource-search.js"></script>';
const measurement = '<script defer src="/assets/js/resource-measurement.js"></script>';
const brand = `<a class="brand-link rc-brand" href="/"><img src="/assets/brand/logo-176-v1.webp" width="44" height="44" alt=""><span class="brand-copy"><strong>iT Factor</strong><span>Self Tape Studio</span></span></a>`;
function standalone(route, title, description, content, search = false) {
  mkdirSync('.' + route, {recursive: true});
  write(fileFor(route), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | iT Factor</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="https://itfactor.studio${route}">
<link rel="stylesheet" href="/assets/css/site.css">${css}
${search ? '<meta name="robots" content="noindex,follow">' + searchScripts : ''}${measurement}
</head><body><a class="rc-skip" href="#main-content">Skip to content</a>
<div class="site-shell"><div class="page"><header class="topbar rc-header">${brand}${nav(route)}</header>
<main id="main-content">${wrap(route, crumbs(route, title) + '<h1 class="rc-title">' + esc(title) + '</h1><p class="rc-lead">' + esc(description) + '</p>' + content)}</main>
<footer class="rc-footer"><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/faq/">Support</a></footer></div></div>
</body></html>
`);
}
function cards(items) {
  return '<div class="rc-card-grid">' + items.map(({title, url, description}) => `<article class="rc-card"><h3><a href="${url}">${esc(title)}</a></h3><p>${esc(description)}</p></article>`).join('') + '</div>';
}
function toolCard({title, url, description, preview, previewAlt, features, action}) {
  return `<article class="rc-tool-card">
    <figure><img src="${preview}" width="1224" height="792" alt="${esc(previewAlt)}"><figcaption>Example with fictional details</figcaption></figure>
    <div class="rc-tool-card-body"><h2>${esc(title)}</h2><p>${esc(description)}</p>
    <ul>${features.map(feature => '<li>' + esc(feature) + '</li>').join('')}</ul>
    <a class="rc-download rc-tool-action" href="${url}">${esc(action)}</a></div>
  </article>`;
}
standalone('/tools/', 'Free Tools', 'Practical tools for auditions and wardrobe requests.', toolCard({
  title: 'Actor Size Card Creator', url: tool,
  description: 'Put the measurements wardrobe requested into one card. Add a headshot and representation details if you like.',
  preview: '/assets/tools/actor-size-card/example.png',
  previewAlt: 'Example actor size card showing a studio headshot, fictional measurements, contact information and representation.',
  features: ['Download PDF or PNG', 'Clickable social profile links in PDF exports', 'No account or email required', 'Personal card information stays on your device'],
  action: 'Create your free size card'
}));
standalone(resources, 'Actor Resources', 'Find practical advice for preparing, recording and submitting your self-tape.', cards(entries.filter(entry => entry.category === 'Actor Resources')) + '<h2 class="rc-subtitle">Free Tools</h2>' + cards(entries.filter(entry => entry.category === 'Free Tools')) + '<h2 class="rc-subtitle">App guides and support</h2>' + cards([{title: 'Help Center', url: '/guides/', description: 'Find instructions for recording, reviewing and exporting in iT Factor.'}, entries.at(-1)]));
standalone('/search/', 'Search', 'Find free tools, self-tape advice, app instructions and answers.', searchBox, true);

const faqFile = fileFor('/faq/');
let faq = read(faqFile);
const faqEntries = [...faq.matchAll(/<details\b[^>]*data-faq-item[^>]*>\s*<summary>(.*?)<\/summary>\s*<div class="faq-answer">(.*?)<\/div>/gs)].map(([, question, answer], i) => {
  const strip = value => value.replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
  return {title: strip(question), description: strip(answer), url: '/faq/#answer-' + (i + 1), category: 'FAQ'};
});
let answer = 0;
faq = faq.replace(/(<details\b)([^>]*data-faq-item[^>]*)(>\s*<summary>.*?<\/summary>\s*<div class="faq-answer">)/gs, (_, start, attrs, end) => start + attrs.replace(/ id="answer-\d+"/, '') + ' id="answer-' + (++answer) + '"' + end);
write(faqFile, faq);
const records = [...entries, ...features.map(([title, url, description, keywords = '']) => ({title, url, description, keywords, category: 'Product'})), ...faqEntries];
for (const {url} of records) if (!existsSync(fileFor(url.split('#')[0]))) throw new Error('Missing catalog route: ' + url);
write('assets/js/resource-index.js', 'window.iTFactorResourceIndex = ' + JSON.stringify(records, null, 2) + ';\n');

const homeEntries = [
  {title: 'Explore the app', url: '/#showcase', description: 'See the iPhone workflow from recording to export.'},
  entries[0],
  {title: 'Improve your self-tapes', url: resources, description: 'Start with setup, slating and submission advice.'},
  {title: 'Find app instructions', url: '/guides/', description: 'Get help with ActorKit, recording and delivery.'},
];
function sectionMarker(name, content) { return `<!-- rc:${name} -->${content}<!-- /rc:${name} -->`; }
function sectionPattern(name) { return new RegExp('<!-- rc:' + name + ' -->[\\s\\S]*?<!-- /rc:' + name + ' -->'); }
function insertHeader(html, route) {
  if (sectionPattern('nav').test(html)) {
    const current = html.match(sectionPattern('nav'))[0];
    return html.replace(sectionPattern('nav'), sectionMarker('nav', nav(route, current.match(/<a\b[^>]*class="[^"]*rc-download[^"]*"[^>]*>[\s\S]*?<\/a>/)?.[0] || appStore)));
  }
  return html.replace(/<nav class="nav" aria-label="Primary">([\s\S]*?)<\/nav>/, (_, old) => {
    const original = old.match(/<a\b[^>]*data-app-store-link[^>]*>[\s\S]*?<\/a>/)?.[0];
    const download = original?.replace(/class="([^"]*)"/, 'class="$1 rc-download"').replace(/>\s*Download\s*<\/a>/, '>Download on the App Store</a>') || appStore;
    return sectionMarker('nav', nav(route, download));
  }).replace(/<header class="topbar([^"]*)"/, '<header class="topbar rc-header$1"');
}
for (const route of ['/', '/pricing/', '/founder/kevin-barrett/', '/guides/', '/faq/', ...articles.map(entry => entry.url)]) {
  const path = fileFor(route);
  let html = insertHeader(read(path), route);
  const isHelp = route.startsWith('/guides/') || route === '/faq/';
  const isHub = route === '/guides/';
  if (!html.includes(css)) {
    const headAssets = css + '\n' + ((isHub || route === '/faq/') ? searchScripts + '\n' : '') + measurement;
    html = html.replace('</head>', headAssets + '\n</head>');
  }
  if (isHelp) {
    if (!sectionPattern('sidebar').test(html)) {
      html = html.replace('</header>', '</header>\n<div class="rc-layout">' + sectionMarker('sidebar', sidebar(route)) + '<div class="rc-content">');
      html = html.replace('</main>', '</div></div>\n</main>');
    } else html = html.replace(sectionPattern('sidebar'), sectionMarker('sidebar', sidebar(route)));
    if (isHub || route === '/faq/') {
      if (!sectionPattern('search').test(html)) {
        html = html.replace(/<form class="search-form"[^>]*>[\s\S]*?<\/form>/, sectionMarker('search', searchBox));
      } else html = html.replace(sectionPattern('search'), sectionMarker('search', searchBox));
    } else {
      html = html.replace(/^[ 	]*<section class="help-search-card[^"]*"[^>]*>[\s\S]*?<\/section>\n?/gm, '');
    }
    html = html.replace(/<form class="search-form"[^>]*action="\/(?:guides|faq)\/"[^>]*>[\s\S]*?<\/form>/g, '<a class="button-secondary" href="/search/">Search iT Factor</a>');
    const entry = entries.find(item => item.url === route);
    if (entry?.category === 'Actor Resources') {
      const breadcrumb = crumbs(route, entry.title);
      html = html.replace(/<nav class="(?:breadcrumb-trail|rc-crumb)" aria-label="Breadcrumb">[\s\S]*?<\/nav>/, breadcrumb);
    }
    if ((isHub || route === '/faq/') && !html.includes('src="/assets/js/legacy-search.js"')) {
      html = html.replace('<!-- Google Tag Manager -->', '<script src="/assets/js/legacy-search.js"></script>\n<!-- Google Tag Manager -->');
    }
  }
  if (route === '/') {
    const home = sectionMarker('home', '<section class="rc-home-entry" aria-labelledby="rc-home-title"><h2 id="rc-home-title">Tools and guidance for your next audition</h2>' + cards(homeEntries) + '</section>');
    html = sectionPattern('home').test(html) ? html.replace(sectionPattern('home'), home) : html.replace('<section class="showcase-intro"', home + '\n      <section class="showcase-intro"');
    if (!html.includes('id="apple-watch"')) html = html.replace(/<article( class="story story--reverse surface"[^>]*>)(?=[\s\S]{0,450}Always Within Reach)/, '<article id="apple-watch"$1');
  }
  write(path, html);
}
let toolHtml = read(fileFor(tool));
if (!toolHtml.includes(css)) toolHtml = toolHtml.replace('</head>', css + '\n' + measurement + '\n</head>');
const toolNav = sectionMarker('tool-nav', nav(tool));
if (sectionPattern('tool-nav').test(toolHtml)) toolHtml = toolHtml.replace(sectionPattern('tool-nav'), toolNav);
else toolHtml = toolHtml.replace(/<a class="guide-link"[\s\S]*?<\/a>/, toolNav);
const toolCrumbs = sectionMarker('tool-crumbs', crumbs(tool, 'Actor Size Card Creator') + '<a class="rc-native-guide" href="/guides/size-card-creator/">Size Card Creator in the iPhone app</a>');
if (sectionPattern('tool-crumbs').test(toolHtml)) toolHtml = toolHtml.replace(sectionPattern('tool-crumbs'), toolCrumbs);
else toolHtml = toolHtml.replace('<header class="intro">', toolCrumbs + '\n    <header class="intro">');
write(fileFor(tool), toolHtml);

const analytics = '<script defer src="/assets/js/resource-analytics.js"></script>';
const analyticsRoutes = new Set(['/search/', '/guides/', '/faq/', tool,
  ...records.map(item => item.url.split('#')[0])]);
for (const route of analyticsRoutes) {
  const path = fileFor(route);
  if (!existsSync(path)) continue;
  const html = read(path);
  if (!html.includes(analytics)) write(path, html.replace('</head>', analytics + '\n</head>'));
}
