import { createFileRoute } from "@tanstack/react-router"
import { HowToSection } from "#/components/account/HowToSection"
import { PerkList } from "#/components/account/PerkList"
import { PageTitle } from "#/components/ui/page-title"
import { PageLayout } from "#/layouts"
import { seo } from "#/lib/seo"

export const Route = createFileRoute("/(menu)/account")({
	component: RouteComponent,
	head: () =>
		seo({
			title: "Member Accounts | CompSoc",
			description:
				"Every CompSoc member gets a free account on our servers, with 5GB of storage, SSH access and email.",
			path: "/account",
		}),
})

function RouteComponent() {
	return (
		<PageLayout>
			<PageTitle
				title="Account"
				accent="on our servers"
				index="03"
				command="ssh you@compsoc.ie"
				subtitle="Every CompSoc member gets free access to an account on our servers: storage, a shell, and an address of their own."
			/>
			<PerkList />
			<HowToSection />
		</PageLayout>
	)
}
