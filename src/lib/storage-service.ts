
'use client'; // This is now a client-side utility

import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';

/**
 * Uploads a file to Firebase Storage from the client.
 * @param file The file object to upload.
 * @param path The desired path in Firebase Storage.
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(file: File, path: string): Promise<string> {
    try {
        if (!file) {
            throw new Error('No file provided for upload.');
        }
        if (!path) {
             throw new Error('No storage path specified.');
        }

        const storageRef = ref(storage, path);
        
        const metadata = {
            contentType: file.type,
        };
        
        // uploadBytes is client-side compatible and works with File objects directly
        const snapshot = await uploadBytes(storageRef, file, metadata);
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        return downloadURL;

    } catch (error) {
        console.error("Upload failed in uploadFile utility:", error);
        
        if (error instanceof Error && 'code' in error) {
            const firebaseError = error as { code: string; message: string; name: string };
            console.error('Firebase Storage Error Code:', firebaseError.code);
            console.error('Firebase Storage Error Message:', firebaseError.message);
        }

        throw new Error(`Failed to upload file. Reason: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}
