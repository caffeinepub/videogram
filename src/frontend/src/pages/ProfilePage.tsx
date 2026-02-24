import React, { useState } from 'react';
import { Loader2, Video, Edit, Save, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { VideoPostCard } from '../components/VideoPostCard';
import { FollowButton } from '../components/FollowButton';
import {
  useGetCallerUserProfile,
  useGetUserProfile,
  useGetVideoPostsByUser,
  useSaveCallerUserProfile,
  useDeleteVideoPost,
  useLikeVideoPost,
  useUnlikeVideoPost,
  useGetFollowerCount,
  useGetFollowingCount,
} from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { getInitials } from '../utils/format';
import { toast } from 'sonner';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { Principal } from '@icp-sdk/core/principal';

export function ProfilePage() {
  const { identity } = useInternetIdentity();
  const navigate = useNavigate();
  const searchParams = useSearch({ from: '/profile' }) as { user?: string };
  const viewingUserId = searchParams.user;
  
  const currentUserPrincipal = identity?.getPrincipal();
  const targetUserId = viewingUserId 
    ? Principal.fromText(viewingUserId)
    : currentUserPrincipal;
  
  const isOwnProfile = !viewingUserId || viewingUserId === currentUserPrincipal?.toString();

  const { data: callerProfile, isLoading: callerProfileLoading } = useGetCallerUserProfile();
  const { data: viewedProfile, isLoading: viewedProfileLoading } = useGetUserProfile(
    targetUserId || null
  );
  
  const userProfile = isOwnProfile ? callerProfile : viewedProfile;
  const profileLoading = isOwnProfile ? callerProfileLoading : viewedProfileLoading;

  const { data: userPosts, isLoading: postsLoading } = useGetVideoPostsByUser(
    targetUserId || null
  );
  const { data: followerCount } = useGetFollowerCount(targetUserId || null);
  const { data: followingCount } = useGetFollowingCount(targetUserId || null);

  const [isEditing, setIsEditing] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');

  const saveProfile = useSaveCallerUserProfile();
  const deletePost = useDeleteVideoPost();
  const likePost = useLikeVideoPost();
  const unlikePost = useUnlikeVideoPost();

  const handleEditClick = () => {
    if (userProfile) {
      setEditUsername(userProfile.username);
      setEditBio(userProfile.bio);
      setEditAvatarUrl(userProfile.avatarUrl);
      setIsEditing(true);
    }
  };

  const handleSaveClick = async () => {
    if (!editUsername.trim()) {
      toast.error('Username cannot be empty');
      return;
    }

    try {
      await saveProfile.mutateAsync({
        username: editUsername.trim(),
        bio: editBio.trim(),
        avatarUrl: editAvatarUrl.trim(),
      });
      toast.success('Profile updated successfully!');
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save profile:', error);
      toast.error('Failed to update profile');
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await deletePost.mutateAsync(postId);
      toast.success('Video deleted successfully');
    } catch (error) {
      console.error('Failed to delete post:', error);
      toast.error('Failed to delete video');
    }
  };

  const handleLike = async (postId: string) => {
    try {
      await likePost.mutateAsync(postId);
    } catch (error) {
      console.error('Failed to like post:', error);
      toast.error('Failed to like video');
    }
  };

  const handleUnlike = async (postId: string) => {
    try {
      await unlikePost.mutateAsync(postId);
    } catch (error) {
      console.error('Failed to unlike post:', error);
      toast.error('Failed to unlike video');
    }
  };

  const handleViewProfile = (userId: string) => {
    navigate({ to: '/profile', search: { user: userId } });
  };

  if (profileLoading || postsLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-primary animate-spin" />
        <p className="text-muted-foreground">Loading profile...</p>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-muted-foreground">No profile found</p>
      </div>
    );
  }

  const username = userProfile.username || 'Anonymous User';
  const bio = userProfile.bio;
  const avatarUrl = userProfile.avatarUrl;
  const postCount = userPosts?.length || 0;
  const currentUserPrincipalStr = currentUserPrincipal?.toString();

  return (
    <div className="w-full">
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-start justify-between">
            <CardTitle className="font-display text-2xl">
              {isOwnProfile ? 'My Profile' : `${username}'s Profile`}
            </CardTitle>
            {isOwnProfile && !isEditing && (
              <Button variant="outline" size="sm" onClick={handleEditClick}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-username">Username</Label>
                <Input
                  id="edit-username"
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  maxLength={30}
                  autoComplete="username"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-bio">Bio</Label>
                <Textarea
                  id="edit-bio"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  maxLength={200}
                  rows={3}
                  className="resize-none"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-avatar">Avatar URL</Label>
                <Input
                  id="edit-avatar"
                  type="url"
                  value={editAvatarUrl}
                  onChange={(e) => setEditAvatarUrl(e.target.value)}
                  autoComplete="url"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSaveClick}
                  disabled={saveProfile.isPending || !editUsername.trim()}
                  className="flex-1"
                >
                  {saveProfile.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancelEdit}
                  disabled={saveProfile.isPending}
                  className="flex-1"
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-6">
                <Avatar className="h-24 w-24 ring-4 ring-primary/20">
                  <AvatarImage src={avatarUrl} alt={username} />
                  <AvatarFallback className="bg-secondary text-foreground text-2xl">
                    {getInitials(username)}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 space-y-3">
                  <div>
                    <h2 className="text-2xl font-semibold">{username}</h2>
                    <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                      <span>{postCount} {postCount === 1 ? 'video' : 'videos'}</span>
                      <span>{Number(followerCount || 0n)} {Number(followerCount || 0n) === 1 ? 'follower' : 'followers'}</span>
                      <span>{Number(followingCount || 0n)} following</span>
                    </div>
                  </div>

                  {bio && <p className="text-foreground leading-relaxed">{bio}</p>}
                  
                  {!isOwnProfile && targetUserId && (
                    <FollowButton
                      targetUserId={targetUserId}
                      variant="default"
                      size="default"
                      showIcon={true}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mb-6">
        <h2 className="text-3xl font-display tracking-wide mb-2 text-gradient">
          {isOwnProfile ? 'My Videos' : 'Videos'}
        </h2>
        <p className="text-muted-foreground">
          {postCount} {postCount === 1 ? 'video' : 'videos'} shared
        </p>
      </div>

      {userPosts && userPosts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {userPosts.map((post) => {
            const isLiked = currentUserPrincipalStr
              ? post.likedBy.some((id) => id.toString() === currentUserPrincipalStr)
              : false;

            return (
              <VideoPostCard
                key={post.id}
                post={post}
                onLike={() => handleLike(post.id)}
                onUnlike={() => handleUnlike(post.id)}
                onDelete={isOwnProfile ? () => handleDeletePost(post.id) : undefined}
                isLiked={isLiked}
                canDelete={isOwnProfile}
                onViewProfile={handleViewProfile}
              />
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Video className="h-16 w-16 text-muted-foreground" />
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">No videos yet</h3>
            <p className="text-muted-foreground">
              {isOwnProfile ? 'Start sharing your videos with the community!' : 'This user hasn\'t shared any videos yet'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
