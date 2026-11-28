import js from '@eslint/js'
import eslintConfigPrettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Configuración de ESLint (≈ analysis_options.yaml en Dart/Flutter).
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strict,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    rules: {
      // Prohibido `any`: obliga a usar `unknown` y estrechar el tipo.
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // Los componentes generados por shadcn/ui exportan helpers/variantes (cva) junto al componente.
    files: ['src/components/ui/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
  // Desactiva reglas de formato de ESLint que puedan chocar con Prettier.
  eslintConfigPrettier,
])
