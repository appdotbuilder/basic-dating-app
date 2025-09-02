import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, swipesTable, matchesTable } from '../db/schema';
import { type CreateSwipeInput } from '../schema';
import { createSwipe } from '../handlers/create_swipe';
import { eq, and } from 'drizzle-orm';

// Test users setup
const createTestUsers = async () => {
  const users = await db.insert(usersTable)
    .values([
      {
        name: 'Alice',
        age: 25,
        bio: 'Love hiking and coffee',
        profile_picture: 'https://example.com/alice.jpg'
      },
      {
        name: 'Bob',
        age: 28,
        bio: 'Software engineer',
        profile_picture: 'https://example.com/bob.jpg'
      },
      {
        name: 'Charlie',
        age: 30,
        bio: 'Artist and musician',
        profile_picture: null
      }
    ])
    .returning()
    .execute();

  return users;
};

describe('createSwipe', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a like swipe successfully', async () => {
    const users = await createTestUsers();
    const [alice, bob] = users;

    const input: CreateSwipeInput = {
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: true
    };

    const result = await createSwipe(input);

    // Verify swipe creation
    expect(result.swipe.id).toBeDefined();
    expect(result.swipe.swiper_id).toEqual(alice.id);
    expect(result.swipe.target_id).toEqual(bob.id);
    expect(result.swipe.is_like).toEqual(true);
    expect(result.swipe.created_at).toBeInstanceOf(Date);

    // No match should be created yet
    expect(result.match).toBeUndefined();
  });

  it('should create a dislike swipe successfully', async () => {
    const users = await createTestUsers();
    const [alice, bob] = users;

    const input: CreateSwipeInput = {
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: false
    };

    const result = await createSwipe(input);

    // Verify swipe creation
    expect(result.swipe.swiper_id).toEqual(alice.id);
    expect(result.swipe.target_id).toEqual(bob.id);
    expect(result.swipe.is_like).toEqual(false);
    expect(result.match).toBeUndefined();
  });

  it('should save swipe to database', async () => {
    const users = await createTestUsers();
    const [alice, bob] = users;

    const input: CreateSwipeInput = {
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: true
    };

    const result = await createSwipe(input);

    // Query database to verify persistence
    const swipes = await db.select()
      .from(swipesTable)
      .where(eq(swipesTable.id, result.swipe.id))
      .execute();

    expect(swipes).toHaveLength(1);
    expect(swipes[0].swiper_id).toEqual(alice.id);
    expect(swipes[0].target_id).toEqual(bob.id);
    expect(swipes[0].is_like).toEqual(true);
    expect(swipes[0].created_at).toBeInstanceOf(Date);
  });

  it('should create a match when mutual like exists', async () => {
    const users = await createTestUsers();
    const [alice, bob] = users;

    // First, Bob likes Alice
    await createSwipe({
      swiper_id: bob.id,
      target_id: alice.id,
      is_like: true
    });

    // Then Alice likes Bob back - this should create a match
    const result = await createSwipe({
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: true
    });

    // Verify swipe was created
    expect(result.swipe.swiper_id).toEqual(alice.id);
    expect(result.swipe.target_id).toEqual(bob.id);
    expect(result.swipe.is_like).toEqual(true);

    // Verify match was created
    expect(result.match).toBeDefined();
    expect(result.match!.id).toBeDefined();
    expect(result.match!.created_at).toBeInstanceOf(Date);
    
    // Match should have consistent user ID ordering (smaller ID first)
    const expectedUser1Id = Math.min(alice.id, bob.id);
    const expectedUser2Id = Math.max(alice.id, bob.id);
    expect(result.match!.user1_id).toEqual(expectedUser1Id);
    expect(result.match!.user2_id).toEqual(expectedUser2Id);
  });

  it('should save match to database', async () => {
    const users = await createTestUsers();
    const [alice, bob] = users;

    // Create mutual likes
    await createSwipe({
      swiper_id: bob.id,
      target_id: alice.id,
      is_like: true
    });

    const result = await createSwipe({
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: true
    });

    // Query database to verify match persistence
    const matches = await db.select()
      .from(matchesTable)
      .where(eq(matchesTable.id, result.match!.id))
      .execute();

    expect(matches).toHaveLength(1);
    expect(matches[0].user1_id).toEqual(Math.min(alice.id, bob.id));
    expect(matches[0].user2_id).toEqual(Math.max(alice.id, bob.id));
    expect(matches[0].created_at).toBeInstanceOf(Date);
  });

  it('should not create match for dislike', async () => {
    const users = await createTestUsers();
    const [alice, bob] = users;

    // Bob likes Alice
    await createSwipe({
      swiper_id: bob.id,
      target_id: alice.id,
      is_like: true
    });

    // Alice dislikes Bob - no match should be created
    const result = await createSwipe({
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: false
    });

    expect(result.swipe.is_like).toEqual(false);
    expect(result.match).toBeUndefined();
  });

  it('should prevent duplicate swipes', async () => {
    const users = await createTestUsers();
    const [alice, bob] = users;

    const input: CreateSwipeInput = {
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: true
    };

    // First swipe should succeed
    await createSwipe(input);

    // Second identical swipe should fail
    await expect(createSwipe(input)).rejects.toThrow(/already swiped/i);
  });

  it('should handle match with consistent user ID ordering', async () => {
    const users = await createTestUsers();
    const [alice, bob] = users;

    // Test both directions to ensure consistent ordering
    
    // Case 1: Higher ID user swipes first
    if (alice.id > bob.id) {
      await createSwipe({
        swiper_id: alice.id,
        target_id: bob.id,
        is_like: true
      });

      const result = await createSwipe({
        swiper_id: bob.id,
        target_id: alice.id,
        is_like: true
      });

      expect(result.match!.user1_id).toEqual(bob.id); // Smaller ID
      expect(result.match!.user2_id).toEqual(alice.id); // Larger ID
    } else {
      await createSwipe({
        swiper_id: bob.id,
        target_id: alice.id,
        is_like: true
      });

      const result = await createSwipe({
        swiper_id: alice.id,
        target_id: bob.id,
        is_like: true
      });

      expect(result.match!.user1_id).toEqual(alice.id); // Smaller ID
      expect(result.match!.user2_id).toEqual(bob.id); // Larger ID
    }
  });

  it('should not create duplicate matches', async () => {
    const users = await createTestUsers();
    const [alice, bob, charlie] = users;

    // Create mutual likes between Alice and Bob
    await createSwipe({
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: true
    });

    const result1 = await createSwipe({
      swiper_id: bob.id,
      target_id: alice.id,
      is_like: true
    });

    expect(result1.match).toBeDefined();

    // Create another set of swipes involving Charlie
    await createSwipe({
      swiper_id: charlie.id,
      target_id: alice.id,
      is_like: true
    });

    // Query matches to ensure only one exists between Alice and Bob
    const matches = await db.select()
      .from(matchesTable)
      .where(and(
        eq(matchesTable.user1_id, Math.min(alice.id, bob.id)),
        eq(matchesTable.user2_id, Math.max(alice.id, bob.id))
      ))
      .execute();

    expect(matches).toHaveLength(1);
  });

  it('should allow different users to swipe on same target', async () => {
    const users = await createTestUsers();
    const [alice, bob, charlie] = users;

    // Both Alice and Charlie can swipe on Bob
    const result1 = await createSwipe({
      swiper_id: alice.id,
      target_id: bob.id,
      is_like: true
    });

    const result2 = await createSwipe({
      swiper_id: charlie.id,
      target_id: bob.id,
      is_like: true
    });

    expect(result1.swipe.id).toBeDefined();
    expect(result2.swipe.id).toBeDefined();
    expect(result1.swipe.id).not.toEqual(result2.swipe.id);

    // No matches should be created yet
    expect(result1.match).toBeUndefined();
    expect(result2.match).toBeUndefined();
  });
});