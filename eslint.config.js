import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
export default [
  { ignores: ['dist/**', 'coverage/**'] },
  js.configs.recommended,
  { files: ['**/*.js'], languageOptions: { globals: globals.node } },
  { files: ['**/*.jsx'], plugins: { react },
    languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: { 'react/jsx-uses-vars': 'error' } }
]
