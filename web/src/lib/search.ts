import type { KnownPackage } from './data/types';
import type { PackageSummary, ResolvedCategory, ResolvedJob } from './catalog';

/** How much a match counts, by the text it was found in. */
const WEIGHT = { description: 1, keyword: 2, alternative: 3, title: 4 } as const;

/** Words that say nothing about the job, as in "how to make a website". */
const FILLERS = new Set(
	(
		'a an and do for how i in is my of on or the to with ' +
		'alternative alternatives instead vs build create make library package packages python'
	).split(' ')
);

/** Shortest word that also finds longer words when it exists itself, so that "pip" skips "pipelines". */
const MIN_PREFIX = 4;

/** Shortest word in which a typo is tolerated. */
const MIN_TYPO = 5;

/** Shortest word in which a replaced letter is tolerated, so that "audio" does not become "audit". */
const MIN_REPLACED = 6;

/** A package the reader already uses, compared with a pick. */
export interface Comparison {
	/** The reader's package. */
	known: KnownPackage;
	/** The pick it is compared with. */
	pick: PackageSummary;
}

/** What a search found. */
export interface SearchResult {
	/** Matching jobs, best match first. */
	jobs: ResolvedJob[];
	/** How many jobs match in each category, by its slug, whichever category is searched. */
	counts: Record<string, number>;
	/** Comparisons for well-known packages named in the query. */
	comparisons: Comparison[];
	/** Whether a word was only found by allowing for a typo. */
	isApproximate: boolean;
	/** If no job matches every word, the jobs that match some of them. */
	suggestions: ResolvedJob[];
}

/** A job with its searchable words. */
interface Entry {
	/** The job. */
	job: ResolvedJob;
	/** The category it belongs to. */
	categoryId: string;
	/** Words by the weight of a match. */
	fields: { weight: number; words: string[] }[];
}

/**
 * Split text into lower-case words.
 *
 * @param text Any text.
 * @returns The words in order.
 */
function split(text: string): string[] {
	return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

/**
 * Remove a plural "s", so that "chart" and "charts" count as the same word.
 *
 * @param word A lower-case word.
 * @returns The word without it.
 */
function toSingular(word: string): string {
	return word.length > 3 ? word.replace(/(?<!s)s$/, '') : word;
}

/**
 * Tell whether a word is a small typo of another: one letter added, left out or swapped with its
 * neighbour, or replaced in a longer word. The first letter has to be right.
 *
 * @param typed The word that may contain a typo.
 * @param word The correct word.
 * @returns Whether it could be a typo.
 */
function isTypo(typed: string, word: string): boolean {
	if (typed.length < MIN_TYPO || !word.startsWith(typed.charAt(0))) return false;
	let start = 0;
	while (start < typed.length && typed[start] === word[start]) start++;
	const [a, b] = [typed.slice(start), word.slice(start)];
	return (
		a.slice(1) === b ||
		a === b.slice(1) ||
		(a.length > 1 && a.charAt(1) + a.charAt(0) + a.slice(2) === b) ||
		(typed.length >= MIN_REPLACED && a.slice(1) === b.slice(1))
	);
}

/**
 * List a job's searchable words.
 *
 * @param category The job's category.
 * @param job The job.
 * @param known Well-known packages that lead to this job.
 * @returns The entry to search in.
 */
function createEntry(category: ResolvedCategory, job: ResolvedJob, known: KnownPackage[]): Entry {
	const alternatives = job.alternatives.map((item) => item.package);
	const describe = (item: PackageSummary): string[] => [
		item.summary,
		...item.built_with,
		item.stdlib ? 'standard library' : ''
	];
	const fields: [number, string[]][] = [
		[WEIGHT.title, [job.title, ...job.picks.map((item) => item.name), ...known.flatMap(listNames)]],
		[WEIGHT.alternative, alternatives.map((item) => item.name)],
		[WEIGHT.keyword, job.keywords],
		[
			WEIGHT.description,
			[
				category.title,
				job.reason,
				...job.picks.map((item) => item.when ?? ''),
				...[...job.picks, ...alternatives].flatMap(describe)
			]
		]
	];
	return {
		job,
		categoryId: category.id,
		fields: fields.map(([weight, texts]) => ({ weight, words: split(texts.join(' ')) }))
	};
}

/**
 * List the names a well-known package goes by.
 *
 * @param known The package.
 * @returns Its names.
 */
function listNames(known: KnownPackage): string[] {
	return [known.name, known.id, ...known.aliases];
}

/** How to look for one word of a query. */
interface Matcher {
	/** Score a job, 0 if it does not match. */
	score: (entry: Entry) => number;
	/** Whether the word names a package that goes by these names. */
	names: (names: string[]) => boolean;
	/** Whether the word was only found by allowing for a typo. */
	isTypo: boolean;
}

/**
 * Decide how to look for a word: exactly if it exists, as the start of longer words if it is long
 * enough or does not exist, and with a typo only if nothing else is found.
 *
 * @param word A word of the query.
 * @param entries The jobs to search in.
 * @returns The way to look for it.
 */
function createMatcher(word: string, entries: readonly Entry[]): Matcher {
	const isExact = (candidate: string): boolean => toSingular(candidate) === toSingular(word);
	const isStart = (candidate: string): boolean => candidate.startsWith(word);
	const isClose = (candidate: string): boolean => isTypo(word, candidate);
	const exists = (test: (candidate: string) => boolean): boolean =>
		entries.some((entry) => entry.fields.some(({ words }) => words.some(test)));

	const allowsTypo = !exists((candidate) => isExact(candidate) || isStart(candidate));
	const isWhole = !allowsTypo && word.length < MIN_PREFIX && exists(isExact);
	const test = (candidate: string): boolean =>
		allowsTypo ? isClose(candidate) : isExact(candidate) || (!isWhole && isStart(candidate));
	return {
		isTypo: allowsTypo,
		// The first few letters could still become any package.
		names: (names) => names.some(word.length < MIN_PREFIX ? isExact : test),
		score: ({ fields }) =>
			Math.max(
				0,
				...fields
					.filter(({ weight }) => !allowsTypo || weight > WEIGHT.description)
					.filter(({ words }) => words.some(test))
					// A whole word beats the start of one, but never a better field.
					.map(({ weight, words }) => weight + (words.some(isExact) ? 0.5 : 0))
			)
	};
}

/**
 * Find the jobs that match every word of a query, best match first.
 *
 * Titles and package names count more than keywords, and keywords more than descriptions. Equally
 * good matches stay in catalog order.
 *
 * @param categories Resolved categories.
 * @param known Well-known packages that are not in the catalog.
 * @param query Text typed by the reader.
 * @param categoryId Category to search in, or an empty string for all of them.
 * @returns The matching jobs, or suggestions if there are none.
 */
export function searchJobs(
	categories: readonly ResolvedCategory[],
	known: readonly KnownPackage[],
	query: string,
	categoryId: string
): SearchResult {
	const entries = categories.flatMap((category) =>
		category.jobs.map((job) =>
			createEntry(
				category,
				job,
				known.filter((item) => item.job === job.id)
			)
		)
	);
	const typed = split(query);
	const meaningful = typed.filter((word) => !FILLERS.has(word));
	const matchers = (meaningful.length > 0 ? meaningful : typed).map((word) =>
		createMatcher(word, entries)
	);
	const scored = entries
		.map((entry) => {
			const scores = matchers.map((matcher) => matcher.score(entry));
			return {
				job: entry.job,
				categoryId: entry.categoryId,
				isMatch: scores.every((score) => score > 0),
				isClose: scores.some((score) => score >= WEIGHT.keyword),
				score: scores.reduce((sum, score) => sum + score, 0)
			};
		})
		.sort((a, b) => b.score - a.score);
	const ranked = scored.filter((item) => !categoryId || item.categoryId === categoryId);

	const jobs = ranked.filter((item) => item.isMatch).map((item) => item.job);
	return {
		jobs,
		counts: Object.fromEntries(
			categories.map(({ id }) => [
				id,
				scored.filter((item) => item.isMatch && item.categoryId === id).length
			])
		),
		comparisons: known.flatMap((item) => {
			const names = split(listNames(item).join(' '));
			const pick = jobs
				.find((job) => job.id === item.job)
				?.picks.find((candidate) => candidate.id === item.pick);
			return pick && matchers.some((matcher) => matcher.names(names))
				? [{ known: item, pick }]
				: [];
		}),
		isApproximate: jobs.length > 0 && matchers.some((matcher) => matcher.isTypo),
		suggestions:
			jobs.length > 0
				? []
				: ranked
						.filter((item) => item.isClose)
						.slice(0, 3)
						.map((item) => item.job)
	};
}
