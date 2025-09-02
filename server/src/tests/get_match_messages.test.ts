import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, matchesTable, messagesTable } from '../db/schema';
import { type GetMatchMessagesInput } from '../schema';
import { getMatchMessages } from '../handlers/get_match_messages';

// Test data setup
const testUser1 = {
  name: 'Alice Smith',
  age: 25,
  bio: 'Love hiking and coffee',
  profile_picture: 'https://example.com/alice.jpg'
};

const testUser2 = {
  name: 'Bob Johnson',
  age: 28,
  bio: 'Photographer and traveler',
  profile_picture: 'https://example.com/bob.jpg'
};

const testInput: GetMatchMessagesInput = {
  match_id: 1
};

describe('getMatchMessages', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return messages for a match ordered by creation time', async () => {
    // Create users
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Create a match
    const matches = await db.insert(matchesTable)
      .values({
        user1_id: user1Id,
        user2_id: user2Id
      })
      .returning()
      .execute();

    const matchId = matches[0].id;

    // Create messages with different timestamps
    const now = new Date();
    const message1Time = new Date(now.getTime() - 3000); // 3 seconds ago
    const message2Time = new Date(now.getTime() - 2000); // 2 seconds ago
    const message3Time = new Date(now.getTime() - 1000); // 1 second ago

    await db.insert(messagesTable)
      .values([
        {
          match_id: matchId,
          sender_id: user1Id,
          content: 'Hello there!',
          created_at: message1Time
        },
        {
          match_id: matchId,
          sender_id: user2Id,
          content: 'Hi! How are you?',
          created_at: message2Time
        },
        {
          match_id: matchId,
          sender_id: user1Id,
          content: 'I\'m doing great, thanks!',
          created_at: message3Time
        }
      ])
      .execute();

    const result = await getMatchMessages({ match_id: matchId });

    // Should return 3 messages
    expect(result).toHaveLength(3);

    // Should be ordered by created_at (oldest first)
    expect(result[0].content).toEqual('Hello there!');
    expect(result[0].sender_id).toEqual(user1Id);
    expect(result[1].content).toEqual('Hi! How are you?');
    expect(result[1].sender_id).toEqual(user2Id);
    expect(result[2].content).toEqual('I\'m doing great, thanks!');
    expect(result[2].sender_id).toEqual(user1Id);

    // Verify all messages have correct match_id
    result.forEach(message => {
      expect(message.match_id).toEqual(matchId);
      expect(message.id).toBeDefined();
      expect(message.created_at).toBeInstanceOf(Date);
    });

    // Verify chronological order
    expect(result[0].created_at.getTime()).toBeLessThan(result[1].created_at.getTime());
    expect(result[1].created_at.getTime()).toBeLessThan(result[2].created_at.getTime());
  });

  it('should return empty array for match with no messages', async () => {
    // Create users and match but no messages
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    const matches = await db.insert(matchesTable)
      .values({
        user1_id: users[0].id,
        user2_id: users[1].id
      })
      .returning()
      .execute();

    const result = await getMatchMessages({ match_id: matches[0].id });

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return empty array for non-existent match', async () => {
    const result = await getMatchMessages({ match_id: 999 });

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should only return messages for the specified match', async () => {
    // Create users
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Create two different matches
    const matches = await db.insert(matchesTable)
      .values([
        { user1_id: user1Id, user2_id: user2Id },
        { user1_id: user2Id, user2_id: user1Id }
      ])
      .returning()
      .execute();

    const match1Id = matches[0].id;
    const match2Id = matches[1].id;

    // Create messages for both matches
    await db.insert(messagesTable)
      .values([
        {
          match_id: match1Id,
          sender_id: user1Id,
          content: 'Message in match 1'
        },
        {
          match_id: match2Id,
          sender_id: user2Id,
          content: 'Message in match 2'
        },
        {
          match_id: match1Id,
          sender_id: user2Id,
          content: 'Another message in match 1'
        }
      ])
      .execute();

    // Query messages for match 1
    const result = await getMatchMessages({ match_id: match1Id });

    expect(result).toHaveLength(2);
    result.forEach(message => {
      expect(message.match_id).toEqual(match1Id);
    });

    // Verify content matches what we expect for match 1
    const contents = result.map(m => m.content);
    expect(contents).toContain('Message in match 1');
    expect(contents).toContain('Another message in match 1');
    expect(contents).not.toContain('Message in match 2');
  });

  it('should handle messages with long content correctly', async () => {
    // Create users and match
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    const matches = await db.insert(matchesTable)
      .values({
        user1_id: users[0].id,
        user2_id: users[1].id
      })
      .returning()
      .execute();

    const longMessage = 'A'.repeat(1000); // Max length message

    await db.insert(messagesTable)
      .values({
        match_id: matches[0].id,
        sender_id: users[0].id,
        content: longMessage
      })
      .execute();

    const result = await getMatchMessages({ match_id: matches[0].id });

    expect(result).toHaveLength(1);
    expect(result[0].content).toEqual(longMessage);
    expect(result[0].content.length).toEqual(1000);
  });
});