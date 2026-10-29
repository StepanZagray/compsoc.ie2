import { createFileRoute } from "@tanstack/react-router"
import { useRef } from "react"
import { ChannelList } from "#/components/contact/ChannelList"
import { InstagramFeed } from "#/components/contact/InstagramFeed"
import { Location } from "#/components/contact/Location"
import { SectionHead } from "#/components/sections/Home/AboutSection"
import { PageTitle } from "#/components/ui/page-title"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import { PageLayout } from "#/layouts"
import { seo } from "#/lib/seo"

export const Route = createFileRoute("/(menu)/contact")({
	component: ContactPage,
	head: () =>
		seo({
			title: "Contact | CompSoc",
			description:
				"Get in touch with CompSoc, the University of Galway Computer Society, by email, Discord or Instagram, or find us on campus.",
			path: "/contact",
		}),
})

function ContactPage() {
	const channelsRef = useRef<HTMLElement>(null)
	const locationRef = useRef<HTMLElement>(null)
	const instagramRef = useRef<HTMLElement>(null)
	useWindowEnter(channelsRef, 0.12)
	useWindowEnter(locationRef, 0.12)
	useWindowEnter(instagramRef, 0.12)

	return (
		<PageLayout className="pb-12 md:pb-20">
			<PageTitle
				title="Contact"
				accent="say hello"
				index="05"
				command="ping compsoc"
				subtitle="Connect with our community, attend events, and become part of CompSoc."
			/>

			<section
				ref={channelsRef}
				className="reveal -mt-12 md:-mt-16"
				aria-label="Channels"
			>
				<ChannelList />
			</section>

			<section
				ref={locationRef}
				className="reveal mt-12 md:mt-24"
				aria-labelledby="contact-location"
			>
				<SectionHead
					index="05.1"
					title="Location"
					command="whereis compsoc"
				/>
				<div className="mt-10 md:mt-16">
					<Location />
				</div>
			</section>

			<section
				ref={instagramRef}
				className="reveal mt-12 md:mt-24"
				aria-label="Instagram"
			>
				<SectionHead
					index="05.2"
					title="Feed"
					command="tail -f @compsocgalway"
				/>
				<div className="mt-10 md:mt-16">
					<InstagramFeed />
				</div>
			</section>
		</PageLayout>
	)
}
