
import type { User as FirebaseUser } from 'firebase/auth';
import type { Timestamp } from 'firebase/firestore';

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
  author: Author; // Added for easier access in components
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

export interface UserData {
    uid: string;
    username: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    createdAt: Date;
    bio?: string;
    isPrivate?: boolean;
}
