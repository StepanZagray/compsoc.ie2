import { type RefObject, useEffect, useRef } from "react"
import { prefersReducedMotion } from "#/lib/motion"

/**
 * The home hero's one loud thing: the Quadrangle, drawn live as terminal
 * glyphs in the site's own colours, with a lens that shows the real photo
 * underneath. The lens follows a mouse; on touch screens (and when the mouse
 * leaves) it drifts on its own. Canvas 2D, no libraries: the photo is sampled
 * once per resize into a grid of cells, each cell picks a glyph by brightness
 * (or by edge direction where the stonework has a strong edge), and the
 * glyphs are stamped from a pre-drawn atlas.
 *
 * Colour comes only from existing tokens: cells where the photo is sky get
 * the sky tokens, everything else the grays.
 */

/** Brightness ramp, dark to light. */
const RAMP = " .·:-=+*#%@"
/** Edge glyphs by gradient direction: horizontal, rising, vertical, falling. */
const EDGES = "-/|\\"
const GLYPHS = RAMP + EDGES

const GRAYS = [
	"--border",
	"--ring",
	"--muted-foreground",
	"--foreground",
] as const
const SKIES = [
	"--secondary",
	"--accent",
	"--border-accent",
] as const
const COLOURS = [...GRAYS, ...SKIES]
const SKY0 = GRAYS.length

/** Where the photo is anchored when cropped: the clock tower stays in. */
const FOCUS_X = 0.66
const FOCUS_Y = 0.45

type Cell = { glyph: number; colour: number }

export type LensReadout = (text: string) => void

export function GlyphCampus({
	src,
	className,
	trackRef,
	onReadout,
}: {
	src: string
	className?: string
	/** The element whose pointer movements steer the lens. */
	trackRef: RefObject<HTMLElement | null>
	onReadout?: LensReadout
}) {
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const readoutRef = useRef(onReadout)
	readoutRef.current = onReadout

	useEffect(() => {
		const canvas = canvasRef.current
		const track = trackRef.current
		if (!canvas || !track) return
		const ctx = canvas.getContext("2d")
		if (!ctx) return
		const cv: HTMLCanvasElement = canvas
		const c2d: CanvasRenderingContext2D = ctx

		const still = prefersReducedMotion()
		const fine = window.matchMedia(
			"(hover: hover) and (pointer: fine)",
		).matches

		let disposed = false
		let raf = 0
		let visible = true
		let img: HTMLImageElement | null = null

		// Geometry, in CSS px unless noted.
		let dpr = 1
		let W = 0
		let H = 0
		let cw = 0
		let ch = 0
		let cols = 0
		let rows = 0
		let font = 12
		let cells: Cell[] = []
		let lum: Float32Array = new Float32Array(0)
		let atlas: HTMLCanvasElement | null = null
		// The photo's cover crop, in image px.
		let crop = { sx: 0, sy: 0, sw: 1, sh: 1 }

		// The lens: where it is, where it's going, and whether a mouse is
		// steering it.
		const lens = { x: 0, y: 0, tx: 0, ty: 0, r: 0 }
		let steered = false
		let start = performance.now()
		let lastReadout = 0

		const colourOf = (name: string) =>
			getComputedStyle(cv).getPropertyValue(name).trim() ||
			"#888"

		function buildAtlas() {
			const a = document.createElement("canvas")
			a.width = Math.ceil(cw * dpr) * GLYPHS.length
			a.height = Math.ceil(ch * dpr) * COLOURS.length
			const g = a.getContext("2d")
			if (!g) return null
			g.textBaseline = "middle"
			g.textAlign = "center"
			g.font = `${font * dpr}px "JetBrains Mono", ui-monospace, monospace`
			const sw = Math.ceil(cw * dpr)
			const sh = Math.ceil(ch * dpr)
			COLOURS.forEach((name, c) => {
				g.fillStyle = colourOf(name)
				for (let i = 0; i < GLYPHS.length; i++) {
					g.fillText(
						GLYPHS[i],
						i * sw + sw / 2,
						c * sh + sh / 2,
					)
				}
			})
			return a
		}

		function sample() {
			if (!img) return
			const iw = img.naturalWidth
			const ih = img.naturalHeight
			const scale = Math.max(W / iw, H / ih)
			const sw = W / scale
			const sh = H / scale
			crop = {
				sx: (iw - sw) * FOCUS_X,
				sy: (ih - sh) * FOCUS_Y,
				sw,
				sh,
			}

			// Two-step downscale so small cells still average their area.
			const mid = document.createElement("canvas")
			mid.width = cols * 2
			mid.height = rows * 2
			const m = mid.getContext("2d")
			const off = document.createElement("canvas")
			off.width = cols
			off.height = rows
			const o = off.getContext("2d", {
				willReadFrequently: true,
			})
			if (!m || !o) return
			m.imageSmoothingQuality = "high"
			m.drawImage(
				img,
				crop.sx,
				crop.sy,
				crop.sw,
				crop.sh,
				0,
				0,
				mid.width,
				mid.height,
			)
			o.imageSmoothingQuality = "high"
			o.drawImage(mid, 0, 0, cols, rows)
			const data = o.getImageData(0, 0, cols, rows).data

			lum = new Float32Array(cols * rows)
			const sky = new Uint8Array(cols * rows)
			for (let i = 0; i < cols * rows; i++) {
				const r = data[i * 4]
				const g = data[i * 4 + 1]
				const b = data[i * 4 + 2]
				lum[i] =
					(0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
				sky[i] = b > 110 && b - (r + g) / 2 > 28 ? 1 : 0
			}

			cells = new Array(cols * rows)
			for (let y = 0; y < rows; y++) {
				for (let x = 0; x < cols; x++) {
					const i = y * cols + x
					const at = (dx: number, dy: number) => {
						const xx = Math.min(
							cols - 1,
							Math.max(0, x + dx),
						)
						const yy = Math.min(
							rows - 1,
							Math.max(0, y + dy),
						)
						return lum[yy * cols + xx]
					}
					// Sobel.
					const gx =
						at(1, -1) +
						2 * at(1, 0) +
						at(1, 1) -
						at(-1, -1) -
						2 * at(-1, 0) -
						at(-1, 1)
					const gy =
						at(-1, 1) +
						2 * at(0, 1) +
						at(1, 1) -
						at(-1, -1) -
						2 * at(0, -1) -
						at(1, -1)
					const mag = Math.hypot(gx, gy)
					// Contrast-stretched, slightly darkened, so the stone
					// reads as texture and the sky as mass.
					const v =
						Math.min(
							1,
							Math.max(0, (lum[i] - 0.12) / 0.78),
						) ** 1.25

					let glyph: number
					if (mag > 0.55 && !sky[i]) {
						// Edge direction is perpendicular to the gradient.
						const angle =
							(Math.atan2(gy, gx) + Math.PI) % Math.PI
						const k = Math.round(angle / (Math.PI / 4)) % 4
						glyph = RAMP.length + [2, 1, 0, 3][k]
					} else {
						glyph = Math.min(
							RAMP.length - 1,
							Math.round(v * (RAMP.length - 1)),
						)
					}
					const colour = sky[i]
						? SKY0 +
							Math.min(
								SKIES.length - 1,
								Math.floor(v * SKIES.length),
							)
						: Math.min(
								GRAYS.length - 1,
								Math.floor(v * GRAYS.length),
							)
					cells[i] = { glyph, colour }
				}
			}
		}

		function resize() {
			const rect = cv.getBoundingClientRect()
			W = rect.width
			H = rect.height
			if (W < 2 || H < 2) return
			dpr = Math.min(2, window.devicePixelRatio || 1)
			cv.width = Math.round(W * dpr)
			cv.height = Math.round(H * dpr)
			font = W < 640 ? 10 : W < 1100 ? 11 : 12
			cw = font * 0.6
			ch = font * 1.2
			cols = Math.ceil(W / cw)
			rows = Math.ceil(H / ch)
			lens.r = Math.max(
				70,
				Math.min(150, Math.min(W, H) * 0.2),
			)
			if (!steered) {
				lens.x = lens.tx = W * 0.7
				lens.y = lens.ty = H * (W < 768 ? 0.3 : 0.38)
			}
			atlas = buildAtlas()
			sample()
		}

		/** Where the lens wanders when nobody is steering it. */
		function drift(t: number) {
			const s = t / 1000
			// Over the buildings, right of the headline's first line.
			const narrow = W < 768
			lens.tx =
				W *
				(narrow
					? 0.5 + 0.28 * Math.sin(s * 0.21)
					: 0.7 + 0.2 * Math.sin(s * 0.21))
			lens.ty =
				H *
				(narrow
					? 0.3 + 0.1 * Math.sin(s * 0.33 + 1.2)
					: 0.36 + 0.12 * Math.sin(s * 0.33 + 1.2))
		}

		function draw(now: number) {
			if (!atlas || !img || !cells.length) return
			const sw = Math.ceil(cw * dpr)
			const sh = Math.ceil(ch * dpr)
			c2d.setTransform(1, 0, 0, 1, 0, 0)
			c2d.clearRect(0, 0, cv.width, cv.height)

			// First load: the picture prints top to bottom.
			const age = still
				? Number.POSITIVE_INFINITY
				: now - start
			const printed = Math.min(
				rows,
				Math.floor((age / 900) * rows),
			)
			const band = lens.r + ch * 1.5

			for (let y = 0; y < rows; y++) {
				if (y > printed) break
				const py = y * ch
				const dy = py + ch / 2 - lens.y
				for (let x = 0; x < cols; x++) {
					const cell = cells[y * cols + x]
					let glyph = cell.glyph
					let colour = cell.colour
					const px = x * cw
					const dx = px + cw / 2 - lens.x
					const d = Math.hypot(dx, dy)
					if (d < lens.r - 2) continue
					if (d < band) {
						// The lens rim: lit, in signal colour.
						colour = SKY0 + 1
						if (glyph === 0) glyph = 1
					} else if (y === printed && !still) {
						glyph = (Math.random() * RAMP.length) | 0
						colour = SKY0 + 2
					} else if (!still && Math.random() < 0.004) {
						// A faint shimmer, one glyph step either way.
						glyph = Math.max(
							0,
							Math.min(
								RAMP.length - 1,
								glyph < RAMP.length
									? glyph + (Math.random() < 0.5 ? -1 : 1)
									: glyph,
							),
						)
					}
					if (glyph === 0) continue
					c2d.drawImage(
						atlas,
						glyph * sw,
						colour * sh,
						sw,
						sh,
						Math.round(px * dpr),
						Math.round(py * dpr),
						sw,
						sh,
					)
				}
			}

			// Inside the lens: the photograph itself.
			if (printed >= rows) {
				const scale = W / crop.sw
				c2d.save()
				c2d.scale(dpr, dpr)
				c2d.beginPath()
				c2d.arc(lens.x, lens.y, lens.r, 0, Math.PI * 2)
				c2d.clip()
				c2d.drawImage(
					img,
					crop.sx,
					crop.sy,
					crop.sw,
					crop.sh,
					0,
					0,
					crop.sw * scale,
					crop.sh * scale,
				)
				c2d.restore()
				c2d.save()
				c2d.scale(dpr, dpr)
				c2d.strokeStyle = colourOf("--accent")
				c2d.lineWidth = 1.5
				c2d.beginPath()
				c2d.arc(lens.x, lens.y, lens.r, 0, Math.PI * 2)
				c2d.stroke()
				c2d.restore()
			}

			if (now - lastReadout > 100) {
				lastReadout = now
				const cx = Math.max(
					0,
					Math.min(cols - 1, Math.floor(lens.x / cw)),
				)
				const cy = Math.max(
					0,
					Math.min(rows - 1, Math.floor(lens.y / ch)),
				)
				const l = lum[cy * cols + cx] ?? 0
				readoutRef.current?.(
					`col ${String(cx).padStart(3, "0")} · row ${String(cy).padStart(3, "0")} · lum ${l.toFixed(2).slice(1)}`,
				)
			}
		}

		function frame(now: number) {
			raf = 0
			if (disposed || !visible) return
			if (!steered && !still) drift(now)
			const k = steered ? 0.2 : 0.04
			lens.x += (lens.tx - lens.x) * k
			lens.y += (lens.ty - lens.y) * k
			draw(now)
			if (!still) raf = requestAnimationFrame(frame)
		}
		const kick = () => {
			if (!raf && !disposed)
				raf = requestAnimationFrame(frame)
		}

		const onMove = (event: PointerEvent) => {
			if (event.pointerType !== "mouse") return
			const rect = cv.getBoundingClientRect()
			lens.tx = event.clientX - rect.left
			lens.ty = event.clientY - rect.top
			steered = true
			if (still) {
				lens.x = lens.tx
				lens.y = lens.ty
				kick()
			}
		}
		const onLeave = () => {
			steered = false
		}
		if (fine) {
			track.addEventListener("pointermove", onMove)
			track.addEventListener("pointerleave", onLeave)
		}

		const ro = new ResizeObserver(() => {
			resize()
			kick()
		})
		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting
			if (visible) kick()
		})
		const onVisibility = () => {
			visible = document.visibilityState === "visible"
			if (visible) kick()
		}
		document.addEventListener(
			"visibilitychange",
			onVisibility,
		)

		const image = new Image()
		image.decoding = "async"
		image.src = src
		Promise.all([
			image.decode(),
			document.fonts
				.load('12px "JetBrains Mono"')
				.catch(() => {}),
		])
			.then(() => {
				if (disposed) return
				img = image
				start = performance.now()
				resize()
				ro.observe(cv)
				io.observe(cv)
				cv.dataset.ready = ""
				kick()
			})
			.catch(() => {})

		return () => {
			disposed = true
			cancelAnimationFrame(raf)
			ro.disconnect()
			io.disconnect()
			document.removeEventListener(
				"visibilitychange",
				onVisibility,
			)
			track.removeEventListener("pointermove", onMove)
			track.removeEventListener("pointerleave", onLeave)
		}
	}, [src, trackRef])

	return (
		<canvas
			ref={canvasRef}
			className={className}
			aria-hidden
		/>
	)
}
