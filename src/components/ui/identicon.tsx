import { cn } from "#/lib/utils"

/** FNV-1a: small, stable, and the same on the server and the client. */
function hash(text: string): number {
	let h = 0x811c9dc5
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i)
		h = Math.imul(h, 0x01000193)
	}
	return h >>> 0
}

/**
 * The same person spelled two ways across the years ("Séamus" / "Seamus")
 * keeps the same mark: accents, case and punctuation don't count.
 */
function normalise(name: string): string {
	return name
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/[^a-z]/g, "")
}

/** Grid of the whole mark, in cells. */
export const MARK_CELLS = 13

/*
 * The society's logo at pixel scale: a pointy-top hexagon, taller than it is
 * wide like the logo's, with a screen in it. Rows of the hexagon on the
 * 13-cell grid, as [first, last] columns, one cell in from either side.
 */
const HEX_ROWS: ReadonlyArray<readonly [number, number]> = [
	[5, 7],
	[3, 9],
	[1, 11],
	[1, 11],
	[1, 11],
	[1, 11],
	[1, 11],
	[1, 11],
	[1, 11],
	[1, 11],
	[1, 11],
	[3, 9],
	[5, 7],
]
/** The hexagon as [row, first column, last column]. */
const HEX = HEX_ROWS.map(
	([from, to], y) => [y, from, to] as const,
)
/** The screen: a 7x7 square inside the hexagon's frame. */
const SCREEN = { x: 3, y: 3, size: 7 }
/** The member's own 5x5 glyph, one cell inside the screen. */
const GLYPH = { x: 4, y: 4 }

/** Filled cells (of the 15 a mirrored 5x5 glyph decides), so every mark weighs about the same. */
const MIN_ON = 7
const MAX_ON = 11

/**
 * The 15 cells a mirrored 5x5 glyph is made of (columns 0-2, rows 0-4),
 * decided by a name. Deterministic, with the weight clamped to 7-11 cells and
 * the glyph always reaching the top, bottom and outer edges of its 5x5 box,
 * so no member gets a near-empty or lopsided mark.
 */
export function glyphCells(name: string): boolean[] {
	const key = normalise(name) || name
	const bits = hash(key)
	// A second stream decides which cells to add or drop, in a fixed order.
	const order = Array.from({ length: 15 }, (_, i) => i)
	let pick = hash(`${key}#compsoc`)
	for (let i = order.length - 1; i > 0; i--) {
		const j = pick % (i + 1)
		;[order[i], order[j]] = [order[j], order[i]]
		pick = Math.imul(pick ^ (pick >>> 15), 0x2c1b3c6d) >>> 0
	}
	const on = Array.from(
		{ length: 15 },
		(_, i) => ((bits >>> i) & 1) === 1,
	)
	const count = () => on.filter(Boolean).length
	for (const i of order) {
		if (count() >= MIN_ON) break
		on[i] = true
	}
	for (const i of order) {
		if (count() <= MAX_ON) break
		on[i] = false
	}
	// Cell index: row * 3 + column (column 0 is the outer edge, 2 the middle).
	const rowOf = (i: number) => Math.floor(i / 3)
	const colOf = (i: number) => i % 3
	const reach = (want: (i: number) => boolean) => {
		if (on.some((v, i) => v && want(i))) return
		// Move a cell rather than add one, so the weight stays the same.
		const from = order.find((i) => on[i] && !want(i))
		const to = order.find((i) => !on[i] && want(i))
		if (from === undefined || to === undefined) return
		on[from] = false
		on[to] = true
	}
	reach((i) => rowOf(i) === 0)
	reach((i) => rowOf(i) === 4)
	reach((i) => colOf(i) === 0)
	return on
}

/**
 * A member's mark, for when we have no photo: the CompSoc hexagon with a
 * screen, and on the screen a 5x5 glyph of their own (mirrored, derived from
 * their name) where the logo has its prompt. Drawn on an integer pixel grid
 * (`cell` CSS pixels a cell) so it stays crisp at any size it's used at.
 * Purely decorative: the name next to it is what assistive tech reads.
 */
export function Identicon({
	name,
	cell = 4,
	className,
}: {
	name: string
	/** CSS pixels per cell. The mark is 13 cells square. */
	cell?: number
	className?: string
}) {
	const on = glyphCells(name)
	const glyph: Array<[number, number]> = []
	on.forEach((v, i) => {
		if (!v) return
		const x = i % 3
		const y = Math.floor(i / 3)
		glyph.push([x, y])
		if (x < 2) glyph.push([4 - x, y])
	})
	const size = MARK_CELLS * cell
	return (
		<svg
			viewBox={`0 0 ${MARK_CELLS} ${MARK_CELLS}`}
			width={size}
			height={size}
			shapeRendering="crispEdges"
			className={cn("identicon shrink-0", className)}
			aria-hidden
			focusable="false"
		>
			<g className="identicon-hex">
				{HEX.map(([y, from, to]) => (
					<rect
						key={y}
						x={from}
						y={y}
						width={to - from + 1}
						height={1}
					/>
				))}
			</g>
			<rect
				className="identicon-screen"
				x={SCREEN.x}
				y={SCREEN.y}
				width={SCREEN.size}
				height={SCREEN.size}
			/>
			<g className="identicon-glyph">
				{glyph.map(([x, y]) => (
					<rect
						key={`${x}-${y}`}
						x={GLYPH.x + x}
						y={GLYPH.y + y}
						width={1}
						height={1}
					/>
				))}
			</g>
		</svg>
	)
}
