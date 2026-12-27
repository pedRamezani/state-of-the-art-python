import type { RunFile } from './runner/protocol';

const TYPES: Record<string, string> = {
	html: 'text/html',
	png: 'image/png',
	svg: 'image/svg+xml'
};

/** How a file can be shown on the page. */
export type FileView = 'image' | 'page' | 'download';

/**
 * Look up the media type of a file.
 *
 * @param name File name.
 * @returns The media type, or a generic one for files that are only downloaded.
 */
function mediaType(name: string): string {
	return TYPES[name.split('.').at(-1)?.toLowerCase() ?? ''] ?? 'application/octet-stream';
}

/**
 * Decide how to show a file.
 *
 * @param name File name.
 * @returns Whether it is an image, a web page or something to download.
 */
export function viewOf(name: string): FileView {
	const type = mediaType(name);
	if (type.startsWith('image/')) return 'image';
	return type === 'text/html' ? 'page' : 'download';
}

/**
 * Create a temporary address for a file. The caller has to revoke it.
 *
 * @param file The file.
 * @returns An address that works as a link or image source.
 */
export function createFileUrl(file: RunFile): string {
	return URL.createObjectURL(new Blob([file.data], { type: mediaType(file.name) }));
}

/**
 * Format a file size.
 *
 * @param bytes Size in bytes.
 * @returns A size such as `6 KB`.
 */
export function formatSize(bytes: number): string {
	if (bytes < 1000) return `${bytes} bytes`;
	if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`;
	return `${(bytes / 1_000_000).toFixed(1)} MB`;
}
