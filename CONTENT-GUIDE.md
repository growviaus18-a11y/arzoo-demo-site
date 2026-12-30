# Content Guide — Master Detailing Website Template

Edit **only** `business.json`, your logo files, and images in `assets/images/`, then run:

```bash
node generate.js
```

All 6 static pages are generated into `dist/` without modifying the root master templates.

## Quick Customization Checklist

1. **`brand`**:
   - `name` / `shortName`: Business name shown in the header, footer, intro, and metadata.
   - `introText`: Text below the animated logo on initial load (`null` hides it).
   - `logoImage` & `loadingLogo`: Set to a path like `"assets/images/logo.png"` to use a custom image logo (any aspect ratio, automatically `object-fit: contain` inside the reveal ring). Leave `null` to use the built-in geometric emblem + tachometer stroke animation.
   - `colors.primary`: Brand accent hex (`#1456C6` default).
2. **`business`**:
   - Supports Australian phone numbers (`0412 345 678` or `+61 412 345 678` — automatically normalized to `+61...` for `tel:` / `sms:` links) and international numbers.
   - Set any optional field (`email`, `address`, `mapsUrl`, `hours`) to `""` or `null` to hide its element cleanly.
3. **`home.hero`**:
   - `headlineLines`: Array of `{ "text": "...", "muted": false }`. Keep 2 lines, 2–3 words per line for crisp `64px` display framing.
   - `carImage`: Path to transparent PNG or studio photo (`hero-seamless.png` recommended).
4. **Variable Counts (`home.servicesDeck.items`, `reviews.items`, `servicesPage.items`, `ourWorkPage.projects`, `quotesPage.packages`)**:
   - Add or remove items freely; the generator and animations (`motion.js`) adapt automatically.
5. **Custom Config / Output Paths**:
   ```bash
   node generate.js --config path/to/custom.json --out dist-preview
   ```
