import Map "mo:core/Map";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Storage "blob-storage/Storage";

module {
  type UserId = Principal;

  type UserProfile = {
    username : Text;
    bio : Text;
    avatarUrl : Text;
  };

  type VideoPostInternal = {
    owner : UserId;
    caption : Text;
    videoBlob : Storage.ExternalBlob;
    thumbnailBlob : Storage.ExternalBlob;
    createdAt : Int;
    likedBy : List.List<Principal>;
  };

  type Comment = {
    id : Text;
    postId : Text;
    author : UserId;
    text : Text;
    timestamp : Int;
  };

  type FollowerData = {
    followers : List.List<UserId>;
    following : List.List<UserId>;
  };

  type Message = {
    id : Text;
    sender : UserId;
    recipient : UserId;
    text : Text;
    timestamp : Int;
    read : Bool;
  };

  type Conversation = {
    id : Text;
    participant1 : UserId;
    participant2 : UserId;
    messages : List.List<Message>;
  };

  type OldActor = {
    userProfiles : Map.Map<UserId, UserProfile>;
    videoPosts : Map.Map<Text, VideoPostInternal>;
    nextPostId : Nat;
  };

  type NewActor = {
    userProfiles : Map.Map<UserId, UserProfile>;
    videoPosts : Map.Map<Text, VideoPostInternal>;
    comments : Map.Map<Text, Comment>;
    nextPostId : Nat;
    nextCommentId : Nat;
    followers : Map.Map<UserId, FollowerData>;
    conversations : Map.Map<Text, Conversation>;
    nextMessageId : Nat;
  };

  public func run(old : OldActor) : NewActor {
    {
      userProfiles = old.userProfiles;
      videoPosts = old.videoPosts;
      comments = Map.empty<Text, Comment>();
      nextPostId = old.nextPostId;
      nextCommentId = 0;
      followers = Map.empty<UserId, FollowerData>();
      conversations = Map.empty<Text, Conversation>();
      nextMessageId = 0;
    };
  };
};
