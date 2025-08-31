
'use server';

import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';

/**
 * Uploads a file to Firebase Storage from a Server Action.
 * @param formData The FormData object containing the file and path.
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(formData: FormData): Promise<string> {
    try {
        const file = formData.get('file') as File | null;
        const path = formData.get('path') as string | null;

        if (!file) {
            throw new Error('No file provided for upload.');
        }
        if (!path) {
             throw new Error('No storage path specified.');
        }

        const storageRef = ref(storage, path);
        
        // Convert the file to an ArrayBuffer, then to a Buffer for server-side upload
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        
        const metadata = {
            contentType: file.type,
        };
        
        const snapshot = await uploadBytes(storageRef, buffer, metadata);
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        return downloadURL;

    } catch (error) {
        console.error("Upload failed in uploadFile server action:", error);
        
        if (error instanceof Error && 'code' in error) {
            const firebaseError = error as { code: string; message: string; name: string };
            console.error('Firebase Storage Error Code:', firebaseError.code);
            console.error('Firebase Storage Error Message:', firebaseError.message);
        }

        throw new Error(`Failed to upload file. Reason: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}
