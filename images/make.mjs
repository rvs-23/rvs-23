/**
 * Makes the pictures of the README again: `node images/make.mjs`.
 *
 * It needs three of my projects next to each other: the design system for the colours,
 * the font and the logo, my site for the figures, and rv-md-paper for the printed pages.
 */
import { copyFile, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";

const PROJECTS = `${homedir()}/Documents/projects`;
const DESIGN = `${PROJECTS}/rv-design-system`;
const SITE = `${PROJECTS}/rv-portfolio-matrix`;
const PAGES = `${PROJECTS}/rv-md-paper/docs/pages.png`;
const HERE = import.meta.dirname;
const [WIDTH, HEIGHT] = [400, 190];

const { main } = await import(pathToFileURL(`${DESIGN}/library/dist/index.js`));
const { webkit } = await import(pathToFileURL(`${SITE}/node_modules/@playwright/test/index.mjs`));

const url = async (file, type) => `url(data:${type};base64,${await readFile(file, "base64")})`;
const font = await url(`${DESIGN}/chosen/fonts/AnekLatin.woff2`, "font/woff2");
const pages = await url(PAGES, "image/png");

/** One of the site's line drawings, on whatever is behind it. */
const figure = (svg, c) => `<style>
  @font-face { font-family: Anek; font-weight: 100 800; src: ${font}; }
  body { margin: 0; height: ${HEIGHT}px; display: grid; place-items: center; color: ${c.ink}; }
  svg { width: 372px; max-height: 176px; }
  text { stroke: none; fill: currentColor; font: 15px Anek; }
  .fig-note { fill: ${c.quiet}; }
  .soft { stroke: ${c.line}; }
  .fill { fill: currentColor; stroke: none; }
</style>${svg}`;

/** The tops of two printed pages, side by side. */
const printed = (back) => `<style>
  body { margin: 0; height: ${HEIGHT}px; background: ${back}; overflow: hidden; }
  i { position: absolute; top: 20px; width: 172px; height: 200px; background: ${pages}; background-size: 555px auto; }
</style><i style="left: 20px; background-position: -8.7px -8.7px"></i><i style="left: 208px; background-position: -190.8px -8.7px"></i>`;

const browser = await webkit.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2 });

for (const [end, colours] of [["", main.light], ["-dark", main.dark]]) {
  await copyFile(`${DESIGN}/library/logo/main/name${end}.svg`, `${HERE}/name${end}.svg`);
  const pictures = { "rv-md-paper": printed(end ? colours.panel : colours.line) };
  for (const [name, file] of [["nebula", "rag"], ["loss-ratio", "shap"], ["matrix", "rain"]]) {
    pictures[name] = figure(await readFile(`${SITE}/content/figures/${file}.svg`, "utf8"), colours);
  }
  for (const [name, html] of Object.entries(pictures)) {
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${HERE}/${name}${end}.png`, omitBackground: true });
  }
}
await browser.close();
