import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const deepFilterDirectory = join(
  scriptDirectory,
  "../src/renderer/src/assets/deepfilter"
);

const glue = await readFile(join(deepFilterDirectory, "df.js"), "utf8");
const processor = await readFile(
  join(deepFilterDirectory, "processor.js"),
  "utf8"
);

await writeFile(
  join(deepFilterDirectory, "deepFilter.worklet.js"),
  `${glue}\n${processor}`
);
