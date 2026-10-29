import {
	ArrowUpRight,
	Check,
	Copy,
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
	/** What a tap does, shown as the row's action. */
	action: string
	/** The one primary action in the list (its action in the accent). */
	primary?: boolean
} /** Opens in a new tab. */ & (
	| { href: string; copy?: never }
	/** Copies this text on tap. */
	| { copy: string; href?: never }
)

/** Every way to reach us, one row each. */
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

/**
 * Every way to reach us, as large hairline rows: the whole row is the tap
 * target. On phones the icon, the name and address, and the action sit in
 * three columns; on desktop the address gets its own mono column.
 */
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
			<ul className="mt-6 list-none border-border border-t md:mt-8">
				{CHANNELS.map((channel) => (
					<li
						key={channel.name}
						className="border-border border-b"
					>
						<ChannelRow channel={channel} />
					</li>
				))}
			</ul>
		</section>
	)
}

const rowClass =
	"group/row grid w-full cursor-pointer grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-x-4 py-5 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)_7rem] md:items-baseline md:gap-x-8 md:py-7"

function ChannelRow({ channel }: { channel: Channel }) {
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
		: ArrowUpRight

	const body = (
		<>
			<Icon
				aria-hidden
				className="mt-1 size-5 text-muted-foreground transition-colors duration-200 group-hover/row:text-accent md:mt-0 md:translate-y-0.5"
			/>
			<span className="min-w-0">
				<span className="block font-display font-semibold text-foreground-light text-xl leading-tight tracking-tight transition-colors duration-200 [font-stretch:112%] group-hover/row:text-accent md:text-[1.75rem]">
					{name}
				</span>
				<span className="mt-1 block font-mono text-foreground text-sm [overflow-wrap:anywhere] md:hidden">
					{value}
				</span>
				<span className="mt-1 block text-muted-foreground text-sm leading-snug md:mt-2 md:text-base">
					{about}
				</span>
			</span>
			<span className="hidden min-w-0 font-mono text-foreground text-sm [overflow-wrap:anywhere] md:block">
				{value}
			</span>
			<span
				aria-hidden
				className={cn(
					"inline-flex min-h-11 items-center justify-end gap-1.5 self-center font-mono text-sm transition-colors duration-200 md:min-h-0 md:self-baseline",
					primary || copied
						? "text-accent"
						: "text-muted-foreground group-hover/row:text-accent",
				)}
			>
				<span className="max-sm:hidden">
					{copied ? "Copied" : action}
				</span>
				<ActionIcon className="size-4 shrink-0" />
			</span>
		</>
	)

	const { copy: text } = channel
	if (text !== undefined) {
		return (
			<button
				type="button"
				onClick={() => copy(text)}
				className={rowClass}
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
			className={rowClass}
		>
			{body}
			<span className="sr-only">(opens in a new tab)</span>
		</a>
	)
}
