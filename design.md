# NeuroTrack Design System & Brand Guidelines

This document serves as the single source of truth for the NeuroTrack brand identity, color system, and UI principles.

## 1. The NeuroTrack Brand

NeuroTrack is designed to be a premium, calming, and neurodivergent-friendly application. The brand aesthetic balances sophisticated, deep tones for impact (splash screens, icons) with soft, highly readable light tones for the core user interface (dashboard, assessments).

### Core Brand Identity (Dark Theme / Splash)

The dark brand identity is anchored around a cohesive dark-green gradient family. This is exclusively used for high-impact branded moments like the App Icon and Splash Screen, and as a primary dark token where needed.

**Brand Gradient Family:**
- **Top Green:** `#1A4C42`
- **Upper Green:** `#134139`
- **Primary Dark (Middle):** `#0A322C` *(This is the central reusable dark-brand token)*
- **Lower Green:** `#072A25`
- **Deepest Green:** `#042320`

**Logo & Accents:**
- **Mint:** Unchanged (translucent organic bloom)
- **Gold:** Unchanged (warm circular element)
- *Note: The master logo should always remain on a transparent background and never have text baked into the image itself.*

**Tagline:**
*"Understand today, brighter tomorrow"*

---

## 2. In-App User Interface (Light Theme)

The normal application screens (Home, Dashboard, Assessments) retain a light mint/white UI. This ensures maximum readability and accessibility, particularly for users with dyslexia, ADHD, and ASD.

### Color Palette (`constants/colors.ts`)

**Primary Colors (Calming)**
- `primary`: `#2A7A6F` (Deep calming teal)
- `primaryLight`: `#4A9E92`
- `primaryDark`: `#1A5C53`

**Secondary Colors (Trust)**
- `secondary`: `#5B8DB8` (Dusty sky blue)

**Accent Colors (Focus)**
- `accent`: `#D4956A` (Warm dusty amber - ADHD focus, not overstimulating)

**Backgrounds (Anti-glare)**
- `background`: `#F5F0E8` (Warm cream - prevents glare, BDA recommended)
- `backgroundAlt`: `#EDE8DC`
- `backgroundCard`: `#FEFCF8`

**Typography Colors (Contrast)**
- `text`: `#2D3128` (Warm dark grey, avoiding pure black to reduce visual stress)
- `textSecondary`: `#5A5649`

### Typography

**Font Family:** Nunito (`@expo-google-fonts/nunito`)
- `Nunito_400Regular` for body text.
- `Nunito_600SemiBold` for subheadings and taglines.
- `Nunito_700Bold` and `Nunito_800ExtraBold` for primary headers.

*Note: Android's native text padding is globally disabled (`includeFontPadding: false`) to ensure precise vertical alignment.*

---

## 3. Implementation Rules

1. **Native Splash Screen:** Must use the solid primary dark color (`#0A322C`) to provide a seamless transition into the animated React Native splash screen.
2. **Animated Splash Screen:** Must render the full 5-stop gradient (`#1A4C42` → `#042320`) behind the master logo, horizontal teal divider, and tagline.
3. **App Icons:** Must be generated programmatically to maintain the exact gradient background behind the un-altered master logo bloom. Android adaptive icons must map the background strictly to `#0A322C`.
4. **No White Flashes:** Handoff from native OS splash to React Native splash must be completely seamless.
5. **No Clutter:** The NeuroTrack app icon must never contain text. The OS will display "NeuroTrack" below the icon.
