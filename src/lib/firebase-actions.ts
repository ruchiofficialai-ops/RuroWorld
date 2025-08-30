
'use server';

import { db } from './firebase';
import { doc, writeBatch, serverTimestamp, deleteDoc } from 'firebase/firestore';
import type { UserData } from '@/types';

export async function followUser(currentUserId: string, targetUser: UserData) {
  if (currentUserId === targetUser.uid) {
    throw new Error("You cannot follow yourself.");
  }

  if (targetUser.isPrivate) {
    // Send a follow request instead of following directly
    const requestRef = doc(db, `users/${targetUser.uid}/followRequests`, currentUserId);
    await writeBatch(db).set(requestRef, { 
        timestamp: serverTimestamp(),
        // You might want to store basic info about the requester
        requesterId: currentUserId 
    }).commit();
  } else {
    // Public user, follow directly
    const batch = writeBatch(db);
    const followingRef = doc(db, `users/${currentUserId}/following`, targetUser.uid);
    batch.set(followingRef, { timestamp: serverTimestamp() });
    const followersRef = doc(db, `users/${targetUser.uid}/followers`, currentUserId);
    batch.set(followersRef, { timestamp: serverTimestamp() });
    await batch.commit();
  }
}

export async function unfollowUser(currentUserId: string, targetUserId: string) {
  const batch = writeBatch(db);

  const followingRef = doc(db, `users/${currentUserId}/following`, targetUserId);
  batch.delete(followingRef);

  const followersRef = doc(db, `users/${targetUserId}/followers`, currentUserId);
  batch.delete(followersRef);

  await batch.commit();
}

export async function cancelFollowRequest(currentUserId: string, targetUserId: string) {
    const requestRef = doc(db, `users/${targetUserId}/followRequests`, currentUserId);
    await deleteDoc(requestRef);
}

export async function acceptFollowRequest(currentUserId: string, requesterId: string) {
    const batch = writeBatch(db);
    
    // Add to followers/following
    const followingRef = doc(db, `users/${requesterId}/following`, currentUserId);
    batch.set(followingRef, { timestamp: serverTimestamp() });
    const followersRef = doc(db, `users/${currentUserId}/followers`, requesterId);
    batch.set(followersRef, { timestamp: serverTimestamp() });

    // Delete the request
    const requestRef = doc(db, `users/${currentUserId}/followRequests`, requesterId);
    batch.delete(requestRef);
    
    await batch.commit();
}

export async function declineFollowRequest(currentUserId: string, requesterId: string) {
    const requestRef = doc(db, `users/${currentUserId}/followRequests`, requesterId);
    await deleteDoc(requestRef);
}
