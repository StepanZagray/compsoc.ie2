import type { EventType } from "#/services/events"

/** Events happen in Galway, so dates read in Irish time wherever you are. */
const TIME_ZONE = "Europe/Dublin"

const partsFormat = new Intl.DateTimeFormat("en-IE", {
	timeZone: TIME_ZONE,
	day: "2-digit",
	month: "short",
	year: "numeric",
	weekday: "short",
})

const timeFormat = new Intl.DateTimeFormat("en-IE", {
	timeZone: TIME_ZONE,
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23",
})

function parts(date: Date) {
	const get = (type: Intl.DateTimeFormatPartTypes) =>
		partsFormat
			.formatToParts(date)
			.find((part) => part.type === type)?.value ?? ""
	return {
		day: get("day"),
		month: get("month").replace(".", "").slice(0, 3),
		year: get("year"),
		weekday: get("weekday").replace(".", "").slice(0, 3),
	}
}

/** The pieces an index row shows: a day, a month and year, a weekday and times. */
export function eventDate(event: EventType) {
	const start = new Date(event.StartDatetime)
	const end = new Date(event.EndDatetime)
	const s = parts(start)
	const e = parts(end)
	const sameDay =
		s.day === e.day &&
		s.month === e.month &&
		s.year === e.year
	const sameMonth = s.month === e.month && s.year === e.year
	return {
		day:
			sameDay || !sameMonth ? s.day : `${s.day}–${e.day}`,
		month: s.month,
		year: s.year,
		weekday: sameDay
			? s.weekday
			: `${s.weekday}–${e.weekday}`,
		/** Multi-day events in different months spell out the end date. */
		span: sameMonth ? null : `until ${e.day} ${e.month}`,
		time: `${timeFormat.format(start)}–${timeFormat.format(end)}`,
		iso: event.StartDatetime,
	}
}

/** The year an event is filed under in the archive (its start, in Irish time). */
export function eventYear(event: EventType) {
	return parts(new Date(event.StartDatetime)).year
}
