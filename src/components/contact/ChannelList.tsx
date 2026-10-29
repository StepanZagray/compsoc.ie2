import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react"
import { Prompt, Window } from "#/components/ui/window"
import { cn } from "#/lib/utils"

export const EMAIL = "compsoc@socs.universityofgalway.ie"

type Channel = {
	/** The channel, as the row's mono key. */
	name: string
	/** The address or handle. */
	value: ReactNode
	/** What a click does, shown as the row's button. */
	action: string
	/** The one primary action in the list (solid accent). */
	primary?: boolean
} /** Opens in a new tab. */ & (
	| { href: string; copy?: never }
	/** Copies this text on click. */
	| { copy: string; href?: never }
)

/** Every way to reach us, one row each. */
const CHANNELS: ReadonlyArray<Channel> = [
	{
		name: "email",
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
		action: "copy",
		copy: EMAIL,
	},
	{
		name: "instagram",
		value: "@compsocgalway",
		action: "open",
		href: "https://instagram.com/compsocgalway/",
	},
	{
		name: "discord",
		value: "discord.compsoc.ie",
		action: "open",
		href: "https://discord.compsoc.ie/",
	},
	{
		name: "yourspace",
		value: (
			<>
				socs.universityofgalway.ie/
				<wbr />
				societies/compsoc
			</>
		),
		action: "join",
		primary: true,
		href: "https://socs.universityofgalway.ie/societies/compsoc",
	},
]

/**
 * A terminal that has just listed every channel: one row each, the channel
 * as a mono key, its address, and what a click does.
 */
export function ChannelList({
	className,
}: {
	className?: string
}) {
	return (
		<Window
			title="kitty — contact --all"
			aria-label="Channels"
			className={className}
			bodyClassName="flex flex-col p-5 md:p-7"
		>
			<Prompt command="contact --all" />
			<ul className="mt-4 list-none md:mt-5">
				{CHANNELS.map((channel) => (
					<li key={channel.name}>
						<ChannelRow channel={channel} />
					</li>
				))}
			</ul>
		</Window>
	)
}

const rowClass =
	"group/row -mx-2 grid w-[calc(100%+1rem)] cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-md px-2 py-3 text-left font-mono text-sm outline-none transition-colors duration-200 hover:bg-muted/70 focus-visible:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[7rem_1fr_auto] "

function ChannelRow({ channel }: { channel: Channel }) {
	const { name, value, action, primary } = channel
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

	const body = (
		<>
			<span className="text-accent">{name}</span>
			<span className="col-start-1 row-start-2 min-w-0 text-foreground [overflow-wrap:anywhere] sm:col-start-2 sm:row-start-1">
				{value}
			</span>
			<span
				aria-hidden
				className={cn(
					"col-start-2 row-span-2 row-start-1 inline-flex h-9 min-w-[4.5rem] items-center justify-center justify-self-end rounded-md px-3 font-semibold text-xs transition-colors duration-200 sm:col-start-3 sm:row-span-1",
					primary
						? "bg-accent text-background group-hover/row:bg-border-accent"
						: "border-2 border-border text-foreground group-hover/row:border-accent group-hover/row:text-accent",
					copied && "border-accent text-accent",
				)}
			>
				{copied ? "copied" : action}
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
