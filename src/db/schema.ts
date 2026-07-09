import {
  pgTable,
  serial,
  varchar,
  real,
  jsonb,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";

// Incidents: created whenever the detection engine flags "fire" or "smoke"
// with high enough confidence, either from a manual image upload or from the
// live camera monitor sampling frames on an interval.
export const incidents = pgTable("incidents", {
  id: serial("id").primaryKey(),
  label: varchar("label", { length: 10 }).notNull(), // 'fire' | 'smoke'
  confidence: real("confidence").notNull(), // 0..1
  imagePath: varchar("image_path", { length: 500 }).notNull(),
  annotatedImagePath: varchar("annotated_image_path", { length: 500 }),
  source: varchar("source", { length: 10 }).notNull().default("upload"), // 'upload' | 'camera'
  status: varchar("status", { length: 10 }).notNull().default("active"), // 'active' | 'resolved'
  fireRatio: real("fire_ratio"),
  smokeRatio: real("smoke_ratio"),
  coreRatio: real("core_ratio"),
  details: jsonb("details"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

// Alerts: one log row per triggered incident, simulating a notification
// channel (system banner / simulated email) fired to the response team.
export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id")
    .notNull()
    .references(() => incidents.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 10 }).notNull(), // 'fire' | 'smoke'
  message: varchar("message", { length: 500 }).notNull(),
  channel: varchar("channel", { length: 20 }).notNull().default("system"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
