import {
	Check,
	Copy,
	ExternalLink,
	type LucideIcon,
	Mail,
	UserPlus,
} from "lucide-react"
import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { cn } from "#/lib/utils"

export const EMAIL = "compsoc@socs.universityofgalway.ie"

type Channel = {
	name: string
	icon:
		| LucideIcon
		| React.ComponentType<{ className?: string }>
	/** The address or handle, set in mono. */
	value: ReactNode
	/** A short line saying what it's for. */
	about: string
	/** What a tap does, shown as the card's action. */
	action: string
	/** The one primary action in the list (solid accent). */
	primary?: boolean
} /** Opens in a new tab. */ & (
	| { href: string; copy?: never }
	/** Copies this text on tap. */
	| { copy: string; href?: never }
)

/** Every way to reach us, one card each. */
const CHANNELS: ReadonlyArray<Channel> = [
	{
		name: "Email",
		icon: Mail,
		// Breaks only between the address's parts, never mid-word.
		value: (
			<>
				compsoc@
				<wbr />
				socs.
				<wbr />
				universityofgalway.ie
			</>
		),
		about: "Questions, sponsorship and anything formal.",
		action: "Copy",
		copy: EMAIL,
	},
	{
		name: "Discord",
		icon: DiscordIcon,
		value: "discord.compsoc.ie",
		about: "Where members chat, day to day.",
		action: "Open",
		href: "https://discord.compsoc.ie/",
	},
	{
		name: "Instagram",
		icon: InstagramIcon,
		value: "@compsocgalway",
		about: "Event announcements and photos.",
		action: "Open",
		href: "https://instagram.com/compsocgalway/",
	},
	{
		name: "Join on YourSpace",
		icon: UserPlus,
		value: (
			<>
				socs.universityofgalway.ie/
				<wbr />
				societies/compsoc
			</>
		),
		about: "Become a member through the university.",
		action: "Join",
		primary: true,
		href: "https://socs.universityofgalway.ie/societies/compsoc",
	},
]

/** Every way to reach us, as large tappable cards. */
export function ChannelList({
	className,
}: {
	className?: string
}) {
	return (
		<section
			aria-labelledby="contact-channels"
			className={className}
		>
			<h2
				id="contact-channels"
				className="heading-2 text-foreground-light"
			>
				Get in touch
			</h2>
			<ul className="mt-6 grid list-none gap-3 md:grid-cols-2 md:gap-4">
				{CHANNELS.map((channel) => (
					<li key={channel.name} className="flex">
						<ChannelCard channel={channel} />
					</li>
				))}
			</ul>
		</section>
	)
}

const cardClass =
	"group/card grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-4 rounded-(--radius) border-2 border-border bg-card p-4 text-left outline-none transition-colors duration-200 hover:border-accent/60 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-ring md:p-5"

function ChannelCard({ channel }: { channel: Channel }) {
	const {
		name,
		icon: Icon,
		value,
		about,
		action,
		primary,
	} = channel
	const [copied, setCopied] = useState(false)
	const timer = useRef<ReturnType<typeof setTimeout>>(null)

	useEffect(
		() => () => {
			if (timer.current) clearTimeout(timer.current)
		},
		[],
	)

	const copy = useCallback((text: string) => {
		navigator.clipboard.writeText(text)
		setCopied(true)
		if (timer.current) clearTimeout(timer.current)
		timer.current = setTimeout(() => setCopied(false), 2000)
	}, [])

	const isCopy = channel.copy !== undefined
	const ActionIcon = isCopy
		? copied
			? Check
			: Copy
		: ExternalLink

	const body = (
		<>
			<span
				aria-hidden
				className="flex size-11 items-center justify-center self-start rounded-md border-2 border-border text-accent transition-colors duration-200 group-hover/card:border-accent/60"
			>
				<Icon className="size-5" />
			</span>
			<span className="min-w-0">
				<span className="block font-semibold text-foreground-light">
					{name}
				</span>
				<span className="mt-0.5 block font-mono text-foreground text-sm [overflow-wrap:anywhere]">
					{value}
				</span>
				<span className="mt-1 block text-muted-foreground text-sm leading-snug">
					{about}
				</span>
			</span>
			<span
				aria-hidden
				className={cn(
					"inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-3 font-semibold text-sm transition-colors duration-200 max-sm:px-0",
					primary
						? "bg-accent text-background group-hover/card:bg-border-accent"
						: "border-2 border-border text-foreground group-hover/card:border-accent group-hover/card:text-accent",
					copied && "border-accent text-accent",
				)}
			>
				<ActionIcon className="size-4 shrink-0" />
				<span className="max-sm:hidden">
					{copied ? "Copied" : action}
				</span>
			</span>
		</>
	)

	const { copy: text } = channel
	if (text !== undefined) {
		return (
			<button
				type="button"
				onClick={() => copy(text)}
				className={cardClass}
			>
				{body}
				<span className="sr-only" aria-live="polite">
					{copied
						? "Email address copied"
						: "Copy email address"}
				</span>
			</button>
		)
	}

	return (
		<a
			href={channel.href}
			target="_blank"
			rel="noopener noreferrer"
			className={cardClass}
		>
			{body}
			<span className="sr-only">(opens in a new tab)</span>
		</a>
	)
}
