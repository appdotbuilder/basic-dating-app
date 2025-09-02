import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, swipesTable } from '../db/schema';
import { type GetBrowsingProfilesInput } from '../schema';
import { getBrowsingProfiles } from '../handlers/get_browsing_profiles';

describe('getBrowsingProfiles', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all users except the current user when no swipes exist', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Current User',
          age: 25,
          bio: 'Current user bio',
          profile_picture: 'http://example.com/pic1.jpg'
        },
        {
          name: 'User 2',
          age: 28,
          bio: 'User 2 bio',
          profile_picture: 'http://example.com/pic2.jpg'
        },
        {
          name: 'User 3',
          age: 30,
          bio: 'User 3 bio',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    const currentUserId = users[0].id;
    const input: GetBrowsingProfilesInput = { user_id: currentUserId };

    const result = await getBrowsingProfiles(input);

    // Should return 2 profiles (excluding current user)
    expect(result).toHaveLength(2);
    
    // Verify current user is not included
    const userIds = result.map(profile => profile.id);
    expect(userIds).not.toContain(currentUserId);
    
    // Verify other users are included
    expect(userIds).toContain(users[1].id);
    expect(userIds).toContain(users[2].id);
    
    // Verify profile data integrity
    const user2Profile = result.find(profile => profile.id === users[1].id);
    expect(user2Profile).toBeDefined();
    expect(user2Profile!.name).toEqual('User 2');
    expect(user2Profile!.age).toEqual(28);
    expect(user2Profile!.bio).toEqual('User 2 bio');
    expect(user2Profile!.profile_picture).toEqual('http://example.com/pic2.jpg');
    expect(user2Profile!.created_at).toBeInstanceOf(Date);
  });

  it('should exclude users that have already been swiped on', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Current User',
          age: 25,
          bio: 'Current user bio',
          profile_picture: null
        },
        {
          name: 'Swiped User',
          age: 28,
          bio: 'Already swiped on',
          profile_picture: null
        },
        {
          name: 'Available User',
          age: 30,
          bio: 'Not swiped yet',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    const currentUserId = users[0].id;
    const swipedUserId = users[1].id;
    const availableUserId = users[2].id;

    // Create a swipe record
    await db.insert(swipesTable)
      .values({
        swiper_id: currentUserId,
        target_id: swipedUserId,
        is_like: true
      })
      .execute();

    const input: GetBrowsingProfilesInput = { user_id: currentUserId };
    const result = await getBrowsingProfiles(input);

    // Should return only 1 profile (available user)
    expect(result).toHaveLength(1);
    
    // Should only contain the available user
    expect(result[0].id).toEqual(availableUserId);
    expect(result[0].name).toEqual('Available User');
    
    // Verify excluded users
    const userIds = result.map(profile => profile.id);
    expect(userIds).not.toContain(currentUserId); // Current user excluded
    expect(userIds).not.toContain(swipedUserId);  // Swiped user excluded
  });

  it('should exclude users swiped on with both likes and dislikes', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Current User',
          age: 25,
          bio: 'Current user bio',
          profile_picture: null
        },
        {
          name: 'Liked User',
          age: 28,
          bio: 'Liked user',
          profile_picture: null
        },
        {
          name: 'Disliked User',
          age: 30,
          bio: 'Disliked user',
          profile_picture: null
        },
        {
          name: 'Available User',
          age: 32,
          bio: 'Available user',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    const currentUserId = users[0].id;
    
    // Create swipe records (both like and dislike)
    await db.insert(swipesTable)
      .values([
        {
          swiper_id: currentUserId,
          target_id: users[1].id, // Like
          is_like: true
        },
        {
          swiper_id: currentUserId,
          target_id: users[2].id, // Dislike
          is_like: false
        }
      ])
      .execute();

    const input: GetBrowsingProfilesInput = { user_id: currentUserId };
    const result = await getBrowsingProfiles(input);

    // Should return only 1 profile (available user)
    expect(result).toHaveLength(1);
    expect(result[0].id).toEqual(users[3].id);
    expect(result[0].name).toEqual('Available User');
  });

  it('should return empty array when all users have been swiped on', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Current User',
          age: 25,
          bio: 'Current user bio',
          profile_picture: null
        },
        {
          name: 'User 2',
          age: 28,
          bio: 'User 2 bio',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    const currentUserId = users[0].id;
    
    // Create swipe record for all other users
    await db.insert(swipesTable)
      .values({
        swiper_id: currentUserId,
        target_id: users[1].id,
        is_like: true
      })
      .execute();

    const input: GetBrowsingProfilesInput = { user_id: currentUserId };
    const result = await getBrowsingProfiles(input);

    expect(result).toHaveLength(0);
  });

  it('should return empty array when current user is the only user', async () => {
    // Create only current user
    const users = await db.insert(usersTable)
      .values({
        name: 'Only User',
        age: 25,
        bio: 'Only user in system',
        profile_picture: null
      })
      .returning()
      .execute();

    const currentUserId = users[0].id;
    const input: GetBrowsingProfilesInput = { user_id: currentUserId };
    
    const result = await getBrowsingProfiles(input);

    expect(result).toHaveLength(0);
  });

  it('should handle profile_picture null values correctly', async () => {
    // Create users with mixed profile_picture values
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Current User',
          age: 25,
          bio: 'Current user bio',
          profile_picture: null
        },
        {
          name: 'User with Picture',
          age: 28,
          bio: 'Has profile picture',
          profile_picture: 'http://example.com/pic.jpg'
        },
        {
          name: 'User without Picture',
          age: 30,
          bio: 'No profile picture',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    const currentUserId = users[0].id;
    const input: GetBrowsingProfilesInput = { user_id: currentUserId };
    
    const result = await getBrowsingProfiles(input);

    expect(result).toHaveLength(2);
    
    // Find users and verify profile_picture handling
    const userWithPic = result.find(u => u.name === 'User with Picture');
    const userWithoutPic = result.find(u => u.name === 'User without Picture');
    
    expect(userWithPic).toBeDefined();
    expect(userWithPic!.profile_picture).toEqual('http://example.com/pic.jpg');
    
    expect(userWithoutPic).toBeDefined();
    expect(userWithoutPic!.profile_picture).toBeNull();
  });
});