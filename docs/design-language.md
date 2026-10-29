# Design language

The site is a clean, readable dark site with a **few** Linux/tech nods. The
one place it goes all in is the home hero: a riced Hyprland desktop (tiled
windows on the campus wallpaper: fastfetch, a calendar, btop). Everything else
is ordinary sections — headings, prose, lists, a few cards — with the shell
flavour kept to small touches: a prompt line over a page or section heading,
mono metadata, the odd terminal block where it carries real content (the
account request fields, the 404). **Not everything is a tile.**

Navigation must be obvious: the bar shows pages by name; on phones a menu
button opens a panel of large rows. Every tap target is at least 44px.

In the hero, restraint is what makes a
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
- `PageTitle`: small prompt line + `h1` + standfirst (no window). `SectionHead`: optional prompt + `h2`.
- Lists are rows separated by `border-border` lines; mono for dates/metadata, Geist for titles.
- Primary action: solid accent button with `--radius-md`; secondary: bordered. No pills, no arrow badges on everything.

## Layout

- Inner pages: `PageLayout` (max-w-6xl column, px-4/md:px-8). Sections separated by space; cards (`border-2 border-border rounded-(--radius) bg-card`) only where grouping helps.
- Only the home hero uses `Window` tiles and the wallpaper.

## Motion

- Windows pop in (`.window` + `useWindowEnter`) once when scrolled into view.
- Page navigation slides like a workspace switch (View Transitions; direction from the workspace number). The bar and wallpaper don't move.
- Everything is off under `prefers-reduced-motion`.

## Avoid (AI tells)

Poster-sized display type, accent-one-word headlines, numbered eyebrows that don't encode real order, pill buttons with arrow badges everywhere, marquees, giant footer wordmarks, custom cursors, decorative gradients/blobs, grain overlays.
