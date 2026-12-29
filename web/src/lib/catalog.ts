import type { Catalog, CatalogPackage, Category, Job, StackGroup } from './data/types';

/** A package without its snippet, small enough to send with every list. */
export type PackageSummary = Omit<CatalogPackage, 'snippet'>;

/** A pick with its package resolved. */
export interface ResolvedPick extends PackageSummary {
	/** When to choose it over the other pick, or `null` if it is the only one. */
	when: string | null;
}

/** An alternative with its package resolved. */
export interface ResolvedAlternative {
	/** The alternative package. */
	package: PackageSummary;
	/** When to prefer it. */
	when: string;
}

/** A job with all its packages resolved. */
export interface ResolvedJob {
	/** Job slug. */
	id: string;
	/** What the reader wants to do. */
	title: string;
	/** Why the pick wins, or how two picks differ. */
	reason: string;
	/** When the picks were last checked, as an ISO 8601 date. */
	reviewed: string;
	/** One pick, or two when there is no clear winner. */
	picks: ResolvedPick[];
	/** Other packages and when to prefer them. */
	alternatives: ResolvedAlternative[];
	/** Extra words to find it by, which are not shown. */
	keywords: string[];
}

/** A category with its jobs resolved. */
export interface ResolvedCategory {
	/** Category slug. */
	id: string;
	/** Display name. */
	title: string;
	/** One sentence that introduces it. */
	description: string;
	/** The jobs in display order. */
	jobs: ResolvedJob[];
}

/** The packages of a stack that one command installs. */
export interface ResolvedStackGroup {
	/** How they are installed. */
	kind: StackGroup['kind'];
	/** The packages and what they are for. */
	items: { package: PackageSummary; purpose: string }[];
	/** Command to paste into a terminal. */
	command: string;
}

/** The packages for one kind of project. */
export interface ResolvedStack {
	/** Stack slug. */
	id: string;
	/** The kind of project. */
	title: string;
	/** What the reader ends up with. */
	description: string;
	/** Its packages by the way they are installed. */
	groups: ResolvedStackGroup[];
}

/** Where a package appears, for its own page. */
export interface PackageUse {
	/** The job. */
	job: ResolvedJob;
	/** Why to use the package for this job. */
	reason: string;
	/** Whether the package is a pick rather than an alternative. */
	isPick: boolean;
}

/**
 * Find a package's summary.
 *
 * @param catalog The catalog.
 * @param id Package slug.
 * @returns The package without its snippet.
 * @throws {Error} If the package does not exist.
 */
function summarize(catalog: Catalog, id: string): PackageSummary {
	const found = catalog.packages.find((item) => item.id === id);
	if (!found) throw new Error(`Unknown package: ${id}`);
	const { snippet, ...summary } = found;
	return summary;
}

/**
 * Replace a job's package slugs with packages.
 *
 * @param catalog The catalog.
 * @param job The job as exported.
 * @returns The resolved job.
 */
function resolveJob(catalog: Catalog, job: Job): ResolvedJob {
	return {
		id: job.id,
		title: job.title,
		reason: job.reason,
		reviewed: job.reviewed,
		picks: job.picks.map((pick) => ({ ...summarize(catalog, pick.package), when: pick.when })),
		alternatives: job.alternatives.map((alternative) => ({
			package: summarize(catalog, alternative.package),
			when: alternative.when
		})),
		keywords: job.keywords
	};
}

/**
 * Resolve every category of the catalog.
 *
 * @param catalog The catalog.
 * @returns Categories in display order.
 */
export function resolveCategories(catalog: Catalog): ResolvedCategory[] {
	return catalog.categories.map((category: Category) => ({
		id: category.id,
		title: category.title,
		description: category.description,
		jobs: category.jobs.map((job) => resolveJob(catalog, job))
	}));
}

/**
 * Resolve every starter stack of the catalog.
 *
 * @param catalog The catalog.
 * @returns Stacks in display order.
 */
export function resolveStacks(catalog: Catalog): ResolvedStack[] {
	return catalog.stacks.map(({ id, title, description, groups }) => ({
		id,
		title,
		description,
		groups: groups.map(({ kind, packages, command }) => ({
			kind,
			items: packages.map((item) => ({
				package: summarize(catalog, item.package),
				purpose: item.purpose
			})),
			command
		}))
	}));
}

/**
 * List the jobs a package is good for, picks first.
 *
 * @param categories Resolved categories.
 * @param id Package slug.
 * @returns Where the package appears.
 */
export function findUses(categories: readonly ResolvedCategory[], id: string): PackageUse[] {
	const uses = categories.flatMap((category) =>
		category.jobs.flatMap((job): PackageUse[] => {
			const pick = job.picks.find((item) => item.id === id);
			if (pick) {
				const reason = pick.when ? `${pick.when} ${job.reason}` : job.reason;
				return [{ job, reason, isPick: true }];
			}
			const alternative = job.alternatives.find((item) => item.package.id === id);
			return alternative ? [{ job, reason: alternative.when, isPick: false }] : [];
		})
	);
	return uses.sort((a, b) => Number(b.isPick) - Number(a.isPick));
}
