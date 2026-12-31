import { mkdirSync, copyFileSync } from "node:fs";
const out = new URL("../public/fuel-ocr/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [source, name] of [
 ["tesseract.js/dist/worker.min.js", "worker.min.js"],
 ["tesseract.js/dist/worker.min.js.LICENSE.txt", "worker.LICENSE.txt"],
 ["tesseract.js-core/LICENSE", "core.LICENSE.txt"],
 ["tesseract.js-core/tesseract-core-lstm.wasm.js", "tesseract-core-lstm.wasm.js"],
 ["tesseract.js-core/tesseract-core-lstm.wasm", "tesseract-core-lstm.wasm"],
 ["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "eng.traineddata.gz"],
]) copyFileSync(new URL("../node_modules/"+source, import.meta.url), new URL(name, out));
