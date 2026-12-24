// Static checks for the game, the service worker, the tests and the tools. An undefined name is legal to the
// parser and to esbuild and only fails on a player's device, so no-undef is an error everywhere.
import globals from "globals";

// the placeholders build.js and esbuild define replace (build.js text-replace + esbuild "define")
const buildTokens = {
  __PT_VERSION__: "readonly",
  __PT_BUILD__: "readonly",
  __PT_VERSION_DASHED__: "readonly",
  __PT_GAME_FILE__: "readonly",
  __PT_STYLE_FILE__: "readonly",
  __PT_ASSETS__: "readonly",
  __PT_AUDIO__: "readonly",
  __PT_AUDIO_FILES__: "readonly",
  __PT_MUSIC_FILES__: "readonly",
};

export default [
  { ignores: ["dist/**", "work/**", "node_modules/**"] },
  {
    // the game: browser modules bundled by esbuild (main.js and screens.js read the version tokens)
    files: ["src/**/*.js"],
    languageOptions: {
      sourceType: "module",
      ecmaVersion: 2026,
      globals: { ...globals.browser, ...buildTokens },
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
      "no-dupe-keys": "error",
      "no-unreachable": "error",
      "no-constant-condition": "error",
      eqeqeq: ["error", "smart"],
    },
  },
  {
    // the service worker: a classic script with worker globals of its own
    files: ["src/sw.js"],
    languageOptions: {
      sourceType: "script",
      ecmaVersion: 2026,
      globals: { ...globals.serviceworker, ...buildTokens },
    },
    rules: { "no-undef": "error" },
  },
  {
    // tests, tools and the build script run in node (and drive a browser from there)
    files: ["tests/**/*.mjs", "tools/**/*.js", "tools/**/*.mjs", "*.js"],
    languageOptions: {
      sourceType: "module",
      ecmaVersion: 2026,
      globals: { ...globals.node, ...globals.browser },
    },
    rules: { "no-undef": "error" },
  },
];
