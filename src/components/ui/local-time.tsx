import { useEffect, useState } from "react"

const format = new Intl.DateTimeFormat("en-IE", {
	hour: "2-digit",
	minute: "2-digit",
	second: "2-digit",
	hour12: false,
	timeZone: "Europe/Dublin",
})

/**
 * The time in Galway, ticking. Prerendered as a placeholder so the server
 * HTML and the first client render agree; the clock starts after hydration.
 */
export function LocalTime({
	className,
}: {
	className?: string
}) {
	const [now, setNow] = useState<string | null>(null)
	useEffect(() => {
		const tick = () => setNow(format.format(new Date()))
		tick()
		const id = setInterval(tick, 1000)
		return () => clearInterval(id)
	}, [])
	return (
		<time className={className} suppressHydrationWarning>
			{now ?? "--:--:--"}
		</time>
	)
}
