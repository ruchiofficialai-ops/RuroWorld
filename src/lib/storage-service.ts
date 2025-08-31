
'use server';

import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';

/**
 * Uploads a file to the configured storage service.
 * Currently uses Firebase Storage. To switch providers, change the implementation of this function.
 * @param file The file or blob to upload.
 * @param path The desired path in the storage bucket (e.g., 'profile_pictures/user123.jpg').
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(file: File | Blob, path: string): Promise<string> {
    try {
        const storageRef = ref(storage, path);
        
        const metadata = {
            contentType: file.type,
        };

        const snapshot = await uploadBytes(storageRef, file, metadata);
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        return downloadURL;

    } catch (error) {
        console.error("Upload failed in uploadFile:", error);
        
        // Throw a more specific error to help debugging
        if (error instanceof Error && 'code' in error) {
            const firebaseError = error as { code: string; message: string; name: string };
            console.error('Firebase Storage Error Code:', firebaseError.code);
            console.error('Firebase Storage Error Message:', firebaseError.message);
        }

        throw new Error(`Failed to upload file to ${path}. Reason: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}
