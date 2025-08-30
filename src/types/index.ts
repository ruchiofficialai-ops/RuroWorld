
import type { User as FirebaseUser } from 'firebase/auth';
import type { Timestamp } from 'firebase/firestore';

// This is a slimmed down author type for embedding in posts
export interface Author {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export type PostType = 'text' | 'image' | 'video';

export interface Post {
  id: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string | null;
  type: PostType;
  textContent?: string;
  imageUrl?: string | null;
  videoUrl?: string;
  aiHint?: string;
  likes: number;
  comments: number;
  createdAt: Timestamp;
}

export interface Story {
  id: string;
  user: Author;
  imageUrl: string;
  createdAt: string;
}

// This is the full user data stored in the 'users' collection
export interface UserData {
    uid: string;
    username: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    createdAt: Date;
    bio?: string;
    isPrivate?: boolean;
    // These are not stored directly in the document but can be fetched.
    followers?: number; 
    following?: number;
    followRequests?: any[]; // To handle incoming requests if needed on client
}
