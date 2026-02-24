import React from 'react';
import { Loader2, UserPlus, UserCheck } from 'lucide-react';
import { Button } from './ui/button';
import { useFollowUser, useUnfollowUser, useGetFollowing } from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { UserId } from '../backend.d';
import { toast } from 'sonner';

interface FollowButtonProps {
  targetUserId: UserId;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  showIcon?: boolean;
}

export function FollowButton({ 
  targetUserId, 
  variant = 'default', 
  size = 'default',
  showIcon = true 
}: FollowButtonProps) {
  const { identity } = useInternetIdentity();
  const currentUserId = identity?.getPrincipal();
  
  const { data: following } = useGetFollowing(currentUserId || null);
  const followMutation = useFollowUser();
  const unfollowMutation = useUnfollowUser();

  const isFollowing = following?.some(
    (id) => id.toString() === targetUserId.toString()
  );

  const isSelf = currentUserId?.toString() === targetUserId.toString();

  const handleClick = async () => {
    if (!identity) {
      toast.error('Please login to follow users');
      return;
    }

    try {
      if (isFollowing) {
        await unfollowMutation.mutateAsync(targetUserId);
        toast.success('Unfollowed successfully');
      } else {
        await followMutation.mutateAsync(targetUserId);
        toast.success('Following successfully');
      }
    } catch (error) {
      console.error('Follow/unfollow error:', error);
      toast.error(isFollowing ? 'Failed to unfollow' : 'Failed to follow');
    }
  };

  if (isSelf) {
    return null;
  }

  const isPending = followMutation.isPending || unfollowMutation.isPending;

  return (
    <Button
      variant={isFollowing ? 'outline' : variant}
      size={size}
      onClick={handleClick}
      disabled={isPending || !identity}
      className="gap-2"
    >
      {isPending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{isFollowing ? 'Unfollowing...' : 'Following...'}</span>
        </>
      ) : (
        <>
          {showIcon && (isFollowing ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />)}
          <span>{isFollowing ? 'Following' : 'Follow'}</span>
        </>
      )}
    </Button>
  );
}
