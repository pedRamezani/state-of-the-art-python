import { daysBetween } from './format';

/** One run of characters that share a tint. */
export interface FieldRun {
	/** Tint, from 0 (faintest) to 4 (densest). */
	level: number;
	/** The characters. */
	text: string;
}

const RAMP = [' ', '.', ':', '+', '#'] as const;
const SPREAD_DAYS = 9;

/**
 * Produce a repeatable value for one cell, so that every build draws the same field.
 *
 * @param column Column index.
 * @param row Row index.
 * @returns A number from 0 up to 1.
 */
function noise(column: number, row: number): number {
	const value = Math.sin(column * 12.9898 + row * 78.233) * 43_758.5453;
	return value - Math.floor(value);
}

/**
 * Draw release activity as characters. Columns run from a year ago to `now`, and cells are denser
 * near the days on which a package published its latest version.
 *
 * @param releases Release timestamps in ISO 8601 format.
 * @param now Timestamp at the right edge.
 * @param columns Width in characters.
 * @param rows Height in characters.
 * @returns The rows, each split into runs of one tint.
 */
export function drawField(
	releases: readonly string[],
	now: string,
	columns: number,
	rows: number
): FieldRun[][] {
	const ages = releases.map((release) => daysBetween(release, now));
	const activity = Array.from({ length: columns }, (_, column) => {
		const age = ((columns - 1 - column) / (columns - 1)) * 365;
		return ages.reduce((sum, other) => sum + Math.exp(-(((age - other) / SPREAD_DAYS) ** 2)), 0);
	});
	const peak = Math.max(1, ...activity);

	return Array.from({ length: rows }, (_, row) => {
		const runs: FieldRun[] = [];
		activity.forEach((value, column) => {
			const strength = 0.34 + (value / peak) * 0.66;
			const level = Math.min(RAMP.length - 1, Math.floor(noise(column, row) * strength * 6));
			const character = RAMP[level] ?? ' ';
			const last = runs.at(-1);
			if (last?.level === level) last.text += character;
			else runs.push({ level, text: character });
		});
		return runs;
	});
}
