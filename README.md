# Soustin Roy — The Digital Experience

A single-page portfolio built as one continuous composition: a cinematic hero, an editorial
identity spread, an interactive 3D project universe, an honest capabilities index, a pinned
journey timeline and a closing statement.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Three.js / React Three Fiber · GSAP + ScrollTrigger · Lenis

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build
```

---

## Admin panel — `/admin/`

Every word, project and setting on the site lives in **`src/content/content.json`**, and the
admin panel edits it: name & quick facts, **email and social handles (Contact tab)**, hero, about (photo,
caption, scrolling word band), the Work copy and filter/project-page labels,
**projects** (add, duplicate, delete, reorder, screenshots), capabilities, journey, contact,
section names / navigation, search & sharing tags (including the share image), and the
placeholder switch.

- **Live preview** — the right-hand pane shows the real site with your unsaved edits
  (desktop / tablet / mobile). Only you see it; visitors always get the published content.
- **Undo / redo** (Ctrl+Z / Ctrl+Shift+Z), **Ctrl+S** to save, and unsaved edits survive a
  closed tab. Saving is blocked while anything would break the site (the red "to fix" badge
  lists it). Renaming or deleting a project keeps Journey and Capabilities links in step.
- **Images** are resized to ≤ 2000 px, converted to WebP and stored in `public/uploads/`.

### Where "Save" goes
| Where you open it | What Save does |
| --- | --- |
| `npm run dev` → http://localhost:5173/admin/ | Writes `src/content/content.json` and `public/uploads/` on your computer. Commit & push (or redeploy) to go live. |
| The live site → https://soustin0502.github.io/soustin-portfolio/admin/ | Commits the same files to the `Soustin0502/soustin-portfolio` repo; GitHub Pages rebuilds in ~1–2 min. |

### Hosting — GitHub Pages
Every push to `main` (including each Publish from the admin) runs
`.github/workflows/deploy.yml`, which builds the site and publishes it to
https://soustin0502.github.io/soustin-portfolio/. The build sets `BASE_PATH=/<repo>/`, and all
site paths go through `src/lib/asset.ts`, so the site works under that sub-path. One-time setup:
repository **Settings → Pages → Build and deployment → Source: GitHub Actions**. (Pages on a
*private* repo needs GitHub Pro — free with the GitHub Student Developer Pack — otherwise make
the repo public.) If you later add a custom domain, update *Admin → Search & sharing → Live
site address*.

**Connecting the live admin to GitHub** (once per browser): create a
[fine-grained token](https://github.com/settings/personal-access-tokens/new) with access to
*only* `soustin-portfolio` and **Contents: Read and write**, then paste it in
*Admin → Publish & settings*. The token is kept only in that browser (for the tab session
unless you tick "Remember on this device") and is sent only to api.github.com. Without a
token, `/admin/` on the live site can preview edits and export a backup, but cannot change
anything — so the page being public is harmless (it is also `noindex`).

### Placeholders
Unknown facts are left empty and render as dashed **"To add —"** markers so nothing is
invented. Switch them off in *Admin → Publish & settings* before sharing the site widely.

## Where the code lives

| What | Where |
| --- | --- |
| All editable content | `src/content/content.json` (typed by `src/content/types.ts`) |
| Admin panel | `admin/index.html`, `src/admin/`; dev save endpoints + SEO tags in `vite.config.ts` |
| Content accessors used by the sections | `src/config/site.ts`, `src/data/projects.ts`, `src/data/content.ts` |
| Design tokens (colour, type, easing) | `src/styles/index.css` (`@theme`) |
| Motion conventions (easing, durations, GSAP setup) | `src/lib/motion.ts` |
| Smooth scroll + scroll lock | `src/lib/scroll.ts` |
| Device quality tiers (particles, DPR) | `src/lib/quality.ts` |
| Hero (DOM composition, motion, WebGL halo) | `src/sections/hero/` |
| Project universe (3D scene, orbit, filters, panel) | `src/sections/work/` |
| About / Capabilities / Journey / Contact | `src/sections/*.tsx` |
| Asset scripts | `scripts/` |

The hero portrait and the wheel artwork are hand-processed (see *Assets*), so they are not
swapped from the admin.

---

## Content still needed

| Item | Where to add it (Admin →) |
| --- | --- |
| Your role & contribution on every project | Projects → Story |
| Live links for CivicLens and VIVEQ (if deployed) | Projects → Links |
| Real screenshots for every project | Projects → Screenshots |
| Diwaari Bistro: description, problem/approach, features, tools, year | Projects |
| Gallereee / Shadow Accord: description, problem/approach, features, tools, year | Projects |
| WarP — The Computer Club: role, dates, what you did | Journey |
| Dates for the design-projects, SAU and experimentation chapters | Journey |
| Other competitions or hackathons you want listed | Journey |
| Production domain for absolute Open Graph URLs | `index.html` |

**Please verify:** the two GitHub repository links come from your local git remotes
(`Soustin0502/CivicLens-SIH-2026-SAU`, `Soustin0502/viveq-prototype-v2`). Make sure they're
public and contain what you want visitors to see; the local CivicLens checkout had no commits yet.

### Where the verified content came from
- **CivicLens:** the SIH 2026 pitch deck (problem, closed-loop pipeline, audiences, six-person
  team, Software track) and the repository (React + TypeScript, role-based layouts).
- **VIVEQ:** the prototype repository's README (overview, problem, risk-escalation solution,
  feature list, Eureka! 2026 AI & Deeptech track, proof-of-concept status, team of seven) and its
  `package.json` (tech).
- **About copy** is a first draft in your voice, written from the brief. Edit it freely.

---

## Assets

| File | Made from | How |
| --- | --- | --- |
| `public/assets/portrait-cutout(-sm).webp` | `source-assets/portrait-original.png` | `scripts/process-portrait.py`: BiRefNet-portrait matte, edge decontamination, warm grade |
| `public/assets/portrait-rim.webp` | the same matte | Rim-light map from the halo direction, screen-blended in CSS |
| `public/assets/portrait-about.webp` | the original photo | Graded only |
| `public/assets/aura-figure.webp` | `source-assets/references/aura-figure-source.webp` (the projects-wheel image you supplied) | `scripts/process-aura.py`: the figure, cut out (front layer) |
| `public/assets/aura-plate.webp` | the same image | The artwork with the figure removed (back layer), so figure and energy field parallax at different depths |
| `src/sections/work/auraGeometry.json` | the same image | The artwork's ring ellipse and the figure's crop box, measured automatically; the interactive ring and orbit are aligned to it |
| `public/assets/og-image.jpg` | the cutout | Generated social card |

To regenerate (Python 3.12 with `rembg[cpu] pillow numpy scipy opencv-python-headless`):

```bash
python scripts/segment.py birefnet-portrait source-assets/portrait-original.png source-assets/portrait-mask-birefnet.png
python scripts/segment.py birefnet-portrait source-assets/references/aura-figure-source.webp source-assets/aura-mask-birefnet.png
python scripts/process-portrait.py
python scripts/process-aura.py
```

To swap the wheel artwork, replace `aura-figure-source.webp` and re-run the last two
commands. The ring geometry is re-measured, and the scene and orbit follow it.

The generated hero reference (`source-assets/references/hero-reference.webp`) is used for art
direction only. The hero is rebuilt from independent layers and never uses it as a background.

---

## Layout by screen size
- **Desktop (≥ 1024px):** projects float on an orbit around the artwork. Hover to inspect, click
  to enter.
- **Tablet and phone (< 1024px):** the orbit becomes a rotary wheel under the figure. Swipe it,
  use the arrow buttons or the keyboard arrows to turn it, and tap the top card to enter. The
  halo's highlight orbits the ring as the wheel turns.
- **Hero:** your portrait is held inside the halo. The photo drifts further than its circular
  window, and the lower arc of the ring passes in front of the body for depth.

## Engineering notes
- **Performance:** both WebGL scenes are code-split and lazy-loaded. Each renders only while
  its section is visible, and the universe pauses entirely while a project panel covers it.
  Particle counts and DPR scale with the device tier. Geometries and textures are disposed on
  unmount.
- **Accessibility:** semantic landmarks, a skip link, visible focus rings, real `<button>`s for
  orbit nodes and filters (`aria-pressed`), focus-trapped dialogs that return focus to their
  opener, live regions for filter counts, and alt text for the portraits.
- **Reduced motion:** Lenis, parallax, entrance choreography and the pinned horizontal journey
  are disabled (the journey becomes a vertical list). Scenes still render, without the intro
  sequences.
- **State:** filter selections persist for the session (`sessionStorage`).
