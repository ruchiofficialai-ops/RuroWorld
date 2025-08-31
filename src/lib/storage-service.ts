
'use server';

import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';

/**
 * Uploads a file received via FormData to Firebase Storage.
 * This is the most robust way to handle uploads via server actions.
 * @param formData The FormData object containing the file.
 * @param path The desired path in the storage bucket.
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(formData: FormData, path: string): Promise<string> {
    try {
        const file = formData.get('file') as File | null;
        if (!file) {
            throw new Error('No file found in form data.');
        }

        const storageRef = ref(storage, path);
        
        // Convert the file to an ArrayBuffer, then to a Buffer for server-side upload
        const fileBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(fileBuffer);

        const metadata = {
            contentType: file.type,
        };
        
        // Use uploadBytes for a direct server-to-server upload
        const snapshot = await uploadBytes(storageRef, buffer, metadata);
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        return downloadURL;

    } catch (error) {
        console.error("Upload failed in uploadFile:", error);
        
        if (error instanceof Error && 'code' in error) {
            const firebaseError = error as { code: string; message: string; name: string };
            console.error('Firebase Storage Error Code:', firebaseError.code);
            console.error('Firebase Storage Error Message:', firebaseError.message);
        }

        throw new Error(`Failed to upload file to ${path}. Reason: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}
