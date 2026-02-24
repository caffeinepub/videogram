import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { VideoPost, UserProfile, ExternalBlob, Comment, Message, ConversationView, UserId } from '../backend.d';
import { Principal } from '@icp-sdk/core/principal';

// ============================================================================
// USER PROFILE QUERIES
// ============================================================================

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useGetUserProfile(userId: Principal | null) {
  const { actor, isFetching } = useActor();

  return useQuery<UserProfile | null>({
    queryKey: ['userProfile', userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return null;
      return actor.getUserProfile(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error('Actor not available');
      await actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

// ============================================================================
// VIDEO POST QUERIES
// ============================================================================

export function useGetAllVideoPosts() {
  const { actor, isFetching } = useActor();

  return useQuery<VideoPost[]>({
    queryKey: ['videoPosts'],
    queryFn: async () => {
      if (!actor) return [];
      const posts = await actor.getAllVideoPosts();
      // Sort by createdAt descending (newest first)
      return posts.sort((a, b) => Number(b.createdAt - a.createdAt));
    },
    enabled: !!actor && !isFetching,
    staleTime: 30 * 1000, // 30 seconds
  });
}

export function useGetVideoPostsByUser(userId: Principal | null) {
  const { actor, isFetching } = useActor();

  return useQuery<VideoPost[]>({
    queryKey: ['videoPostsByUser', userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return [];
      const posts = await actor.getVideoPostsByUser(userId);
      return posts.sort((a, b) => Number(b.createdAt - a.createdAt));
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useCreateVideoPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      caption,
      videoBlob,
      thumbnailBlob,
    }: {
      caption: string;
      videoBlob: ExternalBlob;
      thumbnailBlob: ExternalBlob;
    }) => {
      if (!actor) throw new Error('Actor not available');
      // Type assertion needed due to backend.ts/backend.d.ts type mismatch
      return actor.createVideoPost(caption, videoBlob as any, thumbnailBlob as any);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videoPosts'] });
      queryClient.invalidateQueries({ queryKey: ['videoPostsByUser'] });
    },
  });
}

export function useDeleteVideoPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error('Actor not available');
      await actor.deleteVideoPost(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videoPosts'] });
      queryClient.invalidateQueries({ queryKey: ['videoPostsByUser'] });
    },
  });
}

// ============================================================================
// LIKE MUTATIONS
// ============================================================================

export function useLikeVideoPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error('Actor not available');
      await actor.likeVideoPost(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videoPosts'] });
    },
  });
}

export function useUnlikeVideoPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error('Actor not available');
      await actor.unlikeVideoPost(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videoPosts'] });
    },
  });
}

// ============================================================================
// COMMENT QUERIES
// ============================================================================

export function useGetCommentsByPost(postId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Comment[]>({
    queryKey: ['comments', postId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCommentsByPost(postId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddComment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId, text }: { postId: string; text: string }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.addComment(postId, text);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['comments', variables.postId] });
    },
  });
}

export function useDeleteComment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (commentId: string) => {
      if (!actor) throw new Error('Actor not available');
      await actor.deleteComment(commentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments'] });
    },
  });
}

// ============================================================================
// FOLLOW SYSTEM QUERIES
// ============================================================================

export function useGetFollowers(userId: UserId | null) {
  const { actor, isFetching } = useActor();

  return useQuery<UserId[]>({
    queryKey: ['followers', userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return [];
      return actor.getFollowers(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useGetFollowing(userId: UserId | null) {
  const { actor, isFetching } = useActor();

  return useQuery<UserId[]>({
    queryKey: ['following', userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return [];
      return actor.getFollowing(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useGetFollowerCount(userId: UserId | null) {
  const { actor, isFetching } = useActor();

  return useQuery<bigint>({
    queryKey: ['followerCount', userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return 0n;
      return actor.getFollowerCount(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useGetFollowingCount(userId: UserId | null) {
  const { actor, isFetching } = useActor();

  return useQuery<bigint>({
    queryKey: ['followingCount', userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return 0n;
      return actor.getFollowingCount(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useFollowUser() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: UserId) => {
      if (!actor) throw new Error('Actor not available');
      await actor.followUser(targetUserId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['followers'] });
      queryClient.invalidateQueries({ queryKey: ['following'] });
      queryClient.invalidateQueries({ queryKey: ['followerCount'] });
      queryClient.invalidateQueries({ queryKey: ['followingCount'] });
    },
  });
}

export function useUnfollowUser() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: UserId) => {
      if (!actor) throw new Error('Actor not available');
      await actor.unfollowUser(targetUserId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['followers'] });
      queryClient.invalidateQueries({ queryKey: ['following'] });
      queryClient.invalidateQueries({ queryKey: ['followerCount'] });
      queryClient.invalidateQueries({ queryKey: ['followingCount'] });
    },
  });
}

// ============================================================================
// MESSAGING QUERIES
// ============================================================================

export function useGetUserConversations() {
  const { actor, isFetching } = useActor();

  return useQuery<ConversationView[]>({
    queryKey: ['conversations'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getUserConversations();
    },
    enabled: !!actor && !isFetching,
    staleTime: 10 * 1000, // 10 seconds
  });
}

export function useGetConversation(userId: UserId | null) {
  const { actor, isFetching } = useActor();

  return useQuery<Message[]>({
    queryKey: ['conversation', userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return [];
      return actor.getConversation(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
    staleTime: 5 * 1000, // 5 seconds
  });
}

export function useGetUnreadMessageCount() {
  const { actor, isFetching } = useActor();

  return useQuery<bigint>({
    queryKey: ['unreadMessageCount'],
    queryFn: async () => {
      if (!actor) return 0n;
      return actor.getUnreadMessageCount();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30 * 1000, // Refetch every 30 seconds
  });
}

export function useSendMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ recipient, text }: { recipient: UserId; text: string }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.sendMessage(recipient, text);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['conversation', variables.recipient.toString()] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['unreadMessageCount'] });
    },
  });
}

export function useMarkMessageAsRead() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (messageId: string) => {
      if (!actor) throw new Error('Actor not available');
      await actor.markMessageAsRead(messageId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversation'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['unreadMessageCount'] });
    },
  });
}

// ============================================================================
// USER DISCOVERY QUERIES
// ============================================================================

export function useGetAllUsers() {
  const { actor, isFetching } = useActor();

  return useQuery<Array<{ userId: UserId; profile: UserProfile | null }>>({
    queryKey: ['allUsers'],
    queryFn: async () => {
      if (!actor) return [];
      // Get all posts and extract unique user IDs
      const posts = await actor.getAllVideoPosts();
      const userIds = Array.from(new Set(posts.map(p => p.owner.toString())));
      
      // Fetch profiles for each user
      const userProfiles = await Promise.all(
        userIds.map(async (userId) => {
          const principal = Principal.fromText(userId);
          const profile = await actor.getUserProfile(principal);
          return { userId: principal, profile };
        })
      );
      
      return userProfiles;
    },
    enabled: !!actor && !isFetching,
    staleTime: 60 * 1000, // 1 minute
  });
}
