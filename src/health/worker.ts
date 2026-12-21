// Parses the export off the main thread so the page stays responsive.
import { readAppleExport } from "./appleReader";

self.onmessage = async (e: MessageEvent<File>) => {
  try {
    const data = await readAppleExport(e.data, (p) => self.postMessage({ type: "progress", p }));
    self.postMessage({ type: "done", data });
  } catch (err) {
    self.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
