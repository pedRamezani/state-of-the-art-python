import js from '@eslint/js';
import jsdoc from 'eslint-plugin-jsdoc';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
	{ ignores: ['.svelte-kit/', 'build/', 'coverage/', 'src/lib/data/', 'test-results/'] },
	js.configs.recommended,
	...ts.configs.strictTypeChecked,
	...ts.configs.stylisticTypeChecked,
	...svelte.configs.recommended,
	jsdoc.configs['flat/recommended-typescript-error'],
	{
		languageOptions: {
			globals: { ...globals.browser },
			parserOptions: { projectService: true, extraFileExtensions: ['.svelte'] }
		},
		rules: {
			'@typescript-eslint/explicit-function-return-type': [
				'error',
				{ allowTypedFunctionExpressions: true, allowExpressions: true }
			],
			'@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
			'@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
			'jsdoc/require-description': 'error',
			'jsdoc/require-jsdoc': [
				'error',
				{
					require: { ClassDeclaration: true, FunctionDeclaration: true, MethodDefinition: true },
					contexts: ['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'],
					checkConstructors: false
				}
			],
			'jsdoc/check-param-names': ['error', { checkDestructured: false }],
			'jsdoc/require-param': ['error', { checkDestructured: false }],
			'jsdoc/tag-lines': ['error', 'any', { startLines: 1 }]
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: { parserOptions: { parser: ts.parser } }
	},
	{ files: ['*.js'], ...ts.configs.disableTypeChecked }
);
