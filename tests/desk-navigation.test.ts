import { test } from "node:test";
import assert from "node:assert/strict";
import { deskReturn } from "../src/lib/project-navigation.ts";

test("the desk restores the relevant preview from a case study", () => {
  const url = new URL("https://junwei.ng/projects/govsuite?from=desk&tool=sheets&side=source");
  assert.equal(deskReturn(url, "govsuite"), "/?desk=govsuite&tool=sheets#desk");
  assert.equal(deskReturn(url, "diva"), "/?desk=diva&side=source#desk");
});

test("an article returns to its desk object without unrelated filters", () => {
  const slug = "how-do-you-detect-an-animal-youve-never-seen";
  const url = new URL("https://junwei.ng/blog/" + slug + "?from=desk&stack=vision&side=source");
  assert.equal(deskReturn(url, slug), "/?desk=" + slug + "#desk");
});
