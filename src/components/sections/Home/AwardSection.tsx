import { Link } from "@tanstack/react-router"
import { Pane } from "#/components/ui/window"
import { Heading, Output, PromptBack } from "./tiles"

/**
 * The award the society won, and what it was for: the second pane of
 * home's tmux window, beside about.md.
 */
const AwardSection = () => (
	<Pane id="award" command="cat award.md">
		<Output>
			<Heading id="award-title">Best Intervarsity</Heading>
			<p className="max-w-[68ch] text-muted-foreground">
				BICS National Awards 2025, for the Capture the Flag
				intervarsity we hosted: a hacking contest between
				college teams on challenges our committee wrote.
			</p>
			<p>
				<Link
					to="/events/"
					search={{ q: "ctf" }}
					className="link-arrow home-link"
				>
					Every CTF in the archive
				</Link>
			</p>
			<PromptBack idle />
		</Output>
	</Pane>
)

export default AwardSection
