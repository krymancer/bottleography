import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { visions, endings, scraps } from "../story.js";

const world = new URL("../assets/world/", import.meta.url);
test("every vision has both pictures, their depth, and something to say afterwards", () => {
  assert.equal(visions.length, scraps.length);
  for (const v of visions) {
    for (const part of ["a", "b", "z"]) assert.ok(existsSync(new URL(`vision_${v.id}_${part}.webp`, world)), `${v.id} ${part}`);
    for (const key of ["a", "b", "after"]) assert.ok(v[key].length > 0);
  }
});
test("every lightmap has a scale, and every scale a lightmap", () => {
  const scales = JSON.parse(readFileSync(new URL("lightmaps.json", world), "utf8"));
  const maps = readdirSync(world).filter((f) => /^(street|study|bar)_.*\.webp$/.test(f)).map((f) => f.slice(0, -5));
  assert.deepEqual(Object.keys(scales).sort(), maps.sort());
  for (const v of Object.values(scales)) assert.ok(v > 0);
});
test("both versions have an end card that points at the other", () => {
  for (const tone of ["Hero", "Monster"]) for (const key of ["label", "title", "next"]) assert.ok(endings[tone][key]);
});
test("everything the page imports or asks for is in the build", () => {
  const build = readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8");
  for (const f of ["app.js", "world3d.js", "baked.js", "vendor/loaders/GLTFLoader.js", "vendor/utils/SkeletonUtils.js"]) {
    const source = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    for (const [, path] of source.matchAll(/from\s+["'](\.[^"']+)["']/g)) {
      const file = new URL(path, new URL(`../${f}`, import.meta.url)).pathname.slice(new URL("..", import.meta.url).pathname.length);
      assert.ok(build.includes(`"${file}"`), `${file} (from ${f})`);
    }
  }
});
