import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import { MessageCircle, User, Heart } from 'lucide-react';
import type { Match, UserProfile } from '../../../server/src/schema';

interface MatchesListProps {
  currentUserId: number;
  onMatchSelected: (match: Match) => void;
}

// Extended Match type with user profile information
interface MatchWithProfile extends Match {
  otherUser?: UserProfile | null;
}

export function MatchesList({ currentUserId, onMatchSelected }: MatchesListProps) {
  const [matches, setMatches] = useState<MatchWithProfile[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadMatches = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getUserMatches.query({ user_id: currentUserId });
      
      // For each match, we need to get the other user's profile
      const matchesWithProfiles: MatchWithProfile[] = await Promise.all(
        result.map(async (match: Match) => {
          try {
            // Determine the other user's ID
            const otherUserId = match.user1_id === currentUserId ? match.user2_id : match.user1_id;
            
            // Fetch the other user's profile
            const otherUser = await trpc.getUserProfile.query({ userId: otherUserId });
            
            return {
              ...match,
              otherUser: otherUser || null
            } as MatchWithProfile;
          } catch (error) {
            console.error('Failed to load profile for match:', match.id, error);
            return { ...match, otherUser: null } as MatchWithProfile; // Return match without profile if failed
          }
        })
      );
      
      setMatches(matchesWithProfiles);
    } catch (error) {
      console.error('Failed to load matches:', error);
    } finally {
      setIsLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-600">Loading your matches... 💕</p>
        </div>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="space-y-4">
          <div className="text-6xl">💔</div>
          <h3 className="text-xl font-semibold text-gray-800">No matches yet</h3>
          <p className="text-gray-600 max-w-md mx-auto">
            Keep swiping! When someone likes you back, they'll appear here and you can start chatting.
          </p>
          <Button
            onClick={loadMatches}
            className="bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-600 hover:to-purple-700"
          >
            🔄 Refresh Matches
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <Badge variant="secondary" className="bg-pink-100 text-pink-700 px-3 py-1">
          <Heart className="w-4 h-4 mr-1" />
          {matches.length} {matches.length === 1 ? 'Match' : 'Matches'}
        </Badge>
      </div>

      <div className="grid gap-4">
        {matches.map((match: MatchWithProfile) => (
          <Card
            key={match.id}
            className="border-2 border-pink-100 hover:border-pink-200 transition-colors cursor-pointer hover:shadow-lg"
            onClick={() => onMatchSelected(match)}
          >
            <CardContent className="p-4">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Avatar className="w-16 h-16 border-2 border-pink-200">
                    <AvatarImage src={match.otherUser?.profile_picture || undefined} />
                    <AvatarFallback className="bg-gradient-to-br from-pink-100 to-purple-100">
                      <User className="w-6 h-6 text-pink-500" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <Heart className="w-3 h-3 text-white" fill="currentColor" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-lg text-gray-900">
                        {match.otherUser?.name || 'Unknown User'}
                      </h3>
                      {match.otherUser?.age && (
                        <p className="text-sm text-gray-600">
                          {match.otherUser.age} years old
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">
                        Matched {match.created_at.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  
                  {match.otherUser?.bio && (
                    <p className="text-sm text-gray-700 mt-2 line-clamp-2">
                      {match.otherUser.bio}
                    </p>
                  )}
                </div>

                <Button
                  size="sm"
                  className="bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-600 hover:to-purple-700 shrink-0"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    onMatchSelected(match);
                  }}
                >
                  <MessageCircle className="w-4 h-4 mr-1" />
                  Chat
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}