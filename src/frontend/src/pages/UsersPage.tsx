import React from 'react';
import { Loader2, Users } from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { FollowButton } from '../components/FollowButton';
import {
  useGetAllUsers,
  useGetFollowerCount,
} from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { getInitials } from '../utils/format';
import { Link } from '@tanstack/react-router';

export function UsersPage() {
  const { identity } = useInternetIdentity();
  const { data: users = [], isLoading } = useGetAllUsers();
  const currentUserId = identity?.getPrincipal();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-primary animate-spin" />
        <p className="text-muted-foreground">Loading users...</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-4xl font-display tracking-wide mb-2 text-gradient">
          Discover Users
        </h1>
        <p className="text-muted-foreground">
          Connect with {users.length} {users.length === 1 ? 'user' : 'users'} on VideoGram
        </p>
      </div>

      {users.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Users className="h-16 w-16 text-muted-foreground" />
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">No users found</h2>
            <p className="text-muted-foreground">Check back later!</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {users.map(({ userId, profile }) => {
            const isSelf = currentUserId?.toString() === userId.toString();
            
            return (
              <UserCard
                key={userId.toString()}
                userId={userId}
                profile={profile}
                isSelf={isSelf}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function UserCard({
  userId,
  profile,
  isSelf,
}: {
  userId: any;
  profile: any;
  isSelf: boolean;
}) {
  const { data: followerCount } = useGetFollowerCount(userId);
  const username = profile?.username || 'Anonymous User';
  const avatarUrl = profile?.avatarUrl;
  const bio = profile?.bio;

  return (
    <Card className="video-card-glow transition-all duration-300 hover:scale-[1.02]">
      <CardContent className="p-6">
        <div className="flex flex-col items-center text-center gap-4">
          <Link 
            to="/profile" 
            search={{ user: userId.toString() }}
            className="group"
          >
            <Avatar className="h-20 w-20 ring-4 ring-primary/20 group-hover:ring-primary/40 transition-all">
              <AvatarImage src={avatarUrl} alt={username} />
              <AvatarFallback className="bg-secondary text-foreground text-xl">
                {getInitials(username)}
              </AvatarFallback>
            </Avatar>
          </Link>

          <div className="w-full">
            <Link 
              to="/profile" 
              search={{ user: userId.toString() }}
              className="hover:text-primary transition-colors"
            >
              <h3 className="font-semibold text-lg truncate">{username}</h3>
            </Link>
            {bio && (
              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                {bio}
              </p>
            )}
            <p className="text-sm text-muted-foreground mt-2">
              {Number(followerCount || 0n)} {Number(followerCount || 0n) === 1 ? 'follower' : 'followers'}
            </p>
          </div>

          {!isSelf && (
            <FollowButton
              targetUserId={userId}
              variant="default"
              size="sm"
              showIcon={true}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
