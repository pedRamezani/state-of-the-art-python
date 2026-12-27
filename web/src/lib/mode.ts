/** A colour mode. */
export type Mode = 'light' | 'dark';

const KEY = 'mode';

/**
 * Read the mode the system asks for.
 *
 * @returns The system's mode.
 */
function systemMode(): Mode {
	return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Read the mode the page shows.
 *
 * @returns The reader's choice, or the system's mode without one.
 */
export function currentMode(): Mode {
	const chosen = document.documentElement.dataset.mode;
	return chosen === 'light' || chosen === 'dark' ? chosen : systemMode();
}

/**
 * Show a mode and remember it. Choosing the system's mode forgets the choice, so that the page
 * follows the system again.
 *
 * @param mode The mode to show.
 */
export function chooseMode(mode: Mode): void {
	const followsSystem = mode === systemMode();
	if (followsSystem) delete document.documentElement.dataset.mode;
	else document.documentElement.dataset.mode = mode;
	try {
		if (followsSystem) localStorage.removeItem(KEY);
		else localStorage.setItem(KEY, mode);
	} catch {
		// Storage is blocked, so the choice lasts until the page is reloaded.
	}
}

/**
 * Watch for changes of the system's mode.
 *
 * @param onchange Called after each change.
 * @returns A function that stops watching.
 */
export function watchSystemMode(onchange: () => void): () => void {
	const query = matchMedia('(prefers-color-scheme: dark)');
	query.addEventListener('change', onchange);
	return () => {
		query.removeEventListener('change', onchange);
	};
}
