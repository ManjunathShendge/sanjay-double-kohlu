const { readdirSync } = require('node:fs');
const path = require('node:path');
const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

const features = readdirSync(path.join(__dirname, 'src/features'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name);

module.exports = defineConfig([
  expo,
  { ignores: ['dist/**', '.expo/**', 'node_modules/**'] },
  { files: ['*.cjs'], languageOptions: { globals: { __dirname: 'readonly' } } },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: ['next', 'next/**', 'next-sanity', 'server-only', 'postgres', 'node:*'],
          message: 'Native code must not import web/server modules. Use an authenticated HTTP API.' }],
      }],
      'import/no-restricted-paths': ['error', {
        basePath: __dirname,
        zones: [
          { target: './src', from: '../../src', message: 'Do not import the web application into mobile.' },
          { target: ['./src/components', './src/lib', './src/config', './src/theme'],
            from: ['./src/features', './src/app', './src/providers'],
            message: 'Shared modules cannot depend on app composition or features.' },
          { target: ['./src/lib', './src/config', './src/theme'], from: './src/components',
            message: 'Infrastructure cannot depend on UI.' },
          { target: './src/features', from: ['./src/app', './src/providers'],
            message: 'Features cannot depend on routes or application providers.' },
          ...features.map((feature) => ({
            target: ['./src/app', './src/providers',
              ...features.filter((other) => other !== feature).map((other) => `./src/features/${other}`)],
            from: `./src/features/${feature}`,
            except: ['./index.ts'],
            message: `Import ${feature} through its public index.ts entry point.`,
          })),
        ],
      }],
    },
  },
]);
