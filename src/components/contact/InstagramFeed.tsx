const PROFILE = "https://instagram.com/compsocgalway/"

/** The Instagram embed, kept secondary: a short note beside the feed. */
export function InstagramFeed({
	className,
}: {
	className?: string
}) {
	return (
		<section
			aria-labelledby="contact-instagram"
			className={className}
		>
			<div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
				<div className="lg:col-span-4">
					<h2
						id="contact-instagram"
						className="heading-2 text-foreground-light"
					>
						On Instagram
					</h2>
					<p className="mt-3 max-w-[40ch] text-muted-foreground leading-relaxed">
						Photos from our events and workshops, posted by{" "}
						<a
							href={PROFILE}
							target="_blank"
							rel="noopener noreferrer"
							className="text-foreground-light underline decoration-accent/40 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
						>
							@compsocgalway
						</a>
						.
					</p>
				</div>
				{/* The embed is Instagram's fixed layout: a header, a 3-column
				    grid of two rows, then a "View full profile" footer. The
				    frame is sized to all of it (2/3 of its width plus ~196px,
				    ~223px from 480px wide) so it never scrolls, and this box
				    crops it where the grid ends (~147px / ~157px + 2/3 width,
				    measured), so the frame ends on the photos. The embed's
				    header links to the profile. */}
				<div className="@container w-full max-w-md overflow-hidden rounded-sm border border-border bg-muted lg:col-span-5">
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
			</div>
		</section>
	)
}
