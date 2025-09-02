import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { trpc } from '@/utils/trpc';
import { Send, ArrowLeft, User, MessageCircle } from 'lucide-react';
import type { Match, Message, UserProfile } from '../../../server/src/schema';

interface ChatViewProps {
  match: Match;
  currentUserId: number;
  onBack: () => void;
}

export function ChatView({ match, currentUserId, onBack }: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Determine the other user's ID
  const otherUserId = match.user1_id === currentUserId ? match.user2_id : match.user1_id;

  const loadMessages = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getMatchMessages.query({ match_id: match.id });
      setMessages(result);
      
      // Scroll to bottom after loading messages
      setTimeout(() => {
        if (scrollAreaRef.current) {
          const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
          if (scrollElement) {
            scrollElement.scrollTop = scrollElement.scrollHeight;
          }
        }
      }, 100);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setIsLoading(false);
    }
  }, [match.id]);

  const loadOtherUserProfile = useCallback(async () => {
    try {
      const profile = await trpc.getUserProfile.query({ userId: otherUserId });
      setOtherUser(profile);
    } catch (error) {
      console.error('Failed to load other user profile:', error);
    }
  }, [otherUserId]);

  useEffect(() => {
    loadMessages();
    loadOtherUserProfile();
  }, [loadMessages, loadOtherUserProfile]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setIsSending(true);
    const messageText = newMessage;
    setNewMessage(''); // Clear input immediately for better UX

    try {
      const sentMessage = await trpc.createMessage.mutate({
        match_id: match.id,
        sender_id: currentUserId,
        content: messageText
      });

      setMessages((prev: Message[]) => [...prev, sentMessage]);
      
      // Scroll to bottom after sending
      setTimeout(() => {
        if (scrollAreaRef.current) {
          const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
          if (scrollElement) {
            scrollElement.scrollTop = scrollElement.scrollHeight;
          }
        }
      }, 100);
    } catch (error) {
      console.error('Failed to send message:', error);
      // Restore message on error
      setNewMessage(messageText);
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading && !otherUser) {
    return (
      <div className="flex justify-center items-center min-h-[500px]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-600">Loading conversation... 💬</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="border-2 border-pink-100 h-[600px] flex flex-col">
        <CardHeader className="pb-3 border-b border-pink-100">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="hover:bg-pink-50"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>

            <Avatar className="w-10 h-10 border-2 border-pink-200">
              <AvatarImage src={otherUser?.profile_picture || undefined} />
              <AvatarFallback className="bg-gradient-to-br from-pink-100 to-purple-100">
                <User className="w-5 h-5 text-pink-500" />
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <CardTitle className="text-lg">
                {otherUser?.name || 'Loading...'}
              </CardTitle>
              {otherUser?.age && (
                <p className="text-sm text-gray-600">{otherUser.age} years old</p>
              )}
            </div>

            <MessageCircle className="w-5 h-5 text-pink-500" />
          </div>
        </CardHeader>

        <CardContent className="flex-1 p-0 flex flex-col">
          <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
            {isLoading && messages.length === 0 ? (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-12">
                <div className="space-y-4">
                  <div className="text-4xl">👋</div>
                  <h3 className="font-semibold text-gray-800">Start the conversation!</h3>
                  <p className="text-gray-600 text-sm max-w-xs mx-auto">
                    Say hello to {otherUser?.name || 'your match'} and break the ice
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message: Message) => {
                  const isCurrentUser = message.sender_id === currentUserId;
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex items-end space-x-2 max-w-xs ${isCurrentUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
                        {!isCurrentUser && (
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={otherUser?.profile_picture || undefined} />
                            <AvatarFallback className="bg-gradient-to-br from-pink-100 to-purple-100 text-xs">
                              <User className="w-3 h-3 text-pink-500" />
                            </AvatarFallback>
                          </Avatar>
                        )}
                        
                        <div className={`rounded-2xl px-4 py-2 ${
                          isCurrentUser
                            ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          <p className="text-sm">{message.content}</p>
                          <p className={`text-xs mt-1 ${
                            isCurrentUser ? 'text-pink-100' : 'text-gray-500'
                          }`}>
                            {message.created_at.toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          <div className="border-t border-pink-100 p-4">
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <Input
                value={newMessage}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewMessage(e.target.value)}
                placeholder={`Message ${otherUser?.name || 'your match'}...`}
                className="flex-1 border-pink-200 focus:border-pink-400"
                maxLength={1000}
                disabled={isSending}
              />
              <Button
                type="submit"
                disabled={!newMessage.trim() || isSending}
                className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white px-4"
              >
                {isSending ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}