import { db } from '../db';
import { swipesTable, matchesTable } from '../db/schema';
import { type CreateSwipeInput, type Swipe, type Match } from '../schema';
import { eq, and } from 'drizzle-orm';

export const createSwipe = async (input: CreateSwipeInput): Promise<{ swipe: Swipe; match?: Match }> => {
  try {
    // Check for existing swipe to prevent duplicates
    const existingSwipe = await db.select()
      .from(swipesTable)
      .where(and(
        eq(swipesTable.swiper_id, input.swiper_id),
        eq(swipesTable.target_id, input.target_id)
      ))
      .execute();

    if (existingSwipe.length > 0) {
      throw new Error('User has already swiped on this profile');
    }

    // Create the swipe record
    const swipeResult = await db.insert(swipesTable)
      .values({
        swiper_id: input.swiper_id,
        target_id: input.target_id,
        is_like: input.is_like
      })
      .returning()
      .execute();

    const swipe = swipeResult[0];

    // If it's not a like, return just the swipe
    if (!input.is_like) {
      return { swipe };
    }

    // Check if target user has also liked the swiper (mutual like)
    const mutualLike = await db.select()
      .from(swipesTable)
      .where(and(
        eq(swipesTable.swiper_id, input.target_id),
        eq(swipesTable.target_id, input.swiper_id),
        eq(swipesTable.is_like, true)
      ))
      .execute();

    // If no mutual like exists, return just the swipe
    if (mutualLike.length === 0) {
      return { swipe };
    }

    // Check if match already exists (shouldn't happen with proper duplicate prevention)
    const existingMatch = await db.select()
      .from(matchesTable)
      .where(and(
        eq(matchesTable.user1_id, Math.min(input.swiper_id, input.target_id)),
        eq(matchesTable.user2_id, Math.max(input.swiper_id, input.target_id))
      ))
      .execute();

    if (existingMatch.length > 0) {
      return { swipe, match: existingMatch[0] };
    }

    // Create match record with consistent ordering (smaller ID as user1_id)
    const matchResult = await db.insert(matchesTable)
      .values({
        user1_id: Math.min(input.swiper_id, input.target_id),
        user2_id: Math.max(input.swiper_id, input.target_id)
      })
      .returning()
      .execute();

    const match = matchResult[0];

    return { swipe, match };
  } catch (error) {
    console.error('Swipe creation failed:', error);
    throw error;
  }
};