
import type { User as FirebaseUser } from 'firebase/auth';

export interface User {
  id: string;
  username: string;
  avatarUrl: string;
  bio?: string;
  postsCount: number;
  followersCount: number;
  followingCount: number;
}

export type PostType = 'text' | 'image' | 'video';

export interface Post {
  id: string;
  author: User;
  type: PostType;
  textContent?: string;
  imageUrl?: string;
  videoUrl?: string;
  aiHint?: string;
  likes: number;
  comments: number;
  createdAt: string;
}

export interface Story {
  id: string;
  user: User;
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
