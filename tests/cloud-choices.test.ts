import test from "node:test";
import assert from "node:assert/strict";
import { categories, choices, mapChoices, type ChoiceId } from "../src/components/cloud/choices.ts";
import { services } from "../src/components/cloud/services.ts";

test("every service and storage class has one category and a working comparison", () => {
  const listed = categories.flatMap(c => c.items);
  assert.deepEqual([...listed].sort(), Object.keys(choices).sort());
  for (const id of listed) {
    const item = choices[id];
    assert.ok(listed.includes(item.related as ChoiceId), id + " links to an unknown choice");
    assert.notEqual(id, item.related);
    assert.ok(item.docs.includes("/docs/"));
  }
});

test("diagram shortcuts take readers back to the same service", () => {
  for (const [id,item] of Object.entries(choices)) {
    if (!("map" in item)) continue;
    const node = item.map.node;
    assert.equal(mapChoices[node], id);
    assert.equal(services[node].title, item.title);
  }
  assert.equal(mapChoices.weights, mapChoices.files);
});

test("BigQuery and Bigtable cross-link across the analytics and NoSQL categories", () => {
  assert.equal(choices.bq.related, "bt");
  assert.equal(choices.bt.related, "bq");
  assert.notEqual(categories.find(c=>c.items.includes("bq")), categories.find(c=>c.items.includes("bt")));
});

test("choosing object storage leads to classes separately from file and block storage", () => {
  const classes = categories.find(c=>c.id==="classes")!;
  assert.ok(classes.items.includes(choices.storage.related as ChoiceId));
  assert.deepEqual(classes.items.map(id=>choices[id].title), ["Standard","Nearline","Coldline","Archive","Rapid"]);
});
