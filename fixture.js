"use strict";

const { existsSync } = require("node:fs");
const { join } = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const seed = require("./seed-s1.json");

function hasFixture(db) {
  return Boolean(db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'peer_items'").get());
}

function verifyDatabase(db) {
  for (const sql of seed.checks) {
    const row = db.prepare(sql).get();
    if (!row || !Object.values(row)[0]) throw new Error("Peer T5 fixture data check failed");
  }
}

function existingFixture(path) {
  if (!existsSync(path)) return false;
  const reader = new DatabaseSync(path, { readOnly: true });
  try {
    reader.exec("PRAGMA busy_timeout = 1000");
    if (!hasFixture(reader)) return false;
    verifyDatabase(reader);
    return true;
  } finally {
    reader.close();
  }
}

function prepare(directory) {
  const path = join(directory, "db.sqlite");
  if (existingFixture(path)) return;
  const db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA busy_timeout = 1000");
    db.exec("BEGIN IMMEDIATE");
    try {
      if (!hasFixture(db)) db.exec(seed.sql);
      verifyDatabase(db);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } finally {
    db.close();
  }
}

module.exports = { prepare };
