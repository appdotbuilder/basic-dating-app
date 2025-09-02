import { db } from '../db';
import { usersTable } from '../db/schema';
import { type UpdateUserProfileInput, type UserProfile } from '../schema';
import { eq } from 'drizzle-orm';

export const updateUserProfile = async (input: UpdateUserProfileInput): Promise<UserProfile> => {
  try {
    // First, check if user exists
    const existingUser = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.id))
      .execute();

    if (existingUser.length === 0) {
      throw new Error(`User with id ${input.id} not found`);
    }

    // Build update object with only provided fields
    const updateData: Partial<typeof usersTable.$inferInsert> = {};
    
    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    
    if (input.age !== undefined) {
      updateData.age = input.age;
    }
    
    if (input.bio !== undefined) {
      updateData.bio = input.bio;
    }
    
    if (input.profile_picture !== undefined) {
      updateData.profile_picture = input.profile_picture;
    }

    // Perform update and return updated record
    const result = await db.update(usersTable)
      .set(updateData)
      .where(eq(usersTable.id, input.id))
      .returning()
      .execute();

    const updatedUser = result[0];
    return updatedUser;
  } catch (error) {
    console.error('User profile update failed:', error);
    throw error;
  }
};