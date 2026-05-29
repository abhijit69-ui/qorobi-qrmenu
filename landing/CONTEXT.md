Redesign the entire visual identity of the Qorobi landing page while preserving the existing structure, responsiveness, animations, component architecture, section order, and content hierarchy.

IMPORTANT:
Do NOT redesign the layout from scratch.
Do NOT remove sections.
Do NOT change spacing rhythm unless necessary.
Focus primarily on visual identity, color system, imagery, and emotional tone.

Current problem:
The landing page feels like a futuristic developer SaaS, AI startup, or infrastructure platform. It uses a black background, purple glows, neon accents, and dark cards that create a premium but highly technical feeling.

Desired direction:
Qorobi should feel like modern hospitality software built for restaurant owners.

Target emotional response:

- Warm
- Welcoming
- Calm
- Trustworthy
- Premium but approachable
- Modern but not futuristic
- Hospitality focused
- Restaurant friendly

Visual inspiration:

- Boutique café brands
- Premium restaurant websites
- Modern hospitality products
- Warm Scandinavian interiors
- Soft natural lighting

Color palette:
Backgrounds:
#FFFDF9
#FAF7F2
#F5EFE6

Cards:
#FFFFFF
#FCFAF7

Borders:
#E8DFD1

Primary Accent:
#D97706
#C68A2B

Secondary Accent:
#92400E

Text:
#1F2937
#374151

Avoid:

- Pure black backgrounds
- Purple neon glows
- Cyberpunk aesthetics
- Developer tool vibes
- Excessive gradients
- Glassmorphism

Hero Section:
Replace the generic phone skeleton with a custom hero image E:\saas\qrmenu-saas\landing\public\assets\qorobi-hero.png

Add the image as a supporting visual element, if possible put some creative animations

The hero should feel like a real restaurant environment, not a software demo.

How It Works Section:
Replace the current 3-step icon timeline completely.

Create an interactive product showcase section:

Left side:

- Feature list
- Feature title
- Short description

Right side:

- Large product screenshot use a placeholder image for now E:\saas\qrmenu-saas\landing\public\assets\placeholder.png

Features:

- Multilingual Menus
- QR Generation
- Real-time Updates
- Analytics Dashboard
- Multi-Branch Management

Behavior:

- Clicking a feature updates the screenshot
- Smooth fade animation
- Optional auto-rotate every 5 seconds

Screenshots should load from the public folder. E:\saas\qrmenu-saas\landing\public\assets\placeholder.png

Demo Section:
Replace the generic QR placeholder with the realistic café QR stand image E:\saas\qrmenu-saas\landing\public\assets\qr-card-yangnan.webp

Make the section feel like a real restaurant table experience. put some kind of interative animations

Overall Goal:
When someone visits the page they should think:

"This feels like a modern restaurant tool that would be easy to use."

NOT:

"This looks like an AI startup or developer platform."

---

# Landing Page — Complete Project Progress

## Tech Stack

- **Framework:** Next.js 15.5.15 (App Router)
- **Language:** TypeScript 5.x
- **Styling:** Tailwind CSS v4 (PostCSS plugin)
- **Animation:** framer-motion v12.40, Lenis v1.3.23 (smooth scroll)
- **Icons:** lucide-react v1.17
- **UI primitives:** shadcn/ui (button component), base-ui/react

## Architecture

### Page Structure (`src/app/`)

- `/` — Main landing page (10 sections + navbar + footer)
- `/pricing` — Standalone pricing page (reuses PricingSection + Navbar + Footer)
- `/contact`, `/privacy`, `/refund`, `/terms` — Static info pages

### Layout (`src/app/layout.tsx`)

- Root layout with Geist font via next/font
- Wraps all pages in `SmoothScrollProvider` (Lenis)
- Global `<ScrollProgress />` bar at top
- Metadata configured for SEO, OG/Twitter cards

### Section Order on Homepage

1. **Navbar** — Fixed header, 80px offset for Lenis scroll, hide/show on scroll direction
2. **Hero** — Main headline, CTA, animated phone mockup (qorobi-hero.png)
3. **SocialProof** — Trusted-by bar with country flags
4. **Problem** — Before/After comparison cards (red vs green)
5. **HowItWorks** — Interactive feature showcase (clickable list + animated screenshot)
6. **Features** — Card grid (4-col masonry-like layout)
7. **Pricing** — 3-tier (Starter/Growth/Pro), monthly/annual toggle, comparison table
8. **Demo** — 3D tilt QR card (qr-card-yangnan.webp)
9. **Testimonials** — 3 customer quote cards, warm beige background
10. **FAQ** — Accordion (2-column layout), JSON-LD structured data for SEO
11. **CTA** — Dark section with final signup push
12. **Footer** — 4-column with product/legal/company links

## Components

### Layout (`src/components/layout/`)

- **navbar.tsx** — Client component. Fixed header with scroll-aware background (transparent → white/backdrop). Desktop nav + mobile sheet. Uses `useSmoothScroll()` for scroll position and section navigation.
- **footer.tsx** — Server component. 4-column grid with brand, product links, legal links, company info.
- **scroll-progress.tsx** — Client component. 2px gradient bar at top. Driven by Lenis progress via context.
- **smooth-scroll-provider.tsx** — Client component. React context provider that initializes Lenis and exposes `scrollTo()`, `progress`, and `scrollY`.

### Sections (`src/components/sections/`)

All sections are client components (framer-motion), wrapped with `whileInView` animations using shared variants from `@/lib/animation`.

## Color System

| Token            | Hex                               | Usage                        |
| ---------------- | --------------------------------- | ---------------------------- |
| Background light | `#FFFDF9`                         | Page bg                      |
| Background warm  | `#FAF7F2`                         | Section bg (problem, footer) |
| Background beige | `#F5EFE6`                         | Testimonials bg              |
| Cards            | `#FFFFFF` / `#FCFAF7`             | Feature cards, plan cards    |
| Borders          | `#E8DFD1`                         | All borders, separators      |
| Primary          | `#D97706` (amber-600)             | Buttons, accents             |
| Primary hover    | `#C68A2B`                         | Button hover                 |
| Text primary     | `#1F2937`                         | Headings                     |
| Text secondary   | `#4B5563` / `#6B7280` / `#9CA3AF` | Body, muted, meta            |

## Animation System (`src/lib/animation.ts`)

Shared framer-motion variants:

- `fadeInUp` — Opacity 0→1, y 30→0, 0.5s easeOut
- `fadeInUpSlow` — Same but 0.7s
- `fadeInLeft` / `fadeInRight` — Horizontal slide-in for split layouts
- `staggerContainer` — Staggers children at 0.08s intervals
- `staggerContainerSlow` — 0.12s intervals
- `scaleIn` — Opacity + scale 0.9→1

Used with `whileInView="visible"` and `viewport={{ once: true }}` for scroll-triggered animations.

## Smooth Scroll (Lenis)

- Integrated via `SmoothScrollProvider` context
- `duration: 1.2`, custom easing, smooth wheel + touch
- Exposes `scrollTo(target, offset)` with default offset of -80px (navbar height)
- Navbar uses `scrollY` from Lenis instead of `window.scrollY` (critical: Lenis uses virtual scroll, not native)
- ScrollProgress reads progress from Lenis
- Section nav links (`#features`, `#how-it-works`, `#faq`) use `scrollTo()` for smooth navigation

## Routing & Navigation

- `NAV_LINKS` in `constants.ts`: Features (`/#features`), How it works (`/#how-it-works`), Pricing (`/pricing`), FAQ (`/#faq`)
- Section links use `<button>` with `scrollTo()` (via Lenis)
- Page links (Pricing) remain as `<a>` tags
- Footer product links also reference section hashes

## Logo & Branding

- Desktop navbar: `/snail.svg` (36x36) → used in the logged-in state
- Mobile sheet: `/rabbit.svg` (20x20) with amber gradient background circle
- Footer: Still uses the letter "Q" in a gradient box (not yet migrated to SVG)
- Site name: **Qorobi** (set in `constants.ts`)

## Constants (`src/lib/constants.ts`)

- `SITE` — Name, tagline, URLs, social
- `NAV_LINKS` — Navigation items
- `PLANS` — 3 pricing tiers with feature lists, prices, Paddle price IDs
- `FAQ` — 10 Q&A items used by FAQ section + JSON-LD

## External Integrations

- **Paddle** — Billing (price IDs in constants, mentions in footer/CTA)
- **Cloudinary** — Remote images (configured in next.config.ts)

## Packages

- `lenis` ^1.3.23 — Smooth scrolling
- `framer-motion` ^12.40.0 — All animations
- `lucide-react` ^1.17.0 — Icons
- `next` 15.5.15, `react` 19.1.0
- `tailwindcss` v4, `@tailwindcss/postcss` — CSS framework
- `@base-ui/react` — Used for some UI primitives

## Notes

- No tailwind.config.ts — Tailwind v4 uses CSS-based config (globals.css)
- TypeScript error exists for `qrcode` module (pre-existing, unrelated to landing)
- Lenis wrapper mode uses CSS transforms, so `window.scrollY` stays at 0 — always use Lenis `scrollY` from context

# TODO

## Improve the responsive layout of the How it works section. E:\saas\qrmenu-saas\landing\src\components\sections\how-it-works.tsx

## Requirements:

Desktop (lg and above): keep the current layout exactly as it is. Feature list on the left, interactive preview on the right.
Tablet and Mobile (below lg): move the interactive preview/image section above the feature list.
The preview should be visible immediately after the section heading and description.
The feature list should appear below the preview.
Maintain the existing active-feature interaction and image switching behavior.
For mobile screens, reduce visual clutter by truncating feature descriptions to 2 lines using line-clamp instead of removing them entirely.
Preserve spacing, hierarchy, and visual balance.
Ensure the preview image scales properly and remains fully visible without horizontal overflow.
Keep animations and transitions intact.

Goal: users on mobile should immediately see the product showcase before scrolling through the feature list, while retaining enough feature context to understand the value proposition.

Make the active feature card noticeably more prominent on mobile using stronger contrast, border, or shadow because users cannot see the preview and feature list simultaneously on smaller screens.
