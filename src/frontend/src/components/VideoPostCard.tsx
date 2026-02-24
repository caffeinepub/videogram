import React, { useState } from 'react';
import { Heart, Trash2, MessageCircle, Send, Loader2 } from 'lucide-react';
import { VideoPost } from '../backend.d';
import { VideoPlayer } from './VideoPlayer';
import { formatRelativeTime, getInitials } from '../utils/format';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';
import {
  useGetUserProfile,
  useGetCommentsByPost,
  useAddComment,
  useDeleteComment,
} from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { toast } from 'sonner';

interface VideoPostCardProps {
  post: VideoPost;
  onLike: () => void;
  onUnlike: () => void;
  onDelete?: () => void;
  isLiked: boolean;
  canDelete?: boolean;
  onViewProfile?: (userId: string) => void;
}

export function VideoPostCard({
  post,
  onLike,
  onUnlike,
  onDelete,
  isLiked,
  canDelete,
  onViewProfile,
}: VideoPostCardProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  
  const { identity } = useInternetIdentity();
  const { data: userProfile } = useGetUserProfile(post.owner);
  const { data: comments = [], isLoading: commentsLoading } = useGetCommentsByPost(post.id);
  const addCommentMutation = useAddComment();
  const deleteCommentMutation = useDeleteComment();
  
  const currentUserId = identity?.getPrincipal();

  const videoUrl = post.videoBlob.getDirectURL();
  const thumbnailUrl = post.thumbnailBlob.getDirectURL();

  const handleLikeClick = () => {
    if (!identity) {
      toast.error('Please login to like videos');
      return;
    }
    if (isLiked) {
      onUnlike();
    } else {
      onLike();
    }
  };

  const handleDeleteConfirm = () => {
    if (onDelete) {
      onDelete();
    }
    setDeleteDialogOpen(false);
  };

  const handleAddComment = async () => {
    if (!identity) {
      toast.error('Please login to comment');
      return;
    }
    
    if (!commentText.trim()) {
      return;
    }

    try {
      await addCommentMutation.mutateAsync({ postId: post.id, text: commentText.trim() });
      setCommentText('');
      toast.success('Comment added');
    } catch (error) {
      console.error('Failed to add comment:', error);
      toast.error('Failed to add comment');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteCommentMutation.mutateAsync(commentId);
      toast.success('Comment deleted');
    } catch (error) {
      console.error('Failed to delete comment:', error);
      toast.error('Failed to delete comment');
    }
  };

  const handleUsernameClick = () => {
    if (onViewProfile) {
      onViewProfile(post.owner.toString());
    }
  };

  const username = userProfile?.username || 'Anonymous User';
  const avatarUrl = userProfile?.avatarUrl;
  const commentCount = comments.length;

  return (
    <>
      <article className="video-card-glow bg-card rounded-lg overflow-hidden transition-all duration-300">
        {/* Video section */}
        <div className="relative aspect-[9/16] bg-black">
          <VideoPlayer videoUrl={videoUrl} thumbnailUrl={thumbnailUrl} className="w-full h-full" />
        </div>

        {/* Info section */}
        <div className="p-4 space-y-3">
          {/* User info */}
          <div className="flex items-center gap-3">
            <Avatar 
              className="h-10 w-10 ring-2 ring-primary/20 cursor-pointer"
              onClick={handleUsernameClick}
            >
              <AvatarImage src={avatarUrl} alt={username} />
              <AvatarFallback className="bg-secondary text-foreground">
                {getInitials(username)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p 
                className="font-semibold text-foreground truncate cursor-pointer hover:text-primary transition-colors"
                onClick={handleUsernameClick}
              >
                {username}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatRelativeTime(post.createdAt)}
              </p>
            </div>
          </div>

          {/* Caption */}
          {post.caption && (
            <p className="text-sm text-foreground leading-relaxed">{post.caption}</p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            <Button
              variant="ghost"
              size="sm"
              className={`gap-2 ${
                isLiked
                  ? 'text-primary hover:text-primary/80'
                  : 'text-muted-foreground hover:text-primary'
              }`}
              onClick={handleLikeClick}
              disabled={!identity}
            >
              <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
              <span className="font-semibold">{Number(post.likeCount)}</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-muted-foreground hover:text-primary"
              onClick={() => setCommentsOpen(true)}
            >
              <MessageCircle className="h-5 w-5" />
              <span className="font-semibold">{commentCount}</span>
            </Button>

            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto text-destructive hover:text-destructive/80 hover:bg-destructive/10"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </article>

      {/* Comments Sheet */}
      <Sheet open={commentsOpen} onOpenChange={setCommentsOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Comments</SheetTitle>
            <SheetDescription>
              {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col h-full pt-6 gap-4">
            {/* Comments list */}
            <ScrollArea className="flex-1 pr-4">
              {commentsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : comments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No comments yet</p>
                  <p className="text-sm mt-2">Be the first to comment!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {comments.map((comment) => (
                    <CommentItem
                      key={comment.id}
                      comment={comment}
                      currentUserId={currentUserId?.toString()}
                      onDelete={handleDeleteComment}
                    />
                  ))}
                </div>
              )}
            </ScrollArea>

            {/* Add comment input */}
            {identity ? (
              <div className="flex gap-2 pt-4 border-t">
                <Input
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleAddComment();
                    }
                  }}
                  disabled={addCommentMutation.isPending}
                />
                <Button
                  size="icon"
                  onClick={handleAddComment}
                  disabled={!commentText.trim() || addCommentMutation.isPending}
                >
                  {addCommentMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground text-sm border-t">
                Please login to comment
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Video</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this video? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Helper component for comment items
function CommentItem({
  comment,
  currentUserId,
  onDelete,
}: {
  comment: any;
  currentUserId?: string;
  onDelete: (commentId: string) => void;
}) {
  const { data: userProfile } = useGetUserProfile(comment.author);
  const username = userProfile?.username || 'Anonymous';
  const avatarUrl = userProfile?.avatarUrl;
  const isOwner = currentUserId === comment.author.toString();

  return (
    <div className="flex gap-3">
      <Avatar className="h-8 w-8">
        <AvatarImage src={avatarUrl} alt={username} />
        <AvatarFallback className="bg-secondary text-xs">
          {getInitials(username)}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <p className="font-semibold text-sm">{username}</p>
            <p className="text-sm text-foreground mt-1">{comment.text}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {formatRelativeTime(comment.timestamp)}
            </p>
          </div>
          {isOwner && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
              onClick={() => onDelete(comment.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
