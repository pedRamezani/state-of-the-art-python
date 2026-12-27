import type { InstallCommand } from './data/types';

const KEY = 'installers';

/**
 * Labels the reader chose, latest first. Packages offer different installers, so an earlier choice
 * still counts where the latest one is missing: Windows on uv's page keeps pip on the others.
 */
let chosen = $state.raw<string[]>([]);

/** Read the choices of earlier visits. */
export function restoreInstallers(): void {
	try {
		const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		if (Array.isArray(stored)) chosen = stored.filter((label) => typeof label === 'string');
	} catch {
		// Storage is blocked or damaged, so the choices made since the page loaded still count.
	}
}

/**
 * Find the command to show.
 *
 * @param commands The commands, the recommended one first.
 * @returns The latest choice that is on offer, or the recommended command.
 */
export function findInstaller(commands: readonly InstallCommand[]): InstallCommand | undefined {
	for (const label of chosen) {
		const command = commands.find((item) => item.label === label);
		if (command) return command;
	}
	return commands[0];
}

/**
 * Choose an installer and remember it.
 *
 * @param label Label of the installer.
 */
export function chooseInstaller(label: string): void {
	chosen = [label, ...chosen.filter((item) => item !== label)];
	try {
		localStorage.setItem(KEY, JSON.stringify(chosen));
	} catch {
		// Storage is blocked, so the choice lasts until the page is reloaded.
	}
}
