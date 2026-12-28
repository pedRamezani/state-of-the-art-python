/** Id of the search field on the homepage, and the fragment that leads to it. */
export const SEARCH_ID = 'search';

/**
 * Move to the search field, with the results in view below it.
 *
 * @returns False if this page has no search field.
 */
export function focusSearch(): boolean {
	const field = document.getElementById(SEARCH_ID);
	if (!field) return false;
	field.closest('form')?.scrollIntoView();
	field.focus({ preventScroll: true });
	return true;
}
