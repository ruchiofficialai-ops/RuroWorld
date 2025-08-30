
'use server';

import { db } from './firebase';
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';

export async function followUser(currentUserId: string, targetUserId: string) {
  if (currentUserId === targetUserId) {
    throw new Error("You cannot follow yourself.");
  }

  const batch = writeBatch(db);

  const followingRef = doc(db, `users/${currentUserId}/following`, targetUserId);
  batch.set(followingRef, { timestamp: serverTimestamp() });

  const followersRef = doc(db, `users/${targetUserId}/followers`, currentUserId);
  batch.set(followersRef, { timestamp: serverTimestamp() });

  await batch.commit();
}

export async function unfollowUser(currentUserId: string, targetUserId: string) {
  const batch = writeBatch(db);

  const followingRef = doc(db, `users/${currentUserId}/following`, targetUserId);
  batch.delete(followingRef);

  const followersRef = doc(db, `users/${targetUserId}/followers`, currentUserId);
  batch.delete(followersRef);

  await batch.commit();
}

    