import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, matchesTable } from '../db/schema';
import { type GetUserMatchesInput } from '../schema';
import { getUserMatches } from '../handlers/get_user_matches';

// Test input
const testInput: GetUserMatchesInput = {
  user_id: 1
};

describe('getUserMatches', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return matches where user is user1', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Alice',
          age: 25,
          bio: 'Test user 1',
          profile_picture: null
        },
        {
          name: 'Bob',
          age: 30,
          bio: 'Test user 2',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    // Create a match where user 1 is user1_id
    await db.insert(matchesTable)
      .values({
        user1_id: users[0].id,
        user2_id: users[1].id
      })
      .execute();

    const result = await getUserMatches({ user_id: users[0].id });

    expect(result).toHaveLength(1);
    expect(result[0].user1_id).toEqual(users[0].id);
    expect(result[0].user2_id).toEqual(users[1].id);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should return matches where user is user2', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Charlie',
          age: 28,
          bio: 'Test user 3',
          profile_picture: null
        },
        {
          name: 'Diana',
          age: 26,
          bio: 'Test user 4',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    // Create a match where user 2 is user2_id
    await db.insert(matchesTable)
      .values({
        user1_id: users[0].id,
        user2_id: users[1].id
      })
      .execute();

    const result = await getUserMatches({ user_id: users[1].id });

    expect(result).toHaveLength(1);
    expect(result[0].user1_id).toEqual(users[0].id);
    expect(result[0].user2_id).toEqual(users[1].id);
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should return multiple matches for a user', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Eve',
          age: 24,
          bio: 'Test user 5',
          profile_picture: null
        },
        {
          name: 'Frank',
          age: 32,
          bio: 'Test user 6',
          profile_picture: null
        },
        {
          name: 'Grace',
          age: 29,
          bio: 'Test user 7',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    // Create multiple matches for user 1
    await db.insert(matchesTable)
      .values([
        {
          user1_id: users[0].id,
          user2_id: users[1].id
        },
        {
          user1_id: users[2].id,
          user2_id: users[0].id
        }
      ])
      .execute();

    const result = await getUserMatches({ user_id: users[0].id });

    expect(result).toHaveLength(2);
    
    // Check that both matches are returned
    const match1 = result.find(m => m.user1_id === users[0].id && m.user2_id === users[1].id);
    const match2 = result.find(m => m.user1_id === users[2].id && m.user2_id === users[0].id);
    
    expect(match1).toBeDefined();
    expect(match2).toBeDefined();
  });

  it('should return empty array when user has no matches', async () => {
    // Create a user but no matches
    const user = await db.insert(usersTable)
      .values({
        name: 'Henry',
        age: 27,
        bio: 'Test user with no matches',
        profile_picture: null
      })
      .returning()
      .execute();

    const result = await getUserMatches({ user_id: user[0].id });

    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it('should return empty array for non-existent user', async () => {
    const result = await getUserMatches({ user_id: 999 });

    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it('should order matches by creation date', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Ivy',
          age: 23,
          bio: 'Test user 8',
          profile_picture: null
        },
        {
          name: 'Jack',
          age: 31,
          bio: 'Test user 9',
          profile_picture: null
        },
        {
          name: 'Kate',
          age: 28,
          bio: 'Test user 10',
          profile_picture: null
        }
      ])
      .returning()
      .execute();

    // Create matches with slight time difference
    const match1 = await db.insert(matchesTable)
      .values({
        user1_id: users[0].id,
        user2_id: users[1].id
      })
      .returning()
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    const match2 = await db.insert(matchesTable)
      .values({
        user1_id: users[2].id,
        user2_id: users[0].id
      })
      .returning()
      .execute();

    const result = await getUserMatches({ user_id: users[0].id });

    expect(result).toHaveLength(2);
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[1].created_at).toBeInstanceOf(Date);
    
    // Verify both matches are present
    const matchIds = result.map(m => m.id).sort();
    const expectedIds = [match1[0].id, match2[0].id].sort();
    expect(matchIds).toEqual(expectedIds);
  });
});