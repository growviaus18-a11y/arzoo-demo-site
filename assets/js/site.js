// Shared Interactive Controls — Arzoo Demo Car
(function () {
  const menuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      const hidden = mobileNav.classList.toggle('hidden');
      menuBtn.setAttribute('aria-expanded', String(!hidden));
    });
  }

  const data = window.ARZOO_DATA;

  // Highlight carousel (Home)
  const expCounter = document.getElementById('expCounter');
  if (expCounter && data) {
    let expIndex = 0;
    const renderExp = () => {
      const item = data.highlights[expIndex];
      expCounter.textContent = item.idx;
      document.getElementById('expTag').textContent = item.tag;
      document.getElementById('expTitle').textContent = item.title;
      const iconEl = document.getElementById('expIcon');
      if (iconEl) iconEl.textContent = item.icon;
    };
    document.getElementById('expPrev')?.addEventListener('click', () => {
      expIndex = (expIndex - 1 + data.highlights.length) % data.highlights.length;
      renderExp();
    });
    document.getElementById('expNext')?.addEventListener('click', () => {
      expIndex = (expIndex + 1) % data.highlights.length;
      renderExp();
    });
  }

  // Featured quotes carousel (Home)
  const quoteBody = document.getElementById('quoteBody');
  if (quoteBody && data) {
    let qIndex = 0;
    const renderQuote = () => {
      const q = data.featuredQuotes[qIndex];
      quoteBody.textContent = `“${q.body}”`;
      document.getElementById('quoteService').textContent = q.service;
      document.getElementById('quoteAuthor').textContent = q.author;
      document.getElementById('quoteVehicle').textContent = q.vehicle;
      const img = document.getElementById('quoteImage');
      if (img && q.image) img.src = q.image;
    };
    document.getElementById('quotePrev')?.addEventListener('click', () => {
      qIndex = (qIndex - 1 + data.featuredQuotes.length) % data.featuredQuotes.length;
      renderQuote();
    });
    document.getElementById('quoteNext')?.addEventListener('click', () => {
      qIndex = (qIndex + 1) % data.featuredQuotes.length;
      renderQuote();
    });
  }

  // Subscribe form
  const subForm = document.getElementById('subscribeForm');
  if (subForm) {
    subForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = subForm.querySelector('input[type="email"]')?.value?.trim();
      const status = document.getElementById('subscribeStatus');
      if (email) {
        try { localStorage.setItem('arzoo_subscribed_email', email); } catch (_) {}
      }
      if (status) {
        status.textContent = 'THANK YOU — YOU ARE ON THE ARZOO DEMO CAR PRIORITY LIST.';
        status.classList.remove('hidden');
      }
      subForm.reset();
    });
  }

  // Filterable Reviews Wall (Our Work page)
  const reviewsGrid = document.getElementById('reviewsGrid');
  const filterBar = document.getElementById('reviewFilterBar');
  const reviewCountLabel = document.getElementById('reviewCountLabel');
  if (reviewsGrid && filterBar && data) {
    let activeTag = 'all';

    const renderFilters = () => {
      filterBar.innerHTML = data.keywords.map(k => `
        <button type="button" data-filter="${k.key}" aria-pressed="${k.key === activeTag}"
          class="filter-pill px-4 py-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-[12px] uppercase hover:border-cobalt transition-colors duration-150">
          ${k.label} <span class="opacity-70 ml-1 tabular-nums">${k.count}</span>
        </button>
      `).join('');

      filterBar.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTag = btn.dataset.filter;
          renderFilters();
          renderReviews();
        });
      });
    };

    const renderReviews = () => {
      const filtered = activeTag === 'all'
        ? data.reviews
        : data.reviews.filter(r => r.tags.includes(activeTag));

      if (reviewCountLabel) {
        reviewCountLabel.textContent = `Showing ${filtered.length} verified studio review${filtered.length === 1 ? '' : 's'}`;
      }

      reviewsGrid.innerHTML = filtered.map(r => `
        <article class="studio-card elev-lowest rounded-xl bg-light-surface-container-lowest p-6 flex flex-col justify-between gap-4">
          <div class="flex flex-col gap-3">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="font-headline text-[16px] font-medium text-light-on-surface capitalize">${r.author}</h3>
                <p class="font-label text-[12px] text-light-on-surface-variant">${r.meta}</p>
              </div>
              <span class="font-label text-[12px] text-cobalt shrink-0" aria-label="5 out of 5 stars">★★★★★</span>
            </div>
            ${r.vehicle ? `<span class="self-start px-3 py-1 rounded-full bg-light-surface-container-low font-label text-[11px] text-light-on-surface uppercase">${r.vehicle}</span>` : ''}
            <p class="font-body text-[14px] text-light-on-surface leading-relaxed">“${r.text}”</p>
            ${r.reply ? `
              <div class="mt-1 pl-3 border-l-2 border-cobalt/60 text-light-on-surface-variant">
                <span class="font-label text-[11px] uppercase text-cobalt">Arzoo Studio Reply</span>
                <p class="font-body text-[12px] mt-0.5">${r.reply}</p>
              </div>
            ` : ''}
          </div>
          <div class="flex items-center justify-between pt-3 border-t border-light-outline-variant/60 font-label text-[11px] text-light-on-surface-variant">
            <span>${r.time}</span>
            <span class="uppercase">Demo Studio Review</span>
          </div>
        </article>
      `).join('');
    };

    renderFilters();
    renderReviews();
  }

  // Interactive Quote & Pricing Estimator (Pricing/Quotes page)
  const quoteBuilder = document.getElementById('quoteBuilderForm');
  if (quoteBuilder) {
    const summaryBox = document.getElementById('quoteSummaryOutput');
    const summaryText = document.getElementById('quoteSummaryText');
    const copyBtn = document.getElementById('copyQuoteBtn');

    const baseMultipliers = { 'Sedan / Hatch': 1, 'SUV / 4WD': 1.25, 'Coupe / Supercar': 1.35, 'Luxury MPV / Van': 1.3 };
    const servicePrices = {
      'Ceramic Coating': 14999,
      'Paint Correction': 8999,
      'Wash & Decontamination': 2499,
      'Interior Deep Detail': 3999,
      'PPF Front Track Pack': 32000,
      'Headlight & Glass Seal': 2999
    };

    const updateLiveEstimate = () => {
      const vt = quoteBuilder.querySelector('input[name="vehicleType"]:checked')?.value || 'Sedan / Hatch';
      const mult = baseMultipliers[vt] || 1;
      const checked = Array.from(quoteBuilder.querySelectorAll('input[name="services"]:checked')).map(el => el.value);
      const total = Math.round(checked.reduce((sum, s) => sum + (servicePrices[s] || 0) * mult, 0));
      const estEl = document.getElementById('liveEstimateTotal');
      if (estEl) estEl.textContent = `₹${total.toLocaleString('en-IN')}`;
    };

    quoteBuilder.addEventListener('change', updateLiveEstimate);
    updateLiveEstimate();

    quoteBuilder.addEventListener('submit', (e) => {
      e.preventDefault();
      const vehicleType = quoteBuilder.querySelector('input[name="vehicleType"]:checked')?.value || 'Sedan / Hatch';
      const condition = quoteBuilder.querySelector('input[name="paintCondition"]:checked')?.value || 'Daily Driven';
      const selectedServices = Array.from(quoteBuilder.querySelectorAll('input[name="services"]:checked')).map(el => el.value);
      const vehicleModel = document.getElementById('vehicleModelInput')?.value?.trim() || 'Not specified';
      const notes = document.getElementById('quoteNotesInput')?.value?.trim() || 'None';
      const est = document.getElementById('liveEstimateTotal')?.textContent || 'On inspection';

      const scope = selectedServices.length ? selectedServices.join(', ') : 'Studio inspection';
      const message = [
        `Booking / Quote Brief — Arzoo Demo Car`,
        `Studio Phone: +91 6353390918`,
        `Vehicle Class: ${vehicleType}`,
        `Make / Model: ${vehicleModel}`,
        `Paint Condition: ${condition}`,
        `Selected Services: ${scope}`,
        `Estimated Demo Total: ${est}`,
        `Notes: ${notes}`
      ].join('\n');

      try { localStorage.setItem('arzoo_last_quote', message); } catch (_) {}

      if (summaryText) summaryText.textContent = message;
      if (summaryBox) summaryBox.classList.remove('hidden');
      summaryBox?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    copyBtn?.addEventListener('click', async () => {
      const txt = summaryText?.textContent || '';
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        copyBtn.textContent = 'Copied to Clipboard';
        setTimeout(() => { copyBtn.textContent = 'Copy Quote Summary'; }, 2000);
      } catch (_) {}
    });
  }

  // Booking / Contact Form (Contact page)
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    const statusBox = document.getElementById('contactStatus');
    const savedQuote = (() => { try { return localStorage.getItem('arzoo_last_quote'); } catch (_) { return null; } })();
    const msgField = document.getElementById('contactMessage');
    if (savedQuote && msgField && !msgField.value) {
      msgField.value = savedQuote;
    }

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contactName')?.value?.trim();
      const phone = document.getElementById('contactPhone')?.value?.trim();
      const vehicle = document.getElementById('contactVehicle')?.value?.trim();
      const message = msgField?.value?.trim();
      const payload = { name, phone, vehicle, message, savedAt: new Date().toISOString() };
      try { localStorage.setItem('arzoo_last_inquiry', JSON.stringify(payload)); } catch (_) {}

      if (statusBox) {
        statusBox.classList.remove('hidden');
        statusBox.innerHTML = `
          <strong class="font-headline text-[16px] block text-light-on-surface">Booking Request Saved for ${name || 'You'}</strong>
          <p class="font-body text-[14px] text-light-on-surface-variant mt-1">
            Thank you! Call or WhatsApp Arzoo Demo Car directly at <a href="tel:+916353390918" class="text-cobalt underline">+91 6353390918</a> to confirm your studio bay slot.
          </p>
        `;
      }
      contactForm.reset();
    });
  }
})();
