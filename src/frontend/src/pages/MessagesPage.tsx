import React, { useState, useEffect, useRef } from 'react';
import { Loader2, Send, MessageCircle, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { ScrollArea } from '../components/ui/scroll-area';
import { Badge } from '../components/ui/badge';
import {
  useGetUserConversations,
  useGetConversation,
  useSendMessage,
  useMarkMessageAsRead,
  useGetUserProfile,
} from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { formatRelativeTime, getInitials } from '../utils/format';
import { UserId } from '../backend.d';
import { Principal } from '@icp-sdk/core/principal';
import { toast } from 'sonner';

export function MessagesPage() {
  const { identity } = useInternetIdentity();
  const currentUserId = identity?.getPrincipal();
  const [selectedUserId, setSelectedUserId] = useState<UserId | null>(null);

  const { data: conversations = [], isLoading } = useGetUserConversations();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-primary animate-spin" />
        <p className="text-muted-foreground">Loading messages...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-[calc(100vh-12rem)]">
      <div className="flex flex-col lg:flex-row gap-4 h-full">
        {/* Conversations list */}
        <div className={`lg:w-1/3 ${selectedUserId ? 'hidden lg:block' : 'block'}`}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Messages</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[calc(100vh-20rem)]">
                {conversations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No conversations yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {conversations.map((conv) => {
                      const otherUserId =
                        conv.participant1.toString() === currentUserId?.toString()
                          ? conv.participant2
                          : conv.participant1;
                      const lastMessage = conv.messages[conv.messages.length - 1];
                      const unreadCount = conv.messages.filter(
                        (m) =>
                          !m.read &&
                          m.recipient.toString() === currentUserId?.toString()
                      ).length;

                      return (
                        <ConversationItem
                          key={conv.id}
                          userId={otherUserId}
                          lastMessage={lastMessage}
                          unreadCount={unreadCount}
                          isSelected={selectedUserId?.toString() === otherUserId.toString()}
                          onClick={() => setSelectedUserId(otherUserId)}
                        />
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Chat view */}
        <div className={`flex-1 ${selectedUserId ? 'block' : 'hidden lg:block'}`}>
          {selectedUserId ? (
            <ChatView
              userId={selectedUserId}
              currentUserId={currentUserId}
              onBack={() => setSelectedUserId(null)}
            />
          ) : (
            <Card className="h-full flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <MessageCircle className="h-16 w-16 mx-auto mb-4 opacity-30" />
                <p>Select a conversation to start messaging</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function ConversationItem({
  userId,
  lastMessage,
  unreadCount,
  isSelected,
  onClick,
}: {
  userId: UserId;
  lastMessage: any;
  unreadCount: number;
  isSelected: boolean;
  onClick: () => void;
}) {
  const { data: userProfile } = useGetUserProfile(userId);
  const username = userProfile?.username || 'Anonymous User';
  const avatarUrl = userProfile?.avatarUrl;

  return (
    <button
      onClick={onClick}
      className={`w-full p-3 rounded-lg transition-all text-left ${
        isSelected ? 'bg-primary/10 border-primary border' : 'hover:bg-secondary border border-transparent'
      }`}
    >
      <div className="flex items-center gap-3">
        <Avatar className="h-12 w-12">
          <AvatarImage src={avatarUrl} alt={username} />
          <AvatarFallback>{getInitials(username)}</AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className="font-semibold truncate">{username}</p>
            {unreadCount > 0 && (
              <Badge variant="default" className="ml-2">
                {unreadCount}
              </Badge>
            )}
          </div>
          {lastMessage && (
            <p className="text-sm text-muted-foreground truncate">
              {lastMessage.text}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}

function ChatView({
  userId,
  currentUserId,
  onBack,
}: {
  userId: UserId;
  currentUserId: UserId | undefined;
  onBack: () => void;
}) {
  const [messageText, setMessageText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: userProfile } = useGetUserProfile(userId);
  const { data: messages = [], isLoading } = useGetConversation(userId);
  const sendMessageMutation = useSendMessage();
  const markAsReadMutation = useMarkMessageAsRead();

  const username = userProfile?.username || 'Anonymous User';
  const avatarUrl = userProfile?.avatarUrl;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    messages.forEach((message) => {
      if (
        !message.read &&
        message.recipient.toString() === currentUserId?.toString()
      ) {
        markAsReadMutation.mutate(message.id);
      }
    });
  }, [messages, currentUserId]);

  const handleSendMessage = async () => {
    if (!messageText.trim()) return;

    try {
      await sendMessageMutation.mutateAsync({
        recipient: userId,
        text: messageText.trim(),
      });
      setMessageText('');
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
    }
  };

  const isPending = sendMessageMutation.isPending;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="border-b">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="lg:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Avatar className="h-10 w-10">
            <AvatarImage src={avatarUrl} alt={username} />
            <AvatarFallback>{getInitials(username)}</AvatarFallback>
          </Avatar>
          <CardTitle className="font-display text-xl">{username}</CardTitle>
        </div>
      </CardHeader>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <div className="flex flex-col items-center gap-2">
              <MessageCircle className="h-12 w-12 opacity-50" />
              <p>No messages yet</p>
              <p className="text-sm mt-2">Start the conversation!</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const isOwnMessage = message.sender.toString() === currentUserId?.toString();
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg px-4 py-2 ${
                      isOwnMessage
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-foreground'
                    }`}
                  >
                    <p className="text-sm">{message.text}</p>
                    <p
                      className={`text-xs mt-1 ${
                        isOwnMessage ? 'text-primary-foreground/70' : 'text-muted-foreground'
                      }`}
                    >
                      {formatRelativeTime(message.timestamp)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            placeholder="Type a message..."
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            disabled={isPending}
          />
          <Button
            size="icon"
            onClick={handleSendMessage}
            disabled={!messageText.trim() || isPending}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}
