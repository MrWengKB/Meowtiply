# Work Process

Technical notes for building and maintaining Meowtiply.

## Stack

Live at **https://meowtiply.mrwengkb.com**, a vanilla HTML/CSS/JS single-page app with no build step. It is served from a Lightsail server behind Caddy. Pushes go straight to `main`.

## Files

| File | Purpose |
| :--- | :--- |
| `index.html` | App shell: top bar, Learn / Practice / Test Myself views, settings drawer |
| `style.css` | Pastel cat theme, responsive layout, flip & skip-count animations |
| `js/data.js` | 1×–10× facts, English & Chinese chants, Pinyin, item sprites, pattern tips |
| `js/audio.js` | Web Audio sound effects (chime, boing, meow…) and Web Speech voiceover |
| `js/ui.js` | localStorage store, DOM helpers, cat-item array renderer, chant cards |
| `js/learn.js` | Learn mode: lesson deck, Flip It!, Cat's Secret Tips, 9× digit checker |
| `js/quiz.js` | Practice (forgiving, retry with arrays) and Test Myself (results & review) |
| `js/pet-data.js` | Shop catalogue, prices, level thresholds and all care rules (tune the balance here) |
| `js/pet-art.js` | The kitten as inline SVG: coats, moods, level accessories |
| `js/pet.js` | My Kitten view: adoption, care actions, meters, levels, basket and shop |
| `js/app.js` | Routing, settings, keyboard, PWA install & service worker registration |
| `sw.js` / `manifest.json` / `icons/` | Installable PWA that works offline |
| `GDD.md` | Game design document |

When you change any cached file, bump `VERSION` in `sw.js` so installed copies pick up the update. An inline script in `index.html` then reloads the page once, so old cached scripts never run with the new page (it waits if a question is on screen).

## My Kitten rules

Saved in `localStorage` under `meowtiply:v1` as `pet` (null until a kitten is adopted). `stars` is the spendable balance.

- **Earning stars:** first completion of a lesson 1, a test 0 to 3, every 3 mistakes fixed in Retry Mistakes 1 (the count carries over, and a retry round is never a personal best), and every 5 practice answers right first time 1.
- **Affection** only goes up. **Health** and **happiness** run from 0 to 100 and drift down 8 and 12 a day, stopping at 25. Furniture slows the drift.
- **Level up** when affection reaches the next threshold and health and happiness are both 60 or more. Levels never drop.
- **Outfits** have a slot (head, face, neck, body, back, left ear, right ear) and one can be worn in each. `pet.worn` maps slot to outfit id. The level rewards are outfits too, put on automatically when earned. The drawings live in `OUTFITS` in `js/pet-art.js`, which also makes the shop icons.
- **Daily limits:** 5 treats, 8 cuddles that count, 3 plays per toy that count, vitamins once. They reset at local midnight.
- Health below 40 gives the kitten the sniffles, cured by medicine. It never dies or leaves.
- The kitten's name stays on the device and is never sent to analytics.

## Visual Assets

All assets are lightweight, flat-vector SVGs (plus a pre-rendered PNG Open Graph banner) designed for crisp retina scaling across desktop, tablet, and mobile screens.

### Color Palette
| Role | Hex |
| :--- | :--- |
| Warm Dark Brown Outline | `#4A342E` |
| Cream Body / Surface | `#FFF7EB` |
| Soft Peach | `#FFB997` |
| Warm Coral Accent | `#FF847C` |
| Mint Green | `#8EE0BE` |
| Sky Blue | `#8FD3F4` |
| Butter Yellow | `#FFE07D` |

### Mascot, App Icon & Social Share
| File | Dimensions | Usage |
| :--- | :--- | :--- |
| `favicon.svg` | `128×128` | Browser favicon & navbar brand icon |
| `mascot-wave.svg` | `200×200` | Home / Learn welcome / default friendly mascot |
| `mascot-celebrate.svg` | `200×200` | Correct answer / lesson complete / Test victory |
| `mascot-tip.svg` | `200×200` | "Cat's Secret Tip!" pattern discovery callout |
| `mascot-encourage.svg` | `200×200` | Practice wrong-answer retry ("Almost! Let's count together.") |
| `mascot-purr.svg` | `200×200` | Cozy purring mascot (idle/progress/lesson praise) |
| `og-image.svg` / `og-image.png` | `1200×630` | Open Graph / social link preview banner |

### Navigation & UI Icons (`viewBox="0 0 48 48"`)
| File | Usage |
| :--- | :--- |
| `icon-learn.svg` | Learn mode nav tab (open book + paw) |
| `icon-practice.svg` | Practice mode nav tab (pencil + sparkle) |
| `icon-test.svg` | Test Myself mode nav tab (trophy + star) |
| `icon-settings.svg` | Settings drawer toggle |
| `icon-star.svg` | Score rating / completed lesson star badge |

### Kitten Shop Items
`pet-*.svg` (`64×64`) are the shop-only items: brush, scratching post, cat tree, rug, window, vitamins and medicine. The other shop items reuse the array sprites below. `icon-kitten.svg` is the nav tab.

### Cat-Themed Array Items (`viewBox="0 0 64 64"`)
One distinct item per multiplication table (`1×` to `10×`):

| Table | `itemType` | File | Description |
| :--- | :--- | :--- | :--- |
| `1×` | `dried_fish` | `item-1-dried-fish.svg` | Dried fish (*ikan bilis* / 小鱼干) |
| `2×` | `biscuit` | `item-2-biscuit.svg` | Cat biscuit / kibble |
| `3×` | `cat_can` | `item-3-cat-can.svg` | Cat food can |
| `4×` | `fresh_fish` | `item-4-fresh-fish.svg` | Fresh fish |
| `5×` | `yarn_ball` | `item-5-yarn-ball.svg` | Yarn ball |
| `6×` | `cat_bed` | `item-6-cat-bed.svg` | Round cat bed |
| `7×` | `feather_wand` | `item-7-feather-wand.svg` | Feather wand |
| `8×` | `paw_print` | `item-8-paw-print.svg` | Paw print |
| `9×` | `catnip_mouse` | `item-9-catnip-mouse.svg` | Catnip mouse |
| `10×` | `milk_carton` | `item-10-milk-carton.svg` | Milk carton |
