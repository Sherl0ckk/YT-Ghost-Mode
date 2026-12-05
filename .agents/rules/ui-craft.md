# GhostWatch UI Craft & Anti-Slop Engineering Rules

This project enforces the **"Ban the AI Look"** 3-tier component philosophy and **Emil Kowalski's** design-engineering discipline across `packages/ui`, `apps/web`, and `apps/extension`.

## 1. The 3 Personality Levers ("Editorial Stealth")
Never ship default `shadcn/ui` (`zinc-950` + `Inter` + `0.5rem` radius + generic purple-blue AI gradients).
- **Typography:**
  - Editorial display / accent headings: `Instrument Serif` (Regular & *Italic*).
  - Core UI & controls: `Geist` / `Plus Jakarta Sans` (`-0.02em` heading tracking; uppercase `11px` micro-labels at `+0.08em`).
  - Counters, telemetry, timers: `Geist Mono` with `font-variant-numeric: tabular-nums`.
- **Palette:**
  - Dark canvas: `#0B0B0C`, elevated matte surface: `#121214`, interactive surface: `#19191C`.
  - Bone foreground: `#F4F3EF`, muted stone: `#8A8984`.
  - Single functional signal accent: Phosphor Vermilion `#FF5A36` (active Ghost Shield / scrubbing); Surgical Emerald `#2ECC71` (verified zero-leak).
  - Hairline depth: `box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 0 0 1px rgba(255,255,255,0.07)`.
- **Geometry:**
  - `6px` radius on controls/inputs, `10px` on cards/dialogs/sheets, `9999px` strictly on floating pills & status chips.

## 2. `pick-ui-library` — Never Hand-Roll Specialists
Always check `package.json` and use vetted specialists instead of building custom physics from scratch:
- **Primitives / A11y:** `@radix-ui/*` / `@base-ui-components/react` via local `packages/ui` components.
- **Toasts:** `sonner` (never custom fixed-position alert divs).
- **Drawers / Bottom Sheets:** `vaul` (gesture-physics drag-to-dismiss).
- **Command Menus:** `cmdk` (`⌘K` / `Alt+G`).
- **Animated Numbers / Counters / Timers:** `@number-flow/react`.
- **Motion / Springs:** `motion/react` (Framer Motion).

## 3. The One-Standout Rule
- Maximum **ONE** expressive animated centerpiece per page or surface (e.g., Magic UI Telemetry Beam on Landing; RareUI tactile Master Switch in Popup; Beautiful UI 3×3 dot-matrix pulse in the in-page HUD).
- Everything surrounding the standout moment must remain calm, legible, and matte.

## 4. Motion & Performance Discipline
- Animate **only** GPU-composited properties (`transform`, `opacity`).
- **Never** use `transition: all` or `ease-in` on entering UI elements.
- Use `cubic-bezier(0.16, 1, 0.3, 1)` (`160ms–220ms`) or snappy springs (`stiffness: 420, damping: 32`) on enter; exits ~25% faster (`120ms`).
- Always honor `@media (prefers-reduced-motion: reduce)`.
- All injected browser-extension UI must mount inside a closed Shadow DOM (`attachShadow({ mode: 'closed' })`).
