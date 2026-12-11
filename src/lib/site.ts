/**
 * Facts about the society that more than one page states: where to join, how
 * to reach us, and the order of the pages.
 */

export const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"
export const INSTAGRAM_URL =
	"https://instagram.com/compsocgalway/"
export const DISCORD_URL = "https://discord.compsoc.ie/"
export const EMAIL = "compsoc@socs.universityofgalway.ie"
export const ACCOUNTS_EMAIL = "accounts@compsoc.ie"
export const SOCS_CALENDAR_URL =
	"https://socs.universityofgalway.ie/calendar.php?ownerID=MzA="

/**
 * Every page is a workspace on the same desktop, in this order. `link` is the
 * path as the app compares it, `to` the trailing-slash form links point at
 * (see router.tsx). The bar lists them in this order.
 */
export const WORKSPACES = [
	{ text: "Home", link: "/", to: "/" },
	{
		text: "Events",
		link: "/events",
		to: "/events/",
	},
	{
		text: "Account",
		link: "/account",
		to: "/account/",
	},
	{
		text: "Committee",
		link: "/committee",
		to: "/committee/",
	},
	{
		text: "Contact",
		link: "/contact",
		to: "/contact/",
	},
	{
		text: "Constitution",
		link: "/constitution",
		to: "/constitution/",
	},
] as const
