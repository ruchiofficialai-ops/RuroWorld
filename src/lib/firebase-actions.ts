
'use server';

import { db, storage, auth } from './firebase';
import { doc, writeBatch, serverTimestamp, deleteDoc, runTransaction, collection, increment, deleteField, setDoc, getDoc, arrayUnion, arrayRemove, where, query, getDocs, addDoc, orderBy, updateDoc, limit, Timestamp, startAfter } from 'firebase/firestore';
import type { Post, UserData, HiddenMedia, Story, BlockedUser, Product, Chat, Highlight, Series, Episode, Transaction, Payout, PostType, StoryElement, Note } from '@/types';
import { uploadFile } from './storage-service';
import { signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';


// Helper to convert Timestamp to a serializable format
const toSerializableObject = (obj: any): any => {
    if (obj === null || obj === undefined || typeof obj !== 'object') {
        return obj;
    }

    if (obj instanceof Timestamp) {
        return obj.toDate().toISOString();
    }
    
    if (obj instanceof Date) {
        return obj.toISOString();
    }

    if (Array.isArray(obj)) {
        return obj.map(toSerializableObject);
    }

    const newObj: { [key: string]: any } = {};
    for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            const value = obj[key];
            newObj[key] = toSerializableObject(value);
        }
    }
    return newObj;
};


export async function claimUsername(userId: string, newUsername: string, oldUsername?: string) {
    const userRef = doc(db, 'users', userId);
    const newUsernameRef = doc(db, 'usernames', newUsername);

    return runTransaction(db, async (transaction) => {
        const newUsernameSnap = await transaction.get(newUsernameRef);
        if (newUsernameSnap.exists()) {
            throw new Error(`Username @${newUsername} is already taken.`);
        }

        if (oldUsername && oldUsername !== newUsername) {
            const oldUsernameRef = doc(db, 'usernames', oldUsername);
            transaction.delete(oldUsernameRef);
        }
        
        const updates: { [key: string]: any } = { 
            username: newUsername,
            usernameLastChangedAt: serverTimestamp(),
        };

        // Grant owner status if the username is 'ruroworld'
        if (newUsername.toLowerCase() === 'ruroworld') {
            updates.isOwner = true;
            updates.isCreator = true;
            updates.isPremium = true;
            updates.isSeller = true;
        }

        transaction.update(userRef, updates);
        transaction.set(newUsernameRef, { uid: userId });
    });
}


export async function followUser(currentUserId: string, targetUserId: string, targetUserIsPrivate: boolean) {
  if (currentUserId === targetUserId) {
    throw new Error("You cannot follow yourself.");
  }

  const batch = writeBatch(db);
  const currentUserRef = doc(db, 'users', currentUserId);
  const targetUserRef = doc(db, 'users', targetUserId);

  if (targetUserIsPrivate) {
    const requestRef = doc(db, `users/${targetUserId}/followRequests`, currentUserId);
    batch.set(requestRef, { 
        timestamp: serverTimestamp(),
        requesterId: currentUserId 
    });
  } else {
    const followingRef = doc(db, `users/${currentUserId}/following`, targetUserId);
    batch.set(followingRef, { timestamp: serverTimestamp() });
    const followersRef = doc(db, `users/${targetUserId}/followers`, currentUserId);
    batch.set(followersRef, { timestamp: serverTimestamp() });
    
    batch.update(currentUserRef, { followingCount: increment(1) });
    batch.update(targetUserRef, { followersCount: increment(1) });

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
  const batch = writeBatch(db);
  const currentUserRef = doc(db, 'users', currentUserId);
  const targetUserRef = doc(db, 'users', targetUserId);
  const followingRef = doc(db, `users/${currentUserId}/following`, targetUserId);
  const followersRef = doc(db, `users/${targetUserId}/followers`, currentUserId);

  batch.delete(followingRef);
  batch.delete(followersRef);

  batch.update(currentUserRef, { followingCount: increment(-1) });
  batch.update(targetUserRef, { followersCount: increment(-1) });

  await batch.commit();
}


export async function cancelFollowRequest(currentUserId: string, targetUserId: string) {
    const requestRef = doc(db, `users/${targetUserId}/followRequests`, currentUserId);
    await deleteDoc(requestRef);
}

export async function acceptFollowRequest(currentUserId: string, requesterId: string) {
    const batch = writeBatch(db);
    
    const currentUserRef = doc(db, 'users', currentUserId);
    const requesterRef = doc(db, 'users', requesterId);

    const followingRef = doc(db, `users/${requesterId}/following`, currentUserId);
    batch.set(followingRef, { timestamp: serverTimestamp() });
    const followersRef = doc(db, `users/${currentUserId}/followers`, requesterId);
    batch.set(followersRef, { timestamp: serverTimestamp() });

    batch.update(requesterRef, { followingCount: increment(1) });
    batch.update(currentUserRef, { followersCount: increment(1) });

    const notificationRef = doc(collection(db, `users/${requesterId}/notifications`));
    batch.set(notificationRef, {
        type: 'follow_accepted',
        fromUserId: currentUserId,
        createdAt: serverTimestamp(),
        read: false
    });

    const requestRef = doc(db, `users/${currentUserId}/followRequests`, requesterId);
    batch.delete(requestRef);
    
    await batch.commit();
}

export async function declineFollowRequest(currentUserId: string, requesterId: string) {
    const requestRef = doc(db, `users/${currentUserId}/followRequests`, requesterId);
    await deleteDoc(requestRef);
}

export async function likePost(userId: string, postId: string, authorId: string, postContentSample?: string | null) {
    if (!postId) return;
    const postRef = doc(db, "posts", postId);
    
    await runTransaction(db, async (transaction) => {
        const postDoc = await transaction.get(postRef);
        if (!postDoc.exists()) {
            throw "Post does not exist!";
        }
        
        const postData = postDoc.data();
        // Check if the user has already liked the post to prevent double-counting
        if (postData.likes?.[userId]) {
            return; // Do nothing if already liked
        }

        transaction.update(postRef, {
            [`likes.${userId}`]: true,
            likesCount: increment(1)
        });

        if (userId !== authorId) {
            const notificationRef = doc(collection(db, `users/${authorId}/notifications`));
            transaction.set(notificationRef, {
                type: 'like',
                fromUserId: userId,
                postId: postId,
                postContentSample: postContentSample?.substring(0, 50) || '',
                createdAt: serverTimestamp(),
                read: false,
            });
        }
    });
}

export async function unlikePost(userId: string, postId: string) {
    const postRef = doc(db, "posts", postId);
    await runTransaction(db, async (transaction) => {
        const postDoc = await transaction.get(postRef);
        if (!postDoc.exists()) return;

        const postData = postDoc.data();
        if (postData.likes?.[userId]) {
            transaction.update(postRef, {
                [`likes.${userId}`]: deleteField(),
                likesCount: increment(-1)
            });
        }
    });
}


export async function deletePost(postId: string, userId: string) {
    const postRef = doc(db, 'posts', postId);
    const userRef = doc(db, 'users', userId);

    const batch = writeBatch(db);
    
    batch.delete(postRef);
    batch.update(userRef, { postsCount: increment(-1) });
    
    const userSnap = await getDoc(userRef);
    if(userSnap.exists() && userSnap.data().pinnedPostId === postId) {
        batch.update(userRef, { pinnedPostId: null });
    }

    await batch.commit();
}

export async function addComment(
    docId: string,
    authorId: string,
    text: string,
    docAuthorId: string,
    parentId: string | null = null,
    collectionType: 'posts' | 'products' = 'posts'
) {
    const batch = writeBatch(db);
    const docRef = doc(db, collectionType, docId);

    const commentCollectionRef = collection(db, collectionType, docId, 'comments');
    const newCommentRef = doc(commentCollectionRef);

    batch.set(newCommentRef, {
        authorId,
        text,
        parentId,
        createdAt: serverTimestamp(),
        likesCount: 0
    });

    batch.update(docRef, { commentsCount: increment(1) });

    if (authorId !== docAuthorId) {
        const notificationRef = doc(collection(db, `users/${docAuthorId}/notifications`));
        batch.set(notificationRef, {
            type: 'comment',
            fromUserId: authorId,
            postId: docId, // Keeping it postId for generic notification handling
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
    receiverId?: string;
    participantIds?: string[];
    text?: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video' | 'audio';
    sharedPost?: Partial<Post | Product>;
    isVault?: boolean;
    isGroupChat?: boolean;
    groupName?: string | null;
    isSystemMessage?: boolean;
}

export async function sendMessage({ chatId, senderId, receiverId, participantIds, text, mediaUrl, mediaType, sharedPost, isVault = false, isGroupChat = false, groupName = null, isSystemMessage = false }: SendMessageParams) {
    if (isVault) {
        if (!receiverId) throw new Error("ReceiverId is required for vault chat");
        const senderVaultChatRef = collection(db, `users/${senderId}/vault_chats/${receiverId}/messages`);
        const receiverVaultChatRef = collection(db, `users/${receiverId}/vault_chats/${senderId}/messages`);
        const newMessageRef = doc(senderVaultChatRef);
        
        const payload = {
            senderId: isSystemMessage ? 'system' : senderId,
            text: text || '',
            mediaUrl: mediaUrl || null,
            mediaType: mediaType || null,
            sharedPost: sharedPost || null,
            createdAt: serverTimestamp(),
            isRead: false,
        };

        const batch = writeBatch(db);
        batch.set(newMessageRef, payload);
        batch.set(doc(receiverVaultChatRef, newMessageRef.id), payload);
        await batch.commit();
        return;
    }

    // Enforce message privacy settings for non-group chats
    if (!isGroupChat && receiverId) {
        const receiverRef = doc(db, 'users', receiverId);
        const receiverSnap = await getDoc(receiverRef);
        if (receiverSnap.exists()) {
            const receiverData = receiverSnap.data() as UserData;
            const privacy = receiverData.messagePrivacy || 'everyone';

            if (privacy !== 'everyone') {
                const isFollowingQuery = await getDocs(query(collection(db, 'users', senderId, 'following'), where('__name__', '==', receiverId)));
                const senderFollowsReceiver = !isFollowingQuery.empty;

                const isFollowerQuery = await getDocs(query(collection(db, 'users', receiverId, 'followers'), where('__name__', '==', senderId)));
                const receiverFollowsSender = !isFollowerQuery.empty;

                if (privacy === 'following' && !senderFollowsReceiver) {
                    throw new Error("This user only accepts messages from people they follow.");
                }
                if (privacy === 'followers' && !receiverFollowsSender) {
                    throw new Error("This user only accepts messages from their followers.");
                }
            }
        }
    }


    const chatRef = doc(db, 'chats', chatId);

    await runTransaction(db, async (transaction) => {
        const chatDoc = await transaction.get(chatRef);
        const chatData = chatDoc.exists() ? chatDoc.data() as Chat : {};

        const messageCollectionRef = collection(chatRef, 'messages');
        const newMessageRef = doc(messageCollectionRef);

        const payload: any = {
            senderId: isSystemMessage ? 'system' : senderId,
            text: text || '',
            mediaUrl: mediaUrl || null,
            mediaType: mediaType || null,
            createdAt: serverTimestamp(),
            isRead: false,
        };

        if (sharedPost) {
             payload.sharedPost = {
                id: sharedPost.id,
                type: sharedPost.type,
                title: sharedPost.title || null,
                textContent: (sharedPost as Post).textContent || (sharedPost as Product).description || null,
                imageUrl: (sharedPost as Post).imageUrl || (sharedPost as Product).photoURL || null,
                authorUsername: (sharedPost as Post).authorUsername || (sharedPost as Product).sellerName || null,
                authorAvatarUrl: (sharedPost as Post).authorAvatarUrl || (sharedPost as Product).sellerPhotoURL || null,
                videoUrl: (sharedPost as Post).videoUrl || null,
            };
        }
        transaction.set(newMessageRef, payload);

        let lastMessageText = text || '';
        if (mediaUrl && mediaType === 'image') lastMessageText = 'Sent an image';
        if (mediaUrl && mediaType === 'video') lastMessageText = 'Sent a video';
        if (mediaUrl && mediaType === 'audio') lastMessageText = 'Sent a voice message';
        if (sharedPost) lastMessageText = `Shared: ${sharedPost.title || (sharedPost as Post).textContent?.substring(0, 30) || 'Post'}`;
        
        const allParticipants = isGroupChat && participantIds ? participantIds : (receiverId ? [senderId, receiverId] : [senderId]);

        const updates: { [key: string]: any } = {
            participants: allParticipants,
            lastMessage: lastMessageText,
            lastMessageTimestamp: serverTimestamp(),
            lastMessageSenderId: isSystemMessage ? 'system' : senderId,
            isGroup: isGroupChat,
            totalMessages: increment(1),
        };
        if (groupName) updates.groupName = groupName;

        // Streak logic
        if (!isGroupChat) {
            const now = new Date();
            const lastStreakDate = (chatData.lastStreakAt as Timestamp)?.toDate();
            
            if (!lastStreakDate || (now.getTime() - lastStreakDate.getTime()) > 24 * 60 * 60 * 1000) {
                // If it's a new day or the first interaction
                const isNewDay = lastStreakDate && (now.setHours(0,0,0,0) > lastStreakDate.setHours(0,0,0,0));
                 if (!lastStreakDate || isNewDay) {
                    updates.streakCount = increment(1);
                    updates.lastStreakAt = serverTimestamp();
                 }
            }
        }
        
        transaction.set(chatRef, updates, { merge: true });
        
        allParticipants?.forEach(participantId => {
            if (!participantId || participantId === senderId || isSystemMessage) return;
            const notificationRef = doc(collection(db, `users/${participantId}/notifications`));
            transaction.set(notificationRef, {
                type: 'message',
                fromUserId: senderId,
                chatId: chatId,
                read: false,
                createdAt: serverTimestamp()
            });
        });
    });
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
    const vaultDataCollection = collection(db, 'users', userId, 'vault_data');
    const newMediaRef = doc(vaultDataCollection);
    await setDoc(newMediaRef, {
      ...mediaData,
      type: type,
      id: newMediaRef.id,
      createdAt: serverTimestamp()
    });
}

export async function getHiddenMedia(userId: string, type: 'photos' | 'videos'): Promise<HiddenMedia[]> {
    const mediaQuery = query(
      collection(db, 'users', userId, 'vault_data'), 
      where('type', '==', type),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(mediaQuery);
    return snapshot.docs.map(doc => toSerializableObject(doc.data()) as HiddenMedia);
}

export async function deleteHiddenMedia(userId: string, type: 'photos' | 'videos', mediaId: string) {
    const mediaRef = doc(db, 'users', userId, 'vault_data', mediaId);
    await deleteDoc(mediaRef);
}


export async function getNewUsers(currentUserId: string): Promise<UserData[]> {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, orderBy('createdAt', 'desc'), limit(20)); // Fetch more initially
    const snapshot = await getDocs(q);

    if (snapshot.empty) return [];

    const followingSnapshot = await getDocs(collection(db, `users/${currentUserId}/following`));
    const followingIds = new Set(followingSnapshot.docs.map(doc => doc.id));
    followingIds.add(currentUserId);
    
    const allUsers = snapshot.docs.map(doc => toSerializableObject(doc.data()) as UserData);
    
    // Separate owners and other users
    const owners: UserData[] = [];
    const others: UserData[] = [];

    allUsers.forEach(user => {
        if (!followingIds.has(user.uid)) {
            if (user.isOwner) {
                owners.push(user);
            } else {
                others.push(user);
            }
        }
    });

    // Combine with owners at the front, and return up to 10
    return [...owners, ...others].slice(0, 10);
}

export async function getTopUsers(): Promise<UserData[]> {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, orderBy('followersCount', 'desc'), limit(10));
    const snapshot = await getDocs(q);

    if (snapshot.empty) return [];
    
    return snapshot.docs.map(doc => toSerializableObject(doc.data()) as UserData);
}


export async function downloadFileWithWatermark(mediaUrl: string, filename: string, username: string) {
  try {
    const isVideo = filename.endsWith('.mp4') || filename.endsWith('.mov') || filename.endsWith('.webm');
    
    const mediaElement = isVideo ? document.createElement('video') : new Image();
    mediaElement.crossOrigin = "Anonymous"; // Important for cross-origin media

    mediaElement.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (isVideo) {
        const video = mediaElement as HTMLVideoElement;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
      } else {
        const image = mediaElement as HTMLImageElement;
        canvas.width = image.width;
        canvas.height = image.height;
        ctx.drawImage(image, 0, 0);
      }

      // --- Add watermark ---
      const padding = Math.max(20, canvas.width * 0.02);
      const watermarkHeight = Math.max(40, canvas.height * 0.08);
      const logoFontSize = watermarkHeight * 0.4;
      const usernameFontSize = watermarkHeight * 0.25;

      // Draw semi-transparent background for watermark
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.fillRect(0, canvas.height - watermarkHeight - padding, canvas.width, watermarkHeight + padding);

      // Style for RuroWorld logo
      ctx.font = `bold ${logoFontSize}px "Poppins", sans-serif`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 5;

      // Draw "RuroWorld"
      ctx.fillText("RuroWorld", canvas.width - padding, canvas.height - padding - (usernameFontSize * 1.2));
      
      // Style for username
      ctx.font = `500 ${usernameFontSize}px "Poppins", sans-serif`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.fillText(`@${username}`, canvas.width - padding, canvas.height - padding);

      // --- Trigger download ---
      const dataUrl = canvas.toDataURL(isVideo ? 'image/jpeg' : 'image/jpeg', 0.9); // Watermark on first frame for videos
       if (isVideo) {
        // For video, we can't easily add a watermark to the whole video on the client.
        // We will just download the original video for now.
        // A more advanced solution would use a server-side process with ffmpeg.
        downloadOriginalFile(mediaUrl, filename);
      } else {
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    };

    mediaElement.onerror = (err) => {
        console.error("Failed to load media for watermarking:", err);
        downloadOriginalFile(mediaUrl, filename);
    };

    mediaElement.src = mediaUrl;
    if (isVideo) (mediaElement as HTMLVideoElement).load();


  } catch (error) {
    console.error("Download failed:", error);
    downloadOriginalFile(mediaUrl, filename);
  }
}

export async function convertTextPostToImage(post: Post): Promise<string> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("Could not get canvas context");

    const width = 800;
    const height = 800;
    canvas.width = width;
    canvas.height = height;

    const { backgroundColor = '#0d0c22', textColor = '#FFFFFF' } = post.style || {};

    // Background
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);

    // Text properties
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Auto-adjust font size
    let fontSize = 60;
    ctx.font = `bold ${fontSize}px "Poppins", sans-serif`;
    
    const lines = post.textContent!.split('\n');
    let textWidth = Math.max(...lines.map(line => ctx.measureText(line).width));
    const padding = 60;

    // Reduce font size if text is too wide
    while(textWidth > width - (padding * 2) && fontSize > 20) {
        fontSize -= 2;
        ctx.font = `bold ${fontSize}px "Poppins", sans-serif`;
        textWidth = Math.max(...lines.map(line => ctx.measureText(line).width));
    }

    // Draw text line by line
    const totalTextHeight = lines.length * (fontSize * 1.2);
    let y = (height - totalTextHeight) / 2 + (fontSize * 0.6);
    
    for (const line of lines) {
        ctx.fillText(line, width / 2, y);
        y += fontSize * 1.2;
    }
    
    return canvas.toDataURL('image/jpeg', 0.9);
}

// Fallback function to download without watermark if canvas fails
export async function downloadOriginalFile(url: string, filename: string) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch file: ${response.statusText}`);
        }
        const blob = await response.blob();
        const objectUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = objectUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(objectUrl);
        a.remove();
    } catch (error) {
        console.error("Original file download also failed:", error);
    }
}

export async function toggleOwnerStatus(adminUserId: string, targetUserId: string) {
    return runTransaction(db, async (transaction) => {
        const adminUserRef = doc(db, 'users', adminUserId);
        const adminUserSnap = await transaction.get(adminUserRef);

        if (!adminUserSnap.exists() || !adminUserSnap.data().isOwner) {
            throw new Error("You do not have permission to perform this action.");
        }
        
        const targetUserRef = doc(db, 'users', targetUserId);
        const targetUserSnap = await transaction.get(targetUserRef);

        if (!targetUserSnap.exists()) {
            throw new Error("Target user not found.");
        }

        const isCurrentlyOwner = targetUserSnap.data().isOwner === true;
        
        transaction.update(targetUserRef, {
            isOwner: !isCurrentlyOwner
        });
    });
}

export async function toggleVerifiedStatus(adminUserId: string, targetUserId: string) {
    return runTransaction(db, async (transaction) => {
        const adminUserRef = doc(db, 'users', adminUserId);
        const adminUserSnap = await transaction.get(adminUserRef);

        if (!adminUserSnap.exists() || !adminUserSnap.data().isOwner) {
            throw new Error("You do not have permission to perform this action.");
        }
        
        const targetUserRef = doc(db, 'users', targetUserId);
        const targetUserSnap = await transaction.get(targetUserRef);

        if (!targetUserSnap.exists()) {
            throw new Error("Target user not found.");
        }

        const isCurrentlyVerified = targetUserSnap.data().isVerified === true;
        
        const updates: { [key: string]: any } = {
            isVerified: !isCurrentlyVerified
        };

        if(!isCurrentlyVerified) {
            updates.verificationGrantedAt = serverTimestamp();
             const messageText = `Congratulations! Your profile has been verified. You now have the blue tick.`;
             const chatId = [adminUserId, targetUserId].sort().join('_');
             const newMessageRef = doc(collection(db, 'chats', chatId, 'messages'));
             transaction.set(newMessageRef, {
                senderId: adminUserId,
                text: messageText,
                createdAt: serverTimestamp(),
                isRead: false
            });
             transaction.set(doc(db, 'chats', chatId), {
                 participants: [adminUserId, targetUserId],
                 lastMessage: messageText,
                 lastMessageTimestamp: serverTimestamp(),
                 lastMessageSenderId: adminUserId,
             }, { merge: true });
        }
        
        transaction.update(targetUserRef, updates);
    });
}

export async function togglePremiumStatus(adminUserId: string, targetUserId: string, planDurationDays?: number) {
    return runTransaction(db, async (transaction) => {
        const adminUserRef = doc(db, 'users', adminUserId);
        const adminUserSnap = await transaction.get(adminUserRef);

        if (!adminUserSnap.exists() || !adminUserSnap.data().isOwner) {
            throw new Error("You do not have permission to perform this action.");
        }
        
        const targetUserRef = doc(db, 'users', targetUserId);
        const targetUserSnap = await transaction.get(targetUserRef);

        if (!targetUserSnap.exists()) {
            throw new Error("Target user not found.");
        }

        const isCurrentlyPremium = targetUserSnap.data().isPremium === true;
        
        const updates: { [key: string]: any } = {
            isPremium: !isCurrentlyPremium
        };

        if (!isCurrentlyPremium) {
            if (planDurationDays) {
                 const expiryDate = new Date();
                 expiryDate.setDate(expiryDate.getDate() + planDurationDays);
                 updates.premiumExpiresAt = expiryDate;
            } else {
                updates.premiumExpiresAt = deleteField();
            }
             const messageText = `Congratulations! You now have a Premium membership. All premium features are unlocked.`;
             const chatId = [adminUserId, targetUserId].sort().join('_');
             const newMessageRef = doc(collection(db, 'chats', chatId, 'messages'));
             transaction.set(newMessageRef, {
                senderId: adminUserId,
                text: messageText,
                createdAt: serverTimestamp(),
                isRead: false
            });
             transaction.set(doc(db, 'chats', chatId), {
                 participants: [adminUserId, targetUserId],
                 lastMessage: messageText,
                 lastMessageTimestamp: serverTimestamp(),
                 lastMessageSenderId: adminUserId,
             }, { merge: true });
        } else {
            // Revoking premium
             updates.premiumExpiresAt = deleteField();
        }

        transaction.update(targetUserRef, updates);
    });
}


export async function sendStoryComment(fromUserId: string, toUserId: string, storyId: string, comment: string) {
  const chatId = [fromUserId, toUserId].sort().join('_');
  const messageText = `Replied to your story: "${comment}"`;
  
  await sendMessage({
    chatId: chatId,
    senderId: fromUserId,
    receiverId: toUserId,
    text: messageText,
  });
}

export async function saveStoryAndNotify(fromUserId: string, storyAuthorId: string, storyId: string) {
    const notificationRef = doc(collection(db, `users/${storyAuthorId}/notifications`));
    
    await setDoc(notificationRef, {
        type: 'story_save',
        fromUserId: fromUserId,
        storyId: storyId,
        createdAt: serverTimestamp(),
        read: false
    });
}


export async function markNotificationsAsRead(userId: string) {
    const notificationsRef = collection(db, 'users', userId, 'notifications');
    const q = query(notificationsRef, where('read', '==', false));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        return;
    }

    const batch = writeBatch(db);
    querySnapshot.docs.forEach(doc => {
        batch.update(doc.ref, { read: true });
    });

    await batch.commit();
}

export async function savePost(userId: string, postId: string) {
    if (!userId || !postId) return;
    const savedPostRef = doc(db, `users/${userId}/savedPosts`, postId);
    await setDoc(savedPostRef, {
        savedAt: serverTimestamp()
    });
}

export async function unsavePost(userId: string, postId: string) {
    if (!userId || !postId) return;
    const savedPostRef = doc(db, `users/${userId}/savedPosts`, postId);
    await deleteDoc(savedPostRef);
}


interface AddStoryParams {
    userId: string;
    username: string;
    authorAvatarUrl: string;
    mediaUrl?: string;
    musicUrl?: string | null;
    type: 'image' | 'video' | 'shared_post';
    visibility?: 'public' | 'close_friends';
    sharedPost?: Partial<Post | Product>;
    elements?: StoryElement[];
    mediaTransform?: { scale: number, x: number, y: number };
}

export async function addStory({ userId, username, authorAvatarUrl, mediaUrl, musicUrl, type, visibility, sharedPost, elements, mediaTransform }: AddStoryParams) {
    const batch = writeBatch(db);
    
    const storiesCollectionRef = collection(db, 'stories');
    const newStoryRef = doc(storiesCollectionRef);
    
    const expiresAt = Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000);

    const storyData: Omit<Story, 'id'| 'user'> = {
        authorId: userId,
        authorUsername: username,
        authorAvatarUrl: authorAvatarUrl,
        mediaUrl: mediaUrl || '',
        musicUrl: musicUrl || null,
        type: type,
        visibility: visibility || 'public',
        viewers: [],
        likes: {},
        imageUrl: type === 'image' ? mediaUrl : ((sharedPost as Post)?.imageUrl || (sharedPost as Product)?.photoURL || ''),
        expiresAt: expiresAt,
        createdAt: Timestamp.now(),
        sharedPost: sharedPost ? {
            id: sharedPost.id,
            type: sharedPost.type,
            title: sharedPost.title || null,
            textContent: (sharedPost as Post).textContent || (sharedPost as Product).description || null,
            imageUrl: (sharedPost as Post).imageUrl || (sharedPost as Product).photoURL || null,
            videoUrl: (sharedPost as Post).videoUrl || null,
            authorUsername: (sharedPost as Post).authorUsername || (sharedPost as Product).sellerName,
            authorAvatarUrl: (sharedPost as Post).authorAvatarUrl || (sharedPost as Product).sellerPhotoURL,
        } : null,
        elements: elements || [],
        mediaTransform: mediaTransform || { scale: 1, x: 0, y: 0 },
    };
    batch.set(newStoryRef, { ...storyData, id: newStoryRef.id });
    
    const userRef = doc(db, 'users', userId);
    batch.update(userRef, { hasActiveStory: true });
    
    await batch.commit();
}

export async function pinPost(userId: string, postId: string) {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
        pinnedPostId: postId,
    });
}

export async function unpinPost(userId: string) {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
        pinnedPostId: null,
    });
}

export async function archivePost(postId: string) {
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
        isArchived: true,
    });
}

export async function unarchivePost(postId: string) {
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
        isArchived: false,
    });
}

export async function updatePost(postId: string, textContent: string, tags: string[]) {
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
        textContent: textContent,
        tags: tags,
        editedAt: serverTimestamp(),
    });
}

export async function signOutFromAllDevices(uid: string) {
    // This is a placeholder. True "sign out from all devices" requires revoking refresh tokens,
    // which must be done via the Firebase Admin SDK on a secure server.
    // The client-side SDK can only sign out the current device.
    await signOut(auth);
    // You would typically call a Cloud Function here to revoke tokens for the user.
    // e.g., https.onCall(async (data, context) => { await getAuth().revokeRefreshTokens(uid); });
    console.log("Signed out from current device. Server-side action needed for all devices.");
}


export async function deactivateAccount(userId: string): Promise<void> {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { status: 'deactivated' });
    await signOut(auth);
}

export async function deleteAccount(userId: string): Promise<void> {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
        const userData = userSnap.data();
        if (userData.username) {
            const usernameRef = doc(db, 'usernames', userData.username);
            batch.delete(usernameRef);
        }
        batch.delete(userRef);
    }
    
    // Note: Deleting posts, comments, etc., would require a more complex
    // batch write or a Cloud Function to do it efficiently at scale.
    // For now, we are deleting the core user data.

    await batch.commit();
    await signOut(auth); // Sign out after data deletion
}


export async function sendPasswordReset(email: string) {
    await sendPasswordResetEmail(auth, email);
}

export async function getUserByUsername(username: string): Promise<UserData | null> {
    const q = query(collection(db, 'users'), where('username', '==', username), limit(1));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        return null;
    }

    const userDoc = querySnapshot.docs[0];
    return toSerializableObject(userDoc.data()) as UserData;
}

export async function getChatBetweenUsers(username1: string, username2: string): Promise<Chat | null> {
    const user1 = await getUserByUsername(username1);
    const user2 = await getUserByUsername(username2);

    if (!user1 || !user2) {
        throw new Error("One or both users not found.");
    }
    
    const chatId = [user1.uid, user2.uid].sort().join('_');
    const chatRef = doc(db, 'chats', chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) {
        return null;
    }

    return toSerializableObject(chatSnap.data()) as Chat;
}

export async function searchUsers(searchTerm: string, currentUserId: string): Promise<UserData[]> {
  if (!searchTerm) return [];
  const usersRef = collection(db, 'users');
  const usernameQuery = query(
    usersRef,
    where('username', '>=', searchTerm.toLowerCase()),
    where('username', '<=', searchTerm.toLowerCase() + '\uf8ff'),
    limit(10)
  );
  
  const displayNameQuery = query(
    usersRef,
    where('displayName', '>=', searchTerm),
    where('displayName', '<=', searchTerm + '\uf8ff'),
    limit(10)
  );

  const [usernameSnapshot, displayNameSnapshot] = await Promise.all([
    getDocs(usernameQuery),
    getDocs(displayNameQuery),
  ]);
  
  const usersMap = new Map<string, UserData>();
  usernameSnapshot.docs.forEach(doc => usersMap.set(doc.id, toSerializableObject(doc.data()) as UserData));
  displayNameSnapshot.docs.forEach(doc => usersMap.set(doc.id, toSerializableObject(doc.data()) as UserData));

  return Array.from(usersMap.values()).filter(user => user.uid !== currentUserId);
}


export async function addProduct(productData: {
    title: string;
    description: string;
    price: number;
    category: string;
    photoURL: string;
    sellerId: string;
    sellerName: string;
    sellerPhotoURL: string;
}) {
    const { sellerId } = productData;
    if (!sellerId) {
        throw new Error("You must be logged in to sell products.");
    }

    const sellerDoc = await getDoc(doc(db, 'users', sellerId));
    if (!sellerDoc.exists() || (!sellerDoc.data()?.isSeller && !sellerDoc.data()?.isOwner)) {
        throw new Error("User is not authorized to sell products.");
    }
    
    await addDoc(collection(db, 'products'), {
        ...productData,
        createdAt: serverTimestamp(),
        commentsCount: 0,
    });
}


export async function switchAccount(targetUid: string): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (currentUid === targetUid) {
    return; // No need to switch if it's the same user
  }

  // This is a simplified client-side representation.
  // A real implementation would require a backend to mint a custom token.
  // We will simulate this by signing out and letting the auth listener handle the rest.
  console.log("Requesting to switch account to:", targetUid);
  await signOut(auth);

  // In a real-world secure app, you would now call a Cloud Function
  // that verifies the user's identity and returns a custom token for targetUid.
  // For example: const customToken = await getCustomTokenFromServer(targetUid);
  // Then you would call: await signInWithCustomToken(auth, customToken);
  
  // Since we cannot generate custom tokens securely on the client,
  // the UserProvider will see the signed-out state and redirect to /login.
  // The user will have to manually log in to the other account.
  // This is a limitation of client-only auth switching.
}

export async function leaveGroup(chatId: string, userId: string): Promise<void> {
    const batch = writeBatch(db);
    const chatRef = doc(db, 'chats', chatId);
    const userRef = doc(db, 'users', userId);

    const userSnap = await getDoc(userRef);
    const username = userSnap.data()?.username || 'A user';

    // Add a system message indicating the user has left
    const messageRef = doc(collection(chatRef, 'messages'));
    batch.set(messageRef, {
        senderId: 'system',
        text: `${username} has left the group.`,
        createdAt: serverTimestamp(),
    });

    // Remove user from participants list and update last message
    batch.update(chatRef, {
        participants: arrayRemove(userId),
        lastMessage: `${username} has left the group.`,
        lastMessageTimestamp: serverTimestamp(),
    });
    
    await batch.commit();
}


export async function createHighlight(params: { userId: string; title: string; coverImageFile: File; postIds: string[]; }) {
    const { userId, title, coverImageFile, postIds } = params;
    // 1. Upload cover image
    const coverImagePath = `highlights/${userId}/covers/${Date.now()}_${coverImageFile.name}`;
    const coverImageUrl = await uploadFile(coverImageFile, coverImagePath);

    // 2. Create highlight document
    const highlightRef = doc(collection(db, 'users', userId, 'highlights'));
    const highlightData: Omit<Highlight, 'id'> = {
        userId,
        title,
        coverImageUrl,
        postIds,
        createdAt: serverTimestamp() as Timestamp,
    };

    await setDoc(highlightRef, highlightData);
}

export async function createPost(postData: any, userId: string): Promise<string> {
    const batch = writeBatch(db);
    const postRef = doc(collection(db, 'posts'));
    const userRef = doc(db, 'users', userId);
  
    batch.set(postRef, { ...postData, id: postRef.id });
    batch.update(userRef, { postsCount: increment(1) });
    
    await batch.commit();
    return postRef.id;
}


interface CreateSeriesParams {
    title: string;
    description: string;
    coverImageFile: File;
    seriesType: 'long-video' | 'reel';
    creatorId: string;
    creatorUsername: string;
    creatorPhotoURL: string;
}

export async function createSeries(params: CreateSeriesParams): Promise<string> {
    const { title, description, coverImageFile, seriesType, creatorId, creatorUsername, creatorPhotoURL } = params;

    const coverImagePath = `series/${creatorId}/covers/${Date.now()}_${coverImageFile.name}`;
    const coverImageUrl = await uploadFile(coverImageFile, coverImagePath);

    const newSeriesRef = doc(collection(db, 'series'));
    
    const seriesData: Omit<Series, 'id'> = {
        title,
        description,
        coverImageUrl,
        seriesType,
        creatorId,
        creatorUsername,
        creatorPhotoURL,
        episodesCount: 0,
        tags: [],
        createdAt: serverTimestamp() as Timestamp,
        updatedAt: serverTimestamp() as Timestamp,
    };

    await setDoc(newSeriesRef, seriesData);

    return newSeriesRef.id;
}


interface AddEpisodeParams {
    seriesId: string;
    title: string;
    description?: string;
    videoFile: File;
    thumbnailFile: File | null;
    postType: 'long-video' | 'reel';
    authorId: string;
    authorUsername: string;
    authorAvatarUrl: string;
}

export async function addEpisodeToSeries(params: AddEpisodeParams): Promise<void> {
    const { seriesId, title, description, videoFile, thumbnailFile, postType, authorId, authorUsername, authorAvatarUrl } = params;

    const seriesRef = doc(db, 'series', seriesId);
    
    await runTransaction(db, async (transaction) => {
        const seriesDoc = await transaction.get(seriesRef);
        if (!seriesDoc.exists()) {
            throw new Error("Series not found.");
        }
        
        const seriesData = seriesDoc.data();
        if ((seriesData.episodesCount || 0) >= 5) {
            // This logic is for the README rule, but not enforced by code.
            // If we wanted to enforce it, we could throw an error here.
        }
        const newEpisodeNumber = (seriesData.episodesCount || 0) + 1;

        // 1. Create a Post document first
        const postRef = doc(collection(db, 'posts'));
        
        const videoPath = `posts/${authorId}/${postType}s/${Date.now()}_${videoFile.name}`;
        const videoUrl = await uploadFile(videoFile, videoPath);
        
        let thumbnailUrl = null;
        if (postType === 'long-video' && thumbnailFile) {
            const thumbnailPath = `posts/${authorId}/thumbnails/${Date.now()}_${thumbnailFile.name}`;
            thumbnailUrl = await uploadFile(thumbnailFile, thumbnailPath);
        }
        
        const postData = {
            id: postRef.id,
            authorId,
            authorUsername,
            authorAvatarUrl,
            type: postType,
            title,
            textContent: description,
            videoUrl,
            imageUrl: thumbnailUrl,
            tags: seriesData.tags || [],
            likes: {},
            likesCount: 0,
            commentsCount: 0,
            viewsCount: 0,
            createdAt: serverTimestamp(),
            seriesId: seriesId,
            episodeNumber: newEpisodeNumber,
        };
        transaction.set(postRef, postData);
        
        // 2. Create the Episode document
        const newEpisodeRef = doc(collection(db, 'series', seriesId, 'episodes'));
        
        const episodeData: Omit<Episode, 'id'|'post'> = {
            seriesId,
            postId: postRef.id,
            episodeNumber: newEpisodeNumber,
            title,
            description,
            unlockedBy: [authorId], // Creator has it unlocked by default
            createdAt: serverTimestamp() as Timestamp,
        };
        
        transaction.set(newEpisodeRef, episodeData);

        // 3. Update the series metadata
        transaction.update(seriesRef, {
            episodesCount: increment(1),
            updatedAt: serverTimestamp(),
        });

        // 4. Update the user's post count
        const userRef = doc(db, 'users', authorId);
        transaction.update(userRef, { postsCount: increment(1) });
    });
}

// COIN AND MONETIZATION ACTIONS

export async function unlockEpisode(userId: string, seriesId: string, episodeId: string): Promise<void> {
    const userRef = doc(db, 'users', userId);
    const episodeRef = doc(db, 'series', seriesId, 'episodes', episodeId);
    const EPISODE_COST = 2;

    await runTransaction(db, async (transaction) => {
        const userDoc = await transaction.get(userRef);
        const episodeDoc = await transaction.get(episodeRef);

        if (!userDoc.exists() || !episodeDoc.exists()) {
            throw new Error("User or episode not found.");
        }

        const userData = userDoc.data();
        const episodeData = episodeDoc.data();

        if ((userData.coinsBalance || 0) < EPISODE_COST) {
            throw new Error("Not enough coins.");
        }
        
        if (episodeData.unlockedBy?.includes(userId)) {
             // Already unlocked, do nothing.
            return;
        }

        // Deduct coins from user
        transaction.update(userRef, {
            coinsBalance: increment(-EPISODE_COST),
        });

        // Add user to unlocked list
        transaction.update(episodeRef, {
            unlockedBy: arrayUnion(userId),
        });
        
        // Record the transaction
        const txRef = doc(collection(db, 'transactions'));
        const txData: Omit<Transaction, 'id'> = {
            type: 'episode_unlock',
            fromUid: userId,
            seriesId,
            episodeId,
            amountCoins: -EPISODE_COST,
            status: 'success',
            createdAt: serverTimestamp() as Timestamp,
        };
        transaction.set(txRef, txData);
        
        // Give coins to creator
        const seriesData = (await getDoc(doc(db, 'series', seriesId))).data();
        if (seriesData && seriesData.creatorId) {
            const creatorRef = doc(db, 'users', seriesData.creatorId);
            transaction.update(creatorRef, {
                coinsBalance: increment(EPISODE_COST),
            });
        }
    });
}

export async function grantCoinsToUser(adminId: string, targetUserId: string, amount: number): Promise<void> {
    return runTransaction(db, async (transaction) => {
        const adminUserRef = doc(db, 'users', adminId);
        const adminUserSnap = await transaction.get(adminUserRef);

        if (!adminUserSnap.exists() || !adminUserSnap.data().isOwner) {
            throw new Error("You do not have permission to perform this action.");
        }

        const targetUserRef = doc(db, 'users', targetUserId);
        transaction.update(targetUserRef, {
            coinsBalance: increment(amount)
        });
    });
}

export async function addWatchedAd(userId: string): Promise<void> {
    // This function is currently unused as per the new requirement.
    // Keeping it here in case ads are implemented in the future.
}

export async function incrementVideoView(postId: string, userId: string, postType: PostType, seriesId?: string) {
    await runTransaction(db, async (transaction) => {
        const postRef = doc(db, 'posts', postId);
        const postSnap = await transaction.get(postRef);
        if (!postSnap.exists()) return;

        const creatorRef = doc(db, 'users', postSnap.data().authorId);
        const creatorSnap = await transaction.get(creatorRef);
        if (!creatorSnap.exists()) return;
        
        const isCreator = creatorSnap.data().isCreator === true;

        const viewershipRef = doc(db, `posts/${postId}/viewers`, userId);
        const viewershipSnap = await transaction.get(viewershipRef);

        if (viewershipSnap.exists()) {
            return; // Already viewed
        }

        // Mark as viewed for this specific post
        transaction.set(viewershipRef, { viewedAt: serverTimestamp() });
        transaction.update(postRef, { adsViewCount: increment(1) });

        // Handle monetization and aggregated view counts
        if (seriesId) {
            const seriesRef = doc(db, 'series', seriesId);
            transaction.update(seriesRef, { totalViews: increment(1) });
            transaction.update(creatorRef, {
                totalSeriesViews: increment(1),
                seriesEarnings: increment(0.5) // ₹0.5 per view for series
            });
        } else if (postType === 'long-video' && isCreator) {
            transaction.update(creatorRef, {
                totalLongVideoViews: increment(1),
                longVideoEarnings: increment(0.005) // 0.5 paise per view for standalone long videos
            });
        }
    });
}


export async function requestPayout(userId: string, amount: number) {
    const userRef = doc(db, 'users', userId);

    return runTransaction(db, async (transaction) => {
        const userDoc = await transaction.get(userRef);
        if (!userDoc.exists()) {
            throw new Error("User not found.");
        }

        const userData = userDoc.data();
        const currentSeriesEarnings = userData.seriesEarnings || 0;
        const currentLongVideoEarnings = userData.longVideoEarnings || 0;
        const totalEarnings = currentSeriesEarnings + currentLongVideoEarnings;

        if (totalEarnings < amount) {
            throw new Error("Insufficient earnings for this payout amount.");
        }
        
        // Create payout request
        const payoutRef = doc(collection(db, 'payouts'));
        const payoutData: Omit<Payout, 'id'> = {
            creatorUid: userId,
            amountINR: amount,
            status: 'requested',
            createdAt: serverTimestamp() as Timestamp,
        };
        transaction.set(payoutRef, payoutData);

        // Deduct from user's eligible earnings
        // This simple deduction assumes all earnings are paid out.
        // A more complex system might deduct proportionally from series/video earnings.
        transaction.update(userRef, {
            seriesEarnings: 0,
            longVideoEarnings: 0,
            lastPayoutRequestAt: serverTimestamp()
        });
    });
}


export async function toggleSellerStatus(adminUserId: string, targetUserId: string) {
    return runTransaction(db, async (transaction) => {
        const adminUserRef = doc(db, 'users', adminUserId);
        const adminUserSnap = await transaction.get(adminUserRef);

        if (!adminUserSnap.exists() || !adminUserSnap.data().isOwner) {
            throw new Error("You do not have permission to perform this action.");
        }
        
        const targetUserRef = doc(db, 'users', targetUserId);
        const targetUserSnap = await transaction.get(targetUserRef);

        if (!targetUserSnap.exists()) {
            throw new Error("Target user not found.");
        }

        const isCurrentlySeller = targetUserSnap.data().isSeller === true;
        
        transaction.update(targetUserRef, {
            isSeller: !isCurrentlySeller
        });
    });
}


export async function checkCreatorStatus(userId: string): Promise<void> {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists() && userSnap.data().isCreator) {
        return; // User is a creator, resolve successfully
    }

    // User is not a creator, initiate chat with admin
    const adminUser = await getUserByUsername('ruroworld');
    if (adminUser) {
        const chatId = [userId, adminUser.uid].sort().join('_');
        
        // Check if a conversation has already been started
        const chatRef = doc(db, 'chats', chatId);
        const chatSnap = await getDoc(chatRef);

        if (!chatSnap.exists() || chatSnap.data().messagesCount < 2) {
             const messageText = `नमस्ते! RuroWorld पर एक क्रिएटर बनने के लिए, आपको ₹199 का वार्षिक क्रिएटर बैज खरीदना होगा। इससे आप लॉन्ग वीडियो और वेब सीरीज़ अपलोड कर पाएँगे। यह सदस्यता एक साल के लिए वैध होगी। अगर आप आगे बढ़ना चाहते हैं, तो कृपया 'Yes' लिखकर भेजें।`;

            await sendMessage({
                chatId,
                senderId: 'system', // Or adminUser.uid
                receiverId: userId,
                text: messageText,
                isSystemMessage: true
            });
        }
        // Throw a special error to signal a redirect
        throw new Error(`redirect_to_chat:/chat/${chatId}`);
    } else {
        throw new Error('Could not verify creator status.');
    }
}

export async function viewStory(storyId: string, viewerId: string) {
    const storyRef = doc(db, 'stories', storyId);
    return updateDoc(storyRef, {
        viewers: arrayUnion(viewerId)
    }).catch(err => {
        // Ignore errors, e.g., if the story is deleted while trying to view
        console.warn("Could not record story view:", err.message);
    });
}

export async function deleteStory(storyId: string, userId: string) {
    const storyRef = doc(db, 'stories', storyId);
    await deleteDoc(storyRef);
    
    // Check if user has any other active stories
    const userStoriesQuery = query(
        collection(db, 'stories'),
        where('authorId', '==', userId),
        where('expiresAt', '>', Timestamp.now()),
        limit(1)
    );
    const snapshot = await getDocs(userStoriesQuery);
    if (snapshot.empty) {
        // No other active stories, update user profile
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, { hasActiveStory: false });
    }
}

export async function likeStory(storyId: string, userId: string) {
    const storyRef = doc(db, 'stories', storyId);
    await updateDoc(storyRef, {
        [`likes.${userId}`]: true
    });
}

export async function unlikeStory(storyId: string, userId: string) {
    const storyRef = doc(db, 'stories', storyId);
    await updateDoc(storyRef, {
        [`likes.${userId}`]: deleteField()
    });
}

interface PostNoteParams {
    userId: string;
    text: string;
    musicFile: File | null;
    backgroundColor: string;
    textColor: string;
}

export async function postNote(params: PostNoteParams) {
    const { userId, text, musicFile, backgroundColor, textColor } = params;

    let musicUrl: string | null = null;
    if (musicFile) {
        const musicPath = `notes/${userId}/${Date.now()}_${musicFile.name}`;
        musicUrl = await uploadFile(musicFile, musicPath);
    }
    
    const userRef = doc(db, 'users', userId);

    const noteData: Note = {
        userId,
        text,
        musicUrl,
        backgroundColor,
        textColor,
        createdAt: Timestamp.now(),
        expiresAt: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000),
    };
    
    await updateDoc(userRef, {
        activeNote: noteData,
    });
}


export async function getSavedPosts(userId: string): Promise<Post[]> {
    if (!userId) return [];
    
    const savedPostsRef = collection(db, `users/${userId}/savedPosts`);
    const savedSnapshot = await getDocs(savedPostsRef);
    const postIds = savedSnapshot.docs.map(doc => doc.id);

    if (postIds.length === 0) return [];
    
    const posts: Post[] = [];
    // Firestore 'in' query is limited to 30 items. We fetch in chunks.
    for (let i = 0; i < postIds.length; i += 30) {
        const chunk = postIds.slice(i, i + 30);
        const postsQuery = query(collection(db, "posts"), where("__name__", "in", chunk));
        const postDocsSnapshot = await getDocs(postsQuery);
        postDocsSnapshot.forEach(doc => {
            if (doc.exists()) {
                posts.push({ id: doc.id, ...doc.data() } as Post);
            }
        });
    }

    return posts;
}
