import React, { useState, useMemo } from 'react';
import { Loader2, Video } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { VideoPostCard } from '../components/VideoPostCard';
import {
  useGetAllVideoPosts,
  useLikeVideoPost,
  useUnlikeVideoPost,
  useGetFollowing,
} from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { toast } from 'sonner';
import { useNavigate } from '@tanstack/react-router';

export function HomePage() {
  const { data: posts, isLoading, isError } = useGetAllVideoPosts();
  const { identity } = useInternetIdentity();
  const currentUserPrincipal = identity?.getPrincipal();
  const { data: following = [] } = useGetFollowing(currentUserPrincipal || null);
  
  const likePost = useLikeVideoPost();
  const unlikePost = useUnlikeVideoPost();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<string>('all');

  const currentUserPrincipalStr = currentUserPrincipal?.toString();

  const followingPosts = useMemo(() => {
    if (!posts || !following.length) return [];
    return posts.filter(post => 
      following.some(id => id.toString() === post.owner.toString())
    );
  }, [posts, following]);

  const handleLike = async (postId: string) => {
    if (!identity) {
      toast.error('Please login to like videos');
      return;
    }
    try {
      await likePost.mutateAsync(postId);
    } catch (error) {
      console.error('Failed to like post:', error);
      toast.error('Failed to like video');
    }
  };

  const handleUnlike = async (postId: string) => {
    if (!identity) return;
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

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-primary animate-spin" />
        <p className="text-muted-foreground">Loading videos...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Video className="h-16 w-16 text-muted-foreground" />
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Failed to load videos</h2>
          <p className="text-muted-foreground">Please try refreshing the page</p>
        </div>
      </div>
    );
  }

  const renderPostGrid = (postsToRender: typeof posts) => {
    if (!postsToRender || postsToRender.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Video className="h-16 w-16 text-muted-foreground" />
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">No videos yet</h2>
            <p className="text-muted-foreground">
              {activeTab === 'following'
                ? 'Follow users to see their videos here!'
                : 'Be the first to share a video with the community!'}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
        {postsToRender.map((post) => {
          const isLiked = currentUserPrincipalStr
            ? post.likedBy.some((id) => id.toString() === currentUserPrincipalStr)
            : false;

          return (
            <VideoPostCard
              key={post.id}
              post={post}
              onLike={() => handleLike(post.id)}
              onUnlike={() => handleUnlike(post.id)}
              isLiked={isLiked}
              onViewProfile={handleViewProfile}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-4xl font-display tracking-wide mb-2 text-gradient">
          Discover
        </h1>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="all">
            All Posts ({posts?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="following" disabled={!identity}>
            Following ({followingPosts.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          {renderPostGrid(posts)}
        </TabsContent>

        <TabsContent value="following">
          {renderPostGrid(followingPosts)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
