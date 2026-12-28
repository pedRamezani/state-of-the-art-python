/**
 * Check whether shortcuts use the Command key. The code editor makes the same distinction.
 *
 * @returns True on Apple devices.
 */
export function isMac(): boolean {
	return /Mac|iP(hone|[oa]d)/.test(navigator.platform);
}
