import { db } from '../db';
import { usersTable, swipesTable } from '../db/schema';
import { type GetBrowsingProfilesInput, type UserProfile } from '../schema';
import { eq, ne, and, notInArray } from 'drizzle-orm';

export const getBrowsingProfiles = async (input: GetBrowsingProfilesInput): Promise<UserProfile[]> => {
  try {
    // First, get all user IDs that the current user has already swiped on
    const swipedUserIds = await db.select({ target_id: swipesTable.target_id })
      .from(swipesTable)
      .where(eq(swipesTable.swiper_id, input.user_id))
      .execute();

    const swipedIds = swipedUserIds.map(swipe => swipe.target_id);

    // Build conditions array
    const conditions = [
      ne(usersTable.id, input.user_id) // Exclude current user
    ];

    // If there are swiped users, exclude them too
    if (swipedIds.length > 0) {
      conditions.push(notInArray(usersTable.id, swipedIds));
    }

    // Apply conditions to query
    const results = await db.select()
      .from(usersTable)
      .where(conditions.length === 1 ? conditions[0] : and(...conditions))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get browsing profiles:', error);
    throw error;
  }
};