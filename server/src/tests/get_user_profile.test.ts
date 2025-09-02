import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { getUserProfile } from '../handlers/get_user_profile';

describe('getUserProfile', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return user profile when user exists', async () => {
    // Create a test user first
    const testUser = await db.insert(usersTable)
      .values({
        name: 'John Doe',
        age: 28,
        bio: 'A friendly person looking for meaningful connections',
        profile_picture: 'https://example.com/profile.jpg'
      })
      .returning()
      .execute();

    const userId = testUser[0].id;
    
    // Test the handler
    const result = await getUserProfile(userId);

    // Validate the result
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(userId);
    expect(result!.name).toEqual('John Doe');
    expect(result!.age).toEqual(28);
    expect(result!.bio).toEqual('A friendly person looking for meaningful connections');
    expect(result!.profile_picture).toEqual('https://example.com/profile.jpg');
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return user profile with null profile picture', async () => {
    // Create a test user without profile picture
    const testUser = await db.insert(usersTable)
      .values({
        name: 'Jane Smith',
        age: 25,
        bio: 'Love hiking and photography'
      })
      .returning()
      .execute();

    const userId = testUser[0].id;
    
    // Test the handler
    const result = await getUserProfile(userId);

    // Validate the result
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(userId);
    expect(result!.name).toEqual('Jane Smith');
    expect(result!.age).toEqual(25);
    expect(result!.bio).toEqual('Love hiking and photography');
    expect(result!.profile_picture).toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return null when user does not exist', async () => {
    // Test with a non-existent user ID
    const result = await getUserProfile(999);

    expect(result).toBeNull();
  });

  it('should handle multiple users correctly', async () => {
    // Create multiple test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Alice Johnson',
          age: 30,
          bio: 'Software engineer and coffee enthusiast'
        },
        {
          name: 'Bob Wilson',
          age: 35,
          bio: 'Adventure seeker and dog lover',
          profile_picture: 'https://example.com/bob.jpg'
        }
      ])
      .returning()
      .execute();

    // Test retrieving first user
    const user1 = await getUserProfile(users[0].id);
    expect(user1).not.toBeNull();
    expect(user1!.name).toEqual('Alice Johnson');
    expect(user1!.age).toEqual(30);
    expect(user1!.profile_picture).toBeNull();

    // Test retrieving second user
    const user2 = await getUserProfile(users[1].id);
    expect(user2).not.toBeNull();
    expect(user2!.name).toEqual('Bob Wilson');
    expect(user2!.age).toEqual(35);
    expect(user2!.profile_picture).toEqual('https://example.com/bob.jpg');
  });

  it('should preserve date accuracy', async () => {
    // Create a test user
    const beforeCreation = new Date();
    
    const testUser = await db.insert(usersTable)
      .values({
        name: 'Time Test User',
        age: 26,
        bio: 'Testing timestamp accuracy'
      })
      .returning()
      .execute();

    const afterCreation = new Date();
    const userId = testUser[0].id;
    
    // Test the handler
    const result = await getUserProfile(userId);

    // Validate timestamp is within expected range
    expect(result).not.toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result!.created_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
  });
});