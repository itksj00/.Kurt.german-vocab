// 실행: npx tsc lib/wordDisplay.ts --outDir /tmp/x8 --module commonjs --target es2022 --skipLibCheck  후  node tests/wordDisplay.test.cjs
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("assert");
const { pronunciationLabel } = require("/tmp/x8/wordDisplay.js");
assert.strictEqual(pronunciationLabel({ pronunciation: "[ˈfɔʏɐ]" }), "[ˈfɔʏɐ]");
assert.strictEqual(pronunciationLabel({ pronunciation: "  [haʊs] " }), "[haʊs]");
assert.strictEqual(pronunciationLabel({ pronunciation: null }), "");
assert.strictEqual(pronunciationLabel({ pronunciation: "   " }), "");
console.log("wordDisplay: all tests passed");
