import type { CSSProperties } from "react"

const at = (i: number) => ({ "--i": i }) as CSSProperties

/**
 * The Instagram embed, kept secondary: a note in the label column and the
 * feed in a quiet hairline frame.
 */
export function InstagramFeed() {
	return (
		<div className="grid gap-8 md:grid-cols-12 md:gap-6">
			<div
				className="fade-up self-start md:sticky md:top-28 md:col-span-4"
				style={at(0)}
			>
				<h2 className="heading-2 text-foreground-light">
					Latest on{" "}
					<span className="display-accent text-[1.25em] text-accent">
						Instagram
					</span>
				</h2>
				<p className="mt-4 max-w-xs text-[0.9375rem] text-muted-foreground leading-relaxed">
					Photos from our events and workshops, posted by{" "}
					<a
						href="https://instagram.com/compsocgalway/"
						target="_blank"
						rel="noopener noreferrer"
						className="text-foreground-light text-link transition-colors hover:text-accent"
					>
						@compsocgalway
					</a>
					.
				</p>
			</div>

			<div
				className="fade-up md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-8"
				style={at(1)}
			>
				{/* The embed is Instagram's fixed layout: a header, a 3-column
				    grid of two rows, then a "View full profile" footer. The
				    frame is sized to all of it (2/3 of its width plus ~196px,
				    ~223px from 480px wide) so it never scrolls, and this box
				    crops it where the grid ends (~147px / ~157px + 2/3 width,
				    measured), so the frame ends on the photos. The embed's
				    header links to the profile. */}
				<div className="@container overflow-hidden rounded-sm border border-border bg-muted">
					<div className="@min-[480px]:h-[calc(157px+66.667cqw)] h-[calc(147px+66.667cqw)] overflow-hidden">
						<iframe
							title="CompSoc Galway on Instagram"
							src="https://www.instagram.com/compsocgalway/embed/"
							className="block @min-[480px]:h-[calc(225px+66.667cqw)] h-[calc(198px+66.667cqw)] w-full border-0"
							loading="lazy"
							allow="clipboard-write; encrypted-media; picture-in-picture"
							referrerPolicy="strict-origin-when-cross-origin"
						/>
					</div>
				</div>
				<p className="label mt-3 flex justify-between text-muted-foreground">
					<span>@compsocgalway</span>
					<span>fig. 02</span>
				</p>
			</div>
		</div>
	)
}
