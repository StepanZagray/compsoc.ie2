import { createFileRoute } from "@tanstack/react-router"
import { ChannelList } from "#/components/contact/ChannelList"
import { InstagramFeed } from "#/components/contact/InstagramFeed"
import { Location } from "#/components/contact/Location"
import { PageTitle } from "#/components/ui/page-title"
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

/**
 * Contact: the header, every channel as a large card, where we are with the
 * map, and the Instagram feed last.
 */
function ContactPage() {
	return (
		<PageLayout>
			<PageTitle
				title="Contact"
				command="ping compsoc"
				subtitle="Connect with our community, attend events, and become part of CompSoc."
			/>
			<ChannelList />
			<Location />
			<InstagramFeed />
		</PageLayout>
	)
}
