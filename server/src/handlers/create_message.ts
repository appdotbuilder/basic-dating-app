import { db } from '../db';
import { matchesTable, messagesTable } from '../db/schema';
import { type CreateMessageInput, type Message } from '../schema';
import { eq, or, and } from 'drizzle-orm';

export const createMessage = async (input: CreateMessageInput): Promise<Message> => {
  try {
    // 1. Verify that the match exists and get match details
    const matches = await db.select()
      .from(matchesTable)
      .where(eq(matchesTable.id, input.match_id))
      .execute();

    if (matches.length === 0) {
      throw new Error('Match not found');
    }

    const match = matches[0];

    // 2. Verify that the sender is part of the match (either user1_id or user2_id)
    const senderIsPartOfMatch = match.user1_id === input.sender_id || match.user2_id === input.sender_id;
    
    if (!senderIsPartOfMatch) {
      throw new Error('Sender is not part of this match');
    }

    // 3. Create and persist the message in the messages table
    const result = await db.insert(messagesTable)
      .values({
        match_id: input.match_id,
        sender_id: input.sender_id,
        content: input.content
      })
      .returning()
      .execute();

    // 4. Return the created message
    return result[0];
  } catch (error) {
    console.error('Message creation failed:', error);
    throw error;
  }
};