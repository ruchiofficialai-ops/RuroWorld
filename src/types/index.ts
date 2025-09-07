

import type { Timestamp } from 'firebase/firestore';

export interface Author {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export type PostType = 'text' | 'image' | 'reel' | 'long-video';

export interface Post {
  id: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string | null;
  type: PostType;
  title?: string; // For long videos
  textContent?: string;
  imageUrl?: string | null; // Thumbnail for videos or image for reels
  videoUrl?: string;
  musicUrl?: string; // For background music on posts
  aiHint?: string;
  tags?: string[];
  shayariCategory?: string; // For text posts that are shayari
  likes: { [key: string]: boolean }; // Map of user UIDs to true
  likesCount: number;
  commentsCount: number;
  viewsCount?: number; // Added for tracking views on video posts
  adsViewCount?: number; // For tracking ad views on long videos
  createdAt: Timestamp;
  style?: {
      backgroundColor: string;
      textColor: string;
  }
  isVerified?: boolean;
  isOwner?: boolean;
  isPremium?: boolean;
  visibility?: 'public' | 'followers' | 'private' | 'close_friends';
  isArchived?: boolean;
  editedAt?: Timestamp;
  seriesId?: string;
  episodeNumber?: number;
}

export interface StoryElement {
    type: 'text' | 'emoji' | 'sticker' | 'image';
    content: string; // text content, emoji character, sticker name, or image URL
    style?: string; // className for styling text
    x: number; // percentage
    y: number; // percentage
    scale: number;
    rotation: number;
}

export interface Story {
  id: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string | null;
  mediaUrl: string;
  musicUrl?: string | null;
  type: 'image' | 'video' | 'shared_post' | 'note';
  visibility: 'public' | 'close_friends';
  createdAt: Timestamp | string; // Allow string for serializable version
  expiresAt: Timestamp;
  viewers: string[]; // List of UIDs who have viewed the story
  likes?: { [key: string]: boolean };
  // For compatibility with old StoryCircle component
  user: UserData;
  imageUrl?: string;
  sharedPost?: Partial<Post> | null;
  elements?: StoryElement[];
  mediaTransform?: {
    scale: number;
    x: number;
    y: number;
  };
  textContent?: string | null;
  style?: {
      backgroundColor: string;
      textColor: string;
  } | null;
}

export interface Note {
  userId: string;
  text: string;
  musicUrl?: string | null;
  backgroundColor?: string;
  textColor?: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
}

export interface UserData {
    uid: string;
    username: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    createdAt: Date | Timestamp | string; // Allow string for serializable version
    bio?: string;
    isPrivate?: boolean;
    followersCount: number; 
    followingCount: number;
    postsCount: number;
    followRequests?: any[];
    isPremium: boolean;
    premiumExpiresAt?: Date | Timestamp | string; // For subscription expiry
    isVerified?: boolean; // For blue tick
    isOwner?: boolean; // For golden owner tick
    isSeller?: boolean; // For business card badge
    hasAcceptedTerms?: boolean;
    status?: 'online' | 'offline' | 'deactivated';
    lastSeen?: Date | Timestamp | string; // Allow string for serializable version
    blocked?: { [key: string]: boolean };
    usernameLastChangedAt?: Date | Timestamp | string;
    defaultPostVisibility?: 'public' | 'followers' | 'close_friends';
    pincode?: string;
    ghostModeEnabled?: boolean;
    hasActiveStory?: boolean;
    pinnedPostId?: string | null;
    activeNote?: Note | null;

    // Monetization fields
    coinsBalance: number;
    walletBalanceINR?: number;
    isCreator?: boolean;
    kycStatus?: 'none' | 'pending' | 'verified' | 'rejected';
    upiId?: string;
    bankDetails?: {
        accNo: string;
        ifsc: string;
        name: string;
    };
    totalSeriesViews?: number;
    totalLongVideoViews?: number;
    seriesEarnings?: number;
    longVideoEarnings?: number;
    lastPayoutRequestAt?: Timestamp;

    // Marketplace fields
    rating?: number;
    contact?: string;
}

export interface BlockedUser extends UserData {
    blockedAt: Timestamp;
}


export interface Chat {
    id: string;
    participants: string[];
    admins?: string[];
    isGroup?: boolean;
    groupName?: string | null;
    groupAvatar?: string | null;
    lastMessage?: string;
    lastMessageTimestamp?: Timestamp;
    lastMessageSenderId?: string;
    otherUser?: UserData; // Only for 1-on-1 chats
    productId?: string;
    // Streak feature
    streakCount?: number;
    lastStreakAt?: Timestamp;
    totalMessages?: number;
}


export interface FollowRequest {
    id: string; // The ID of the user who is requesting to follow
    type: 'follow_request';
    fromUser?: UserData;
    createdAt: Timestamp;
}

export interface AppNotification {
    id: string;
    type: 'like' | 'comment' | 'follow' | 'follow_accepted' | 'message' | 'story_save';
    fromUser?: UserData; // The user who performed the action
    post?: Post;
    postId?: string;
    chatId?: string;
    storyId?: string;
    read: boolean;
    createdAt: Timestamp;
}

export interface Comment {
    id:string;
    author?: UserData; // Embedded author data
    authorId?: string;
    senderId?: string; // For messages
    text?: string;
    createdAt: Timestamp;
    likesCount?: number;
    repliesCount?: number;
    parentId?: string | null;
    replies?: Comment[];
    mediaUrl?: string;
    mediaType?: 'image' | 'video' | 'audio';
    sharedPost?: Post;
    isSystemMessage?: boolean;
}

export interface OfflineVideo {
    id: string;
    postData: Post;
    videoBlob: Blob;
    downloadedAt: Date;
}

export interface HiddenMedia {
    id: string;
    url: string;
    name: string;
    createdAt: Date | Timestamp | string; // Allow string
}

// Types for Monetization
export interface Gift {
  id: string;
  name: string;
  emoji: string;
  coinCost: number;
  animationKey?: string;
}

export interface Transaction {
  id: string;
  type: 'purchase' | 'gift' | 'payout' | 'episode_unlock';
  fromUid?: string;
  toUid?: string;
  amountCoins?: number;
  amountINR?: number;
  giftId?: string;
  seriesId?: string;
  episodeId?: string;
  status: 'init' | 'success' | 'failed' | 'reversed';
  gatewayRef?: string;
  createdAt: Timestamp;
}

export interface Payout {
    id: string;
    creatorUid: string;
    amountINR: number;
    status: 'requested' | 'processing' | 'paid' | 'failed';
    note?: string;
    createdAt: Timestamp;
    paidAt?: Timestamp;
}

// Marketplace Types
export interface Product {
    id: string;
    title: string;
    description: string;
    price: number;
    photoURL: string;
    category: string;
    location?: string;
    pincode?: string;
    sellerId: string;
    sellerName: string;
    sellerPhotoURL: string;
    createdAt: Timestamp;
    quantity?: number;
    commentsCount?: number;
}

export interface Highlight {
    id: string;
    userId: string;
    title: string;
    coverImageUrl: string;
    postIds: string[];
    createdAt: Timestamp;
}

// Series and Episodes
export interface Series {
    id: string;
    title: string;
    description: string;
    coverImageUrl: string;
    creatorId: string;
    creatorUsername: string;
    creatorPhotoURL: string;
    seriesType: 'long-video' | 'reel';
    episodesCount: number;
    tags?: string[];
    createdAt: Timestamp;
    updatedAt: Timestamp;
    totalViews?: number;
}

export interface Episode {
    id: string;
    seriesId: string;
    postId: string;
    post?: Post;
    episodeNumber: number;
    title: string;
    description?: string;
    createdAt: Timestamp;
    unlockedBy?: string[];
}

export interface DareGame {
    chatId: string;
    players: { uid: string, dareTitle?: 'Dare King' | 'Dare Queen' | 'Noob Panda' }[];
    status: 'waiting' | 'spinning' | 'dare_pending' | 'dare_given';
    isSpinning: boolean;
    finalRotation?: number;
    winner?: { uid: string, username: string };
    dareGiver?: { uid: string, username: string };
    dareClaimed?: boolean;
    dareText?: string;
    lastActivity: Timestamp;
}
