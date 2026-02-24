# VideoGram

## Current State

VideoGram is a video social media platform with:
- **Authentication**: Internet Identity login via `useInternetIdentity` hook
- **Authorization**: Role-based access control (users can post, like, manage profiles)
- **User Profiles**: Username, bio, avatar with profile setup dialog for new users
- **Video Posts**: Users can create posts with video, thumbnail, and caption
- **Video Feed**: Public feed showing all videos sorted by timestamp
- **Like System**: Authenticated users can like/unlike posts
- **Blob Storage**: Video and thumbnail storage with external blob URLs
- **Navigation**: Home, Upload, Profile pages with auth guards
- **UI**: Dark theme with shadcn components

## Requested Changes (Diff)

### Add
- **Direct Messaging**: One-to-one chat between users with real-time message display
- **Comments**: Users can comment on video posts with timestamps
- **Follow System**: Users can follow/unfollow other users
- **Personalized Feed**: Option to view posts from followed users only
- **User Discovery**: Browse and search users to follow
- **Notifications**: Basic notification count for new messages and interactions

### Modify
- **Profile Page**: Add followers/following counts, follow/unfollow button, user's posts grid
- **Video Post Card**: Add comment count and comment section
- **Navigation**: Add Messages link and notification badge

### Remove
None

## Implementation Plan

**Backend (Motoko)**:
1. Add messaging system with conversation threads and message history
2. Add comment storage per video post with user references and timestamps
3. Add follow/unfollow relationships (follower graph)
4. Add endpoints to get followed users and follower counts
5. Add filtered feed endpoint for posts from followed users
6. Add notification counters for unread messages

**Frontend (React/TypeScript)**:
1. Create MessagesPage with conversation list and chat interface
2. Add CommentSection component to VideoPostCard
3. Add FollowButton component for user profiles
4. Create UserDiscoveryPage to browse and follow users
5. Update ProfilePage to show followers/following stats and follow button
6. Add notification badge to Navigation
7. Add feed filter toggle (All / Following)
8. Wire all new components to backend APIs
9. Validate with typecheck, lint, build

## UX Notes

- Messages should display in chronological order with sender identification
- Comments appear below video posts, newest first
- Follow/unfollow is instant with optimistic UI updates
- Notification badge shows count of unread messages
- Feed filter persists user preference (All vs Following)
- User discovery shows profiles with follow status
