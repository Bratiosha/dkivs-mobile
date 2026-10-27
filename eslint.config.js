// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // supabase/functions — Deno kodas, ne programėlės dalis
    ignores: ['dist/*', 'supabase/functions/*'],
  },
]);
