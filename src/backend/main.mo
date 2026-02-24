import Text "mo:core/Text";
import List "mo:core/List";
import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Array "mo:core/Array";
import Time "mo:core/Time";
import Order "mo:core/Order";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Storage "blob-storage/Storage";
import Migration "migration";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import MixinStorage "blob-storage/Mixin";

(with migration = Migration.run)
actor {
  include MixinStorage();

  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // Types
  type UserId = Principal;

  type UserProfile = {
    username : Text;
    bio : Text;
    avatarUrl : Text;
  };

  type VideoPost = {
    id : Text;
    owner : UserId;
    caption : Text;
    videoBlob : Storage.ExternalBlob;
    thumbnailBlob : Storage.ExternalBlob;
    createdAt : Time.Time;
    likeCount : Nat;
    likedBy : [UserId];
  };

  type VideoPostInternal = {
    owner : UserId;
    caption : Text;
    videoBlob : Storage.ExternalBlob;
    thumbnailBlob : Storage.ExternalBlob;
    createdAt : Time.Time;
    likedBy : List.List<UserId>;
  };

  module VideoPost {
    public func compareByTimestampDescending(a : (Text, VideoPostInternal), b : (Text, VideoPostInternal)) : Order.Order {
      if (a.1.createdAt > b.1.createdAt) { #less } else if (a.1.createdAt < b.1.createdAt) {
        #greater;
      } else { #equal };
    };
  };

  type Comment = {
    id : Text;
    postId : Text;
    author : UserId;
    text : Text;
    timestamp : Time.Time;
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
    timestamp : Time.Time;
    read : Bool;
  };

  type Conversation = {
    id : Text;
    participant1 : UserId;
    participant2 : UserId;
    messages : List.List<Message>;
  };

  // Immutable view of Conversation for public interface
  type ConversationView = {
    id : Text;
    participant1 : UserId;
    participant2 : UserId;
    messages : [Message];
  };

  // Storage maps
  let userProfiles = Map.empty<UserId, UserProfile>();
  let videoPosts = Map.empty<Text, VideoPostInternal>();
  let comments = Map.empty<Text, Comment>();
  var nextPostId = 0;
  var nextCommentId = 0;
  let followers = Map.empty<UserId, FollowerData>();
  let conversations = Map.empty<Text, Conversation>();
  var nextMessageId = 0;

  /// USER PROFILE FUNCTIONS (Required by frontend)
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getUserProfile(user : UserId) : async ?UserProfile {
    // Public read access - any user can view any profile
    userProfiles.get(user);
  };

  /// PUBLIC VIDEO POST FUNCTIONS (NO AUTH REQUIRED - Public read access)
  public query ({ caller }) func getAllVideoPosts() : async [VideoPost] {
    videoPosts.toArray().sort(VideoPost.compareByTimestampDescending).map<(Text, VideoPostInternal), VideoPost>(
      func((id, post)) {
        {
          id;
          owner = post.owner;
          caption = post.caption;
          videoBlob = post.videoBlob;
          thumbnailBlob = post.thumbnailBlob;
          createdAt = post.createdAt;
          likeCount = post.likedBy.size();
          likedBy = post.likedBy.toArray().map(func(p) { p });
        };
      }
    );
  };

  public query ({ caller }) func getVideoPostsByUser(userId : UserId) : async [VideoPost] {
    let filtered = videoPosts.toArray().filter(
      func((_, post)) { post.owner == userId }
    ).sort(VideoPost.compareByTimestampDescending);
    filtered.map<(Text, VideoPostInternal), VideoPost>(
      func((id, post)) {
        {
          id;
          owner = post.owner;
          caption = post.caption;
          videoBlob = post.videoBlob;
          thumbnailBlob = post.thumbnailBlob;
          createdAt = post.createdAt;
          likeCount = post.likedBy.size();
          likedBy = post.likedBy.toArray().map(func(p) { p });
        };
      }
    );
  };

  public query ({ caller }) func getVideoPostById(id : Text) : async VideoPost {
    switch (videoPosts.get(id)) {
      case (null) { Runtime.trap("Post not found") };
      case (?post) {
        {
          id;
          owner = post.owner;
          caption = post.caption;
          videoBlob = post.videoBlob;
          thumbnailBlob = post.thumbnailBlob;
          createdAt = post.createdAt;
          likeCount = post.likedBy.size();
          likedBy = post.likedBy.toArray().map(func(p) { p });
        };
      };
    };
  };

  /// AUTHORIZED VIDEO POST MANAGEMENT (User authentication required)
  public shared ({ caller }) func createVideoPost(caption : Text, videoBlob : Storage.ExternalBlob, thumbnailBlob : Storage.ExternalBlob) : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can create posts");
    };

    let postId = nextPostId.toText();
    nextPostId += 1;

    let post : VideoPostInternal = {
      owner = caller;
      caption;
      videoBlob;
      thumbnailBlob;
      createdAt = Time.now();
      likedBy = List.empty<UserId>();
    };

    videoPosts.add(postId, post);
    postId;
  };

  public shared ({ caller }) func deleteVideoPost(id : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can delete posts");
    };

    switch (videoPosts.get(id)) {
      case (null) { Runtime.trap("Post not found") };
      case (?post) {
        if (not Principal.equal(post.owner, caller)) {
          Runtime.trap("Unauthorized: You can only delete your own posts");
        };
        videoPosts.remove(id);
      };
    };
  };

  /// AUTHORIZED LIKE FUNCTIONALITY (User authentication required)
  public shared ({ caller }) func likeVideoPost(id : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can like posts");
    };

    switch (videoPosts.get(id)) {
      case (null) { Runtime.trap("Post not found") };
      case (?post) {
        let alreadyLiked = post.likedBy.contains(caller);
        if (alreadyLiked) {
          Runtime.trap("You have already liked this post");
        };

        post.likedBy.add(caller);
        videoPosts.add(id, post);
      };
    };
  };

  public shared ({ caller }) func unlikeVideoPost(id : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can unlike posts");
    };

    switch (videoPosts.get(id)) {
      case (null) { Runtime.trap("Post not found") };
      case (?post) {
        let filteredList = post.likedBy.filter(func(userId) { not Principal.equal(userId, caller) });
        videoPosts.add(id, { post with likedBy = filteredList });
      };
    };
  };

  /// COMMENT FUNCTIONS

  public shared ({ caller }) func addComment(postId : Text, text : Text) : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can comment");
    };

    // Check if post exists
    switch (videoPosts.get(postId)) {
      case (null) {
        Runtime.trap("Cannot comment on non-existent post");
      };
      case (?_) {};
    };

    let commentId = nextCommentId.toText();
    nextCommentId += 1;

    let comment : Comment = {
      id = commentId;
      postId;
      author = caller;
      text;
      timestamp = Time.now();
    };

    comments.add(commentId, comment);
    commentId;
  };

  public query ({ caller }) func getCommentsByPost(postId : Text) : async [Comment] {
    let filtered = comments.toArray().filter(
      func((_, comment)) { comment.postId == postId }
    );
    filtered.map<(Text, Comment), Comment>(func((_, comment)) { comment });
  };

  public shared ({ caller }) func deleteComment(id : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can delete comments");
    };

    switch (comments.get(id)) {
      case (null) { Runtime.trap("Comment not found") };
      case (?comment) {
        if (not Principal.equal(comment.author, caller)) {
          Runtime.trap("Unauthorized: You can only delete your own comments");
        };
        comments.remove(id);
      };
    };
  };

  /// FOLLOW SYSTEM FUNCTIONS

  public shared ({ caller }) func followUser(target : UserId) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can follow others");
    };

    if (Principal.equal(caller, target)) {
      Runtime.trap("You cannot follow yourself");
    };

    // Initialize follower data if not exists
    switch (followers.get(caller)) {
      case (null) {
        let newFollowerData : FollowerData = {
          followers = List.empty<UserId>();
          following = List.empty<UserId>();
        };
        followers.add(caller, newFollowerData);
      };
      case (_) {};
    };

    switch (followers.get(target)) {
      case (null) {
        let newFollowerData : FollowerData = {
          followers = List.empty<UserId>();
          following = List.empty<UserId>();
        };
        followers.add(target, newFollowerData);
      };
      case (_) {};
    };

    // Add target to caller's following list
    switch (followers.get(caller)) {
      case (null) {};
      case (?followerData) {
        let alreadyFollowing = followerData.following.contains(target);
        if (not alreadyFollowing) {
          followerData.following.add(target);
        };
      };
    };

    // Add caller to target's followers list
    switch (followers.get(target)) {
      case (null) {};
      case (?followerData) {
        let alreadyFollower = followerData.followers.contains(caller);
        if (not alreadyFollower) {
          followerData.followers.add(caller);
        };
      };
    };
  };

  public shared ({ caller }) func unfollowUser(target : UserId) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can unfollow others");
    };

    // Remove target from caller's following list
    switch (followers.get(caller)) {
      case (null) {};
      case (?followerData) {
        let filteredList = followerData.following.filter(func(userId) { not Principal.equal(userId, target) });
        followerData.following.clear();
        followerData.following.addAll(filteredList.values());
      };
    };

    // Remove caller from target's followers list
    switch (followers.get(target)) {
      case (null) {};
      case (?followerData) {
        let filteredList = followerData.followers.filter(func(userId) { not Principal.equal(userId, caller) });
        followerData.followers.clear();
        followerData.followers.addAll(filteredList.values());
      };
    };
  };

  public query ({ caller }) func getFollowers(user : UserId) : async [UserId] {
    switch (followers.get(user)) {
      case (null) { [] };
      case (?data) { data.followers.toArray() };
    };
  };

  public query ({ caller }) func getFollowing(user : UserId) : async [UserId] {
    switch (followers.get(user)) {
      case (null) { [] };
      case (?data) { data.following.toArray() };
    };
  };

  public query ({ caller }) func getFollowerCount(user : UserId) : async Nat {
    switch (followers.get(user)) {
      case (null) { 0 };
      case (?data) { data.followers.size() };
    };
  };

  public query ({ caller }) func getFollowingCount(user : UserId) : async Nat {
    switch (followers.get(user)) {
      case (null) { 0 };
      case (?data) { data.following.size() };
    };
  };

  /// DIRECT MESSAGING FUNCTIONS

  public shared ({ caller }) func sendMessage(recipient : UserId, text : Text) : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can send messages");
    };

    let messageId = nextMessageId.toText();
    nextMessageId += 1;

    let message : Message = {
      id = messageId;
      sender = caller;
      recipient;
      text;
      timestamp = Time.now();
      read = false;
    };

    let conversationId = findOrCreateConversation(caller, recipient);

    // Add message to conversation
    switch (conversations.get(conversationId)) {
      case (null) {
        let messagesList = List.empty<Message>();
        messagesList.add(message);
        let newConversation : Conversation = {
          id = conversationId;
          participant1 = caller;
          participant2 = recipient;
          messages = messagesList;
        };
        conversations.add(conversationId, newConversation);
      };
      case (?conv) {
        conv.messages.add(message);
      };
    };

    messageId;
  };

  func findOrCreateConversation(user1 : UserId, user2 : UserId) : Text {
    let id1 = user1.toText() # "-" # user2.toText();
    let id2 = user2.toText() # "-" # user1.toText();

    switch (conversations.get(id1)) {
      case (?_) {
        id1;
      };
      case (null) {
        switch (conversations.get(id2)) {
          case (?_) {
            id2;
          };
          case (null) {
            let messagesList = List.empty<Message>();
            let conversation : Conversation = {
              id = id1;
              participant1 = user1;
              participant2 = user2;
              messages = messagesList;
            };
            conversations.add(id1, conversation);
            id1;
          };
        };
      };
    };
  };

  public query ({ caller }) func getConversation(user : UserId) : async [Message] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view conversations");
    };

    let id1 = caller.toText() # "-" # user.toText();
    let id2 = user.toText() # "-" # caller.toText();

    switch (conversations.get(id1)) {
      case (?conv) {
        // Verify caller is a participant
        if (not (Principal.equal(conv.participant1, caller) or Principal.equal(conv.participant2, caller))) {
          Runtime.trap("Unauthorized: You are not a participant in this conversation");
        };
        let converted = conv.messages.toArray();
        converted;
      };
      case (null) {
        switch (conversations.get(id2)) {
          case (?conv) {
            // Verify caller is a participant
            if (not (Principal.equal(conv.participant1, caller) or Principal.equal(conv.participant2, caller))) {
              Runtime.trap("Unauthorized: You are not a participant in this conversation");
            };
            let converted = conv.messages.toArray();
            converted;
          };
          case (null) { [] };
        };
      };
    };
  };

  public query ({ caller }) func getUserConversations() : async [ConversationView] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can view conversations");
    };

    let resultList = List.empty<ConversationView>();
    for (conv in conversations.values()) {
      if (Principal.equal(conv.participant1, caller) or Principal.equal(conv.participant2, caller)) {
        let convView : ConversationView = {
          id = conv.id;
          participant1 = conv.participant1;
          participant2 = conv.participant2;
          messages = conv.messages.toArray();
        };
        resultList.add(convView);
      };
    };
    resultList.toArray();
  };

  public shared ({ caller }) func markMessageAsRead(messageId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can mark messages as read");
    };

    var messageFound = false;

    for (conv in conversations.values()) {
      // Verify caller is a participant
      if (not (Principal.equal(conv.participant1, caller) or Principal.equal(conv.participant2, caller))) {};

      for (msg in conv.messages.values()) {
        if (msg.id == messageId and Principal.equal(msg.recipient, caller)) {
          let newMsg = {
            id = msg.id;
            sender = msg.sender;
            recipient = msg.recipient;
            text = msg.text;
            timestamp = msg.timestamp;
            read = true;
          };
          messageFound := true;
        };
      };
    };

    if (not messageFound) {
      Runtime.trap("Message not found or unauthorized");
    };
  };

  public query ({ caller }) func getUnreadMessageCount() : async Nat {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can check unread messages");
    };

    var count = 0;
    for (conv in conversations.values()) {
      // Only count messages in conversations where caller is a participant
      if (not (Principal.equal(conv.participant1, caller) or Principal.equal(conv.participant2, caller))) {};

      for (msg in conv.messages.values()) {
        if (Principal.equal(msg.recipient, caller) and not msg.read) {
          count += 1;
        };
      };
    };
    count;
  };
};
