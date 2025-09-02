import { db } from '../db';
import { matchesTable } from '../db/schema';
import { type GetUserMatchesInput, type Match } from '../schema';
import { or, eq } from 'drizzle-orm';

export const getUserMatches = async (input: GetUserMatchesInput): Promise<Match[]> => {
  try {
    // Query matches where the user is either user1 or user2
    const results = await db.select()
      .from(matchesTable)
      .where(
        or(
          eq(matchesTable.user1_id, input.user_id),
          eq(matchesTable.user2_id, input.user_id)
        )
      )
      .execute();

    return results;
  } catch (error) {
    console.error('Get user matches failed:', error);
    throw error;
  }
};