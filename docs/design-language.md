# Design language

The site is a **riced Hyprland desktop** (NixOS flavour) running on CompSoc's
machine, with the campus as the wallpaper. Every block of content is a tiled
window; the nav is the bar; each page is a workspace. Restraint is what makes a
rice look good: one gap, one border width, one radius, one accent, short eased
motion. Follow these values exactly; anything not listed here is a review item.

Research behind this: `/docs` notes from the rice survey (end-4/dots-hyprland,
Omarchy, caelestia, Hyprland wiki) and Anthropic's frontend-design guidance.

## Tokens

| Token | Value | Rice equivalent |
|---|---|---|
| `--gap-out` | 10px (8px on phones) | `gaps_out` |
| `--gap-in` | 6px | `gaps_in` |
| window border | 2px, `--border` | `border_size = 2`, inactive border |
| focused border | 45° gradient `--accent` → `--border-accent` | `col.active_border` |
| radius | `--radius` (0.625rem) | `rounding = 10` |
| window fill | `--background` at 88%, `backdrop-blur 12px` | opacity + blur |
| shadow | `0 2px 20px rgb(0 0 0 / .25)` | `shadow range 20` |
| inactive dim | content at 88% opacity | `dim_inactive`, small strength |
| motion | `--ease-quint` `cubic-bezier(0.23,1,0.32,1)`, 200–450ms | `easeOutQuint` |
| window open | scale .9 → 1 + fade, 300ms | `popin 90%` |
| workspace switch | horizontal slide, 450ms | `workspaces, slide` |

Colours are the project's existing tokens in `src/styles.css` (Tailwind gray/sky).
**Never add colours.** Accent (sky) marks focus and the prompt; nothing else is
coloured.

## Type

- **JetBrains Mono** — the desktop's one mono face: terminals, the bar, metadata, keys/values.
- **Geist** — the UI sans: headings and running prose inside windows (like a GUI app or `glow`-rendered markdown).
- Poppins only in the brand lockup (as on the banners).
- No display-scale poster type, no accent words inside headings, no tracked all-caps eyebrows above every section.

## Components

- `Window` (`src/components/ui/window.tsx`): the tile. Props: `title` (shown in the bar when focused, like a window title), `as`, `className`. Focus follows the mouse (pointer devices) or the screen centre (touch), handled globally by `WindowFocus`.
- Terminal content: a prompt line `~ ❯ command` (`Prompt`), then output.
- `PageTitle` renders a header window: prompt + `h1` + standfirst. `SectionHead` renders an in-window prompt line.
- Lists are terminal-ish rows inside windows; no cards inside windows.
- Primary action: solid accent button with `--radius-md`; secondary: bordered. No pills, no arrow badges on everything.

## Layout

- Pages are workspaces: `PageLayout` lays windows out in a CSS grid with `--gap-in` between and `--gap-out` around, under the floating bar.
- Desktop uses dwindle-like splits (a big window and a stacked column); phones stack windows full width.

## Motion

- Windows pop in (`.window` + `useWindowEnter`) once when scrolled into view.
- Page navigation slides like a workspace switch (View Transitions; direction from the workspace number). The bar and wallpaper don't move.
- Everything is off under `prefers-reduced-motion`.

## Avoid (AI tells)

Poster-sized display type, accent-one-word headlines, numbered eyebrows that don't encode real order, pill buttons with arrow badges everywhere, marquees, giant footer wordmarks, custom cursors, decorative gradients/blobs, grain overlays.
