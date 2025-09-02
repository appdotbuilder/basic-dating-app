import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import { Heart, X, User, Calendar } from 'lucide-react';
import type { UserProfile } from '../../../server/src/schema';

interface ProfileBrowserProps {
  currentUserId: number;
}

export function ProfileBrowser({ currentUserId }: ProfileBrowserProps) {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [currentProfileIndex, setCurrentProfileIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [swipeLoading, setSwipeLoading] = useState(false);

  const loadProfiles = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getBrowsingProfiles.query({ user_id: currentUserId });
      setProfiles(result);
      setCurrentProfileIndex(0);
    } catch (error) {
      console.error('Failed to load profiles:', error);
    } finally {
      setIsLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const handleSwipe = async (isLike: boolean) => {
    const currentProfile = profiles[currentProfileIndex];
    if (!currentProfile) return;

    setSwipeLoading(true);
    try {
      await trpc.createSwipe.mutate({
        swiper_id: currentUserId,
        target_id: currentProfile.id,
        is_like: isLike
      });

      // Move to next profile
      if (currentProfileIndex < profiles.length - 1) {
        setCurrentProfileIndex((prev: number) => prev + 1);
      } else {
        // No more profiles, reload
        loadProfiles();
      }
    } catch (error) {
      console.error('Failed to swipe:', error);
    } finally {
      setSwipeLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[500px]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-600">Finding amazing people for you... ✨</p>
        </div>
      </div>
    );
  }

  if (profiles.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="space-y-4">
          <div className="text-6xl">😔</div>
          <h3 className="text-xl font-semibold text-gray-800">No more profiles</h3>
          <p className="text-gray-600">Check back later for more people to meet!</p>
          <Button
            onClick={loadProfiles}
            className="bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-600 hover:to-purple-700"
          >
            🔄 Refresh
          </Button>
        </div>
      </div>
    );
  }

  const currentProfile = profiles[currentProfileIndex];
  if (!currentProfile) return null;

  return (
    <div className="max-w-md mx-auto">
      <div className="mb-4 text-center">
        <p className="text-sm text-gray-600">
          {currentProfileIndex + 1} of {profiles.length} profiles
        </p>
      </div>

      <Card className="border-2 border-pink-100 shadow-xl bg-white overflow-hidden">
        <CardHeader className="p-0">
          <div className="relative">
            <div className="aspect-[4/5] bg-gradient-to-br from-pink-100 to-purple-100 flex items-center justify-center">
              {currentProfile.profile_picture ? (
                <img
                  src={currentProfile.profile_picture}
                  alt={currentProfile.name}
                  className="w-full h-full object-cover"
                  onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    target.nextElementSibling?.classList.remove('hidden');
                  }}
                />
              ) : null}
              <div className={`${currentProfile.profile_picture ? 'hidden' : ''} text-center`}>
                <User className="w-24 h-24 text-pink-400 mx-auto mb-4" />
                <p className="text-pink-500 font-medium">No photo yet</p>
              </div>
            </div>
            
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{currentProfile.name}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm">{currentProfile.age} years old</span>
                  </div>
                </div>
                <Badge variant="secondary" className="bg-white/20 text-white">
                  New
                </Badge>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              📖 About {currentProfile.name}
            </h3>
            <p className="text-gray-700 leading-relaxed">{currentProfile.bio}</p>
          </div>

          <div className="flex gap-4 pt-4">
            <Button
              onClick={() => handleSwipe(false)}
              disabled={swipeLoading}
              variant="outline"
              size="lg"
              className="flex-1 border-2 border-gray-300 hover:border-red-300 hover:bg-red-50 text-gray-700 hover:text-red-600 py-3"
            >
              <X className="w-6 h-6 mr-2" />
              Pass
            </Button>
            
            <Button
              onClick={() => handleSwipe(true)}
              disabled={swipeLoading}
              size="lg"
              className="flex-1 bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white py-3 shadow-lg hover:shadow-xl"
            >
              <Heart className="w-6 h-6 mr-2" />
              Like
            </Button>
          </div>

          {swipeLoading && (
            <div className="text-center py-2">
              <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}