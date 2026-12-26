import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { tsImport } from "tsx/esm/api";

const { concepts } = await tsImport("../src/portfolio/concepts.ts", import.meta.url);
const { default: App } = await tsImport("../src/public/V3App.tsx", import.meta.url);
const render = (initialPath) => renderToStaticMarkup(createElement(App, { initialPath }));

test("самостоятельные проекты открываются только из общего каталога и не загружают видео заранее", () => {
  const html = render("/portfolio");
  assert.match(html, /href="#concepts"/u);
  const shelf = html.match(/<section class="concept-shelf[^>]*id="concepts".*?<\/section>/su)?.[0];
  assert.ok(shelf);
  assert.equal(shelf.match(/aria-haspopup="dialog"/gu)?.length, concepts.length);
  assert.doesNotMatch(shelf, /<video|\.mp4|(?:src|href|srcSet)="(?:https?:)?\/\//iu);
  assert.match(shelf, /href="\/concept-shelf\.css"/u);
  for (const project of concepts) assert.ok(shelf.includes(project.title));
  for (const route of ["/", "/portfolio/post", "/portfolio/camera", "/portfolio/events"]) {
    assert.doesNotMatch(render(route), /#concepts|\/v3-assets\/concepts\//u, route);
  }
});

test("медиа концептов локальны, размеры кадров верны, у каждого ролика есть обложка", async () => {
  const root = new URL("../public/v3-assets/concepts/", import.meta.url);
  const html = render("/portfolio");
  assert.equal(new Set(concepts.map(({ id }) => id)).size, concepts.length);
  for (const project of concepts) {
    assert.match(project.id, /^[a-z0-9-]+$/u);
    const dir = new URL(project.id + "/", root);
    const files = new Set(await readdir(dir));
    const expected = new Set();
    assert.ok(project.films.length && project.stills.length);
    const { triptych } = project;
    const covers = triptych ? 3 : 1;
    assert.ok(project.stills.length >= covers);
    for (const still of project.stills.slice(0, covers)) {
      for (const width of triptych ? [360] : [720, 1080]) {
        const preview = still.file.replace(".webp", `-${width}w.webp`);
        assert.ok(html.includes(`/v3-assets/concepts/${project.id}/${preview} ${width}w`));
        expected.add(preview);
      }
    }
    for (const film of project.films) {
      assert.match(film.file, /^[a-z0-9-]+\.mp4$/u);
      assert.match(film.poster, /^[a-z0-9-]+\.webp$/u);
      expected.add(film.file).add(film.poster);
      assert.ok(files.has(film.file) && files.has(film.poster), film.file);
      const mp4 = await readFile(new URL(film.file, dir));
      assert.equal(mp4.toString("ascii", 4, 8), "ftyp", film.file);
      assert.ok(mp4.indexOf("moov") > 0 && mp4.indexOf("moov") < mp4.indexOf("mdat"), film.file);
    }
    for (const still of project.stills) {
      assert.match(still.file, /^[a-z0-9-]+\.webp$/u);
      expected.add(still.file);
      assert.ok(files.has(still.file) && still.alt.trim(), still.file);
      const { width, height } = await sharp(await readFile(new URL(still.file, dir))).metadata();
      assert.deepEqual([width, height], [still.width, still.height], still.file);
    }
    assert.deepEqual(files, expected, project.id);
  }
});
