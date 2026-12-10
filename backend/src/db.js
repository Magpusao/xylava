import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Adds `intervalDays` to a `YYYY-MM-DD` date string in pure UTC and returns `YYYY-MM-DD`.
 */
export function calculateNextWateringDate(lastWateredDate, intervalDays) {
  if (!ISO_DATE_RE.test(lastWateredDate)) {
    throw new Error(`Invalid date format "${lastWateredDate}". Expected YYYY-MM-DD.`);
  }
  const [year, month, day] = lastWateredDate.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date "${lastWateredDate}".`);
  }
  utcDate.setUTCDate(utcDate.getUTCDate() + intervalDays);
  return utcDate.toISOString().slice(0, 10);
}

/**
 * Returns today's date in UTC as `YYYY-MM-DD`.
 */
export function todayUtcDate() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Creates a SQLite repository for the user's saved plant collection using Node's built-in `node:sqlite`.
 */
export function createMyPlantsRepo(dbPath) {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS my_plants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nickname TEXT NOT NULL,
      scientific_name TEXT NOT NULL,
      common_name TEXT,
      watering_interval_days INTEGER NOT NULL,
      last_watered_date TEXT NOT NULL,
      next_watering_date TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL
    );
  `);

  const insertStmt = db.prepare(`
    INSERT INTO my_plants (
      nickname,
      scientific_name,
      common_name,
      watering_interval_days,
      last_watered_date,
      next_watering_date,
      notes,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const selectByIdStmt = db.prepare(`
    SELECT id, nickname, scientific_name, common_name, watering_interval_days,
           last_watered_date, next_watering_date, notes, created_at
    FROM my_plants
    WHERE id = ?
  `);

  const selectAllStmt = db.prepare(`
    SELECT id, nickname, scientific_name, common_name, watering_interval_days,
           last_watered_date, next_watering_date, notes, created_at
    FROM my_plants
    ORDER BY next_watering_date ASC, id DESC
  `);

  return {
    createPlant({
      nickname,
      scientificName,
      commonName = null,
      wateringIntervalDays,
      lastWateredDate = todayUtcDate(),
      notes = null
    }) {
      const nextWateringDate = calculateNextWateringDate(lastWateredDate, wateringIntervalDays);
      const createdAt = new Date().toISOString();

      const result = insertStmt.run(
        nickname,
        scientificName,
        commonName,
        wateringIntervalDays,
        lastWateredDate,
        nextWateringDate,
        notes,
        createdAt
      );

      return selectByIdStmt.get(result.lastInsertRowid);
    },

    listPlants() {
      return selectAllStmt.all();
    },

    close() {
      db.close();
    }
  };
}
