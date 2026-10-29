import { createFileRoute } from "@tanstack/react-router"
import { useEffect } from "react"
import { ConstitutionDocument } from "#/components/constitution/ConstitutionDocument"
import { PageTitle } from "#/components/ui/page-title"
import { PageLayout } from "#/layouts"
import { seo } from "#/lib/seo"

export const Route = createFileRoute(
	"/(other)/constitution",
)({
	component: RouteComponent,
	head: () =>
		seo({
			title: "Constitution | CompSoc",
			description:
				"The constitution of CompSoc, the Computer Society of University of Galway, as ratified by the University Societies Coordination Group.",
			path: "/constitution",
		}),
})

function RouteComponent() {
	useEffect(() => {
		// Open at the top, unless linked straight to an article.
		if (window.location.hash) return
		window.scrollTo({
			top: 0,
			left: 0,
			behavior: "instant",
		})
	}, [])
	return (
		<PageLayout className="pb-12 md:pb-20">
			<PageTitle
				title="Constitution"
				accent="of the Society"
				index="—"
				command="less constitution.md"
				subtitle="Everything CompSoc does is set down here, as ratified by the USCG (the University Societies Coordination Group) on 27th May, 2022."
			/>
			<ConstitutionDocument />
		</PageLayout>
	)
}
