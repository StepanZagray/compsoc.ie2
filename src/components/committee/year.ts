/** "25-26" -> "25–26", set with an en dash. */
export function formatYear(year: string) {
	return year.replace("-", "–")
}

/** "25-26" -> "2025–26". */
export function fullYear(year: string) {
	return `20${formatYear(year)}`
}
