import { cp, mkdir, rm } from "node:fs/promises";

const output = new URL("../render-static/", import.meta.url);

await rm(output, { recursive: true, force: true });
await mkdir(new URL("app/", output), { recursive: true });
await mkdir(new URL("data/", output), { recursive: true });

await Promise.all([
  cp(new URL("../index.html", import.meta.url), new URL("index.html", output)),
  cp(new URL("../app.js", import.meta.url), new URL("app.js", output)),
  cp(new URL("../app/globals.css", import.meta.url), new URL("app/globals.css", output)),
  cp(new URL("../data/", import.meta.url), new URL("data/", output), { recursive: true }),
]);

console.log("Render static bundle created.");
