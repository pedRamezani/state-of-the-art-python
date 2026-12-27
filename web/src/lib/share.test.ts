import { expect, it } from 'vitest';
import { readFragment, writeFragment } from './share';

const CODE = 'print("Zürich 🎿")\n';
const link = writeFragment(CODE) ?? '';

it('restores the code it wrote', () => {
	expect(readFragment(link)).toBe(CODE);
	expect(readFragment(encodeURIComponent(link).replace('%23code%3D', '#code='))).toBe(CODE);
	expect(readFragment(writeFragment('') ?? '')).toBe('');
});

it('leaves other fragments alone', () => {
	expect(readFragment('')).toBeUndefined();
	expect(readFragment('#jobs')).toBeUndefined();
});

it.each([
	['cut off', link.slice(0, -4)],
	['changed', link.replace(/.{6}$/, 'AAAAAA')],
	['empty', '#code='],
	['badly escaped', '#code=%E0%A4%A'],
	['too long', `#code=${'A'.repeat(10_000)}`]
])('refuses a link that is %s', (_, fragment) => {
	expect(readFragment(fragment)).toBeNull();
});

it('refuses code that is too long, however well it compresses', () => {
	expect(writeFragment('a'.repeat(50_001))).toBeUndefined();
	const random = Array.from({ length: 9_000 }, (_, i) => ((i * 7919) % 1_000_003).toString(36));
	expect(writeFragment(random.join('').slice(0, 40_000))).toBeUndefined();
});
