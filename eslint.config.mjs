import { defineConfig } from 'eslint/config'
import tseslint from '@electron-toolkit/eslint-config-ts'
import eslintConfigPrettier from '@electron-toolkit/eslint-config-prettier'
import eslintPluginReact from 'eslint-plugin-react'
import eslintPluginReactHooks from 'eslint-plugin-react-hooks'
import eslintPluginReactRefresh from 'eslint-plugin-react-refresh'
import jsxA11y from 'eslint-plugin-jsx-a11y'

export default defineConfig(
  { ignores: ['**/node_modules', '**/dist', '**/out', '**/.reasonix'] },
  tseslint.configs.recommended,
  eslintPluginReact.configs.flat.recommended,
  eslintPluginReact.configs.flat['jsx-runtime'],
  {
    settings: {
      react: {
        version: 'detect'
      }
    }
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': eslintPluginReactHooks,
      'react-refresh': eslintPluginReactRefresh,
      'jsx-a11y': jsxA11y
    },
    rules: {
      ...eslintPluginReactHooks.configs.recommended.rules,
      ...eslintPluginReactRefresh.configs.vite.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      // Explicit error-level gate for the required accessibility rules.
      // Note: eslint-plugin-jsx-a11y has no `button-name` / `label` rules;
      // `control-has-associated-label` and `label-has-associated-control`
      // are the plugin's equivalents (both enabled as errors below).
      'jsx-a11y/alt-text': 'error',
      'jsx-a11y/aria-props': 'error',
      'jsx-a11y/aria-proptypes': 'error',
      'jsx-a11y/aria-role': 'error',
      'jsx-a11y/control-has-associated-label': [
        'error',
        {
          // Native inputs are labelled with external <label htmlFor> elements
          // (valid HTML); that association is enforced by
          // label-has-associated-control below. This rule remains an error for
          // buttons, roles, and other controls.
          ignoreElements: ['input']
        }
      ],
      'jsx-a11y/label-has-associated-control': 'error',
      'jsx-a11y/no-noninteractive-element-interactions': 'error',
      'jsx-a11y/click-events-have-key-events': 'error',
      'jsx-a11y/no-static-element-interactions': 'error',
      'jsx-a11y/media-has-caption': 'error',
      'jsx-a11y/anchor-is-valid': 'error'
    }
  },
  eslintConfigPrettier
)
