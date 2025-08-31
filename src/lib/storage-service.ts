
'use server';

import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';

/**
 * Uploads a file received from a FormData object to Firebase Storage.
 * This function is designed to run on the server to bypass client-side CORS issues.
 * @param formData The FormData object containing the file to upload.
 * @param path The desired path in the storage bucket (e.g., 'profile_pictures/user123.jpg').
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(formData: FormData, path: string): Promise<string> {
    try {
        const file = formData.get('file') as File | null;
        if (!file) {
            throw new Error("No file found in FormData.");
        }

        const storageRef = ref(storage, path);
        
        // Correctly convert the file to a Buffer for server-side upload.
        // This is the key fix.
        const fileBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(fileBuffer);

        const metadata = {
            contentType: file.type,
        };

        // uploadBytes is reliable for server-side Buffer uploads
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
