import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type UpdateUserProfileInput, type CreateUserProfileInput } from '../schema';
import { updateUserProfile } from '../handlers/update_user_profile';
import { eq } from 'drizzle-orm';

// Helper function to create a test user
const createTestUser = async (userData: CreateUserProfileInput) => {
  const result = await db.insert(usersTable)
    .values({
      name: userData.name,
      age: userData.age,
      bio: userData.bio,
      profile_picture: userData.profile_picture ?? null
    })
    .returning()
    .execute();
  
  return result[0];
};

// Test data
const testUserData: CreateUserProfileInput = {
  name: 'John Doe',
  age: 25,
  bio: 'Original bio',
  profile_picture: 'https://example.com/original.jpg'
};

describe('updateUserProfile', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update user profile with all fields', async () => {
    // Create test user
    const testUser = await createTestUser(testUserData);

    const updateInput: UpdateUserProfileInput = {
      id: testUser.id,
      name: 'Jane Smith',
      age: 30,
      bio: 'Updated bio description',
      profile_picture: 'https://example.com/updated.jpg'
    };

    const result = await updateUserProfile(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(testUser.id);
    expect(result.name).toEqual('Jane Smith');
    expect(result.age).toEqual(30);
    expect(result.bio).toEqual('Updated bio description');
    expect(result.profile_picture).toEqual('https://example.com/updated.jpg');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.created_at).toEqual(testUser.created_at);
  });

  it('should update only specified fields', async () => {
    // Create test user
    const testUser = await createTestUser(testUserData);

    const updateInput: UpdateUserProfileInput = {
      id: testUser.id,
      name: 'Updated Name',
      bio: 'Updated bio only'
    };

    const result = await updateUserProfile(updateInput);

    // Verify only specified fields are updated
    expect(result.name).toEqual('Updated Name');
    expect(result.bio).toEqual('Updated bio only');
    // Original fields should remain unchanged
    expect(result.age).toEqual(testUserData.age);
    expect(result.profile_picture).toEqual('https://example.com/original.jpg');
  });

  it('should set profile_picture to null when explicitly provided', async () => {
    // Create test user with profile picture
    const testUser = await createTestUser(testUserData);

    const updateInput: UpdateUserProfileInput = {
      id: testUser.id,
      profile_picture: null
    };

    const result = await updateUserProfile(updateInput);

    expect(result.profile_picture).toBeNull();
    // Other fields should remain unchanged
    expect(result.name).toEqual(testUserData.name);
    expect(result.age).toEqual(testUserData.age);
    expect(result.bio).toEqual(testUserData.bio);
  });

  it('should save updated data to database', async () => {
    // Create test user
    const testUser = await createTestUser(testUserData);

    const updateInput: UpdateUserProfileInput = {
      id: testUser.id,
      name: 'Database Update Test',
      age: 35
    };

    await updateUserProfile(updateInput);

    // Query database directly to verify persistence
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, testUser.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].name).toEqual('Database Update Test');
    expect(users[0].age).toEqual(35);
    expect(users[0].bio).toEqual(testUserData.bio); // Unchanged
  });

  it('should throw error when user does not exist', async () => {
    const updateInput: UpdateUserProfileInput = {
      id: 99999, // Non-existent user ID
      name: 'Should Not Work'
    };

    await expect(updateUserProfile(updateInput)).rejects.toThrow(/User with id 99999 not found/i);
  });

  it('should handle updating user with null profile_picture initially', async () => {
    // Create user without profile picture
    const userWithoutPicture = await createTestUser({
      name: 'No Picture User',
      age: 28,
      bio: 'No picture initially'
      // profile_picture is optional and will default to null
    });

    const updateInput: UpdateUserProfileInput = {
      id: userWithoutPicture.id,
      profile_picture: 'https://example.com/new-picture.jpg'
    };

    const result = await updateUserProfile(updateInput);

    expect(result.profile_picture).toEqual('https://example.com/new-picture.jpg');
    expect(result.name).toEqual('No Picture User');
  });

  it('should handle partial update with minimum age boundary', async () => {
    // Create test user
    const testUser = await createTestUser(testUserData);

    const updateInput: UpdateUserProfileInput = {
      id: testUser.id,
      age: 18 // Minimum allowed age
    };

    const result = await updateUserProfile(updateInput);

    expect(result.age).toEqual(18);
    expect(result.name).toEqual(testUserData.name); // Unchanged
  });

  it('should handle partial update with maximum age boundary', async () => {
    // Create test user
    const testUser = await createTestUser(testUserData);

    const updateInput: UpdateUserProfileInput = {
      id: testUser.id,
      age: 100 // Maximum allowed age
    };

    const result = await updateUserProfile(updateInput);

    expect(result.age).toEqual(100);
    expect(result.bio).toEqual(testUserData.bio); // Unchanged
  });
});