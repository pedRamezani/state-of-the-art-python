import { createCssVariablesTheme, createHighlighter } from 'shiki';

const theme = createCssVariablesTheme({ name: 'site', variablePrefix: '--syntax-' });
const highlighter = createHighlighter({ themes: [theme], langs: ['python', 'shellscript'] });

/**
 * Highlight code while the site is built, so that no highlighter is sent to the browser.
 *
 * @param code Source code.
 * @param language Language of the code.
 * @returns HTML with escaped code.
 */
export async function highlight(code: string, language: 'python' | 'shell'): Promise<string> {
	const lang = language === 'shell' ? 'shellscript' : 'python';
	return (await highlighter).codeToHtml(code, { lang, theme: 'site' });
}
