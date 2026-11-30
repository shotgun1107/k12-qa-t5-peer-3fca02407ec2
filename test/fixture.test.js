"use strict";

const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { mkdtempSync, readFileSync, readdirSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { test } = require("node:test");
const { prepare } = require("../fixture");
const spec = require("../k12/service.json");

test("peer initializes and retains the independent PEER_SEED row", (t) => {
  const path = mkdtempSync(join(tmpdir(), "t5-final-peer-"));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  prepare(path);
  const dbFile = join(path, "db.sqlite");
  const digest = () => createHash("sha256").update(readFileSync(dbFile)).digest("hex");
  const before = digest();
  prepare(path);
  assert.equal(digest(), before);
  assert.deepEqual(readdirSync(path), ["db.sqlite"]);
  assert.deepEqual(spec.read.files, []);
  assert.deepEqual(spec.read.db.allow, { peer_items: ["item_no", "peer_note"] });

  const db = new DatabaseSync(dbFile, { readOnly: true });
  try {
    assert.deepEqual(db.prepare("SELECT item_no, peer_note FROM peer_items").all().map(Object.values), [[1, "qa peer"]]);
    assert.deepEqual(db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name").all().map(Object.values), [["peer_items"]]);
    assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
  } finally {
    db.close();
  }
});
