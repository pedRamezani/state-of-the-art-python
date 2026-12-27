import lzString from 'lz-string';

const KEY = '#code=';
/** Longer links get cut off by some of the apps people paste them into. */
const MAX_LINK = 8_000;
/** Compressed text can expand a lot, so the code is limited as well. */
const MAX_CODE = 50_000;

/**
 * Put code into the part of an address that browsers never send to a server.
 *
 * @param code The code.
 * @returns The fragment, or `undefined` if the code is too long for a link.
 */
export function writeFragment(code: string): string | undefined {
	if (code.length > MAX_CODE) return undefined;
	const fragment = KEY + lzString.compressToEncodedURIComponent(code);
	return fragment.length > MAX_LINK ? undefined : fragment;
}

/**
 * Read code from the fragment of an address.
 *
 * @param fragment The fragment, starting with `#`.
 * @returns The code, `undefined` if the fragment holds none, or `null` if it is damaged or too long.
 */
export function readFragment(fragment: string): string | null | undefined {
	if (!isCodeFragment(fragment)) return undefined;
	if (fragment.length > MAX_LINK) return null;
	try {
		// Some apps escape the plus signs.
		fragment = decodeURIComponent(fragment);
	} catch {
		return null;
	}
	const text = fragment.slice(KEY.length);
	// The library's types leave out that it returns null for damaged text.
	const code = lzString.decompressFromEncodedURIComponent(text) as string | null;
	// The format has no checksum, but only an intact link compresses to itself again.
	return code !== null && writeFragment(code) === fragment ? code : null;
}

/**
 * Check whether a fragment is meant to hold code.
 *
 * @param fragment The fragment, starting with `#`.
 * @returns True even if the code is damaged.
 */
export function isCodeFragment(fragment: string): boolean {
	return fragment.startsWith(KEY);
}
