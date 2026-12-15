import { copyFileSync, mkdirSync } from "node:fs";

const output = new URL("../public/showcase/taipei-titans/", import.meta.url);
const source = new URL("../showcase/taipei-titans/", import.meta.url);
mkdirSync(output, { recursive: true });
copyFileSync(new URL("dist/index.html", source), new URL("index.html", output));
copyFileSync(new URL("cover.webp", source), new URL("cover.webp", output));
