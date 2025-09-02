import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserProfileInput } from '../schema';
import { createUserProfile } from '../handlers/create_user_profile';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateUserProfileInput = {
  name: 'John Doe',
  age: 25,
  bio: 'Love hiking and photography. Looking for someone to explore the world with!',
  profile_picture: 'https://example.com/profile.jpg'
};

// Test input without optional profile picture
const testInputWithoutPicture: CreateUserProfileInput = {
  name: 'Jane Smith',
  age: 28,
  bio: 'Coffee enthusiast and book lover. Let\'s grab a coffee and chat!',
  profile_picture: null
};

describe('createUserProfile', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user profile with all fields', async () => {
    const result = await createUserProfile(testInput);

    // Basic field validation
    expect(result.name).toEqual('John Doe');
    expect(result.age).toEqual(25);
    expect(result.bio).toEqual('Love hiking and photography. Looking for someone to explore the world with!');
    expect(result.profile_picture).toEqual('https://example.com/profile.jpg');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toEqual('number');
    expect(result.id).toBeGreaterThan(0);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a user profile without profile picture', async () => {
    const result = await createUserProfile(testInputWithoutPicture);

    // Basic field validation
    expect(result.name).toEqual('Jane Smith');
    expect(result.age).toEqual(28);
    expect(result.bio).toEqual('Coffee enthusiast and book lover. Let\'s grab a coffee and chat!');
    expect(result.profile_picture).toBeNull();
    expect(result.id).toBeDefined();
    expect(typeof result.id).toEqual('number');
    expect(result.id).toBeGreaterThan(0);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save user profile to database', async () => {
    const result = await createUserProfile(testInput);

    // Query using proper drizzle syntax
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].name).toEqual('John Doe');
    expect(users[0].age).toEqual(25);
    expect(users[0].bio).toEqual(testInput.bio);
    expect(users[0].profile_picture).toEqual('https://example.com/profile.jpg');
    expect(users[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle undefined profile_picture as null', async () => {
    const inputWithUndefinedPicture: CreateUserProfileInput = {
      name: 'Test User',
      age: 30,
      bio: 'Test bio'
      // profile_picture is undefined (not specified)
    };

    const result = await createUserProfile(inputWithUndefinedPicture);

    expect(result.profile_picture).toBeNull();

    // Verify in database
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users[0].profile_picture).toBeNull();
  });

  it('should create multiple user profiles with unique IDs', async () => {
    const result1 = await createUserProfile(testInput);
    const result2 = await createUserProfile(testInputWithoutPicture);

    // Each profile should have unique ID
    expect(result1.id).not.toEqual(result2.id);
    expect(result1.id).toBeGreaterThan(0);
    expect(result2.id).toBeGreaterThan(0);

    // Both should be saved to database
    const allUsers = await db.select()
      .from(usersTable)
      .execute();

    expect(allUsers).toHaveLength(2);
    expect(allUsers.map(u => u.id)).toContain(result1.id);
    expect(allUsers.map(u => u.id)).toContain(result2.id);
  });

  it('should set created_at timestamp automatically', async () => {
    const beforeCreate = new Date();
    const result = await createUserProfile(testInput);
    const afterCreate = new Date();

    // Check that created_at is within reasonable time range
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreate.getTime() - 1000); // Allow 1 second buffer
    expect(result.created_at.getTime()).toBeLessThanOrEqual(afterCreate.getTime() + 1000); // Allow 1 second buffer

    // Verify the timestamp is also saved correctly in database
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users[0].created_at).toBeInstanceOf(Date);
    expect(users[0].created_at.getTime()).toEqual(result.created_at.getTime());
  });
});