# Twiggy Genie — Art Direction & Design Specification

## 1. Three Candidate Concepts

Before committing to a single direction, three distinct food-native Indian urban concepts were evaluated against the product's promise (order by talking in English, Hinglish, or हिंदी across six Indian cities; strict diet, allergy, and rupee guardrails; cash on delivery; nothing ordered until you say yes) and against every forbidden visual trope.

### Candidate 1: *Mithai Tin / Meenakari Enamel*
- **Idea:** Mid-century Indian festive sweet-box lithography and Jaipur enamel bands — glossy compartmentalised colour trays housing dishes and dietary emblems.
- **Why rejected:** Risks drifting into nostalgia and decorative packaging tropes, and traditional meenakari hues lean toward deep crimson, bottle-green, and cobalt blue, crowding forbidden territory instead of feeling sharply contemporary and urban.

### Candidate 2: *Thali Atlas / City Food Monograph*
- **Idea:** Cartographic food topography of Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, and Pune — contour bands, meridian coordinates, and editorial food essays mapping kitchens to neighbourhoods.
- **Why rejected:** Emphasises geography over appetite and speech; cartographic palettes pull toward cool slate/indigo and feel more like a travel utility than an immediate, mouth-watering culinary companion.

### Candidate 3 (CHOSEN): *Dabba Signal — Indian Culinary Modernism & Kinetic Tiffin Chromatics*
- **Idea:** Inspired by two unmistakably Indian icons of culinary precision and visual boldness:
  1. **The Dabbawala signal system** — colour-coded geometric routing marks and stacked cylindrical tiffin tiers that carry exact meals across dense Indian metros without ever mixing Vegetarian, Jain, Eggetarian, or Non-veg.
  2. **NID Ahmedabad & Bombay mid-century modernist graphic posters** — fearless, saturated full-bleed pigment fields, monumental expressive display typography, sharp architectural dividers, and zero decorative clutter.
- **Why chosen:** It is genuinely food-native, rooted in Indian cities, impossible to mistake for a SaaS template or dark-mode dashboard, and directly expresses what Twiggy Genie *does*: every spoken craving passes through clear, colour-coded architectural guardrails before a single tiffin lid opens or a single rupee is spent.

---

## 2. Colour System — Committed Saturated Fields (WCAG AA/AAA Verified)

No dark-theme-with-accents, no cream-and-white card template, no bottle-green, no crimson/maroon, no ballpoint blue, no purple/blue gradients, no paper grain. Large, committed, flat architectural fields carry the narrative:

| Token | Hex | Pigment & Role | Contrast Proof |
| --- | --- | --- | --- |
| `--color-haldi` | `#F2A71B` | Saturated sun-dried turmeric & ripe Alphonso mango — Hero field, signed-in masthead bar, user speech slabs, cart total band, approval action | Ink `#16110E` on Haldi: **9.21:1 (AAA)** |
| `--color-mirch` | `#C13114` | Blazing Kashmiri chilli-oil vermilion — Full-bleed Guardrails act, active allergen shields, live tracking beacons | Alabaster `#F6F5F2` on Mirch: **5.21:1 (AA)** |
| `--color-mirch-deep` | `#9B240C` | Roasted chilli paste — High-contrast alerts, errors, and cancel controls on light plaster surfaces | On Alabaster: **7.37:1 (AAA)**; on Stone: **6.41:1 (AA)** |
| `--color-alabaster` | `#F6F5F2` | Crisp architectural limewash (chuna plaster, neutral white — not cream paper) — Multilingual talk act, sign-up studio, main chat canvas | Ink `#16110E` on Alabaster: **17.56:1 (AAA)** |
| `--color-stone` | `#EAE6DE` | Honed courtyard granite — Cart & orders architectural rail, Genie reply panels, recessed inputs | Ink `#16110E` on Stone: **15.16:1 (AAA)** |
| `--color-ink` | `#16110E` | Roasted black peppercorn (kali mirch) — Monumental typography, 2px structural dividers, Act IV "Nothing is ordered until you say yes" ceremonial field, signed-in Confirm Gate | Haldi on Ink: **9.21:1 (AAA)**; Alabaster on Ink: **17.56:1 (AAA)** |
| `--color-ink-muted` | `#4C433C` | Ground coriander husk — Secondary metadata and labels on light surfaces | On Alabaster: **9.16:1 (AAA)**; on Stone: **7.91:1 (AAA)** |
| `--color-ink-soft` | `#D4CAC0` | Warm limestone mist — Secondary metadata on Kali Mirch Ink surfaces | On Ink: **11.5:1 (AAA)** |

Small FSSAI-inspired diet icons keep universal recognition (16px geometric veg dot, Jain diamond, eggetarian oval, non-veg triangle) without introducing green or maroon surfaces anywhere in the UI.

---

## 3. Typography (Latin + Devanagari)

Loaded via `next/font/google` with zero monospace, zero condensed uppercase display, zero handwriting, and zero serif-with-italic-accent clichés:

- **Display — `Bricolage Grotesque` (weights 500–800):** Sculptural, warm, contemporary neo-grotesque with high-energy ink-traps and expressive counterforms. Used at dramatic poster scale (`clamp(3.1rem, 8.2vw, 7.2rem)`) with tight `-0.04em` tracking and bold tabular rupee numerals (`₹`).
- **Body & Interface — `Host Grotesk` (weights 400–700):** Crisp architectural sans-serif built for dense readability in conversations, forms, and tool traces, using `tabular-nums` for rupee prices and timings.
- **Devanagari Companion — `Anek Devanagari` (Ek Type, weights 400–800, `devanagari` + `latin`):** Designed in Mumbai specifically for contemporary Indian typography; pairs seamlessly with both `Bricolage Grotesque` and `Host Grotesk` so mixed English, Hinglish, and हिंदी lines (`स्वाद आपका, नियम आपके`, `बिना मूंगफली`) share baseline rhythm and stroke weight.

---

## 4. Original Code-Drawn Artwork (`artwork.tsx`)

All imagery is hand-authored multi-layered SVG with gradients, lighting, volume, and motion — zero external images, zero stock photos, zero emoji:

1. **Overhead Brass Kadai Feast (`HeroKadaiFeast`):** Hammered brass kadai with twin handles, spiced tomato-onion gravy, charred isometric paneer cubes, pepper and onion arcs, fresh coriander sprigs, julienne ginger, rising volumetric steam ribbons, and pointer-reactive orbital whole spices (Kashmiri chillies, star anise, cardamom pods, peppercorns, garlic).
2. **Six-City Architectural Monograms (`CityMonogram`):** Minimal architectural silhouettes for Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, and Pune.
3. **Acoustic Voice Sculpture (`VoiceWaveSculpture`):** Kinetic geometric sound ribbons illustrating English, Hinglish, and हिंदी spoken input.
4. **Seven Allergen Cutout Illustrations (`AllergenPlate`):** Sculpted botanical/ingredient illustrations (peanut pod, dairy pitcher, wheat ear, egg, cashew/almond, prawn, soy pod) used in the Guardrails act.
5. **Four-Tier Latched Tiffin Carrier (`DabbaStackGraphic`):** Volumetric metallic & Haldi-enamel stacked dabba whose lid stays latched until explicitly approved.
6. **Delivery Scooter Journey Beacon & Empty Brass Katori (`DeliveryBeacon`, `EmptyTiffinArt`):** Authored visual anchors for live order tracking and empty conversation/cart moments.

---

## 5. Architecture & Choreographed Motion

- **Landing Story (`AuthForm`):** Smooth Lenis scrolling (automatically bypassed under `prefers-reduced-motion: reduce`) paired with GSAP + ScrollTrigger reveals and pointer-driven spice parallax across five chromatic acts:
  1. **Haldi Hero** — Monumental display type, Kadai Paneer still-life, immediate top-bar anchor links to jump directly to Sign Up or Sign In, and six-city architectural strip.
  2. **Alabaster Act I ("Talk")** — Multilingual speech & a clearly labelled **An example** dialogue (`Kadai Paneer`, `Dosa Co 25`, `₹272`, `no peanut listed`).
  3. **Kashmiri Mirch Act II ("Guardrails")** — Interactive 4-diet switcher, 7 illustrated allergen shields, and optional rupee ceiling.
  4. **Kali Mirch Ink Act III ("The Sacred Pause")** — The latched 4-tier tiffin and *"Nothing is ordered until you say yes"* + Cash on delivery promise.
  5. **Studio Sign-Up / Sign-In (`#join`)** — Rendered in the DOM from first load so all fields are immediately accessible and test-ready.
- **Signed-In Studio (`App`, `Chat`, `CartPanel`, `OrdersPanel`, `ProfileDialog`):** Edge-to-edge architectural grid framed by a saturated Haldi masthead, Alabaster conversation canvas, and Stone tiffin-stack rail. Every key transition uses `motion/react` springs: message entry, animated cart steppers, the dark Kali Mirch + Haldi **Confirm Gate**, and the animated 5-station live delivery scooter track.
- **Accessibility:** Full WCAG AA/AAA contrast, visible 3px high-contrast keyboard focus rings, ≥44px touch targets everywhere, zero horizontal overflow at 360px, strict preservation of all required accessible names and ARIA roles, and complete `prefers-reduced-motion` support.
