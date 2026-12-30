// Scroll Reveal, Logo Aperture Intro & Dynamic Config Engine
(function () {
  const cfg = window.__BUSINESS_CONFIG__ || {};
  const brand = cfg.brand || {};
  const biz = cfg.business || {};

  // Always start at the top on refresh; if refreshing a sub-page, redirect to Home with intro animation
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  const navEntry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const isReload = (navEntry && navEntry.type === 'reload') || (performance.navigation && performance.navigation.type === 1);
  const currentFile = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const isHomePage = currentFile === '' || currentFile === 'index.html' || currentFile === '/';
  if (isReload && !isHomePage && cfg.redirectSubpageReloadToHome !== false) {
    location.replace('index.html');
    return;
  }
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  window.addEventListener('beforeunload', () => {
    window.scrollTo(0, 0);
  });

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  // Choreographed Logo Animation → Aperture Reveal (supports custom image logo OR geometric SVG emblem)
  const pageName = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (pageName === 'index.html' || pageName === '' || pageName === '/') {
    const ringLen = 2 * Math.PI * 46; // ~289.03
    const legLen = Math.hypot(20, 44); // ~48.33
    const barLen = 25;
    const curtainColor = (brand.colors && brand.colors.primary) || '#1456C6';
    const wordmarkText = brand.introText || brand.name || 'Arzoo Demo Car';
    const customLogo = brand.loadingLogo || null;

    const curtain = document.createElement('div');
    curtain.className = 'arzoo-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = `
      <svg class="arzoo-portal-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <mask id="arzooLogoMask" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="10000" height="10000">
            <rect x="-4000" y="-4000" width="10000" height="10000" fill="#FFFFFF"/>
            <circle id="arzooCutoutCircle" cx="720" cy="450" r="0" fill="#000000"/>
          </mask>
        </defs>
        <rect x="-4000" y="-4000" width="10000" height="10000" fill="${curtainColor}" mask="url(#arzooLogoMask)"/>
        ${customLogo ? `
        <g id="arzooEmblem" transform="translate(720 450) scale(1)">
          <circle id="arzooRing" cx="0" cy="0" r="54" fill="none" stroke="#FFFFFF" stroke-width="2.4"
            stroke-linecap="round" transform="rotate(-90)"
            stroke-dasharray="${2 * Math.PI * 54}" stroke-dashoffset="${2 * Math.PI * 54}"/>
          <image id="arzooCustomLogoImg" href="${customLogo}" x="-38" y="-38" width="76" height="76" preserveAspectRatio="xMidYMid meet" opacity="0"/>
        </g>` : `
        <g id="arzooEmblem" transform="translate(720 450) scale(1)">
          <!-- 1. Outer tachometer ring sweeps 360° from 12 o'clock -->
          <circle id="arzooRing" cx="0" cy="0" r="46" fill="none" stroke="#FFFFFF" stroke-width="3.2"
            stroke-linecap="round" transform="rotate(-90)"
            stroke-dasharray="${ringLen}" stroke-dashoffset="${ringLen}"/>
          <!-- 2. Twin A legs converge upward to the apex -->
          <path id="arzooLegL" d="M-20 20 L0 -24" fill="none" stroke="#FFFFFF" stroke-width="3.4"
            stroke-linecap="round" stroke-dasharray="${legLen}" stroke-dashoffset="${legLen}"/>
          <path id="arzooLegR" d="M20 20 L0 -24" fill="none" stroke="#FFFFFF" stroke-width="3.4"
            stroke-linecap="round" stroke-dasharray="${legLen}" stroke-dashoffset="${legLen}"/>
          <!-- 3. Crossbar expands cleanly from the center -->
          <path id="arzooBarL" d="M0 5 L-12.5 5" fill="none" stroke="#FFFFFF" stroke-width="3.4"
            stroke-linecap="round" stroke-dasharray="${barLen / 2}" stroke-dashoffset="${barLen / 2}"/>
          <path id="arzooBarR" d="M0 5 L12.5 5" fill="none" stroke="#FFFFFF" stroke-width="3.4"
            stroke-linecap="round" stroke-dasharray="${barLen / 2}" stroke-dashoffset="${barLen / 2}"/>
          <!-- 4. Apex ignition dot pops crisply into place -->
          <circle id="arzooDot" cx="0" cy="-12" r="0" fill="#FFFFFF"/>
        </g>`}
      </svg>
      <span id="arzooPortalWordmark" class="arzoo-portal-wordmark" style="opacity: 0;"></span>
    `;
    const wmNode = curtain.querySelector('#arzooPortalWordmark');
    if (wmNode) wmNode.textContent = wordmarkText;
    document.body.appendChild(curtain);
    document.documentElement.style.overflow = 'hidden';

    const circle = document.getElementById('arzooCutoutCircle');
    const emblem = document.getElementById('arzooEmblem');
    const ring = document.getElementById('arzooRing');
    const customImg = document.getElementById('arzooCustomLogoImg');
    const legL = document.getElementById('arzooLegL');
    const legR = document.getElementById('arzooLegR');
    const barL = document.getElementById('arzooBarL');
    const barR = document.getElementById('arzooBarR');
    const dot = document.getElementById('arzooDot');
    const wordmark = document.getElementById('arzooPortalWordmark');
    const activeRingLen = customLogo ? 2 * Math.PI * 54 : ringLen;
    const baseRadius = customLogo ? 54 : 46;

    const clamp = (v) => Math.max(0, Math.min(1, v));
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
    const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
    const easeOutBack = (t) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };
    const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

    const start = performance.now();

    const tick = (now) => {
      const t = now - start;

      // Stage 1 (0–460ms): Outer ring sweeps 360° clockwise
      const pRing = easeOutExpo(clamp(t / 460));
      ring?.setAttribute('stroke-dashoffset', (activeRingLen * (1 - pRing)).toFixed(2));

      if (customImg) {
        const pImg = easeOutCubic(clamp((t - 180) / 480));
        customImg.setAttribute('opacity', pImg.toFixed(3));
      } else {
        // Stage 2 (260–640ms): Both A legs sweep upward simultaneously to meet at the apex
        const pLegs = easeOutCubic(clamp((t - 260) / 380));
        const legOffset = (legLen * (1 - pLegs)).toFixed(2);
        legL?.setAttribute('stroke-dashoffset', legOffset);
        legR?.setAttribute('stroke-dashoffset', legOffset);

        // Stage 3 (520–760ms): Crossbar draws outward symmetrically from center
        const pBar = easeOutCubic(clamp((t - 520) / 240));
        const barOffset = ((barLen / 2) * (1 - pBar)).toFixed(2);
        barL?.setAttribute('stroke-dashoffset', barOffset);
        barR?.setAttribute('stroke-dashoffset', barOffset);

        // Stage 4 (620–860ms): Ignition dot snaps in
        const pDot = clamp((t - 620) / 240);
        dot?.setAttribute('r', (Math.max(0, easeOutBack(pDot)) * 3.0).toFixed(2));
      }

      if (wordmark && t >= 560 && t < 1040) {
        const pW = easeOutCubic(clamp((t - 560) / 320));
        wordmark.style.opacity = pW.toFixed(3);
        wordmark.style.transform = `translate3d(-50%, ${((1 - pW) * 8).toFixed(1)}px, 0)`;
      }

      // Stage 5 (1040–1740ms): Aperture opens 1:1 from inside the ring
      if (t >= 1040 && t <= 1740) {
        const p = easeInOutQuart(clamp((t - 1040) / 700));
        const radius = p * 980;
        circle?.setAttribute('r', radius.toFixed(1));
        const eScale = 1 + radius / baseRadius;
        emblem?.setAttribute('transform', `translate(720 450) scale(${eScale.toFixed(3)})`);
        emblem?.setAttribute('opacity', String(Math.max(0, 1 - p * 2.8)));
        if (wordmark) wordmark.style.opacity = String(Math.max(0, 1 - p * 4.5));
      }

      if (t < 1760) {
        requestAnimationFrame(tick);
      } else {
        document.documentElement.style.overflow = '';
        curtain.remove();
      }
    };

    requestAnimationFrame(tick);
  }

  // Tag below-the-fold sections, cards, headings, and figures for smooth scroll-in
  const candidates = document.querySelectorAll(
    'main section:not(:first-of-type) h2, ' +
    'main section:not(:first-of-type) blockquote, ' +
    'main section:not(:first-of-type) article, ' +
    'main section:not(:first-of-type) a[data-component-type="card"], ' +
    'main section:not(:first-of-type) .rounded-xl.overflow-hidden, ' +
    'main section:not(:first-of-type) .service-card, ' +
    'main section:not(:first-of-type) .tier-card, ' +
    'main section:not(:first-of-type) .gallery-card, ' +
    'main section:not(:first-of-type) .faq-item, ' +
    'main section:not(:first-of-type) form'
  );

  // Assign staggered delays inside parent grids
  const parentCounts = new WeakMap();
  candidates.forEach((el) => {
    if (el.closest('header') || el.classList.contains('reveal-item')) return;
    el.classList.add('reveal-item');
    const parent = el.parentElement;
    if (parent) {
      const idx = parentCounts.get(parent) || 0;
      parentCounts.set(parent, idx + 1);
      if (idx > 0 && idx <= 5) {
        el.style.transitionDelay = `${idx * 75}ms`;
      }
    }
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

    document.querySelectorAll('.reveal-item').forEach((el) => io.observe(el));

    // Safety fallback so nothing ever stays hidden
    setTimeout(() => {
      document.querySelectorAll('.reveal-item:not(.is-visible)').forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 120) el.classList.add('is-visible');
      });
    }, 900);
  } else {
    document.querySelectorAll('.reveal-item').forEach((el) => el.classList.add('is-visible'));
  }

  // Smooth slide animation when clicking carousel prev/next buttons
  const animateSwap = (targets, dir) => {
    const cls = dir === 'prev' ? 'swap-prev' : 'swap-next';
    targets.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('swap-next', 'swap-prev');
      void el.offsetWidth; // trigger reflow
      el.classList.add(cls);
    });
  };

  document.getElementById('expNext')?.addEventListener('click', () => {
    animateSwap(['expTag', 'expTitle', 'expCounter'], 'next');
  });
  document.getElementById('expPrev')?.addEventListener('click', () => {
    animateSwap(['expTag', 'expTitle', 'expCounter'], 'prev');
  });
  document.getElementById('quoteNext')?.addEventListener('click', () => {
    animateSwap(['quoteBody', 'quoteService', 'quoteAuthor', 'quoteVehicle'], 'next');
  });
  document.getElementById('quotePrev')?.addEventListener('click', () => {
    animateSwap(['quoteBody', 'quoteService', 'quoteAuthor', 'quoteVehicle'], 'prev');
  });

  // 1. Upgrade every button label with punchier copy + 21st.dev dual-line roll animation
  const copyMap = cfg.buttonCopyMap || {
    'Book a Detail': 'Book Now',
    'Book a Details': 'Book Now',
    'Explore Services': 'View Services',
    'Get Instant Quote': 'Get a Quote',
    'Subscribe': 'Join List',
    'Request Proposal': 'Send Request',
    'Calculate Quote': 'Estimate Now'
  };

  document.querySelectorAll('a[data-component-type="button"], button[type="submit"], .btn-premium').forEach((btn) => {
    if (btn.dataset.rollEnhanced) return;
    const textSpan = btn.querySelector('span[data-design-text-token]') || btn.querySelector('span:not(.material-symbols-outlined):not([aria-hidden="true"])');
    if (!textSpan || textSpan.querySelector('.material-symbols-outlined')) return;
    const raw = textSpan.textContent.trim();
    if (!raw) return;
    const nextText = copyMap[raw] || raw;
    textSpan.innerHTML = `<span class="btn-roll-wrap"><span class="btn-roll-inner"><span>${nextText}</span><span>${nextText}</span></span></span>`;
    btn.dataset.rollEnhanced = '1';
  });

  // 1b. Exact 21st.dev Per-Letter Staggered TextRoll helper (STAGGER = 0.035s)
  const applyTextRoll = (el, text, center = false) => {
    if (!el || el.dataset.trApplied) return;
    const chars = Array.from(text);
    const mid = (chars.length - 1) / 2;
    const makeRow = (cls) =>
      `<span class="tr-row ${cls}">${chars.map((ch, i) => {
        const d = (center ? Math.abs(i - mid) : i) * 35;
        const safe = ch === ' ' ? '&nbsp;' : ch;
        return `<span class="tr-ch" style="--tr-delay:${d.toFixed(0)}ms">${safe}</span>`;
      }).join('')}</span>`;
    el.innerHTML = `<span class="tr-wrap">${makeRow('tr-row-top')}${makeRow('tr-row-bottom')}</span>`;
    el.dataset.trApplied = '1';
  };

  // Apply staggered letter-by-letter TextRoll to every desktop navbar link
  document.querySelectorAll('nav[aria-label="Primary navigation"] a').forEach((link) => {
    const label = link.textContent.trim();
    if (label) applyTextRoll(link, label, false);
  });

  // 2. Minimal 3-Line Morphing Hamburger + Fullscreen Editorial Mobile Menu Overlay
  const header = document.querySelector('header');
  const headerRow = header?.querySelector(':scope > div');
  if (header && headerRow && !headerRow.querySelector('.arzoo-burger')) {
    const burger = document.createElement('button');
    burger.type = 'button';
    burger.className = 'arzoo-burger';
    burger.setAttribute('aria-label', 'Open navigation menu');
    burger.setAttribute('aria-expanded', 'false');
    burger.innerHTML = '<span></span><span></span><span></span>';
    headerRow.appendChild(burger);

    const current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const links = (cfg.navigation && Array.isArray(cfg.navigation.items) && cfg.navigation.items.length)
      ? cfg.navigation.items.map((item, idx) => ({
          num: String(idx + 1).padStart(2, '0'),
          href: item.href,
          label: item.label
        }))
      : [
          { num: '01', href: 'index.html', label: 'Home' },
          { num: '02', href: 'services.html', label: 'Services' },
          { num: '03', href: 'about.html', label: 'About Us' },
          { num: '04', href: 'our-work.html', label: 'Our Work' },
          { num: '05', href: 'quotes.html', label: 'Pricing' },
          { num: '06', href: 'contact.html', label: 'Contact' }
        ];

    const ctaHref = (cfg.navigation && cfg.navigation.cta && cfg.navigation.cta.href) || 'contact.html';
    const ctaLabel = (cfg.navigation && cfg.navigation.cta && cfg.navigation.cta.label) || 'Book a Detail';
    const phoneDisplay = biz.phone || '';
    const phoneHref = biz.phoneHref || (phoneDisplay ? `tel:${phoneDisplay.replace(/[^\d+]/g, '')}` : '');

    const overlay = document.createElement('div');
    overlay.className = 'arzoo-menu-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `
      <nav class="arzoo-menu-links" aria-label="Mobile navigation">
        ${links.map(l => `<a href="${l.href}" ${(current === l.href || (l.href === 'index.html' && current === '')) ? 'aria-current="page"' : ''}><span class="m-label"></span><span class="m-num">${l.num}</span></a>`).join('')}
      </nav>
      <div class="arzoo-menu-footer">
        <a href="${ctaHref}" class="arzoo-menu-book"></a>
        ${phoneDisplay ? `<a href="${phoneHref}" class="arzoo-menu-phone"></a>` : ''}
      </div>
    `;
    const mLabels = overlay.querySelectorAll('.m-label');
    links.forEach((l, i) => { if (mLabels[i]) mLabels[i].textContent = l.label; });
    const bookEl = overlay.querySelector('.arzoo-menu-book');
    if (bookEl) bookEl.textContent = ctaLabel;
    const phoneEl = overlay.querySelector('.arzoo-menu-phone');
    if (phoneEl) phoneEl.textContent = `CALL: ${phoneDisplay}`;
    document.body.appendChild(overlay);

    // Apply center-out TextRoll wave to mobile menu items too
    overlay.querySelectorAll('.m-label').forEach((span) => {
      applyTextRoll(span, span.textContent.trim(), true);
    });

    const closeMenu = () => {
      burger.classList.remove('is-open');
      overlay.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      overlay.setAttribute('aria-hidden', 'true');
      document.documentElement.style.overflow = '';
    };

    burger.addEventListener('click', () => {
      const opening = !overlay.classList.contains('is-open');
      if (opening) {
        header.classList.remove('is-hidden-scroll');
        burger.classList.add('is-open');
        overlay.classList.add('is-open');
        burger.setAttribute('aria-expanded', 'true');
        overlay.setAttribute('aria-hidden', 'false');
        document.documentElement.style.overflow = 'hidden';
      } else {
        closeMenu();
      }
    });

    overlay.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) closeMenu();
    });
  }

  // 3. Keep subtle scroll progress hairline only — navbar stays ALWAYS floating & steady (no hide/morph on scroll)
  if (header) {
    const progress = document.createElement('div');
    progress.className = 'nav-scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progress);

    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progress.style.width = `${Math.min(100, (y / max) * 100)}%`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // 3b. Services Page Hover-to-Preview — Pre-stacked Locked-Size Smooth Crossfade (Zero Jerk)
  const svcFilterBtns = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
  if (svcFilterBtns.length && location.pathname.toLowerCase().includes('services')) {
    const featuredCard = document.querySelector('main section:first-of-type .lg\\:col-span-8.relative');
    const origImg = featuredCard?.querySelector('img');
    const overlay = featuredCard?.querySelector('.absolute.inset-x-0.bottom-0');
    const featBadge = featuredCard?.querySelector('.bg-cobalt span');
    const featTitle = featuredCard?.querySelector('.bg-cobalt p');
    const featPrice = featuredCard?.querySelector('span.tabular-nums');

    const presets = (cfg.servicesPage && cfg.servicesPage.hoverPresets) || {
      all: {
        img: 'assets/images/services/image_1.jpg',
        alt: 'British racing green Porsche 911 GT3 inside ARZOO DEMO CAR detailing studio',
        badge: 'SIGNATURE DISCIPLINE',
        title: 'Multi-Stage Mirror Correction',
        price: '(FROM $690)'
      },
      exterior: {
        img: 'assets/images/home/image_4.jpg',
        alt: 'Foam lance exterior wash on luxury white coupe',
        badge: 'EXTERIOR WASH',
        title: 'pH-Neutral Snow Foam & Decon',
        price: '(FROM $180)'
      },
      correction: {
        img: 'assets/images/home/image_6.jpg',
        alt: 'Dual-action machine polishing on cobalt blue paintwork',
        badge: 'PAINT CORRECTION',
        title: 'Dual-Action Swirl Removal',
        price: '(FROM $490)'
      },
      interior: {
        img: 'assets/images/home/image_5.jpg',
        alt: 'Precision interior leather and cockpit detailing',
        badge: 'CABIN DETAILING',
        title: 'Steam & Matte Leather Care',
        price: '(FROM $260)'
      }
    };

    if (featuredCard && origImg && overlay) {
      featuredCard.classList.add('svc-feat-locked');
      overlay.style.zIndex = '10';

      // Build preloaded stacked image layer so switching NEVER resizes or flashes
      const stack = document.createElement('div');
      stack.className = 'svc-feat-stack';
      const layers = {};
      Object.entries(presets).forEach(([key, p]) => {
        const im = document.createElement('img');
        im.src = p.img;
        im.alt = p.alt;
        im.decoding = 'async';
        im.className = `svc-feat-layer${key === 'all' ? ' is-active' : ''}`;
        stack.appendChild(im);
        layers[key] = im;
      });
      origImg.replaceWith(stack);

      let activeKey = 'all';
      const swapFeatured = (key) => {
        if (!presets[key] || key === activeKey) return;
        activeKey = key;
        const p = presets[key];

        Object.entries(layers).forEach(([k, im]) => {
          im.classList.toggle('is-active', k === key);
        });

        [featBadge, featTitle, featPrice].forEach((el) => {
          if (!el) return;
          el.classList.remove('svc-meta-pop');
          void el.offsetWidth;
          el.classList.add('svc-meta-pop');
        });
        if (featBadge) featBadge.textContent = p.badge;
        if (featTitle) featTitle.textContent = p.title;
        if (featPrice) featPrice.textContent = p.price;

        svcFilterBtns.forEach((b) => {
          const on = b.dataset.filter === key;
          b.classList.toggle('bg-obsidian', on);
          b.classList.toggle('text-on-obsidian', on);
          b.classList.toggle('bg-light-surface-container-lowest', !on);
          b.classList.toggle('text-light-on-surface', !on);
        });
      };

      svcFilterBtns.forEach((btn) => {
        const key = btn.dataset.filter;
        btn.addEventListener('mouseenter', () => swapFeatured(key));
        btn.addEventListener('focus', () => swapFeatured(key));
        btn.addEventListener('click', () => swapFeatured(key));
      });
    }
  }

  // 4. React Bits-style Sliding Active Pill inside Primary Navigation
  const primaryNav = document.querySelector('nav[aria-label="Primary navigation"]');
  if (primaryNav) {
    const navLinks = Array.from(primaryNav.querySelectorAll('a'));
    const pill = document.createElement('span');
    pill.className = 'nav-sliding-pill';
    pill.setAttribute('aria-hidden', 'true');
    primaryNav.prepend(pill);

    const activeLink = primaryNav.querySelector('a[aria-current="page"]') || navLinks[0];
    const movePill = (target) => {
      if (!target || !target.offsetWidth) return;
      pill.style.width = `${target.offsetWidth}px`;
      pill.style.transform = `translate3d(${target.offsetLeft - 4}px, 0, 0)`;
      pill.style.opacity = '1';
    };

    // Place pill initially on active page link
    requestAnimationFrame(() => movePill(activeLink));
    window.addEventListener('resize', () => movePill(activeLink));

    navLinks.forEach((link) => {
      link.addEventListener('mouseenter', () => movePill(link));
      link.addEventListener('focus', () => movePill(link));
    });
    primaryNav.addEventListener('mouseleave', () => movePill(activeLink));
    primaryNav.addEventListener('focusout', (e) => {
      if (!primaryNav.contains(e.relatedTarget)) movePill(activeLink);
    });
  }

  // Auto-rotation: Clean Swiss Editorial Services Index (4.5s, pauses on hover/focus)
  const deck = document.getElementById('servicesDeck');
  if (deck) {
    const rows = Array.from(deck.querySelectorAll('.svc-row'));
    const imgs = Array.from(deck.querySelectorAll('.svc-stage-img'));
    const caption = document.getElementById('svcCaption');
    const labels = (cfg.home && cfg.home.servicesDeck && Array.isArray(cfg.home.servicesDeck.items) && cfg.home.servicesDeck.items.length)
      ? cfg.home.servicesDeck.items.map((item, i) => `${String(i + 1).padStart(2, '0')} / ${item.title}`)
      : ['01 / Exterior Wash', '02 / Interior Care', '03 / Paint & Ceramic'];
    let activeIdx = 0;
    let paused = false;
    let timer = null;

    const setActive = (nextIdx, restartBar = true) => {
      activeIdx = (nextIdx + rows.length) % rows.length;
      rows.forEach((row, i) => {
        const active = i === activeIdx;
        row.classList.toggle('is-active', active);
        row.setAttribute('aria-selected', String(active));
        if (active && restartBar) {
          const bar = row.querySelector('.svc-progress-bar');
          if (bar) {
            bar.style.animation = 'none';
            void bar.offsetWidth;
            bar.style.animation = '';
          }
        }
      });
      imgs.forEach((img, i) => {
        img.classList.toggle('is-active', i === activeIdx);
      });
      if (caption && labels[activeIdx]) caption.textContent = labels[activeIdx];
    };

    const startTimer = () => {
      clearInterval(timer);
      timer = setInterval(() => {
        if (!paused) setActive(activeIdx + 1);
      }, 4500);
    };

    rows.forEach((row, i) => {
      row.addEventListener('click', () => { setActive(i); startTimer(); });
      row.addEventListener('mouseenter', () => { setActive(i); paused = true; deck.classList.add('is-paused'); });
      row.addEventListener('mouseleave', () => { paused = false; deck.classList.remove('is-paused'); });
      row.addEventListener('focus', () => { setActive(i); paused = true; deck.classList.add('is-paused'); });
      row.addEventListener('blur', () => { paused = false; deck.classList.remove('is-paused'); });
    });

    setActive(0);
    startTimer();
  }

  // Kinetic Auto-Rotating Reviews Showcase (6 reviews, 3D tilt-slide + photo crossfade)
  const revShowcase = document.getElementById('reviewsShowcase');
  if (revShowcase) {
    const reviews = (cfg.reviews && Array.isArray(cfg.reviews.items) && cfg.reviews.items.length)
      ? cfg.reviews.items.map(r => ({
          quote: r.quote.startsWith('“') ? r.quote : `“${r.quote}”`,
          service: r.service || '',
          author: r.author || '',
          vehicle: r.vehicle || '',
          detail: r.detail || '',
          photo: r.photo || 'assets/images/home/image_8.jpg'
        }))
      : [
      {
        quote: '“Trusted by car enthusiasts who demand perfection. ARZOO DEMO CAR restored my vehicle with unmatched precision and attention to every single detail.”',
        service: 'Paint Protection',
        author: 'Marcus Vance',
        vehicle: 'Porsche 911 GT3',
        detail: '2-Stage Correction + Ceramic',
        photo: 'assets/images/home/image_8.jpg'
      },
      {
        quote: '“After three years of track days, the correction and ceramic shield brought back deeper gloss and sharper clarity than factory delivery.”',
        service: 'Ceramic Coating',
        author: 'Elena Rostova',
        vehicle: 'Ferrari 296 GTB',
        detail: '9H Hydrophobic Shield',
        photo: 'assets/images/home/image_7.jpg'
      },
      {
        quote: '“Their interior work saved original leather without any greasy shine — just crisp factory matte texture from dash to door cards.”',
        service: 'Interior Care',
        author: 'Julian Thorne',
        vehicle: 'Classic Grand Tourer',
        detail: 'Concours Cabin Restoration',
        photo: 'assets/images/home/image_5.jpg'
      },
      {
        quote: '“Bugs, road film, and rain just sheet straight off now. Washing my daily coupe takes ten minutes instead of an entire Sunday.”',
        service: 'Easy Wash',
        author: 'Aarav Mehta',
        vehicle: 'BMW M340i',
        detail: 'Full Decon + Ceramic Coat',
        photo: 'assets/images/home/image_4.jpg'
      },
      {
        quote: '“Every swirl mark under harsh studio LEDs vanished. In afternoon sunlight the metallic blue flake looks liquid.”',
        service: 'Paint Correction',
        author: 'Rohan Kapoor',
        vehicle: 'Audi RS5 Coupe',
        detail: 'Multi-Stage Machine Polish',
        photo: 'assets/images/home/image_6.jpg'
      },
      {
        quote: '“Zero rush, honest inspection, and punctual handover. Easily the cleanest detailing bay I have ever handed my keys to.”',
        service: 'Full Studio Detail',
        author: 'Vikram Nair',
        vehicle: 'Mercedes-AMG GT',
        detail: 'Exterior + Interior Signature',
        photo: 'assets/images/home/image_3.jpg'
      }
    ];

    const qText = document.getElementById('revQuoteText');
    const qService = document.getElementById('revServiceTag');
    const qAuthor = document.getElementById('revAuthorName');
    const qVehicle = document.getElementById('revVehicleTag');
    const qDetail = document.getElementById('revLocation');
    const qPhoto = document.getElementById('revPhoto');
    const qLabel = document.getElementById('reviewIndexLabel');
    const dotsWrap = document.getElementById('reviewDots');
    const bar = document.getElementById('revProgressBar');

    let idx = 0;
    let paused = false;
    let timer = null;

    if (dotsWrap) {
      dotsWrap.innerHTML = reviews.map((_, i) =>
        `<button type="button" class="rev-dot${i === 0 ? ' is-active' : ''}" data-rev-dot="${i}" aria-label="Show review ${i + 1}" aria-selected="${i === 0}"></button>`
      ).join('');
      dotsWrap.querySelectorAll('.rev-dot').forEach((dot) => {
        dot.addEventListener('click', () => {
          const target = Number(dot.dataset.revDot || 0);
          go(target, target > idx ? 'next' : 'prev');
          restartTimer();
        });
      });
    }

    const triggerAnim = (el, cls) => {
      if (!el) return;
      el.classList.remove('rev-enter-next', 'rev-enter-prev', 'rev-meta-in', 'rev-photo-swap');
      void el.offsetWidth;
      el.classList.add(cls);
    };

    const restartBar = () => {
      if (!bar) return;
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = '';
    };

    const go = (nextIdx, dir = 'next') => {
      idx = (nextIdx + reviews.length) % reviews.length;
      const r = reviews[idx];

      if (qText) qText.textContent = r.quote;
      if (qService) qService.textContent = r.service;
      if (qAuthor) qAuthor.textContent = r.author;
      if (qVehicle) qVehicle.textContent = r.vehicle;
      if (qDetail) qDetail.textContent = r.detail;
      if (qLabel) qLabel.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(reviews.length).padStart(2, '0')}`;

      if (qPhoto) {
        qPhoto.src = r.photo;
        triggerAnim(qPhoto, 'rev-photo-swap');
      }

      triggerAnim(qText, dir === 'prev' ? 'rev-enter-prev' : 'rev-enter-next');
      triggerAnim(qService, 'rev-meta-in');
      triggerAnim(qAuthor, 'rev-meta-in');
      triggerAnim(qVehicle, 'rev-meta-in');
      triggerAnim(qDetail, 'rev-meta-in');

      dotsWrap?.querySelectorAll('.rev-dot').forEach((d, i) => {
        const active = i === idx;
        d.classList.toggle('is-active', active);
        d.setAttribute('aria-selected', String(active));
      });

      restartBar();
    };

    const restartTimer = () => {
      clearInterval(timer);
      timer = setInterval(() => {
        if (!paused) go(idx + 1, 'next');
      }, 4800);
    };

    document.getElementById('revNextBtn')?.addEventListener('click', () => { go(idx + 1, 'next'); restartTimer(); });
    document.getElementById('revPrevBtn')?.addEventListener('click', () => { go(idx - 1, 'prev'); restartTimer(); });

    revShowcase.addEventListener('mouseenter', () => { paused = true; revShowcase.classList.add('is-paused'); });
    revShowcase.addEventListener('mouseleave', () => { paused = false; revShowcase.classList.remove('is-paused'); });

    restartTimer();
  }

  // Auto-rotation: Experience Highlights Carousel (4s, pauses on hover)
  const expNext = document.getElementById('expNext');
  if (expNext) {
    let expPaused = false;
    const expSection = expNext.closest('section');
    expSection?.addEventListener('mouseenter', () => { expPaused = true; });
    expSection?.addEventListener('mouseleave', () => { expPaused = false; });
    setInterval(() => {
      if (!expPaused) expNext.click();
    }, 4000);
  }

  // Auto-rotation: Client Testimonials Carousel (5.5s, pauses on hover)
  const quoteNext = document.getElementById('quoteNext');
  if (quoteNext) {
    let quotePaused = false;
    const quoteSection = quoteNext.closest('section');
    quoteSection?.addEventListener('mouseenter', () => { quotePaused = true; });
    quoteSection?.addEventListener('mouseleave', () => { quotePaused = false; });
    setInterval(() => {
      if (!quotePaused) quoteNext.click();
    }, 5500);
  }
})();
