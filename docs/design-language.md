# Design language

The site is a poster-like dark design with a terminal voice and CompSoc's playful Y2K-tech brand (CTF poster: wide slanted type, sky blue, four-point sparkles, the orbit globe). Every page should feel composed, quiet and
confident: big type, hairlines, lots of space, very few colours.

## Palette (`src/styles.css`, `.dark`)

- `background` gray-950, `foreground` gray-100, `foreground-light` white (headlines, primary text).
- `muted-foreground` for secondary text. `border` hairlines (1px, never 2px). `border-secondary` for a hairline that needs to show more.
- Colours are the project's existing tokens (Tailwind gray/sky, `src/styles.css`). Do not add new colours.
- `accent` (CompSoc blue) is the only colour. Use it sparingly: the serif accent word, the prompt `~ ❯`, index numbers, a dot for the current item.
- No cards with fills and thick borders. Separate things with hairline rules (`border-t`, `border-l`) and space.

## Type

- **Geist** (`font-sans`, default) for everything readable.
- **Unbounded** (`display-accent` utility: wide, bold, slanted −12° like the CompSoc CTF wordmark, set at 0.74em) for one or two accent words inside a display headline, in `text-accent`. Never for body copy. The footer wordmark uses it too.
- **JetBrains Mono** via the `label` utility (11px mono caps, tracked) for metadata: section heads, counts, dates, captions, prompts. This is the terminal voice.
- Utilities: `display` (poster type, tight tracking, leading 0.88), `heading-1/2/3`, `label`, `serif-accent`, `shell` (page container + gutter).
- Big sizes are fluid: `text-[clamp(3rem,8vw,8rem)]`.

## Layout

- `shell` for the container. A 12-column grid (`md:grid-cols-12`) with a left label column (`md:col-span-3`) and content to the right is the default composition.
- Section running head: `SectionHead` in `src/components/sections/Home/AboutSection.tsx` — `(02) About ........ ~ ❯ cat who-we-are.md` over a hairline.
- Inner pages open with `PageTitle` (`src/components/ui/page-title.tsx`) inside `PageLayout` (`src/layouts/PageLayout.tsx`). `PageTitle` takes `title`, optional serif `accent` line, `subtitle`, `index`, `command`, `aside`.
- Lists are rows separated by hairlines (like a table of contents or an index), with mono metadata on one side, not grids of boxed cards.

## Motion (CSS first)

- Masked line reveal: wrap a line in `<span class="line-mask rise"><span style="--i:n">…</span></span>`. Inside `.page-enter` (PageTitle) it plays on mount; inside a `.reveal` element armed by `useWindowEnter(ref)` it plays when scrolled into view.
- `.fade-up` (with `--i` stagger) fades and lifts, in the same two contexts.
- `.shutter` (on an image frame) wipes open; `.parallax` (on an image wrapper) drifts with scroll.
- `RollText` (`src/components/ui/roll-text.tsx`) — the hover roll for links and buttons; put `group/roll` on the link.
- Curves: `ease-(--ease-out-expo)` for travel, durations 500–1300ms. Hover colour changes 300–500ms.
- Everything respects `prefers-reduced-motion`.

## Components

- Primary action: pill `rounded-full bg-foreground-light text-background` with a round arrow badge (`ArrowUpRight` from lucide); hover → `bg-accent`. See `JoinButton` in `HeroSection.tsx`.
- Secondary: round outline `border border-border rounded-full`, hover fills `bg-foreground-light text-background`.
- Text links in copy: `text-link` class (hairline underline that withdraws on hover).

## Reference-driven details

Patterns borrowed from award-winning tech sites (Next.js Conf, Vercel Ship, Lusion, Daylight; Warp and Linear as unverified design references):

- **Live readout** (Warp's glyph panels, fastfetch): `StatusPanel` in the hero, real build data, including events per year as a block-glyph sparkline (`__EVENT_STATS__.perYear`, from `vite.config.ts`).
- **Event-first home** (Vercel Ship / Next.js Conf): `UpNextSection` counts down to the next event, or lists the latest three (`__EVENT_STATS__.latest`) when the calendar is empty.
- **Reactive cursor** (Lusion, Daylight): `CursorRing`, mouse/trackpad only, never replaces the system cursor, off under reduced motion.
- **Sparkles** (`Sparkle`, `src/components/ui/sparkle.tsx`): the poster's four-point star, optionally twinkling. Used in the hero orbit and the marquee. Keep them sparse.
