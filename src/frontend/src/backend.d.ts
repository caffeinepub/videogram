import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export type UserId = Principal;
export type Time = bigint;
export interface Comment {
    id: string;
    text: string;
    author: UserId;
    timestamp: Time;
    postId: string;
}
export interface Message {
    id: string;
    read: boolean;
    text: string;
    recipient: UserId;
    sender: UserId;
    timestamp: Time;
}
export interface VideoPost {
    id: string;
    likeCount: bigint;
    owner: UserId;
    createdAt: Time;
    likedBy: Array<UserId>;
    videoBlob: ExternalBlob;
    thumbnailBlob: ExternalBlob;
    caption: string;
}
export interface ConversationView {
    id: string;
    participant1: UserId;
    participant2: UserId;
    messages: Array<Message>;
}
export interface UserProfile {
    bio: string;
    username: string;
    avatarUrl: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    /**
     * / COMMENT FUNCTIONS
     */
    addComment(postId: string, text: string): Promise<string>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    /**
     * / AUTHORIZED VIDEO POST MANAGEMENT (User authentication required)
     */
    createVideoPost(caption: string, videoBlob: ExternalBlob, thumbnailBlob: ExternalBlob): Promise<string>;
    deleteComment(id: string): Promise<void>;
    deleteVideoPost(id: string): Promise<void>;
    /**
     * / FOLLOW SYSTEM FUNCTIONS
     */
    followUser(target: UserId): Promise<void>;
    /**
     * / PUBLIC VIDEO POST FUNCTIONS (NO AUTH REQUIRED - Public read access)
     */
    getAllVideoPosts(): Promise<Array<VideoPost>>;
    /**
     * / USER PROFILE FUNCTIONS (Required by frontend)
     */
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCommentsByPost(postId: string): Promise<Array<Comment>>;
    getConversation(user: UserId): Promise<Array<Message>>;
    getFollowerCount(user: UserId): Promise<bigint>;
    getFollowers(user: UserId): Promise<Array<UserId>>;
    getFollowing(user: UserId): Promise<Array<UserId>>;
    getFollowingCount(user: UserId): Promise<bigint>;
    getUnreadMessageCount(): Promise<bigint>;
    getUserConversations(): Promise<Array<ConversationView>>;
    getUserProfile(user: UserId): Promise<UserProfile | null>;
    getVideoPostById(id: string): Promise<VideoPost>;
    getVideoPostsByUser(userId: UserId): Promise<Array<VideoPost>>;
    isCallerAdmin(): Promise<boolean>;
    /**
     * / AUTHORIZED LIKE FUNCTIONALITY (User authentication required)
     */
    likeVideoPost(id: string): Promise<void>;
    markMessageAsRead(messageId: string): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    /**
     * / DIRECT MESSAGING FUNCTIONS
     */
    sendMessage(recipient: UserId, text: string): Promise<string>;
    unfollowUser(target: UserId): Promise<void>;
    unlikeVideoPost(id: string): Promise<void>;
}
