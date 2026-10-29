import { createFileRoute } from "@tanstack/react-router"
import AboutSection from "#/components/sections/Home/AboutSection"
import HeroSection from "#/components/sections/Home/HeroSection"
import InfographicSection from "#/components/sections/Home/InfographicSection"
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
			<AboutSection />
			<InfographicSection />
		</main>
	)
}
