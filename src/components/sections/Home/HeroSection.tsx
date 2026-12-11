import {
	type CSSProperties,
	Fragment,
	type ReactNode,
} from "react"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { SlabLink } from "#/components/ui/slab"
import { Window } from "#/components/ui/window"
import {
	DISCORD_URL,
	INSTAGRAM_URL,
	JOIN_URL,
} from "#/lib/site"
import { cn } from "#/lib/utils"
import { ASCII_LOGO, ASCII_LOGO_COLS } from "./ascii-logo"
import { PromptBack } from "./tiles"

type Stat = {
	key: string
	value: ReactNode
	/** After a `·`, where the window is wide enough for it. */
	more?: ReactNode
}

const FOUNDED = 1977

/**
 * The stats, as a fetch lists a machine: how long it has been up, where it
 * sits, what it has run, what it runs every week. A handful of short rows of
 * the site's own facts (the build's event data); everything else about the
 * society is in the windows beside this one.
 */
function stats(): Stat[] {
	const { regular, builtAt } = __HOME_EVENTS__
	// The build's year, so the prerendered row and the hydrated one agree.
	const years = new Date(builtAt).getUTCFullYear() - FOUNDED
	const rows: Array<Stat | false> = [
		{
			key: "uptime",
			value: `${years} years`,
			more: `since ${FOUNDED}`,
		},
		{ key: "host", value: "Áras na Mac Léinn" },
		{
			key: "events",
			value: (
				<>
					{__EVENT_STATS__.total.toLocaleString("en-IE")}{" "}
					since {__EVENT_STATS__.since}
				</>
			),
		},
		!!regular && {
			key: "weekly",
			value: regular.title,
			more: `${regular.weekday}s ${regular.time}`,
		},
	]
	return rows.filter((r): r is Stat => r !== false)
}

const STATS = stats()

/**
 * The home workspace's first window, the whole screen: a terminal that has
 * just run `fastfetch`, and the society as its output, as a real fetch
 * prints a machine. The pixel logo, the user and host, the society's name,
 * a few stats and the colour blocks (this site's own colours); then the way
 * in: Join, Instagram, Discord.
 *
 * The window is the size container hero.css fits the printout to (and the
 * prompt line with it), so it is told how many stats there are (`--rows`).
 */
const HeroSection = () => (
	<Window
		id="hello"
		title="welcome"
		command="fastfetch"
		className="fetch-window flex flex-col"
		style={{ "--rows": STATS.length } as CSSProperties}
	>
		<Fastfetch />
	</Window>
)

function Fastfetch() {
	return (
		<div className="fetch">
			<div className="fetch-grid">
				<AsciiLogo className="fetch-logo" />

				<div className="fetch-info">
					<p
						className="fetch-title text-key"
						translate="no"
					>
						compsoc
						<span className="text-foreground">@</span>
						galway
					</p>
					<p
						className="fetch-rule text-muted-foreground"
						aria-hidden
					>
						──────────────
					</p>

					{/* The society's name, on two lines that never wrap.
					    In a narrow window "University of Galway's" steps
					    down to an eyebrow so "Computer Society" can carry
					    the size on one line. */}
					<h1 className="fetch-name">
						<span className="fetch-name-of">
							University of Galway's
						</span>{" "}
						<span className="fetch-name-what">
							Computer Society
						</span>
					</h1>

					<dl className="fetch-kv kv">
						{STATS.map(({ key, value, more }) => (
							<Fragment key={key}>
								<dt>{key}</dt>
								<dd className="truncate tabular-nums">
									{value}
									{more && (
										<span className="fetch-more text-muted-foreground">
											{" · "}
											{more}
										</span>
									)}
								</dd>
							</Fragment>
						))}
					</dl>

					<Palette />

					<div className="fetch-actions">
						<SlabLink
							href={JOIN_URL}
							target="_blank"
							rel="noopener noreferrer"
						>
							Join CompSoc
							<span className="sr-only">
								{" "}
								on socs.universityofgalway.ie (opens in a
								new tab)
							</span>
						</SlabLink>
						<SlabLink
							href={INSTAGRAM_URL}
							target="_blank"
							rel="noopener noreferrer"
							aria-label="CompSoc on Instagram (opens in a new tab)"
							tone="frame"
							square
						>
							<InstagramIcon
								className="size-5"
								aria-hidden
							/>
						</SlabLink>
						<SlabLink
							href={DISCORD_URL}
							target="_blank"
							rel="noopener noreferrer"
							aria-label="CompSoc on Discord (opens in a new tab)"
							tone="frame"
							square
						>
							<DiscordIcon className="size-5" aria-hidden />
						</SlabLink>
					</div>
				</div>
			</div>

			<PromptBack className="fetch-back" />
		</div>
	)
}

/**
 * fastfetch's colour blocks: a terminal's palette, dark over light. These are
 * the site's own colour tokens, each once, placed so no block sits beside or
 * over one that looks like it: a grey never touches a grey near its
 * lightness, a blue never touches a blue near its own. The background and
 * the bar's colour are left out: on the window's glass they would read as
 * holes, not colours.
 */
const PALETTE = [
	[
		"bg-muted",
		"bg-secondary",
		"bg-ring",
		"bg-muted-foreground",
	],
	[
		"bg-border-secondary",
		"bg-border-accent",
		"bg-foreground",
		"bg-accent",
	],
]

function Palette() {
	return (
		<div className="fetch-palette" aria-hidden>
			{PALETTE.map((blocks, i) => (
				<div
					// biome-ignore lint/suspicious/noArrayIndexKey: two fixed rows
					key={i}
					className="flex"
				>
					{blocks.map((block) => (
						<span
							key={block}
							className={cn("fetch-block", block)}
						/>
					))}
				</div>
			))}
		</div>
	)
}

type Pixel = "a" | "f" | "_"

/**
 * One row of half-block text as pixel runs: [colour, first column, width,
 * vertical offset within the row (0 for the top half, 0.5 for the bottom)].
 */
function rowPixels(
	runs: ReadonlyArray<readonly [string, string, string]>,
) {
	const top: Pixel[] = []
	const bottom: Pixel[] = []
	for (const [text, fg, bg] of runs) {
		for (const char of text) {
			const [t, b] =
				char === "█"
					? [fg, fg]
					: char === "▀"
						? [fg, bg]
						: char === "▄"
							? [bg, fg]
							: ["_", "_"]
			top.push(t as Pixel)
			bottom.push(b as Pixel)
		}
	}
	const spans = (line: Pixel[]) => {
		const out: Array<[Pixel, number, number]> = []
		line.forEach((pixel, x) => {
			const last = out[out.length - 1]
			if (
				last &&
				last[0] === pixel &&
				last[1] + last[2] === x
			) {
				last[2]++
			} else if (pixel !== "_") {
				out.push([pixel, x, 1])
			}
		})
		return out
	}
	return [
		...spans(top).map((span) => [...span, 0] as const),
		...spans(bottom).map((span) => [...span, 0.5] as const),
	]
}

const LOGO_ROWS = ASCII_LOGO.map(rowPixels)

/**
 * The CompSoc logo as a fastfetch "image logo": the half-block art from
 * ascii-logo.ts, drawn as SVG pixels so there are no seams between glyphs.
 * Each art pixel is half a terminal cell (0.6 x 0.5 of a line); hero.css
 * sizes the whole in whole device pixels (`--pw` x `--ph` an art pixel), as
 * large as the window allows.
 */
function AsciiLogo({ className }: { className?: string }) {
	const width = ASCII_LOGO_COLS * 0.6
	return (
		<svg
			viewBox={`0 0 ${width} ${LOGO_ROWS.length}`}
			preserveAspectRatio="none"
			style={
				{
					"--logo-cols": ASCII_LOGO_COLS,
					"--logo-rows": LOGO_ROWS.length,
				} as CSSProperties
			}
			shapeRendering="crispEdges"
			className={className}
			aria-hidden
		>
			{LOGO_ROWS.map((pixels, y) => (
				<g
					// biome-ignore lint/suspicious/noArrayIndexKey: static generated art
					key={y}
				>
					{pixels.map(([pixel, x, w, dy]) => (
						<rect
							key={`${dy}-${x}`}
							x={x * 0.6}
							y={y + dy}
							width={w * 0.6}
							height={0.5}
							className={
								pixel === "a"
									? "fill-accent"
									: "fill-foreground"
							}
						/>
					))}
				</g>
			))}
		</svg>
	)
}

export default HeroSection
