/**
 * Dates as the site prints them, always in Irish time whatever the visitor's
 * or the build machine's zone is. Strings are assembled from parts rather
 * than taken whole from Intl, whose punctuation differs between engines and
 * would make prerendered HTML disagree with the client.
 */
const parts = new Intl.DateTimeFormat("en-IE", {
	timeZone: "Europe/Dublin",
	weekday: "short",
	day: "2-digit",
	month: "short",
	year: "numeric",
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23",
})

export type DateParts = {
	weekday: string
	day: string
	month: string
	year: string
	time: string
}

export function dateParts(iso: string): DateParts {
	const out: Record<string, string> = {}
	for (const part of parts.formatToParts(new Date(iso))) {
		out[part.type] = part.value
	}
	return {
		weekday: out.weekday,
		day: out.day,
		// en-IE abbreviates September to four letters; columns want three.
		month: out.month.slice(0, 3),
		year: out.year,
		time: `${out.hour}:${out.minute}`,
	}
}

/** "Mon 16 Nov" */
export function shortDate(iso: string): string {
	const { weekday, day, month } = dateParts(iso)
	return `${weekday} ${Number(day)} ${month}`
}

/** A room or a venue: the first part of the society calendar's address. */
export function shortLocation(location: string): string {
	return location.split(",")[0].trim()
}
