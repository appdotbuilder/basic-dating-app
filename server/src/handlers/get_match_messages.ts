import { db } from '../db';
import { messagesTable } from '../db/schema';
import { type GetMatchMessagesInput, type Message } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getMatchMessages = async (input: GetMatchMessagesInput): Promise<Message[]> => {
  try {
    // Query messages for the given match_id, ordered by created_at (oldest first)
    const results = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.match_id, input.match_id))
      .orderBy(asc(messagesTable.created_at))
      .execute();

    // Return the messages (no numeric conversions needed for this table)
    return results;
  } catch (error) {
    console.error('Failed to get match messages:', error);
    throw error;
  }
};