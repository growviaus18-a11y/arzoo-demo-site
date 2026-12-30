#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

// --- CLI Args ---
const args = process.argv.slice(2);
const cfgIdx = args.indexOf('--config');
const outIdx = args.indexOf('--out');
const configPath = path.resolve(cfgIdx !== -1 && args[cfgIdx + 1] ? args[cfgIdx + 1] : 'business.json');
const distDir = path.resolve(outIdx !== -1 && args[outIdx + 1] ? args[outIdx + 1] : 'dist');

if (!fs.existsSync(configPath)) {
  console.error(`Error: Config file not found: ${configPath}`);
  process.exit(1);
}

const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// --- Safe Escaping & Helpers ---
const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const has = (v) => v !== null && v !== undefined && String(v).trim() !== '';

const normalizeTel = (phone) => {
  if (!has(phone)) return '';
  let clean = String(phone).trim().replace(/[^\d+]/g, '');
  // Normalize Australian local mobile/landline (e.g. 0412 345 678 -> +61412345678)
  if (/^0[2-9]\d{8}$/.test(clean)) {
    clean = '+61' + clean.slice(1);
  }
  return clean;
};

const copyDir = (src, dst) => {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
};

// --- Brand & Business Shortcuts ---
const brand = cfg.brand || {};
const biz = cfg.business || {};
const nav = cfg.navigation || { items: [], cta: { label: 'Book Now', href: 'contact.html' } };
const seo = cfg.seo || { pages: {} };
const footer = cfg.footer || {};
const colors = brand.colors || {};
const primaryColor = colors.primary || '#1456C6';
const obsidianColor = colors.obsidian || '#1C1D20';
const surfaceColor = colors.surface || '#E6E8ED';

const telHref = has(biz.phone) ? `tel:${normalizeTel(biz.phone)}` : '';
const smsHref = has(biz.sms || biz.phone) ? `sms:${normalizeTel(biz.sms || biz.phone)}` : '';
const mailHref = has(biz.email) ? `mailto:${String(biz.email).trim()}` : '';
const fullAddress = [biz.address, biz.cityState, biz.country].filter(has).join(', ');

// --- Shared Header & Footer Builders ---
const renderBrandLogo = () => {
  const w = Number(brand.logoWidth) || 24;
  const h = Number(brand.logoHeight) || 24;
  if (has(brand.logoImage)) {
    return `<img src="${esc(brand.logoImage)}" alt="${esc(brand.name)} logo" width="${w}" height="${h}" style="width:${w}px;height:${h}px;object-fit:contain;" class="shrink-0">`;
  }
  return `<svg class="w-6 h-6 shrink-0" width="${w}" height="${h}" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13.5" stroke="currentColor" stroke-width="2.2"/><path d="M10 22L16 8.5L22 22" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.2 17.5H19.8" stroke="${esc(primaryColor)}" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="12" r="1.4" fill="${esc(primaryColor)}"/></svg>`;
};

const renderHeader = (activePage) => {
  const navLinks = (nav.items || []).map((item) => {
    const isCurrent = item.href === activePage;
    return isCurrent
      ? `<a href="${esc(item.href)}" class="px-4 py-1.5 rounded-full bg-light-surface-container-lowest text-light-on-surface font-headline text-label-lg" aria-current="page" data-design-text-token="label-lg">${esc(item.label)}</a>`
      : `<a href="${esc(item.href)}" class="px-4 py-1.5 rounded-full text-light-on-surface-variant hover:text-light-on-surface font-headline text-label-lg transition-colors duration-state-change ease-state-change" data-design-text-token="label-lg">${esc(item.label)}</a>`;
  }).join('\n          ');

  const phoneHtml = has(biz.phone)
    ? `<span class="font-label text-label-sm text-light-on-surface-variant tabular-nums" data-design-text-token="label-sm">CALL: ${esc(biz.phone)}</span>`
    : '';

  const ctaHtml = nav.cta && has(nav.cta.label)
    ? `<a href="${esc(nav.cta.href || 'contact.html')}" data-component-id="button-primary" data-component-type="button" data-component-variant="primary" class="inline-flex items-center justify-center rounded-full bg-obsidian text-on-obsidian px-6 py-2.5 font-headline text-label-lg transition-colors duration-state-change ease-state-change hover:bg-cobalt"><span data-design-text-token="label-lg">${esc(nav.cta.label)}</span></a>`
    : '';

  return `<header class="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
    <div class="max-w-7xl mx-auto px-page-margin h-20 flex items-center justify-between gap-6">
      <a href="index.html" class="flex items-center gap-2.5 text-light-on-surface">
        ${renderBrandLogo()}
        <span class="font-headline text-title-md tracking-tight uppercase" data-design-text-token="title-md">${esc(brand.shortName || brand.name)}</span>
      </a>
      <div class="hidden lg:flex items-center gap-6">
        ${phoneHtml}
        <nav aria-label="Primary navigation" class="flex items-center gap-1 bg-light-surface-container-low rounded-full p-1">
          ${navLinks}
        </nav>
      </div>
      ${ctaHtml}
    </div>
  </header>`;
};

const renderFooter = () => {
  const navCols = nav.items || [];
  const mid = Math.ceil(navCols.length / 2);
  const col1 = navCols.slice(0, mid);
  const col2 = navCols.slice(mid);

  const conciergeVal = has(biz.email)
    ? `<a href="${esc(mailHref)}" class="hover:underline">${esc(biz.email)}</a>`
    : (has(biz.phone) ? `<a href="${esc(telHref)}" class="hover:underline">${esc(biz.phone)}</a>` : '');

  const joinBlock = has(footer.joinLinkLabel)
    ? `<div><span class="font-label text-label-sm text-on-cobalt/90 uppercase" data-design-text-token="label-sm">${esc(footer.joinLabel || 'Join Us')}</span><div class="mt-1"><a href="${esc(footer.joinHref || 'about.html')}" class="font-label text-label-md text-on-cobalt underline uppercase" data-design-text-token="label-md">${esc(footer.joinLinkLabel)}</a></div></div>`
    : '';

  const addressBlock = has(fullAddress)
    ? `<div><span class="font-label text-label-sm text-on-cobalt/90 uppercase" data-design-text-token="label-sm">${esc(footer.addressLabel || 'Studio Address')}</span><p class="font-label text-label-sm text-on-cobalt uppercase mt-1" data-design-text-token="label-sm">${esc(fullAddress)}</p>${has(biz.mapsUrl) ? `<a href="${esc(biz.mapsUrl)}" target="_blank" rel="noopener noreferrer" class="inline-block mt-2 font-label text-label-sm underline uppercase">Google Maps</a>` : ''}</div>`
    : '';

  return `<footer class="bg-cobalt text-on-cobalt py-14">
    <div class="max-w-7xl mx-auto px-page-margin">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-on-cobalt/20">
        <div class="md:col-span-5 flex flex-col gap-4">
          <div class="flex items-center gap-2.5">
            <span class="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-on-cobalt" aria-hidden="true"><span class="w-1.5 h-1.5 rounded-full bg-on-cobalt"></span></span>
            <span class="font-headline text-title-md uppercase" data-design-text-token="title-md">${esc(brand.name)}</span>
          </div>
          ${has(footer.description) ? `<p class="font-label text-label-sm text-on-cobalt/85 uppercase max-w-sm" data-design-text-token="label-sm">${esc(footer.description)}</p>` : ''}
        </div>
        <div class="md:col-span-4 flex flex-col gap-6">
          ${conciergeVal ? `<div><span class="font-label text-label-sm text-on-cobalt/90 uppercase" data-design-text-token="label-sm">${esc(footer.conciergeLabel || 'Direct Studio Concierge')}</span><div class="font-headline text-headline-sm text-on-cobalt mt-1" data-design-text-token="headline-sm">${conciergeVal}</div></div>` : ''}
          <div class="grid grid-cols-2 gap-6">
            <ul class="flex flex-col gap-2 font-label text-label-sm uppercase">${col1.map(i => `<li><a href="${esc(i.href)}" class="hover:underline">${esc(i.label)}</a></li>`).join('')}</ul>
            <ul class="flex flex-col gap-2 font-label text-label-sm uppercase">${col2.map(i => `<li><a href="${esc(i.href)}" class="hover:underline">${esc(i.label)}</a></li>`).join('')}</ul>
          </div>
        </div>
        <div class="md:col-span-3 flex flex-col gap-6">
          ${joinBlock}
          ${addressBlock}
        </div>
      </div>
      <div class="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-label text-label-sm text-on-cobalt/80 uppercase">
        <span>${esc(biz.copyright || `© ${new Date().getFullYear()} ${brand.name}. ALL RIGHTS RESERVED.`)}</span>
        ${has(biz.hours) ? `<span>${esc(biz.hours)}</span>` : ''}
      </div>
    </div>
  </footer>`;
};

const renderFaqList = (faqs) => {
  if (!Array.isArray(faqs) || !faqs.length) return '';
  return faqs.map(f => `
    <div class="faq-item rounded-xl bg-light-surface-container-lowest p-6">
      <button type="button" class="faq-trigger w-full flex items-center justify-between gap-4 text-left" aria-expanded="false">
        <span class="font-headline text-title-md text-light-on-surface">${esc(f.q)}</span>
        <span class="material-symbols-outlined text-light-on-surface-variant transition-transform duration-200" aria-hidden="true">expand_more</span>
      </button>
      <div class="hidden pt-3 font-body text-body-md text-light-on-surface-variant leading-relaxed">${esc(f.a)}</div>
    </div>`).join('\n');
};

// --- Head Injection: SEO, OpenGraph, Favicon, Structured Data, Color Tokens, Runtime Config ---
const injectHeadAndConfig = (html, pageKey) => {
  const pSeo = (seo.pages && seo.pages[pageKey]) || {};
  const title = pSeo.title || brand.name;
  const desc = pSeo.description || footer.description || '';
  const ogImg = seo.defaultOgImage || '';

  // Update <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`);

  // Strip old description/og/ld+json if re-run, then insert clean metadata
  const ldJson = {
    '@context': 'https://schema.org',
    '@type': 'AutoRepair',
    name: brand.name,
    description: desc,
    telephone: biz.phone || undefined,
    email: biz.email || undefined,
    address: has(fullAddress) ? {
      '@type': 'PostalAddress',
      streetAddress: biz.address || undefined,
      addressLocality: biz.cityState || undefined,
      addressCountry: biz.country || undefined
    } : undefined
  };

  const metaTags = [
    has(desc) ? `<meta name="description" content="${esc(desc)}">` : '',
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    has(desc) ? `<meta property="og:description" content="${esc(desc)}">` : '',
    has(ogImg) ? `<meta property="og:image" content="${esc(ogImg)}">` : '',
    has(brand.favicon) ? `<link rel="icon" href="${esc(brand.favicon)}">` : '',
    `<style>:root{--brand-primary:${esc(primaryColor)};--brand-obsidian:${esc(obsidianColor)};--brand-surface:${esc(surfaceColor)};}</style>`,
    `<script type="application/ld+json">${JSON.stringify(ldJson)}</script>`
  ].filter(Boolean).join('\n  ');

  html = html.replace('</head>', `  ${metaTags}\n</head>`);

  // Apply Tailwind theme color overrides if customized in business.json
  html = html.replace(/'cobalt':\s*'#1456C6'/g, `'cobalt': '${primaryColor}'`);
  html = html.replace(/'obsidian':\s*'#1C1D20'/g, `'obsidian': '${obsidianColor}'`);
  html = html.replace(/'light-background':\s*'#E6E8ED'/g, `'light-background': '${surfaceColor}'`);
  html = html.replace(/'light-surface':\s*'#E6E8ED'/g, `'light-surface': '${surfaceColor}'`);

  // Inject runtime config right before motion.js so animations & dynamic widgets read from business.json
  const runtimeConfig = {
    brand: cfg.brand,
    business: cfg.business,
    navigation: cfg.navigation,
    buttonCopyMap: brand.buttonCopyMap,
    redirectSubpageReloadToHome: brand.redirectSubpageReloadToHome !== false,
    home: { servicesDeck: cfg.home && cfg.home.servicesDeck },
    reviews: cfg.reviews,
    servicesPage: { hoverPresets: cfg.servicesPage && cfg.servicesPage.hoverPresets }
  };
  const cfgScript = `<script>window.__BUSINESS_CONFIG__ = ${JSON.stringify(runtimeConfig).replace(/<\//g, '<\\/')};</script>\n  `;
  html = html.replace('<script src="assets/js/motion.js"', `${cfgScript}<script src="assets/js/motion.js"`);

  // Replace shared <header> and <footer>
  html = html.replace(/<header[\s\S]*?<\/header>/i, renderHeader(`${pageKey}.html`));
  html = html.replace(/<footer[\s\S]*?<\/footer>/i, renderFooter());

  return html;
};

// --- Page-Specific Transformations ---
const buildIndex = (html) => {
  const h = cfg.home || {};
  const hero = h.hero || {};
  const exp = h.experience || {};
  const deck = h.servicesDeck || {};
  const std = h.standard || {};
  const proc = h.process || {};
  const sub = h.subscribe || {};
  const stats = biz.stats || {};

  // Hero preload + headline + subheadline + car + CTA card + since
  if (has(hero.carImage)) {
    html = html.replace(/<link rel="preload" as="image" href="[^"]*"/, `<link rel="preload" as="image" href="${esc(hero.carImage)}"`);
    html = html.replace(/(class="hero-anim-car[^"]*"[^>]*src=")[^"]*"/, `$1${esc(hero.carImage)}"`);
    html = html.replace(/(src="[^"]*"\s+alt=")[^"]*("[^>]*class="hero-anim-car)/, `$1${esc(hero.carAlt || brand.name)}"$2`);
  }
  if (has(hero.eyebrow)) {
    html = html.replace(/(<span class="font-label text-label-md text-light-on-surface uppercase max-w-\[130px\] leading-snug"[^>]*>)[\s\S]*?(<\/span>)/, `$1${esc(hero.eyebrow)}$2`);
  }
  if (Array.isArray(hero.headlineLines) && hero.headlineLines.length) {
    const h1Inner = hero.headlineLines.map(l => l.muted ? `<span class="text-light-on-surface-variant">${esc(l.text)}</span>` : esc(l.text)).join('<br>');
    html = html.replace(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, `$1${h1Inner}$2`);
  }
  if (has(hero.subheadline)) {
    html = html.replace(/(<p class="hero-anim-sub[^"]*">)[\s\S]*?(<\/p>)/, `$1${esc(hero.subheadline)}$2`);
  }
  if (Array.isArray(hero.ctaCardTitleLines) && hero.ctaCardTitleLines.length) {
    html = html.replace(/(<div class="hero-anim-card[\s\S]*?<p[^>]*>)[\s\S]*?(<\/p>)/, `$1${hero.ctaCardTitleLines.map(esc).join('<br>')}$2`);
  }
  if (has(hero.ctaLabel)) {
    html = html.replace(/(<div class="hero-anim-card[\s\S]*?<a href=")[^"]*("[\s\S]*?<span[^>]*>)[^<]*(<\/span>)/, `$1${esc(hero.ctaHref || 'services.html')}$2${esc(hero.ctaLabel)}$3`);
  }
  html = html.replace(/(<span class="hero-anim-stamp[^"]*">)[\s\S]*?(<\/span>)/, has(hero.sinceLabel) ? `$1${esc(hero.sinceLabel)}$2` : '');

  // Experience Section
  if (exp.headlineBold) {
    html = html.replace(/(<h2 class="font-headline text-display-md text-light-on-surface text-balance"[^>]*>)\s*<span class="text-light-on-surface-variant">[\s\S]*?<\/span>[\s\S]*?(<\/h2>)/,
      `$1<span class="text-light-on-surface-variant">${esc(exp.headlineMuted || '')}</span> ${esc(exp.headlineBold)}$2`);
  }
  if (has(exp.imageLeft)) {
    html = html.replace(/(src=")assets\/images\/home\/image_2\.jpg(" alt=")[^"]*(")/, `$1${esc(exp.imageLeft)}$2${esc(exp.imageLeftAlt || '')}$3`);
  }
  if (exp.featureCard) {
    const fc = exp.featureCard;
    if (has(fc.image)) html = html.replace(/(src=")assets\/images\/home\/image_3\.jpg(" alt=")[^"]*(")/, `$1${esc(fc.image)}$2${esc(fc.alt || '')}$3`);
    if (has(fc.title)) html = html.replace(/(<p class="font-headline text-headline-md text-on-obsidian text-balance"[^>]*>)[\s\S]*?(<\/p>)/, `$1${esc(fc.title)}$2`);
  }
  if (Array.isArray(exp.highlights) && exp.highlights.length) {
    html = html.replace(/const expItems = \[[\s\S]*?\];/, `const expItems = ${JSON.stringify(exp.highlights)};`);
  }

  // Editorial Services Deck (supports variable number of services!)
  if (Array.isArray(deck.items) && deck.items.length) {
    const rowsHtml = deck.items.map((item, i) => `
          <button type="button" role="tab" data-svc-index="${i}" aria-selected="${i === 0 ? 'true' : 'false'}" class="svc-row${i === 0 ? ' is-active' : ''}">
            <div class="svc-row-head">
              <span class="svc-num font-label tabular-nums">${String(i + 1).padStart(2, '0')}</span>
              <span class="svc-title font-headline">${esc(item.title)}</span>
              <span class="material-symbols-outlined svc-arrow" aria-hidden="true">east</span>
            </div>
            <p class="svc-desc font-body">${esc(item.description)}</p>
            <span class="svc-progress"><span class="svc-progress-bar"></span></span>
          </button>`).join('\n');

    const imgsHtml = deck.items.map((item, i) =>
      `            <img loading="lazy" decoding="async" data-svc-img="${i}" src="${esc(item.image)}" alt="${esc(item.alt || item.title)}" class="svc-stage-img${i === 0 ? ' is-active' : ''}">`
    ).join('\n');

    html = html.replace(/(<div class="lg:col-span-5 svc-list"[^>]*>)[\s\S]*?(<\/div>\s*(?:<!--[\s\S]*?-->\s*)?<div class="lg:col-span-7)/, `$1\n${rowsHtml}\n        $2`);
    html = html.replace(/(<div class="svc-stage">)[\s\S]*?(<\/div>\s*<div class="flex items-center justify-between pt-1">)/, `$1\n${imgsHtml}\n          $2`);
    html = html.replace(/(<span id="svcCaption"[^>]*>)[\s\S]*?(<\/span>)/, `$1${esc(`01 / ${deck.items[0].title}`)}$2`);
    if (has(deck.headline)) html = html.replace(/(id="servicesDeckSection"[\s\S]*?<h2[^>]*>)[\s\S]*?(<\/h2>)/, `$1${esc(deck.headline)}$2`);
    if (has(deck.subheadline)) html = html.replace(/(id="servicesDeckSection"[\s\S]*?<p[^>]*>)[\s\S]*?(<\/p>)/, `$1${esc(deck.subheadline)}$2`);
  }

  // Obsidian Standard Stats
  if (has(std.headline)) html = html.replace(/(<section class="bg-obsidian[\s\S]*?<h2[^>]*>)[\s\S]*?(<\/h2>)/, `$1${esc(std.headline)}$2`);
  if (has(std.image)) html = html.replace(/(<section class="bg-obsidian[\s\S]*?<img[^>]*src=")[^"]*(")/, `$1${esc(std.image)}$2`);
  if (has(stats.servicesCount)) html = html.replace(/30k\+ Services/g, esc(stats.servicesCount));
  if (has(stats.satisfactionPercent)) html = html.replace(/(<div class="font-display text-display-md text-light-on-surface tabular-nums"[^>]*>)[\s\S]*?(<\/div>)/, `$1${esc(stats.satisfactionPercent)}$2`);
  if (has(stats.happyCustomers)) html = html.replace(/1,200\+ HAPPY CUSTOMERS/g, esc(stats.happyCustomers));
  if (has(std.summary)) html = html.replace(/(<p class="font-headline text-headline-md text-on-obsidian text-balance"[^>]*>)[\s\S]*?(<\/p>)/, `$1${esc(std.summary)}$2`);

  // Initial first review in Reviews Showcase
  if (cfg.reviews && Array.isArray(cfg.reviews.items) && cfg.reviews.items.length) {
    const r0 = cfg.reviews.items[0];
    const totalStr = String(cfg.reviews.items.length).padStart(2, '0');
    html = html.replace(/(id="reviewIndexLabel"[^>]*>)[\s\S]*?(<\/span>)/, `$101 / ${totalStr}$2`);
    html = html.replace(/(id="revQuoteText"[^>]*>)[\s\S]*?(<\/blockquote>)/, `$1“${esc(r0.quote)}”$2`);
    html = html.replace(/(id="revServiceTag"[^>]*>)[\s\S]*?(<\/span>)/, `$1${esc(r0.service || '')}$2`);
    html = html.replace(/(id="revPhoto"[^>]*src=")[^"]*(")/, `$1${esc(r0.photo || 'assets/images/home/image_8.jpg')}$2`);
    html = html.replace(/(id="revVehicleTag"[^>]*>)[\s\S]*?(<\/span>)/, `$1${esc(r0.vehicle || '')}$2`);
    html = html.replace(/(id="revAuthorName"[^>]*>)[\s\S]*?(<\/div>)/, `$1${esc(r0.author || '')}$2`);
    html = html.replace(/(id="revLocation"[^>]*>)[\s\S]*?(<\/div>)/, `$1${esc(r0.detail || '')}$2`);
  }

  // Subscribe Banner
  if (has(sub.headline)) html = html.replace(/(id="subscribeForm"[\s\S]*?)|(<h2 class="font-headline text-headline-md text-light-on-surface"[^>]*>)[\s\S]*?(<\/h2>)/, (m, g1, g2, g3) => g2 ? `${g2}${esc(sub.headline)}${g3}` : m);
  if (has(sub.subheadline)) html = html.replace(/(Experience The [^<]*<\/h2>\s*<p[^>]*>)[\s\S]*?(<\/p>)/, `$1${esc(sub.subheadline)}$2`);
  if (has(sub.image)) html = html.replace(/(src=")assets\/images\/home\/image_9\.jpg(")/, `$1${esc(sub.image)}$2`);
  if (has(sub.successMessage)) html = html.replace(/THANK YOU — YOU ARE ON THE PRIORITY STUDIO LIST\./g, esc(sub.successMessage));

  return html;
};

const buildServices = (html) => {
  const sp = cfg.servicesPage || {};
  if (has(sp.eyebrow)) html = html.replace(/STUDIO DISCIPLINES • 01–04/g, esc(sp.eyebrow));
  if (has(sp.headlineBold)) {
    html = html.replace(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, `$1<span class="text-light-on-surface-variant">${esc(sp.headlineMuted || '')}</span> ${esc(sp.headlineBold)}$2`);
  }
  if (has(sp.subheadline)) {
    html = html.replace(/EVERY VEHICLE UNDERGOES ULTRASONIC PAINT DEPTH MAPPING AND DEIONIZED PREP BEFORE A SINGLE POLISHER TOUCHES THE CLEARCOAT\./g, esc(sp.subheadline));
  }
  if (sp.protocol) {
    html = html.replace(/Measured to the Micron\./g, esc(sp.protocol.title || ''));
    html = html.replace(/We log 48 clearcoat thickness readings per vehicle, ensuring safe defect removal without compromising OEM UV protection\./g, esc(sp.protocol.description || ''));
  }
  if (sp.story && sp.story.headline) {
    html = html.replace(/Why We Never Rush a Clearcoat\./g, esc(sp.story.headline));
  }
  // Dynamic Services Grid (supports variable service counts!)
  if (Array.isArray(sp.items) && sp.items.length) {
    const cardsHtml = sp.items.map(s => `
        <article class="service-card rounded-xl bg-light-surface-container-lowest p-6 flex flex-col justify-between gap-6" data-category="${esc(s.category)}">
          <div class="flex flex-col gap-4">
            <div class="rounded-lg overflow-hidden h-52 bg-light-surface-container-low">
              <img loading="lazy" decoding="async" src="${esc(s.image)}" alt="${esc(s.alt || s.title)}" class="w-full h-full object-cover">
            </div>
            <span class="font-label text-label-sm text-cobalt uppercase">${esc(s.meta || '')}</span>
            <h2 class="font-headline text-headline-md text-light-on-surface">${esc(s.title)}</h2>
            <p class="font-body text-body-md text-light-on-surface-variant">${esc(s.description)}</p>
          </div>
          <div class="flex items-center justify-between pt-4 border-t border-light-outline-variant">
            ${has(s.priceLabel) ? `<span class="font-label text-label-md text-light-on-surface tabular-nums">${esc(s.priceLabel)}</span>` : '<span></span>'}
            <a href="${esc(s.ctaHref || 'contact.html')}" class="inline-flex items-center gap-2 rounded-full bg-obsidian text-on-obsidian px-5 py-2 font-headline text-label-lg hover:bg-cobalt transition-colors">${esc(s.ctaLabel || 'Book Now')}</a>
          </div>
        </article>`).join('\n');
    html = html.replace(/(<div id="servicesGrid"[^>]*>)[\s\S]*?(<\/div>\s*<\/section>)/, `$1\n${cardsHtml}\n      </div>\n    </section>`);
  }
  if (has(sp.reviewSectionHeadline)) {
    html = html.replace(/Rated 4\.9 \/ 5\.0 Across London Collectors\./g, esc(sp.reviewSectionHeadline));
  }
  if (Array.isArray(sp.faqs)) {
    html = html.replace(/(Technical Service Questions\.[\s\S]*?<div class="lg:col-span-8 flex flex-col gap-4">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/, `$1\n${renderFaqList(sp.faqs)}\n        $2`);
  }
  return html;
};

const buildAbout = (html) => {
  const ap = cfg.aboutPage || {};
  if (has(ap.eyebrow)) html = html.replace(/ESTABLISHED 1980 • LONDON E14 COACHWORK ATELIER/g, esc(ap.eyebrow));
  if (has(ap.headline)) html = html.replace(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, `$1${esc(ap.headline)}$2`);
  if (has(ap.subheadline)) html = html.replace(/Founded as a two-bay coachwork preservation workshop[^<]*/g, esc(ap.subheadline));
  if (has(ap.heroImage)) html = html.replace(/assets\/images\/about\/image_1\.jpg/g, esc(ap.heroImage));
  if (has(ap.teamImage)) html = html.replace(/assets\/images\/about\/image_2\.jpg/g, esc(ap.teamImage));
  if (has(ap.studioImage)) html = html.replace(/assets\/images\/about\/image_3\.jpg/g, esc(ap.studioImage));
  if (has(ap.storyHeadline)) html = html.replace(/From a Single Coachwork Bay in 1980\./g, esc(ap.storyHeadline));
  if (has(biz.certifications)) html = html.replace(/IDA Master Detailers/g, esc(biz.certifications.split('—')[0].trim()));
  if (Array.isArray(ap.faqs)) {
    html = html.replace(/(Standards &amp; Custody\.[\s\S]*?<div class="lg:col-span-8 flex flex-col gap-4">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/, `$1\n${renderFaqList(ap.faqs)}\n        $2`);
  }
  return html;
};

const buildOurWork = (html) => {
  const ow = cfg.ourWorkPage || {};
  if (has(ow.eyebrow)) html = html.replace(/STUDIO ARCHIVE • 30K\+ VEHICLES/g, esc(ow.eyebrow));
  if (has(ow.headline)) html = html.replace(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, `$1${esc(ow.headline)}$2`);
  if (has(ow.subheadline)) html = html.replace(/SELECTED RESTORATIONS, MULTI-STAGE PAINT CORRECTIONS, AND CERAMIC COMMISSIONS COMPLETED AT OUR LONDON E14 STUDIO\./g, esc(ow.subheadline));
  if (Array.isArray(ow.projects) && ow.projects.length) {
    const galleryHtml = ow.projects.map(p => `
        <a href="#projectModal" class="gallery-card group rounded-xl bg-light-surface-container-low p-4 flex flex-col justify-between gap-4 hover:bg-light-surface-container-lowest transition-colors" data-gcat="${esc(p.category)}" data-spec="${esc(p.spec || '')}" data-metrics="${esc(p.metrics || '')}" data-note="${esc(p.note || '')}">
          <div class="rounded-lg overflow-hidden h-56 bg-light-surface-container-high">
            <img loading="lazy" decoding="async" src="${esc(p.image)}" alt="${esc(p.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
          </div>
          <div class="flex items-end justify-between gap-3">
            <div>
              <span class="font-label text-label-sm text-cobalt uppercase">${esc(p.metric || p.tag || '')}</span>
              <h3 class="font-headline text-title-md text-light-on-surface mt-1">${esc(p.title)}</h3>
            </div>
            <span class="material-symbols-outlined text-light-on-surface text-[18px]" aria-hidden="true">north_east</span>
          </div>
        </a>`).join('\n');
    html = html.replace(/(Selected Projects, Documented in Detail\.[\s\S]*?<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">)[\s\S]*?(<\/div>\s*<\/section>)/, `$1\n${galleryHtml}\n      </div>\n    </section>`);
  }
  if (Array.isArray(ow.faqs)) {
    html = html.replace(/(Restoration &amp; Handover\.[\s\S]*?<div class="lg:col-span-8 flex flex-col gap-4">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/, `$1\n${renderFaqList(ow.faqs)}\n        $2`);
  }
  return html;
};

const buildQuotes = (html) => {
  const qp = cfg.quotesPage || {};
  if (has(qp.eyebrow)) html = html.replace(/TRANSPARENT STUDIO RATES/g, esc(qp.eyebrow));
  if (has(qp.headline)) html = html.replace(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, `$1${esc(qp.headline)}$2`);
  if (has(qp.subheadline)) html = html.replace(/SELECT A CORE STUDIO PACKAGE BELOW OR CONFIGURE YOUR VEHICLE CLASS AND PROTECTIVE ADD-ONS IN THE LIVE QUOTE STUDIO\./g, esc(qp.subheadline));
  if (Array.isArray(qp.packages) && qp.packages.length) {
    const pkgsHtml = qp.packages.map(pkg => `
        <article class="tier-card rounded-xl ${pkg.featured ? 'bg-cobalt text-on-cobalt' : 'bg-light-surface-container-lowest text-light-on-surface'} p-7 flex flex-col justify-between gap-6">
          <div>
            <span class="font-label text-label-sm ${pkg.featured ? 'text-on-cobalt/85' : 'text-cobalt'} uppercase">${esc(pkg.badge || '')}</span>
            <h2 class="font-headline text-headline-md mt-2">${esc(pkg.name)}</h2>
            <div class="font-display text-display-md mt-4 tabular-nums">${esc(pkg.priceDisplay)}</div>
            <p class="font-body text-body-md ${pkg.featured ? 'text-on-cobalt/85' : 'text-light-on-surface-variant'} mt-3">${esc(pkg.description || '')}</p>
          </div>
          <button type="button" class="select-pkg-btn w-full rounded-full ${pkg.featured ? 'bg-light-surface-container-lowest text-light-on-surface' : 'bg-obsidian text-on-obsidian'} py-3 font-headline text-label-lg hover:opacity-90 transition-opacity" data-pkg="${esc(pkg.name)}" data-price="${Number(pkg.price) || 0}" data-time="${esc(pkg.time || '')}">Select Package</button>
        </article>`).join('\n');
    html = html.replace(/(<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-10 items-stretch">)[\s\S]*?(<\/div>\s*<\/section>)/, `$1\n${pkgsHtml}\n      </div>\n    </section>`);
  }
  if (Array.isArray(qp.faqs)) {
    html = html.replace(/(Quotes, Warranty &amp; Terms\.[\s\S]*?<div class="lg:col-span-8 flex flex-col gap-4">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/, `$1\n${renderFaqList(qp.faqs)}\n        $2`);
  }
  return html;
};

const buildContact = (html) => {
  const cp = cfg.contactPage || {};
  if (has(cp.eyebrow)) html = html.replace(/STUDIO RESERVATION/g, esc(cp.eyebrow));
  if (has(biz.hours)) html = html.replace(/MON–SAT • 08:00–19:00/g, esc(biz.hours));
  if (has(cp.headline)) html = html.replace(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, `$1${esc(cp.headline)}$2`);
  if (has(cp.subheadline)) html = html.replace(/BOOK A DEDICATED CLIMATE-CONTROLLED BAY IN LONDON E14 OR SCHEDULE ENCLOSED CARRIER PICKUP\./g, esc(cp.subheadline));
  if (has(cp.studioImage)) html = html.replace(/assets\/images\/contact\/image_1\.jpg/g, esc(cp.studioImage));
  if (has(cp.teamImage)) html = html.replace(/assets\/images\/contact\/image_2\.jpg/g, esc(cp.teamImage));
  if (has(cp.successMessage)) html = html.replace(/RESERVATION RECEIVED — OUR CONCIERGE WILL CONFIRM YOUR BAY WITHIN 1 HOUR\./g, esc(cp.successMessage));
  if (has(biz.address)) html = html.replace(/123 Express Way/g, esc(biz.address));
  if (has(biz.phone)) {
    html = html.replace(/tel:\+916353390918/g, esc(telHref));
    html = html.replace(/\+91 6353390918/g, esc(biz.phone));
  }
  if (has(biz.email)) html = html.replace(/hello@arzoodemocar\.com/g, esc(biz.email));
  if (Array.isArray(cp.faqs)) {
    html = html.replace(/(Drop-Off, Transport &amp; Prep\.[\s\S]*?<div class="lg:col-span-8 flex flex-col gap-4">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/, `$1\n${renderFaqList(cp.faqs)}\n        $2`);
  }
  return html;
};

// --- Global Cross-Page Replacements ---
const applyGlobalBusinessInfo = (html) => {
  if (has(brand.name)) {
    html = html.replace(/ARZOO DEMO CAR/g, esc(brand.name));
  }
  if (has(biz.phone)) {
    html = html.replace(/tel:\+916353390918/g, esc(telHref));
    html = html.replace(/\+91 6353390918/g, esc(biz.phone));
  }
  if (has(biz.email)) {
    html = html.replace(/hello@arzoodemocar\.com/g, esc(biz.email));
  }
  if (has(biz.stats && biz.stats.rating)) {
    html = html.replace(/4\.9 \/ 5\.0/g, `${esc(biz.stats.rating)} / 5.0`);
    html = html.replace(/4\.9 ★/g, `${esc(biz.stats.rating)} ★`);
  }
  if (has(biz.stats && biz.stats.reviewCount)) {
    html = html.replace(/428 GOOGLE REVIEWS/g, `${esc(biz.stats.reviewCount)} GOOGLE REVIEWS`);
    html = html.replace(/428 VERIFIED/g, `${esc(biz.stats.reviewCount)} VERIFIED`);
  }
  if (has(fullAddress)) {
    html = html.replace(/123 EXPRESS WAY, AUTO DISTRICT, LONDON, E14 5RE, UNITED KINGDOM/g, esc(fullAddress.toUpperCase()));
    html = html.replace(/LONDON E14/g, esc((biz.cityState || '').toUpperCase()));
  }
  return html;
};

// --- Build Execution ---
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

if (fs.existsSync(path.resolve('assets'))) {
  copyDir(path.resolve('assets'), path.join(distDir, 'assets'));
}

const pages = [
  { file: 'index.html', key: 'index', builder: buildIndex },
  { file: 'services.html', key: 'services', builder: buildServices },
  { file: 'about.html', key: 'about', builder: buildAbout },
  { file: 'our-work.html', key: 'our-work', builder: buildOurWork },
  { file: 'quotes.html', key: 'quotes', builder: buildQuotes },
  { file: 'contact.html', key: 'contact', builder: buildContact }
];

for (const p of pages) {
  const srcPath = path.resolve(p.file);
  if (!fs.existsSync(srcPath)) continue;
  let html = fs.readFileSync(srcPath, 'utf8');
  html = p.builder(html);
  html = applyGlobalBusinessInfo(html);
  html = injectHeadAndConfig(html, p.key);
  fs.writeFileSync(path.join(distDir, p.file), html, 'utf8');
  console.log(`Generated ${path.relative(process.cwd(), path.join(distDir, p.file))}`);
}

console.log(`\nDone! Static site built into: ${distDir}`);
