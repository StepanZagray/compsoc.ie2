# Design Tokens & Animation

This doc is for developers and agents: the rules every page follows, where shared colors and motion values live, and how to keep them in sync so animations don’t flicker.

## The desktop grammar

compsoc.ie is the society's own machine, up since 1977: a riced Hyprland session with the scrolling layout. Every page is a workspace on that desktop, its sections are windows in a horizontal strip, and the bar switches between them. Everything below follows from that; the engine that runs it is described in "The desktop" below.

**Containers**
- Windows are the only container (`Window` in `src/components/ui/window.tsx`, `.window` in `styles.css`): 2px border, 10px rounding (`--radius-lg`), frosted glass (a live `backdrop-filter: blur(var(--blur))` of whatever is behind the window, under the background at 80% by night and 75% by day: `--window-glass`, 5 points thinner than the bar's `--glass`; each window blurs its own piece of the wallpaper, never a copy of the whole photo), a soft black shadow. No cards inside windows: inside a window, structure comes from rules (`border-t-2`), `key  value` rows (`.kv`) and type.
- Two kinds: **terminal windows** open with a prompt line and print text; **viewer windows** show media edge to edge (photo, map, embed) with nothing but a file-name caption.
- Windows tile in the columns of a strip (Hyprland's scrolling layout): one gap (`--gap`) between columns and stacked windows, one gutter (`--gutter`) at the screen's edges. One wallpaper (`.wallpaper`, sharp) sits fixed behind every workspace and shows through the gaps: the Quadrangle by day at half strength in the light theme, the cherry tree at night at 0.7 in the dark one (see Themes).
- The bar is a layer, not a window. Controls (buttons, tabs, the year rail) are not windows either.
- The strip and every terminal window are composited scrollers (`will-change: scroll-position`, `desktop.css`), so scrolling never re-rasterises the workspace on the main thread. On screens under 1.5× Chrome then draws their text with greyscale antialiasing.

**Focus**
- Focus is a border colour: `--border-accent` on the one window that has it. In a workspace the engine decides it (the wheel, the keys, a swipe, a click, the bar's window list); a plain window outside the strip lights under the pointer and the keyboard (`data-focus="pointer"`).
- The accent means *focused* or *go*. A border lighter than `--border` but not the accent (`--border-secondary`) is hover on a control.

**Type and voice**
- One family: JetBrains Mono, everywhere. Hierarchy comes from weight, size and colour, never from a second typeface.
- **One type scale, on every page** (`src/styles.css`, `:root`), as a terminal has one cell size. Every window's text is one of four steps and nothing else; a page never sets a size of its own and never grows or shrinks text to fill a window. `--fs-body` / `--lh-body` (16px on 26px rows): everything that is read; terminal windows and prompt lines inherit it. `--fs-meta` / `--lh-meta` (14px / 22px): what is looked up (places, counts, hints), in `--muted-foreground`. `--fs-head` (18px): a window's `##` heading, bold, on one body row, touching its text. `--fs-title` (36px): a page's title (`~/events`) and a big numeral (the events clock). From 96rem by 56rem every step moves up together (18 / 16 / 20 / 44px). The hero keeps its own display scale; the bar and the launcher their own sizes.
- **Rows, never stretch.** Vertical space is counted in rows of `--lh-body`: the lines of a group touch, groups are one empty row apart, the returning prompt sits one row under the output. Nothing spreads content down a window; what is left over stays empty under the last line, as a terminal's unused scrollback. A sparse window is fixed by tiling (a narrower column so its neighbour shows, two windows stacked in a column, two real columns inside the window), never by larger type, wider gaps or added text.
- **One way in.** Under its prompt a window has one first thing to read, at the top left: its `##` heading, or the page title in a page's first window. A block is introduced by a prompt line or a `##` heading, never both, and a window runs two commands at most. Where a window has two panes their first lines share a row and the left is read first.
- **Three voices.** Names (`##` headings and the name of each thing: an event, a person, a step) are the brightest and bold. Text is the page's normal text colour. Lookup text is muted at `--fs-meta`. Accent is the terminal's syntax (the prompt's directory, `##`, the keys of a `key value` list) and what can be pressed; data that cannot be pressed is never accent. A link shows it is one without hovering (an underline or an arrow). A window has one primary action at most, the filled slab.
- Running prose is 45 to 72 characters wide.
- Lower-case keys in the accent, values in the foreground (`.kv`). Section headings in terminals keep their markdown hashes (`## Who we are`).
- A prompt says where you are: `~ ❯` on home, `~/events ❯` on a page (`Prompt`). A page's title is a markdown heading (`# Events`), printed by its first window's `cat README.md`. The prompt is quiet: path and command muted, only `❯` in the accent. Commands shown at a prompt must be true to what the window shows (`ls --past --year 2026 | grep -i "ctf"` reflects the real filter state); never decoration.
- Text links are the accent, underlined, with no arrows and no fill (`.link`; `.link-arrow` is the same link in semibold, for a link on a line of its own). On hover or keyboard focus the text takes the foreground colour and the underline doubles. A filled block is a button (`SlabLink`), never a link's hover.
- Copy is plain and specific: real numbers, real places, no slogans.

**Scale**
- Past 1920×1080 the whole desktop scales with the screen, like a compositor's scale factor: the root font size (`html` in `desktop.css`) is the reader's own size times `min(100vw / 1920px, 100vh / 1080px)`, between 1 and 2. A rem is 16px up to 1920×1080, 21.33px at 2560×1440 and 32px at 3840×2160, so 2560×1440 is 1920×1080 enlarged. Browsers without typed arithmetic get `clamp(100%, min(100vw / 120, 100vh / 67.5), 200%)` instead, which keeps the reader's size as a floor rather than multiplying it.
- So every size is in rem (or em, ch, `cqw` / `cqh`, %), including caps inside `clamp()`, blur and shadows. px is only for borders and hairlines (1–2px), outline offsets, `round(…, 1px)` steps, `@property` initial values (they cannot be rem) and pixel art. Media queries in rem ignore the root size, so they decide the same at every scale; container queries in rem follow it, so a scaled window keeps its layout.
- Browser zoom shrinks the viewport in CSS px, so past 1920×1080 the scale factor takes some of it back: at 2560×1440, zooming to 133% changes nothing, and 200% gives 1.5× the text.

**Motion: three verbs, and nothing else moves**
1. **Windows pop in** (a strip window spawning, `[data-enter="run"]`): a fade and a few pixels of growth (from 96%) on `EASE_POPIN`.
2. **Workspaces cut** (`.workspace[data-ws]`): the new workspace's windows are in place at once and only what is in them comes up from faint, quickly (never from nothing: no frame shows an empty window). Nothing moves on a page change.
3. **Focus moves**: the strip scrolls to the focused window (`STRIP_MS`, `EASE_STRIP`); the active window's border takes the accent and it comes up to full strength over 300ms, as the one that was active fades to 0.9. The mouse moving over a window makes it the active one without scrolling anything.

Nothing types itself and nothing prints in steps: a window arrives with its command and everything under it already there, and content that changes after a click (a committee year, an archive filter, more rows) is simply replaced. Only what a person types is typed (the 404's prompt, the launcher, the username field).

The one exception is the primary action's slab (`SlabLink`): a skewed block that sweeps across on hover. A theme change is a cut (`data-theme-cut` turns every transition off for that frame). Everything respects `prefers-reduced-motion`.

**Themes** (`src/lib/theme.ts`, the head script in `__root.tsx`, the token sets in `styles.css`)
- Two: `dark` (`.dark`, the set every page was designed on) over the night photograph (`UoG3.jpg`), and `light` (`:root`) over the Quadrangle by day (`UoG.jpg`). Each theme's glass blurs its own wallpaper, and only the active theme's wallpaper is downloaded.
- The stored choice wins (`localStorage` `compsoc-theme`); with none, the system's `prefers-color-scheme` decides. An inline head script sets the class, `color-scheme` and `theme-color` before first paint, so the other theme never flashes. Without JS the site is dark.
- The switch is one quiet word in the bar's right island (the theme it switches to) and the launcher's `theme` command; on a phone it is the Light / Dark control at the foot of the menu (the launcher), the theme that is on filled.
- **On a phone the launcher is the menu**, in plain words, each kind of thing in a form of its own (`styles/launcher.css`, the last block; `phone` in `launcher.tsx`): Pages are the large rows, the one you're on marked "you are here" and open like a directory, its sections under it as a tree (`data-sub`, the one on screen marked); Links leave the site, so they are small chips with `↗` on a tinted band at the list's foot. No paths as hints, and nothing drawn as chosen until a search has a best match. A search lists everything as rows again (Pages, Sections with their page, Links). The bar there reads Menu (Close while it is open), then the page's name over the section on screen and its place (`upcoming 1/2`) between previous and next (a step that goes somewhere is a filled button), then Join.
- **A phone's bar is Menu and where you are; Join is the menu's first link there** (the accent, across the links band), so the page's name and section have the bar's width.
- **A phone's keyboard** (`src/lib/keyboard.ts`): while a text field has focus under a finger, `<html>` has `data-typing` and `--kb` (what the keyboard covers; 0 on Android, where `interactive-widget=resizes-content` resizes the page). The bar steps aside, the workspace ends at the keyboard, the field is scrolled to the middle of what is left, and the launcher sits at the top of the screen with its foot away. Every text field is 16px or more, so iOS does not zoom.
- **Under a finger a pending window is drawn from the first paint** (its edge is on screen: `--peek`), not held for the script; the events archive is fetched as the page's code loads (`preloadEvents`).
- **The events page's first window answers, in order**: what can I go to (events to come, or with none the weekly hack night as a card), how do I hear about the next one (Discord, Instagram, the societies calendar, a button each), what was on last (only where the archive is not beside it), then `cal`.
- **On a phone a page of several windows shows it**: each column stops `--peek` short of the screen (`styles/desktop.css`), so the edge of the next window is always in sight on the right, and of the previous on the last one.
- **A photo has a job or it is not there** (NN/g, "Photos as Web Content": decorative photos are skipped, informative ones studied). about.md's two are figures with captions that say what they show (`fig. 1 The Quadrangle, 1849...`), in the margin beside the text where the window is wide and side by side under their paragraphs where it is narrow (`.about`, `styles/home.css`), never a screen of photos; toned down a little at night.
- Use tokens only, so both themes hold. The accent is the logo's blue, `#149edb`, in both themes (`--accent` and `--border-accent`) and is not to be changed. The light set keeps its lines quiet: `--border` and `--input` are gray 300, `--border-secondary` gray 400; `--muted-foreground` is gray 600 for contrast on light glass. A quiet neutral block on the glass is `--fill` (outlined: `--fill-line`), a shade of the text by day, since a light gray cannot be told from light glass; a heatmap's accent steps are `--heat-1..3`, stronger by day. The light glass is 5 points thinner than the dark (`--thin: 5%`: 80% against 85%), thick enough that the Quadrangle does not break up text. Text on a filled accent block (the current workspace, Join, a picked year, the launcher's row) is `--on-accent`, gray 950 in both themes (6.7:1; near-white is 2.9:1 on the accent). Running prose is `--prose` (the text colour at 85%); `--muted-foreground` is for `--fs-meta` lookup lines only. A form field (an input, the archive search, a framed button) has `--field-line` for its border (3:1 on the glass: the text colour at 60% by day, 40% at night) and `--field-fill` (6%) inside; its border takes the text colour on hover and the accent on focus. Shadows are `--shadow` (black at night, a tint of the text colour by day).

## Animation / transition timing

**Standard duration: 300 ms**

All UI transitions and animations use **300 ms** for consistency. Use this everywhere:

- **Tailwind:** nothing to add. `@theme` in `styles.css` sets `--default-transition-duration: 300ms` and `--default-transition-timing-function: cubic-bezier(0.25, 0.1, 0.25, 1)` (CSS `ease`), so any `transition-colors`/`transition-all` already uses the home windows' timing. Don't add a different `ease-*` or duration to a window or button: every border on every page should change colour at the same pace.
- **JS (lazy `motion`):** `duration: 0.3` in `transition` objects. The desktop's own motion (pop-ins, the strip, the slide) has its own clock in `src/components/desktop/timing.ts`.
- **Custom CSS:** `transition-duration: 300ms` or `0.3s`

When adding new animated elements (hover states, section borders, nav, cards, menus), keep the duration at 300 ms unless there is a strong reason to deviate, and document it here.

## The desktop

**Files:** `src/components/desktop/` (the engine: `desktop.tsx`, `engine.ts`, `geometry.ts`, `wheel.ts`, `timing.ts`), `src/components/ui/window.tsx`, `src/styles/desktop.css` (layout, spawning), `src/styles/workspace.css` (the wallpaper, the workspace cut), `src/routes/__root.tsx` (the shell), `src/lib/windows.ts` (the manifest).

### The model

- **Workspaces are pages.** Each one is the screen between the bar's edges (`--bar-top` / `--bar-bottom`, set by the bar in `bar.css`), and nothing in it shows outside them. The document itself never scrolls.
- **Windows sit in a horizontal strip of columns** (Hyprland's scrolling layout, niri). A column holds one window or two stacked; its width is a fraction of the usable width, like Hyprland's `column_width`: `1/3`, `1/2`, `2/3`, `full`, counted so that two halves and the gap between them fill it exactly. Under 64rem a third becomes a half and two thirds the whole; under 48rem (phones) every column is full width. Windows fill their column's height and scroll inside themselves (thin scrollbar, `overscroll-behavior: contain`). While the desktop runs, every strip window is a size container named `window` (`container: window / size`), so a page sizes what is inside to its window: `@container window (...)`, `cqw` / `cqh`. A window that names its own container keeps this one too (`container: my-window window / size`). The no-JS and print stacks have no window containers, except the home page's fastfetch window without JS, which keeps the height it has on the desktop (`styles/hero.css`) so the page starts with the whole hero.
- **The screen is always full of windows.** The wallpaper shows only in the gaps and the gutter, never as an empty patch beside a window. Three rules hold it, in the engine and `desktop.css`, so no page can get it wrong:
  - The first column of a workspace is the whole usable width (the screen minus the gutters), whatever width it declares, and the page boots with it alone. The one exception is a sparse page whose leading columns fit the screen together (their declared widths add up to at most the whole, as `/account/`'s two halves and `/events/`'s third and two thirds do): from 64rem they **arrive together** and keep their widths (`data-lead`, `arrivingColumns` in `geometry.ts`): as many of them as fit the screen together as the page's CSS lays them out (`fittingColumns`, measured on mount and on a new width; a lead column that does not fit is pending like any other, and one that arrived leaves again if the screen narrows before focus reaches it), so the page opens as a full screen of windows at reading size instead of one window mostly empty. A page opts in by giving its first `<Column>` a width narrower than `full`; its `windows.ts` entries carry `lead: true` (the engine warns in dev when the two disagree). A page may re-share its leading columns by screen in its own CSS (`--col` on a class of its columns: `/account/` is halves from 80rem; `/contact/` a third beside the map's two thirds from 85rem, halves below), as long as they still add up to the whole. The text is the site's scale at every share. Under 64rem and on phones the first column is full and alone, as everywhere else.
  - Columns not spawned yet are not in the strip at all (`display: none` once the engine runs): the strip ends at the last spawned column, so neither a scroll nor a swipe can reach a hole. A column spawns whole (every window in it at once) and is appended on the right, so nothing on screen moves.
  - If the spawned columns ever come short of the screen's width, the last of them grows to fill it.
- **One gap, one gutter, tight:** `--gap` (0.5rem) between columns and stacked windows, `--gutter` (0.5rem, the gap, so a column scrolled off the edge never shows a sliver in it) at the screen's edges and between the bar and the windows. A terminal's own padding is `--pad` (0.75rem, 1rem from 48rem).
- **One window is active, and that is the only focus state** (`focusedId`): its border, the taskbar's marker, the address, and where wheel and key steps go from are all the same window. The keys, the wheel, a click, a swipe, a link and the launcher set it, and so does the mouse moving over a spawned window (going onto it or moving inside it, so after a key or wheel step the next move of the mouse takes focus back to the window under it; moving onto a gap, the bar or off the page changes nothing, and a window the strip slid under a still mouse is not focused by it until the mouse moves). The mouse does not scroll the strip or move DOM focus; it does write the address. The active window has the accent border, full strength and the blinking cursor; every other window is quieter: its glass thins (80% to 70% in the dark theme, 75% to 69% in the light: `--glass-off`), its border is at 0.8 and its contents at 0.9, while the blur under it stays whole, so what comes through is the blurred wallpaper, never the sharp one. Under a finger (`pointer: coarse`), every window stacked in the active window's column is at full strength. The taskbar's marker follows the active window. Without JS every window is at full strength.
- **Focus** is one window at a time, decided by position: DOM focus, `aria-current` in the taskbar, the address (`/#about`; the first window is the bare path), and a polite announcement ("about.md, window 2 of 7"). Focusing a window scrolls the strip the least it takes to show its column whole (`focus_fit_method = fit`): stepping right brings a column's right edge to the right gutter, stepping left its left edge to the left gutter; the first column sits flush with the left gutter, and the strip never scrolls past its last spawned column.
- **Spawning.** On a page load the first window (or the leading columns that arrive together, as one group) pops in `BOOT_MS` after first paint, straight from the prerendered HTML (no JS needed for it), whole: its command and its output are in it from its first frame. It fills the screen; the rest of the strip is not there yet. The next step spawns the next column (its windows pop in, whole) on the right and the strip scrolls to it. A spawned window stays for the session.
- **Sessions.** Every workspace keeps its state for the page load (which windows are open, which is focused, where the strip is): coming back to a workspace shows it as it was left, at once. The first window of a workspace opened from another page is simply there, whole: nothing in it pops in, types or prints.
- **Workspaces change with a cut**, as on a tiling desktop: the new workspace's windows are in place at once, frame and glass, and what is in them fades in over `WS_MS` (`.workspace[data-ws] .window > *`, `styles/workspace.css`; the root keeps `data-ws` on the workspace of a page opened from another one for that long). There is never a frame with two pages in it, nor one with the bare wallpaper where a window was. The bar cuts with it (`data-cut`): in the frame that shows the new workspace the filled pill is on its name, the taskbar lists its windows at its width, and the phones' pager shows its title; nothing in the bar slides or rolls on a page change. No view transition: the same in every browser. A row of the launcher that opens another page keeps the launcher up until that page is on screen and cuts it (`data-cut`, no closing fade) in the commit that shows the page, so the page being left never shows again in between. A new search on the same page (`/events/?year=2019`) or a hash is not a switch. After a switch DOM focus goes to the workspace's focused window and the page's title is announced.
- **Deep links.** Loading `/#events` (or following a link to it) focuses that window, spawning the ones before it at once, and moves DOM focus into it without scrolling (a plain load with no hash leaves focus alone). An id inside a window (`/constitution/#article-7`) focuses its window and scrolls inside it to the element.

### For page engineers: the API

```tsx
import { Column, Workspace } from "#/components/desktop"
import { Window } from "#/components/ui/window"

function EventsPage() {
	return (
		<Workspace label="Events">
			<Column width="1/2">
				<Window id="upcoming" title="upcoming" command="ls ~/events">
					<p>…</p>
					<ul>…</ul>
				</Window>
			</Column>
			<Column width="1/3">
				<Window id="map" title="map" variant="viewer">
					<img … />
				</Window>
				<Window id="where" title="where" className="flex-[0.6]">…</Window>
			</Column>
		</Workspace>
	)
}
```

- `Workspace label` — one per page, the strip; `label` names the region.
- `Column width` — `"1/3" | "1/2" (default) | "2/3" | "full"`; the first column is full width whatever it says and holds one window, unless the leading columns arrive together (above). Two windows in a column share its height (`flex: 1 1 0`); change the share with a class on a Window (`flex-[2]`, `basis-2/5`).
- `Window id title` (inside a Workspace) — a strip window: a `section` labelled by `title`, `tabIndex=-1`, deep link `#id`, listed in the bar's taskbar and the launcher. `command` stands at the engine's prompt line (`cwd` defaults to the workspace's directory: `~`, `~/events`); `variant="terminal"` (default: padded, prompt, scrolls inside) or `"viewer"` (media edge to edge, no padding, no prompt, overflow hidden). Without an `id`, or outside a Workspace, `Window` is the plain frame it always was.
- What a window shows is plain markup under its prompt: nothing is typed, printed in steps, faded or slid in.
- `useWindowState()` inside a strip window: `{ id, index, count, phase: "pending" | "spawning" | "open", instant, focused }`. During the server render and hydration it describes the page load's boot (the first window `spawning`, the rest `pending`); the CSS plays it.
- `useDesktop()` anywhere under the provider (the bar, the launcher, a page): `{ path, windows, focusedId, focus(id, { instant }), step(dir), launcherOpen, setLauncherOpen, running }`.
- Keep the page's entry in `src/lib/windows.ts` true to the windows it declares (same ids, titles, order): the launcher reads it for workspaces that are not on screen, and the server render reads it to know which window boots. In dev the engine warns in the console when they differ.
- A page that still renders `PageLayout` without a Workspace keeps working: its content scrolls vertically under the bar, inside the workspace (`main`).

**A strip window's attributes and CSS variables**: `data-enter="armed" | "run" | "done"` (pending, spawning, open); `data-boot` while the page load's first window boots; `data-focused` on the active one (`useWindowState().focused` is the same; `useDesktop()` has both `focusedId` and `activeId`); `--enter-at`, when its pop-in starts (`BOOT_MS` for the boot, else 0).

### Timing (`src/components/desktop/timing.ts`, the only source)

| What | Value | Curve |
|---|---|---|
| First window's pop-in starts (after first paint) | `BOOT_MS` 40ms | |
| Window pops in (a fade, growing from 96%) | `POPIN_MS` 180ms, from `POPIN_SCALE` 0.96 | `EASE_POPIN` = `EASE_OUT` `cubic-bezier(0.2, 0.8, 0.2, 1)` |
| Strip scrolls to a window | `STRIP_MS` 340ms | `EASE_STRIP` = `EASE_OUT` |
| The cursor at a terminal's foot blinks, in the active window only | `BLINK_MS` 1100ms a cycle | `steps`: on, off; still under reduced motion |
| Workspace changes (the arriving windows' contents fade in) | `WS_MS` 160ms | `EASE_OUT`; the bar does not move: it cuts with the workspace (`data-cut`) |
| Wheel step | `WHEEL_THRESHOLD` 30px of travel; a gesture ends after `WHEEL_SILENCE_MS` 150ms of silence; steps of one gesture are at least `WHEEL_COOLDOWN_MS` 140ms apart | |
| Swipe at the end of the strip | `SWIPE_THRESHOLD` 40px sideways | |

The root sets them on `<html>` as custom properties (`timingStyle()`: `--boot-at`, `--popin`, `--popin-scale`, `--ease-popin`, `--strip-ms`, `--ease-strip`, `--ws-duration`), so the prerendered page, the stylesheets and the engine's own animation loop share one clock.

### Input

- **Wheel / trackpad.** If what is under the pointer can still scroll that way when a gesture starts, the whole gesture scrolls it natively, even past the moment it reaches its end: a long read never jumps away mid-flick. A mouse wheel has no momentum to protect: one kept turning against the edge for 250ms (`EDGE_HOLD_MS`) moves the strip from there. Only a gesture that *starts* at the edge moves the strip: its travel adds up to 30px, then one step, at once. One push is one step, however long its momentum runs on; the same gesture steps again for a wheel's next detent (`isDetent`: line units, or a legacy `wheelDelta` of whole 120s, events at least 24ms apart) or a fresh push of the fingers (deltas climbing again out of a decaying tail), never sooner than 140ms after the last step, so a wheel spun fast walks the strip a window at a time instead of being swallowed. A gesture ends after 150ms of silence. Sideways deltas (a trackpad's sideways swipe, shift+wheel) step too. Ctrl+wheel is the browser's zoom. The logic is `WheelGesture` in `wheel.ts` (tested in `wheel.test.ts`).
- **Keys** (ignored while the launcher is open, when another handler took the key, with Ctrl/Alt/Meta held, or in a text field): ↓ PageDown Space → the next window once the active one is at its end (until then they scroll it); ↑ PageUp Shift+Space → the previous one once it is at its top; → / ← → next / previous; Home / End → the first / last window; already on it (or in a workspace of one window), the top / end of its text, as in a pager. Held keys do not repeat steps. Letters are not desktop keys: a letter typed outside a field goes to the active terminal's prompt (the shell, `src/components/terminal/shell.ts`). Opening a file there (`cat events/archive`, `fastfetch`) prints that window live in the terminal it was typed in, never navigating: the window's page is rendered for that one window (`Embed` in `desktop.tsx`, `EmbedWindow` in `window.tsx`, portalled by `terminal/views.tsx`), with its own state; a page that keeps state in its address reads it through `useRouteSearch`, which is local state when embedded. `clear` unmounts what was printed. Space on a link or button stays its own; arrows inside a listbox, tablist, radio group or slider stay theirs. Ctrl+K / ⌘K and `/` are the launcher's (the bar's).
- **Tab** moves through links in DOM order; landing in another window focuses that window and the strip scrolls to it. Pending windows are inert, so Tab never reaches what is not there. A click in a window focuses it; the strip moves after the click has landed.
- **Touch** (phones and touch screens: `(width < 48rem), (pointer: coarse)`, `TOUCH_STRIP` in the engine and the same query in `desktop.css`). Every column is in the strip from the start, so a finger drags the next window in as it would any page, with `scroll-snap-type: x mandatory`; vertical swipes scroll inside a window. A window not reached yet is dragged in whole; once it is half on screen it counts as spawned (`spawnInView`: it joins the taskbar), with no visible change and no pop-in. Where a column is the screen, focus follows the finger: the window that holds the middle of the screen has the accent border and the bar's pager at once (`followInView`); the address, DOM focus and the announcement settle where the swipe comes to rest (`scrollend`, or 140ms without scrolling where `scrollend` is missing). DOM focus moves to the window that arrived, without scrolling, unless it is already inside it (`settledWindow`). Once a visit, after the page load's first window is up, the strip leans over and back (`hintStrip`, `.strip[data-hint]`) to show the edge of the next window. With a mouse or a trackpad a column joins the strip when it spawns instead, so no scroll can reach a hole.
- **Links on the same page** (`<a href="#events">`, `<a href="#events-list">`) to a window or to an element inside one focus it with the engine's motion instead of the browser's jump; the address takes the link's hash. A router `<Link hash="…">` is followed the same way once the router has rendered it.
- **Programmatic moves** animate `scrollLeft` in one rAF loop on `EASE_STRIP` (snapping off while it runs, `.strip[data-moving]`), retargeting from wherever the strip is. The move's clock starts on the frame that first shows it, so a frame that was slow to arrive (a window spawning into it) is not counted as distance already travelled. A finger on the strip stops it.

### Fallbacks

- **No JS** (`@media (scripting: none)`) **and print:** no desktop. Every window in normal vertical flow, stacked, nothing hidden, nothing scrolling inside; the prerendered HTML holds all content. Strip windows are never `inert` in the server HTML.
- **Before hydration** (JS on): the CSS plays the first window's boot from the HTML; it fills the screen, and the pending windows wait off to the right, unseen (an animation that ends on its own after 6s keeps them hidden) in a strip that cannot scroll yet. With a hash in the address, every column up to the one it names, and that column whole, is shown at once and the browser brings it into view.
- **Reduced motion:** no pop-ins (windows are simply there), the strip jumps instead of scrolling, workspaces cut with nothing fading in.

### Accessibility

The strip is a labelled region (`section aria-label`); each window is a `section` labelled by its title with `tabIndex=-1`. Focus changes move DOM focus to the window (`preventScroll`) and announce "title, window n of m" in a polite live region (`DesktopProvider`). The skip link goes to the focused window. Nothing relies on hover.

## Lazy motion

Everything that can be CSS is CSS; the engine's one JS animation is the strip's `scrollLeft` loop. Where a library is truly needed (springs that follow the pointer), `motion` is **never imported statically**: use `loadMotion()` from `src/lib/motion.ts`, which dynamically imports `src/lib/motion-exports.ts`. Export only what you use from that file: a bare `import("motion")` can't be tree-shaken and grows the chunk to ~47 KB gzipped.

Measured options (home page, gzip) for reference:

| Approach | Eager | Lazy |
|---|---|---|
| `motion.div` from `motion/react` | +39.6 KB | – |
| `LazyMotion` + `domAnimation` (sync) | +26.6 KB | – |
| `LazyMotion` + async `domAnimation` | +14.5 KB | 14.5 KB |
| `LazyMotion` + async `domMax` | +14.4 KB | 27.9 KB |
| `React.lazy` island using `motion/react` | +0.2 KB | 39.4 KB |
| `import("motion")` → `animate` (used) | +0.1 KB | 18.8 KB |
| `import("motion/mini")` → `animate` (WAAPI only, no springs/JS values) | +0.1 KB | ~3.7 KB |

For layout/presence animations (`layoutId`, `AnimatePresence`) on a single
route, use a `React.lazy` island on that route rather than `LazyMotion` at the root.

- **The taskbar's look** (the window titles in the bar, larger screens): an island like the other two, with their controls. A title's colour is its window's state (muted until open, foreground once open, strongest and semibold when active); the prompt's accent glyph (`❯`) before the active title slides with the focus; nothing is filled.
- **Hash writes bypass the router** (`replaceAddress`, `components/desktop/engine.ts`): the router's scroll restoration runs on every `history.replaceState` it sees and snaps a window scrolled to an anchor back to its last recorded position.
- **Targets in the bar**: every control takes the island's whole height and half of the space to its neighbour (all of it at the island's edge) through transparent borders, so no part of an island is dead between two controls. Action links (`.link-arrow`) and the committee's years extend their targets the same way with an `::after`.
- **tmux and status lines** (`styles/tmux.css`, `Pane` and `StatusLine` in `components/ui/window.tsx`): files that belong together share one window split into panes (home: `about.md` and `award.md`), each pane with its own prompt and deep link; the cursor is in the active pane only. A status line sits on the window's bottom edge (tmux on home, the reader on the constitution, which has no prompt: one program has the whole terminal). A control under the pointer in the bar is `--bar-hover` (a shade of the text by day, of `--muted` by night), pressed `--bar-press`.

- **The file system is the site map, with no exceptions.** Every workspace is a directory and every window a file in it, named with its extension, the same in the taskbar, the launcher, the window's own command and the shell: `~/about.md`, `~/award.md`, `~/events/events.md`, `~/events/archive.log`, `~/account/{account.md,username.md,request.txt}`, `~/committee/committee.md` (and `<year>/bios.md`), `~/contact/{contact.md,map.html,instagram.html}`, `~/constitution/constitution.md`. Only a program's output has no extension (`fastfetch`, the 404's `bash`). No two workspaces show the same content: home is the fastfetch, about.md (with two captioned figures of the campus) and award.md, and links to the rest. Every workspace, Constitution included, is always in the bar; between 48rem and 60rem the names sit closer and the window list is dots alone.

## Phones: room for the window

- **A tmux status line scrolls sideways under a finger** where it does not fit, with no scrollbar (`styles/tmux.css`); its links keep a 2.75rem reach.
- **Each tmux pane is a shell of its own** (`components/terminal/shell.ts`: `scope`): its own prompt, scrollback and directory. The cursor is drawn in one pane only, the first until another is typed at.
