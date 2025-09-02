import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createUserProfileInputSchema,
  updateUserProfileInputSchema,
  createSwipeInputSchema,
  createMessageInputSchema,
  getBrowsingProfilesInputSchema,
  getUserMatchesInputSchema,
  getMatchMessagesInputSchema
} from './schema';

// Import handlers
import { createUserProfile } from './handlers/create_user_profile';
import { updateUserProfile } from './handlers/update_user_profile';
import { getUserProfile } from './handlers/get_user_profile';
import { getBrowsingProfiles } from './handlers/get_browsing_profiles';
import { createSwipe } from './handlers/create_swipe';
import { getUserMatches } from './handlers/get_user_matches';
import { createMessage } from './handlers/create_message';
import { getMatchMessages } from './handlers/get_match_messages';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User profile management
  createUserProfile: publicProcedure
    .input(createUserProfileInputSchema)
    .mutation(({ input }) => createUserProfile(input)),

  updateUserProfile: publicProcedure
    .input(updateUserProfileInputSchema)
    .mutation(({ input }) => updateUserProfile(input)),

  getUserProfile: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getUserProfile(input.userId)),

  // Profile browsing
  getBrowsingProfiles: publicProcedure
    .input(getBrowsingProfilesInputSchema)
    .query(({ input }) => getBrowsingProfiles(input)),

  // Swiping (like/dislike)
  createSwipe: publicProcedure
    .input(createSwipeInputSchema)
    .mutation(({ input }) => createSwipe(input)),

  // Matches
  getUserMatches: publicProcedure
    .input(getUserMatchesInputSchema)
    .query(({ input }) => getUserMatches(input)),

  // Messaging
  createMessage: publicProcedure
    .input(createMessageInputSchema)
    .mutation(({ input }) => createMessage(input)),

  getMatchMessages: publicProcedure
    .input(getMatchMessagesInputSchema)
    .query(({ input }) => getMatchMessages(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Dating App TRPC server listening at port: ${port}`);
}

start();