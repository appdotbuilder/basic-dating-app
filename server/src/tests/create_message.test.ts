import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, matchesTable, messagesTable } from '../db/schema';
import { type CreateMessageInput } from '../schema';
import { createMessage } from '../handlers/create_message';
import { eq } from 'drizzle-orm';

// Test setup data
const testUser1 = {
  name: 'Alice',
  age: 25,
  bio: 'Looking for someone special',
  profile_picture: 'https://example.com/alice.jpg'
};

const testUser2 = {
  name: 'Bob',
  age: 28,
  bio: 'Love hiking and coffee',
  profile_picture: 'https://example.com/bob.jpg'
};

const testMessageInput: CreateMessageInput = {
  match_id: 1,
  sender_id: 1,
  content: 'Hey there! How are you doing?'
};

describe('createMessage', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a message successfully', async () => {
    // Create prerequisite users
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    const user1 = users[0];
    const user2 = users[1];

    // Create a match between the users
    const matches = await db.insert(matchesTable)
      .values({
        user1_id: user1.id,
        user2_id: user2.id
      })
      .returning()
      .execute();

    const match = matches[0];

    // Create message input with correct IDs
    const messageInput: CreateMessageInput = {
      match_id: match.id,
      sender_id: user1.id,
      content: 'Hello! Nice to match with you!'
    };

    const result = await createMessage(messageInput);

    // Verify message properties
    expect(result.match_id).toEqual(match.id);
    expect(result.sender_id).toEqual(user1.id);
    expect(result.content).toEqual('Hello! Nice to match with you!');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save message to database', async () => {
    // Create prerequisite users
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    const user1 = users[0];
    const user2 = users[1];

    // Create a match between the users
    const matches = await db.insert(matchesTable)
      .values({
        user1_id: user1.id,
        user2_id: user2.id
      })
      .returning()
      .execute();

    const match = matches[0];

    // Create message input with correct IDs
    const messageInput: CreateMessageInput = {
      match_id: match.id,
      sender_id: user2.id, // User2 sending message this time
      content: 'Thanks for the message! Looking forward to chatting.'
    };

    const result = await createMessage(messageInput);

    // Query database to verify message was saved
    const messages = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.id, result.id))
      .execute();

    expect(messages).toHaveLength(1);
    expect(messages[0].match_id).toEqual(match.id);
    expect(messages[0].sender_id).toEqual(user2.id);
    expect(messages[0].content).toEqual('Thanks for the message! Looking forward to chatting.');
    expect(messages[0].created_at).toBeInstanceOf(Date);
  });

  it('should allow both users in match to send messages', async () => {
    // Create prerequisite users
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    const user1 = users[0];
    const user2 = users[1];

    // Create a match between the users
    const matches = await db.insert(matchesTable)
      .values({
        user1_id: user1.id,
        user2_id: user2.id
      })
      .returning()
      .execute();

    const match = matches[0];

    // User1 sends a message
    const message1Input: CreateMessageInput = {
      match_id: match.id,
      sender_id: user1.id,
      content: 'Hi from user1!'
    };

    const result1 = await createMessage(message1Input);
    expect(result1.sender_id).toEqual(user1.id);
    expect(result1.content).toEqual('Hi from user1!');

    // User2 sends a message
    const message2Input: CreateMessageInput = {
      match_id: match.id,
      sender_id: user2.id,
      content: 'Hi from user2!'
    };

    const result2 = await createMessage(message2Input);
    expect(result2.sender_id).toEqual(user2.id);
    expect(result2.content).toEqual('Hi from user2!');

    // Verify both messages exist in database
    const allMessages = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.match_id, match.id))
      .execute();

    expect(allMessages).toHaveLength(2);
  });

  it('should throw error when match does not exist', async () => {
    const messageInput: CreateMessageInput = {
      match_id: 999, // Non-existent match ID
      sender_id: 1,
      content: 'This should fail'
    };

    await expect(createMessage(messageInput)).rejects.toThrow(/match not found/i);
  });

  it('should throw error when sender is not part of the match', async () => {
    // Create three users
    const users = await db.insert(usersTable)
      .values([
        testUser1,
        testUser2,
        { name: 'Charlie', age: 30, bio: 'Third user', profile_picture: null }
      ])
      .returning()
      .execute();

    const user1 = users[0];
    const user2 = users[1];
    const user3 = users[2];

    // Create a match between user1 and user2
    const matches = await db.insert(matchesTable)
      .values({
        user1_id: user1.id,
        user2_id: user2.id
      })
      .returning()
      .execute();

    const match = matches[0];

    // Try to send message as user3 (not part of the match)
    const messageInput: CreateMessageInput = {
      match_id: match.id,
      sender_id: user3.id, // User3 is not part of this match
      content: 'This should fail'
    };

    await expect(createMessage(messageInput)).rejects.toThrow(/sender is not part of this match/i);
  });

  it('should handle long content correctly', async () => {
    // Create prerequisite users
    const users = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    const user1 = users[0];
    const user2 = users[1];

    // Create a match between the users
    const matches = await db.insert(matchesTable)
      .values({
        user1_id: user1.id,
        user2_id: user2.id
      })
      .returning()
      .execute();

    const match = matches[0];

    // Create a long message (within the 1000 character limit from schema)
    const longContent = 'A'.repeat(500); // 500 characters, well within limit

    const messageInput: CreateMessageInput = {
      match_id: match.id,
      sender_id: user1.id,
      content: longContent
    };

    const result = await createMessage(messageInput);

    expect(result.content).toEqual(longContent);
    expect(result.content.length).toEqual(500);
  });
});