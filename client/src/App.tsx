import './App.css';
import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ProfileForm } from '@/components/ProfileForm';
import { ProfileBrowser } from '@/components/ProfileBrowser';
import { MatchesList } from '@/components/MatchesList';
import { ChatView } from '@/components/ChatView';
import { trpc } from '@/utils/trpc';
import { Heart, MessageCircle, User, Search } from 'lucide-react';
import type { UserProfile, Match } from '../../server/src/schema';

function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [activeTab, setActiveTab] = useState<string>('profile');

  // For demo purposes, we'll use a hardcoded user ID (in real app, this would come from authentication)
  const DEMO_USER_ID = 1;

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const profile = await trpc.getUserProfile.query({ userId: DEMO_USER_ID });
      setCurrentUser(profile);
    } catch {
      console.log('No profile found, user needs to create one');
    }
  };

  const handleProfileCreated = (profile: UserProfile) => {
    setCurrentUser(profile);
    setActiveTab('browse');
  };

  const handleMatchSelected = (match: Match) => {
    setSelectedMatch(match);
    setActiveTab('chat');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50">
      <div className="container mx-auto p-4 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent mb-2">
            💕 LoveConnect
          </h1>
          <p className="text-gray-600">Find your perfect match ✨</p>
        </div>

        <Card className="shadow-lg border-0 bg-white/80 backdrop-blur">
          <CardContent className="p-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <CardHeader className="pb-0">
                <TabsList className="grid w-full grid-cols-4 bg-gray-50 rounded-lg p-1">
                  <TabsTrigger value="profile" className="flex items-center gap-2 text-sm">
                    <User size={16} />
                    Profile
                  </TabsTrigger>
                  <TabsTrigger value="browse" className="flex items-center gap-2 text-sm" disabled={!currentUser}>
                    <Search size={16} />
                    Browse
                  </TabsTrigger>
                  <TabsTrigger value="matches" className="flex items-center gap-2 text-sm" disabled={!currentUser}>
                    <Heart size={16} />
                    Matches
                  </TabsTrigger>
                  <TabsTrigger value="chat" className="flex items-center gap-2 text-sm" disabled={!selectedMatch}>
                    <MessageCircle size={16} />
                    Chat
                  </TabsTrigger>
                </TabsList>
              </CardHeader>

              <div className="p-6">
                <TabsContent value="profile" className="mt-0">
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-semibold mb-2">
                      {currentUser ? '✏️ Edit Your Profile' : '🆕 Create Your Profile'}
                    </h2>
                    <p className="text-gray-600">
                      {currentUser ? 'Update your information to attract better matches' : 'Tell others about yourself to get started'}
                    </p>
                  </div>
                  <ProfileForm
                    currentUser={currentUser}
                    onProfileCreated={handleProfileCreated}
                    onProfileUpdated={setCurrentUser}
                  />
                </TabsContent>

                <TabsContent value="browse" className="mt-0">
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-semibold mb-2">🔍 Discover People</h2>
                    <p className="text-gray-600">Swipe right to like, left to pass</p>
                  </div>
                  {currentUser && (
                    <ProfileBrowser currentUserId={currentUser.id} />
                  )}
                </TabsContent>

                <TabsContent value="matches" className="mt-0">
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-semibold mb-2">💝 Your Matches</h2>
                    <p className="text-gray-600">People who liked you back</p>
                  </div>
                  {currentUser && (
                    <MatchesList
                      currentUserId={currentUser.id}
                      onMatchSelected={handleMatchSelected}
                    />
                  )}
                </TabsContent>

                <TabsContent value="chat" className="mt-0">
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-semibold mb-2">💬 Chat</h2>
                    <p className="text-gray-600">Start a conversation</p>
                  </div>
                  {selectedMatch && currentUser && (
                    <ChatView
                      match={selectedMatch}
                      currentUserId={currentUser.id}
                      onBack={() => setActiveTab('matches')}
                    />
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default App;