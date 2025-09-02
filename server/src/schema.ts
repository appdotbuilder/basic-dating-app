import { z } from 'zod';

// User profile schema
export const userProfileSchema = z.object({
  id: z.number(),
  name: z.string(),
  age: z.number().int(),
  bio: z.string(),
  profile_picture: z.string().nullable(), // URL to profile picture, can be null
  created_at: z.coerce.date()
});

export type UserProfile = z.infer<typeof userProfileSchema>;

// Input schema for creating user profiles
export const createUserProfileInputSchema = z.object({
  name: z.string().min(1, "Name is required"),
  age: z.number().int().min(18, "Must be at least 18 years old").max(100, "Invalid age"),
  bio: z.string().min(1, "Bio is required").max(500, "Bio must be under 500 characters"),
  profile_picture: z.string().url().nullable().optional() // Optional URL for profile picture
});

export type CreateUserProfileInput = z.infer<typeof createUserProfileInputSchema>;

// Input schema for updating user profiles
export const updateUserProfileInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).optional(),
  age: z.number().int().min(18).max(100).optional(),
  bio: z.string().min(1).max(500).optional(),
  profile_picture: z.string().url().nullable().optional()
});

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileInputSchema>;

// Swipe action schema (like/dislike)
export const swipeSchema = z.object({
  id: z.number(),
  swiper_id: z.number(), // User who performed the swipe
  target_id: z.number(),  // User who was swiped on
  is_like: z.boolean(),   // true for like, false for dislike
  created_at: z.coerce.date()
});

export type Swipe = z.infer<typeof swipeSchema>;

// Input schema for creating swipes
export const createSwipeInputSchema = z.object({
  swiper_id: z.number(),
  target_id: z.number(),
  is_like: z.boolean()
});

export type CreateSwipeInput = z.infer<typeof createSwipeInputSchema>;

// Match schema (when two users mutually like each other)
export const matchSchema = z.object({
  id: z.number(),
  user1_id: z.number(),
  user2_id: z.number(),
  created_at: z.coerce.date()
});

export type Match = z.infer<typeof matchSchema>;

// Message schema for matched users
export const messageSchema = z.object({
  id: z.number(),
  match_id: z.number(),   // Reference to the match
  sender_id: z.number(),  // User who sent the message
  content: z.string(),
  created_at: z.coerce.date()
});

export type Message = z.infer<typeof messageSchema>;

// Input schema for creating messages
export const createMessageInputSchema = z.object({
  match_id: z.number(),
  sender_id: z.number(),
  content: z.string().min(1, "Message cannot be empty").max(1000, "Message too long")
});

export type CreateMessageInput = z.infer<typeof createMessageInputSchema>;

// Schema for getting user profiles for browsing (excludes already swiped users)
export const getBrowsingProfilesInputSchema = z.object({
  user_id: z.number() // Current user's ID to exclude already swiped profiles
});

export type GetBrowsingProfilesInput = z.infer<typeof getBrowsingProfilesInputSchema>;

// Schema for getting matches for a user
export const getUserMatchesInputSchema = z.object({
  user_id: z.number()
});

export type GetUserMatchesInput = z.infer<typeof getUserMatchesInputSchema>;

// Schema for getting messages in a match
export const getMatchMessagesInputSchema = z.object({
  match_id: z.number()
});

export type GetMatchMessagesInput = z.infer<typeof getMatchMessagesInputSchema>;