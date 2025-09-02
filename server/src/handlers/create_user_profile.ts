import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserProfileInput, type UserProfile } from '../schema';

export const createUserProfile = async (input: CreateUserProfileInput): Promise<UserProfile> => {
  try {
    // Insert user profile record
    const result = await db.insert(usersTable)
      .values({
        name: input.name,
        age: input.age,
        bio: input.bio,
        profile_picture: input.profile_picture || null
      })
      .returning()
      .execute();

    // Return the created user profile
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
    console.error('User profile creation failed:', error);
    throw error;
  }
};