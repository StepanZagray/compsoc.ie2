import { Prompt, Window } from "#/components/ui/window"

const PROFILE = "https://instagram.com/compsocgalway/"

/** The Instagram embed, kept secondary: a small window beside the map. */
export function InstagramFeed({
	className,
}: {
	className?: string
}) {
	return (
		<Window
			title="firefox — instagram.com/compsocgalway"
			aria-label="Instagram"
			className={className}
			bodyClassName="flex flex-col"
		>
			<div className="p-5 pb-4 md:p-6 md:pb-4">
				<Prompt command="tail -f @compsocgalway" />
				<p className="mt-3 text-[0.9375rem] text-muted-foreground leading-relaxed">
					Photos from our events and workshops, posted by{" "}
					<a
						href={PROFILE}
						target="_blank"
						rel="noopener noreferrer"
						className="text-foreground-light underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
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
			<div className="@container mt-auto overflow-hidden rounded-b-[calc(var(--radius)-2px)] border-border border-t-2 bg-muted">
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
		</Window>
	)
}
