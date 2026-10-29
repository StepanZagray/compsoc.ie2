import { createFileRoute } from "@tanstack/react-router"
import AboutSection from "#/components/sections/Home/AboutSection"
import ArchiveSection from "#/components/sections/Home/ArchiveSection"
import HeroSection from "#/components/sections/Home/HeroSection"
import InfographicSection from "#/components/sections/Home/InfographicSection"
import MembershipSection from "#/components/sections/Home/MembershipSection"
import { DEFAULT_TITLE, seo } from "#/lib/seo"

export const Route = createFileRoute("/")({
	component: HomePage,
	head: () =>
		seo({
			title: DEFAULT_TITLE,
			path: "/",
		}),
})

function HomePage() {
	return (
		<main className="flex w-full flex-col text-foreground">
			<HeroSection />
			<ArchiveSection />
			<MembershipSection />
			<AboutSection />
			<InfographicSection />
		</main>
	)
}
