import { createFileRoute } from "@tanstack/react-router"
import { ChannelList } from "#/components/contact/ChannelList"
import { InstagramFeed } from "#/components/contact/InstagramFeed"
import {
	Location,
	MapWindow,
} from "#/components/contact/Location"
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
 * The contact workspace, tiled: the header and every channel on top; below,
 * the map as the big window with the address and the Instagram feed stacked
 * beside it.
 */
function ContactPage() {
	return (
		<PageLayout>
			<div className="grid gap-(--gap-in) lg:grid-cols-12">
				<PageTitle
					title="Contact"
					command="ping compsoc"
					subtitle="Connect with our community, attend events, and become part of CompSoc."
					className="lg:col-span-5"
				/>
				<ChannelList className="lg:col-span-7" />

				<Location className="lg:col-span-4 lg:col-start-9 lg:row-start-2" />
				<MapWindow className="lg:col-span-8 lg:col-start-1 lg:row-span-2 lg:row-start-2" />
				<InstagramFeed className="lg:col-span-4 lg:col-start-9 lg:row-start-3" />
			</div>
		</PageLayout>
	)
}
