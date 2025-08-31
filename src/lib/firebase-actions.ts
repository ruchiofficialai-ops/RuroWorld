
'use server';

import { db } from './firebase';
import { doc, writeBatch, serverTimestamp, deleteDoc, runTransaction, collection, increment, deleteField, setDoc, getDoc, arrayUnion, arrayRemove, where, query, getDocs, addDoc, orderBy, updateDoc, limit } from 'firebase/firestore';
import type { Post, UserData, HiddenMedia } from '@/types';
import type { Timestamp } from 'firebase/firestore';

// Helper to convert Timestamp to a serializable format
const toSerializableObject = (obj: any) => {
    if (obj === null || typeof obj !== 'object') {
        return obj;
    }

    if (obj instanceof Date) {
        return obj.toISOString();
    }
    
    if (typeof obj.toDate === 'function') { // Check if it's a Firestore Timestamp
        return obj.toDate().toISOString();
    }

    if (Array.isArray(obj)) {
        return obj.map(toSerializableObject);
    }

    const newObj: { [key: string]: any } = {};
    for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            newObj[key] = toSerializableObject(obj[key]);
        }
    }
    return newObj;
};

export async function claimUsername(userId: string, newUsername: string, oldUsername?: string) {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', userId);
    const newUsernameRef = doc(db, 'usernames', newUsername);

    // Check if the new username is already taken
    const newUsernameSnap = await getDoc(newUsernameRef);
    if (newUsernameSnap.exists()) {
        throw new Error(`Username @${newUsername} is already taken.`);
    }

    if (oldUsername) {
        const oldUsernameRef = doc(db, 'usernames', oldUsername);
        batch.delete(oldUsernameRef);
    }
    
    batch.update(userRef, { 
        username: newUsername,
        usernameLastChangedAt: serverTimestamp(),
    });
    batch.set(newUsernameRef, { uid: userId });

    await batch.commit();
}


export async function followUser(currentUserId: string, targetUserId: string, targetUserIsPrivate: boolean) {
  if (currentUserId === targetUserId) {
    throw new Error("You cannot follow yourself.");
  }

  const batch = writeBatch(db);
  const currentUserRef = doc(db, 'users', currentUserId);
  const targetUserRef = doc(db, 'users', targetUserId);

  if (targetUserIsPrivate) {
    // Send a follow request instead of following directly
    const requestRef = doc(db, `users/${targetUserId}/followRequests`, currentUserId);
    batch.set(requestRef, { 
        timestamp: serverTimestamp(),
        requesterId: currentUserId 
    });
  } else {
    // Public user, follow directly
    const followingRef = doc(db, `users/${currentUserId}/following`, targetUserId);
    batch.set(followingRef, { timestamp: serverTimestamp() });
    const followersRef = doc(db, `users/${targetUserId}/followers`, currentUserId);
    batch.set(followersRef, { timestamp: serverTimestamp() });
    
    // Increment counts
    batch.update(currentUserRef, { followingCount: increment(1) });
    batch.update(targetUserRef, { followersCount: increment(1) });

    // Add notification for public follow
    const notificationRef = doc(collection(db, `users/${targetUserId}/notifications`));
    batch.set(notificationRef, {
        type: 'follow',
        fromUserId: currentUserId,
        createdAt: serverTimestamp(),
        read: false
    });
  }
  await batch.commit();
}

export async function unfollowUser(currentUserId: string, targetUserId: string) {
  const currentUserRef = doc(db, 'users', currentUserId);
  const targetUserRef = doc(db, 'users', targetUserId);
  const followingRef = doc(db, `users/${currentUserId}/following`, targetUserId);
  const followersRef = doc(db, `users/${targetUserId}/followers`, currentUserId);

  await runTransaction(db, async (transaction) => {
    const currentUserDoc = await transaction.get(currentUserRef);
    const targetUserDoc = await transaction.get(targetUserRef);

    if (!currentUserDoc.exists() || !targetUserDoc.exists()) {
      throw "One of the users in the transaction does not exist.";
    }

    // Perform the deletes
    transaction.delete(followingRef);
    transaction.delete(followersRef);

    // Safely decrement counts
    const currentFollowingCount = currentUserDoc.data().followingCount || 0;
    if (currentFollowingCount > 0) {
      transaction.update(currentUserRef, { followingCount: increment(-1) });
    }
    
    const targetFollowersCount = targetUserDoc.data().followersCount || 0;
    if (targetFollowersCount > 0) {
      transaction.update(targetUserRef, { followersCount: increment(-1) });
    }
  });
}


export async function cancelFollowRequest(currentUserId: string, targetUserId: string) {
    const requestRef = doc(db, `users/${targetUserId}/followRequests`, currentUserId);
    await deleteDoc(requestRef);
}

export async function acceptFollowRequest(currentUserId: string, requesterId: string) {
    const batch = writeBatch(db);
    
    const currentUserRef = doc(db, 'users', currentUserId);
    const requesterRef = doc(db, 'users', requesterId);

    // Add to followers/following
    const followingRef = doc(db, `users/${requesterId}/following`, currentUserId);
    batch.set(followingRef, { timestamp: serverTimestamp() });
    const followersRef = doc(db, `users/${currentUserId}/followers`, requesterId);
    batch.set(followersRef, { timestamp: serverTimestamp() });

    // Update counts
    batch.update(requesterRef, { followingCount: increment(1) });
    batch.update(currentUserRef, { followersCount: increment(1) });

    // Add notification
    const notificationRef = doc(collection(db, `users/${requesterId}/notifications`));
    batch.set(notificationRef, {
        type: 'follow_accepted',
        fromUserId: currentUserId,
        createdAt: serverTimestamp(),
        read: false
    });


    // Delete the request
    const requestRef = doc(db, `users/${currentUserId}/followRequests`, requesterId);
    batch.delete(requestRef);
    
    await batch.commit();
}

export async function declineFollowRequest(currentUserId: string, requesterId: string) {
    const requestRef = doc(db, `users/${currentUserId}/followRequests`, requesterId);
    await deleteDoc(requestRef);
}

export async function likePost(userId: string, post: Post) {
    if (!post.id) return;
    const postRef = doc(db, "posts", post.id);
    const batch = writeBatch(db);

    batch.update(postRef, {
        [`likes.${userId}`]: true,
        likesCount: increment(1)
    });

    if (userId !== post.authorId) {
        const notificationRef = doc(collection(db, `users/${post.authorId}/notifications`));
        batch.set(notificationRef, {
            type: 'like',
            fromUserId: userId,
            postId: post.id,
            postContentSample: post.textContent?.substring(0, 50) || '',
            createdAt: serverTimestamp(),
            read: false,
        });
    }

    await batch.commit();
}

export async function unlikePost(userId: string, postId: string) {
    const postRef = doc(db, "posts", postId);
    await runTransaction(db, async (transaction) => {
        const postDoc = await transaction.get(postRef);
        if (!postDoc.exists()) return;

        const postData = postDoc.data();
        const currentLikes = postData.likes || {};
        
        if (currentLikes[userId]) {
            const currentLikesCount = postData.likesCount || 0;
            const newLikesCount = currentLikesCount > 0 ? currentLikesCount - 1 : 0;
            
            transaction.update(postRef, {
                [`likes.${userId}`]: deleteField(),
                likesCount: newLikesCount
            });
        }
    });
}

export async function addComment(
    postId: string,
    authorId: string,
    text: string,
    postAuthorId: string,
    parentId: string | null = null,
) {
    const batch = writeBatch(db);

    const commentCollectionRef = parentId 
        ? collection(db, 'posts', postId, 'comments', parentId, 'replies')
        : collection(db, 'posts', postId, 'comments');
    
    const newCommentRef = doc(commentCollectionRef);

    batch.set(newCommentRef, {
        authorId,
        text,
        parentId,
        createdAt: serverTimestamp(),
        likesCount: 0
    });

    // Increment comments count on the main post
    const postRef = doc(db, 'posts', postId);
    batch.update(postRef, { commentsCount: increment(1) });

    // Add notification for the post author
    if (authorId !== postAuthorId) {
        const notificationRef = doc(collection(db, `users/${postAuthorId}/notifications`));
        batch.set(notificationRef, {
            type: 'comment',
            fromUserId: authorId,
            postId: postId,
            commentId: newCommentRef.id,
            commentText: text,
            createdAt: serverTimestamp(),
            read: false
        });
    }

    await batch.commit();
}

interface SendMessageParams {
    chatId: string;
    senderId: string;
    receiverId: string;
    text?: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
    sharedPost?: Post;
    isVault?: boolean;
}

export async function sendMessage({ chatId, senderId, receiverId, text, mediaUrl, mediaType, sharedPost, isVault = false }: SendMessageParams) {
  const batch = writeBatch(db);

  let messageCollectionRef;
  if (isVault) {
      // For vault chats, we write the same message to both users' private vault collections
      // This is a denormalized approach for privacy and simplicity.
      const senderVaultChatRef = collection(db, `users/${senderId}/vault_chats/${receiverId}/messages`);
      const receiverVaultChatRef = collection(db, `users/${receiverId}/vault_chats/${senderId}/messages`);
      
      const newMessageRefSender = doc(senderVaultChatRef);
      const newMessageRefReceiver = doc(receiverVaultChatRef);

      batch.set(newMessageRefSender, getMessagePayload());
      // Here we set the same message doc in the receiver's vault.
      // In a real-world scenario with more complex logic, you might want different documents,
      // but for a simple 1-1 chat, this keeps things in sync.
      batch.set(newMessageRefReceiver, getMessagePayload());

  } else {
      const chatRef = doc(db, 'chats', chatId);
      messageCollectionRef = collection(chatRef, 'messages');
      const newMessageRef = doc(messageCollectionRef);
      batch.set(newMessageRef, getMessagePayload());
      updateChatMetadata(batch, chatRef);
  }
  
  function getMessagePayload() {
    return {
        senderId,
        text: text || '',
        mediaUrl: mediaUrl || null,
        mediaType: mediaType || null,
        sharedPost: sharedPost ? toSerializableObject({ // Store a lightweight version of the post
            id: sharedPost.id,
            type: sharedPost.type,
            title: sharedPost.title || null,
            textContent: sharedPost.textContent || null,
            imageUrl: sharedPost.imageUrl || null,
            authorUsername: sharedPost.authorUsername || null,
        }) : null,
        createdAt: serverTimestamp(),
        isRead: false,
      };
  }

  function updateChatMetadata(batch: any, chatRef: any) {
    let lastMessageText = text || '';
    if (mediaUrl) lastMessageText = mediaType === 'image' ? 'Sent an image' : 'Sent a video';
    if (sharedPost) lastMessageText = `Shared a post: ${sharedPost.title || sharedPost.textContent?.substring(0, 30) || 'Post'}`;
    
    batch.set(chatRef, {
        participants: [senderId, receiverId],
        lastMessage: lastMessageText,
        lastMessageTimestamp: serverTimestamp(),
        lastMessageSenderId: senderId,
    }, { merge: true });
  }

  // Add a general notification for the receiver (only for non-vault chats)
  if (!isVault) {
      const notificationRef = doc(collection(db, `users/${receiverId}/notifications`));
      batch.set(notificationRef, {
        type: 'message',
        fromUserId: senderId,
        chatId: chatId,
        read: false,
        createdAt: serverTimestamp()
      })
  }

  await batch.commit();
}


export async function blockUser(currentUserId: string, targetUserId: string) {
    const blockRef = doc(db, `users/${currentUserId}/blocked`, targetUserId);
    await setDoc(blockRef, { timestamp: serverTimestamp() });
}

export async function unblockUser(currentUserId: string, targetUserId: string) {
    const blockRef = doc(db, `users/${currentUserId}/blocked`, targetUserId);
    await deleteDoc(blockRef);
}


export async function getFollowing(userId: string): Promise<UserData[]> {
  const ref = collection(db, `users/${userId}/following`);
  const snapshot = await getDocs(ref);
  const userIds = snapshot.docs.map(doc => doc.id);
  
  if (userIds.length === 0) return [];

  const usersQuery = query(collection(db, 'users'), where('uid', 'in', userIds));
  const userDocs = await getDocs(usersQuery);
  return userDocs.docs.map(doc => toSerializableObject(doc.data()) as UserData);
}

export async function getFollowers(userId: string): Promise<UserData[]> {
  const ref = collection(db, `users/${userId}/followers`);
  const snapshot = await getDocs(ref);
  const userIds = snapshot.docs.map(doc => doc.id);
  
  if (userIds.length === 0) return [];

  const usersQuery = query(collection(db, 'users'), where('uid', 'in', userIds));
  const userDocs = await getDocs(usersQuery);
  return userDocs.docs.map(doc => toSerializableObject(doc.data()) as UserData);
}

// VAULT FUNCTIONS

export async function hideChat(currentUserId: string, targetUserId: string) {
    const ref = doc(db, 'users', currentUserId, 'vault', 'hiddenChats', 'users', targetUserId);
    await setDoc(ref, { timestamp: serverTimestamp() });
}

export async function unhideChat(currentUserId: string, targetUserId: string) {
    const ref = doc(db, 'users', currentUserId, 'vault', 'hiddenChats', 'users', targetUserId);
    await deleteDoc(ref);
}

export async function getHiddenChats(userId: string): Promise<UserData[]> {
    const ref = collection(db, 'users', userId, 'vault', 'hiddenChats', 'users');
    const snapshot = await getDocs(ref);
    const userIds = snapshot.docs.map(d => d.id);

    if (userIds.length === 0) {
        return [];
    }

    const usersQuery = query(collection(db, 'users'), where('uid', 'in', userIds));
    const userDocs = await getDocs(usersQuery);
    return userDocs.docs.map(doc => toSerializableObject(doc.data()) as UserData);
}

export async function addHiddenMedia(userId: string, type: 'photos' | 'videos', mediaData: { url: string, name: string }) {
    const vaultRef = doc(db, 'users', userId, 'vault', 'data');
    await updateDoc(vaultRef, {
        [type]: arrayUnion({
            ...mediaData,
            id: Date.now().toString(), // Simple unique ID
            createdAt: serverTimestamp()
        })
    });
}

export async function getHiddenMedia(userId: string, type: 'photos' | 'videos'): Promise<HiddenMedia[]> {
    const vaultRef = doc(db, 'users', userId, 'vault', 'data');
    const docSnap = await getDoc(vaultRef);

    if (docSnap.exists()) {
        const data = docSnap.data();
        return (data[type] || []).map(toSerializableObject).sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return [];
}

export async function deleteHiddenMedia(userId: string, type: 'photos' | 'videos', mediaId: string) {
    const vaultRef = doc(db, 'users', userId, 'vault', 'data');
    const docSnap = await getDoc(vaultRef);

    if (docSnap.exists()) {
        const data = docSnap.data();
        const mediaArray = data[type] || [];
        const updatedArray = mediaArray.filter((item: HiddenMedia) => item.id !== mediaId);
        
        await updateDoc(vaultRef, {
            [type]: updatedArray
        });
    }
}


export async function getNewUsers(currentUserId: string): Promise<UserData[]> {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, orderBy('createdAt', 'desc'), limit(11));
    const snapshot = await getDocs(q);

    const users = snapshot.docs
        .map(doc => toSerializableObject(doc.data()) as UserData)
        .filter(user => user.uid !== currentUserId);

    return users.slice(0, 10);
}
