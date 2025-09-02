import { db } from '../db';
import { usersTable } from '../db/schema';
import { type UserProfile } from '../schema';
import { eq } from 'drizzle-orm';

export const getUserProfile = async (userId: number): Promise<UserProfile | null> => {
  try {
    // Query user by ID
    const result = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .execute();

    // Return null if user doesn't exist
    if (result.length === 0) {
      return null;
    }

    // Return the user profile
    const user = result[0];
    return {
      id: user.id,
      name: user.name,
      age: user.age,
      bio: user.bio,
      profile_picture: user.profile_picture,
      created_at: user.created_at
    };
  } catch (error) {
    console.error('User profile retrieval failed:', error);
    throw error;
  }
};