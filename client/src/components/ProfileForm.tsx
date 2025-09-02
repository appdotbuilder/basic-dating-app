import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { trpc } from '@/utils/trpc';
import { User, Camera } from 'lucide-react';
import type { UserProfile, CreateUserProfileInput, UpdateUserProfileInput } from '../../../server/src/schema';

interface ProfileFormProps {
  currentUser: UserProfile | null;
  onProfileCreated: (profile: UserProfile) => void;
  onProfileUpdated: (profile: UserProfile) => void;
}

export function ProfileForm({ currentUser, onProfileCreated, onProfileUpdated }: ProfileFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<CreateUserProfileInput>({
    name: currentUser?.name || '',
    age: currentUser?.age || 18,
    bio: currentUser?.bio || '',
    profile_picture: currentUser?.profile_picture || null
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (currentUser) {
        // Update existing profile
        const updateData: UpdateUserProfileInput = {
          id: currentUser.id,
          ...formData
        };
        const updatedProfile = await trpc.updateUserProfile.mutate(updateData);
        onProfileUpdated(updatedProfile);
      } else {
        // Create new profile
        const newProfile = await trpc.createUserProfile.mutate(formData);
        onProfileCreated(newProfile);
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="border-2 border-pink-100">
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Profile Picture Section */}
            <div className="text-center space-y-4">
              <div className="relative inline-block">
                <Avatar className="w-24 h-24 border-4 border-pink-200">
                  <AvatarImage src={formData.profile_picture || undefined} />
                  <AvatarFallback className="bg-gradient-to-br from-pink-100 to-purple-100">
                    <User className="w-8 h-8 text-pink-500" />
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-2 -right-2 p-1 bg-pink-500 rounded-full">
                  <Camera className="w-4 h-4 text-white" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile_picture" className="text-sm font-medium">
                  Profile Picture URL
                </Label>
                <Input
                  id="profile_picture"
                  type="url"
                  placeholder="https://example.com/your-photo.jpg"
                  value={formData.profile_picture || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CreateUserProfileInput) => ({
                      ...prev,
                      profile_picture: e.target.value || null
                    }))
                  }
                  className="text-center"
                />
                <p className="text-xs text-gray-500">
                  📸 Add a photo URL to show your best self
                </p>
              </div>
            </div>

            {/* Name Field */}
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium flex items-center gap-2">
                <span>✨ Your Name</span>
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your name"
                value={formData.name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: CreateUserProfileInput) => ({ ...prev, name: e.target.value }))
                }
                required
                className="text-lg"
              />
            </div>

            {/* Age Field */}
            <div className="space-y-2">
              <Label htmlFor="age" className="text-sm font-medium flex items-center gap-2">
                <span>🎂 Your Age</span>
              </Label>
              <Input
                id="age"
                type="number"
                placeholder="Enter your age"
                value={formData.age}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: CreateUserProfileInput) => ({
                    ...prev,
                    age: parseInt(e.target.value) || 18
                  }))
                }
                min="18"
                max="100"
                required
                className="text-lg"
              />
            </div>

            {/* Bio Field */}
            <div className="space-y-2">
              <Label htmlFor="bio" className="text-sm font-medium flex items-center gap-2">
                <span>📝 About You</span>
              </Label>
              <Textarea
                id="bio"
                placeholder="Tell people about yourself, your interests, what you're looking for..."
                value={formData.bio}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setFormData((prev: CreateUserProfileInput) => ({ ...prev, bio: e.target.value }))
                }
                required
                className="min-h-[120px] text-base resize-none"
                maxLength={500}
              />
              <p className="text-xs text-gray-500 text-right">
                {formData.bio.length}/500 characters
              </p>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white py-3 text-lg font-medium rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {currentUser ? 'Updating...' : 'Creating...'}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {currentUser ? '💫 Update Profile' : '🚀 Create Profile'}
                </span>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}