import { serial, text, pgTable, timestamp, integer, boolean } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table for storing user profiles
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  age: integer('age').notNull(),
  bio: text('bio').notNull(),
  profile_picture: text('profile_picture'), // Nullable by default, stores URL
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Swipes table for storing like/dislike actions
export const swipesTable = pgTable('swipes', {
  id: serial('id').primaryKey(),
  swiper_id: integer('swiper_id').notNull(), // User who performed the swipe
  target_id: integer('target_id').notNull(),  // User who was swiped on
  is_like: boolean('is_like').notNull(),      // true for like, false for dislike
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Matches table for storing mutual likes
export const matchesTable = pgTable('matches', {
  id: serial('id').primaryKey(),
  user1_id: integer('user1_id').notNull(),
  user2_id: integer('user2_id').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Messages table for storing chat messages between matched users
export const messagesTable = pgTable('messages', {
  id: serial('id').primaryKey(),
  match_id: integer('match_id').notNull(),   // Reference to the match
  sender_id: integer('sender_id').notNull(), // User who sent the message
  content: text('content').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Relations for better query building
export const usersRelations = relations(usersTable, ({ many }) => ({
  swipesGiven: many(swipesTable, { relationName: 'swiper' }),
  swipesReceived: many(swipesTable, { relationName: 'target' }),
  matchesAsUser1: many(matchesTable, { relationName: 'user1' }),
  matchesAsUser2: many(matchesTable, { relationName: 'user2' }),
  messages: many(messagesTable),
}));

export const swipesRelations = relations(swipesTable, ({ one }) => ({
  swiper: one(usersTable, {
    fields: [swipesTable.swiper_id],
    references: [usersTable.id],
    relationName: 'swiper',
  }),
  target: one(usersTable, {
    fields: [swipesTable.target_id],
    references: [usersTable.id],
    relationName: 'target',
  }),
}));

export const matchesRelations = relations(matchesTable, ({ one, many }) => ({
  user1: one(usersTable, {
    fields: [matchesTable.user1_id],
    references: [usersTable.id],
    relationName: 'user1',
  }),
  user2: one(usersTable, {
    fields: [matchesTable.user2_id],
    references: [usersTable.id],
    relationName: 'user2',
  }),
  messages: many(messagesTable),
}));

export const messagesRelations = relations(messagesTable, ({ one }) => ({
  match: one(matchesTable, {
    fields: [messagesTable.match_id],
    references: [matchesTable.id],
  }),
  sender: one(usersTable, {
    fields: [messagesTable.sender_id],
    references: [usersTable.id],
  }),
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;

export type Swipe = typeof swipesTable.$inferSelect;
export type NewSwipe = typeof swipesTable.$inferInsert;

export type Match = typeof matchesTable.$inferSelect;
export type NewMatch = typeof matchesTable.$inferInsert;

export type Message = typeof messagesTable.$inferSelect;
export type NewMessage = typeof messagesTable.$inferInsert;

// Important: Export all tables for proper query building
export const tables = { 
  users: usersTable, 
  swipes: swipesTable, 
  matches: matchesTable, 
  messages: messagesTable 
};