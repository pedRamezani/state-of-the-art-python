const DAY = 86_400_000;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	timeZone: 'UTC'
});

const starFormat = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

/**
 * Format an ISO timestamp as a short date.
 *
 * @param iso Timestamp in ISO 8601 format.
 * @returns A date such as `24 Nov 2026`.
 */
export function formatDate(iso: string): string {
	return dateFormat.format(new Date(iso));
}

/**
 * Format a star count compactly.
 *
 * @param stars Number of GitHub stars.
 * @returns A number such as `44.5K`.
 */
export function formatStars(stars: number): string {
	return starFormat.format(stars);
}

/**
 * Join names as in a sentence.
 *
 * @param names The names.
 * @param word The word before the last name.
 * @returns A list such as `ty or Pyrefly`, or an empty string without names.
 */
export function joinNames(names: string[], word: 'and' | 'or'): string {
	const type = word === 'and' ? 'conjunction' : 'disjunction';
	return new Intl.ListFormat('en-GB', { type }).format(names);
}

/**
 * Count the whole days between two timestamps.
 *
 * @param from Earlier ISO 8601 timestamp.
 * @param to Later ISO 8601 timestamp.
 * @returns Whole days, never below zero.
 */
export function daysBetween(from: string, to: string): number {
	return Math.max(0, Math.floor((Date.parse(to) - Date.parse(from)) / DAY));
}
