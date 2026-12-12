// Intentionally empty by default.
// Add Drizzle tables here when the site actually needs a database.
// See examples/d1/db/schema.ts for an opt-in example.
import {sqliteTable,text,integer,index,uniqueIndex} from 'drizzle-orm/sqlite-core';
import {sql} from 'drizzle-orm';
export const events=sqliteTable('events',{id:text('id').primaryKey(),service:text('service').notNull(),method:text('method').notNull(),path:text('path').notNull(),status:integer('status').notNull(),latency:integer('latency').notNull(),created:integer('created').notNull()},t=>[index('events_created').on(t.created),index('events_service_created').on(t.service,t.created)]);
export const incidents=sqliteTable('incidents',{id:text('id').primaryKey(),service:text('service').notNull(),kind:text('kind').notNull(),status:text('status').notNull(),detail:text('detail').notNull(),created:integer('created').notNull()},t=>[uniqueIndex('one_active_incident').on(t.service,t.kind).where(sql`${t.status} != 'resolved'`)]);
