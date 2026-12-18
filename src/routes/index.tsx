import { createFileRoute } from "@tanstack/react-router"
import { Column, Workspace } from "#/components/desktop"
import AboutSection from "#/components/sections/Home/AboutSection"
import AwardSection from "#/components/sections/Home/AwardSection"
import HeroSection from "#/components/sections/Home/HeroSection"
import { StatusLine, Window } from "#/components/ui/window"
import { DEFAULT_TITLE, seo } from "#/lib/seo"

export const Route = createFileRoute("/")({
	component: HomePage,
	head: () =>
		seo({
			title: DEFAULT_TITLE,
			path: "/",
		}),
})

/**
 * The home workspace: who this is and nothing another page already says.
 * The fastfetch is the whole screen; after it, one tmux window split in
 * two panes: about.md (the society, with the campus in two captioned figures) on
 * two thirds, award.md on one. What's
 * on is `~/events`, the member account `~/account`: home links to them.
 * `src/lib/windows.ts` lists the same windows for the launcher.
 */
function HomePage() {
	return (
		<Workspace label="Home">
			<Column width="full">
				<HeroSection />
			</Column>
			<Column width="full">
				<Window
					id="read"
					title="about"
					panes={["about", "award"]}
					className="tmux home-window"
				>
					<div className="tmux-panes">
						<AboutSection />
						<AwardSection />
					</div>
					<StatusLine
						left={
							<>
								<b>[home]</b> 0:zsh*
							</>
						}
						panes={[
							{ id: "about", label: "about.md" },
							{ id: "award", label: "award.md" },
						]}
					/>
				</Window>
			</Column>
		</Workspace>
	)
}
