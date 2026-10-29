# Design language: "Fig. 1977"

CompSoc is Ireland's oldest computer society (1977, when the university was
UCG). The site reads like a well-made technical document about a living
system: big, wide headlines; plain prose; small mono captions that carry real
data. It is dark by default and uses only the project's existing colour tokens.

There is **one** loud thing, the home hero: the campus photo rendered live as
terminal glyphs, with a lens that follows the pointer (or drifts on its own on
touch screens) and shows the real photo underneath. Everything else is quiet
and disciplined so that moment lands.

Linux/tech references are few and earned: the glyph hero, mono data captions,
`ssh you@compsoc.ie` where it is literally true (accounts), the workspace slide
between pages. No tiles, no window chrome, no fake terminals around ordinary
content.

## Colour (existing tokens only — never add colours)

| Role | Token | Use |
|---|---|---|
| ground | `--background` (gray 950) | page |
| panel | `--menu` (gray 900) | the bar, the rare raised surface |
| rule | `--border` (gray 800) | 1px hairlines between rows/sections |
| quiet | `--muted-foreground` (gray 400) | captions, secondary text |
| text | `--foreground` / `--foreground-light` | prose / headlines |
| signal | `--accent` (sky 500), `--border-accent` (sky 400) | live or actionable things only: links, the lens, "next event", the primary button, focus |

Accent is a signal, not decoration: if something is sky-blue it is either
clickable, live, or the one thing you should look at.

## Type

- **Archivo, 125% width** (`font-display`, utilities `heading-1/2/3`,
  `display`): headlines only, sentence case, tight tracking, bold. This is the
  posters' wide type, set upright.
- **Geist** (`font-sans`): prose and UI.
- **JetBrains Mono** (`font-mono`, utility `label`): dates, places, counts,
  figure captions, keyboard-ish strings. Lowercase or sentence case, never
  tracked all-caps.
- Poppins: the logo lockup only.

## Structure

- Rows separated by 1px `border-border` rules are the default grouping device.
  Use a bordered card only when something is genuinely a discrete object.
- Real images get a mono caption, datasheet style: `Fig. 1 — The Quadrangle,
  53.279° N 9.060° W`. Figures are numbered per page only when there are
  several on the page.
- Numbers shown must be real (from `__EVENT_STATS__`, committee data, etc.).
- Mobile first: every tap target ≥ 44px, no horizontal overflow, the bar is a
  simple strip with a Menu panel under md.

## Motion

- The hero glyph field (pauses off-screen; static under reduced motion).
- Page navigation slides like a workspace switch (View Transitions).
- Elsewhere: at most a short fade/rise as content enters. No marquees, no
  scramble-on-hover, no parallax.

## Avoid

Tiles/window chrome on content, accent words inside headings, tracked caps
eyebrows, decorative 01/02/03 numbering, pill buttons with arrow badges, giant
footer wordmarks, custom cursors, gradients/blobs, grain, invented history or
stats, emoji.
