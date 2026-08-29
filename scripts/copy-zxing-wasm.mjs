import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const src = require.resolve("zxing-wasm/reader/zxing_reader.wasm");
const destDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const dest = join(destDir, "zxing_reader.wasm");

mkdirSync(destDir, { recursive: true });
copyFileSync(src, dest);
console.log("Copied zxing_reader.wasm to public/");
