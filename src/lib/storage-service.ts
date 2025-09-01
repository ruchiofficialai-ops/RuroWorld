
'use client'; // This is now a client-side utility

import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytesResumable, UploadTaskSnapshot } from 'firebase/storage';

/**
 * Uploads a file to Firebase Storage from the client using a more robust method.
 * FOR TESTING: This function is currently modified to return a local blob URL
 * to allow testing without a configured Firebase Blaze plan.
 * @param file The file object to upload.
 * @param path The desired path in Firebase Storage.
 * @returns The public download URL of the uploaded file, or a local blob URL for testing.
 */
export async function uploadFile(file: File, path: string): Promise<string> {
    if (!file) {
        throw new Error('No file provided for upload.');
    }
    if (!path) {
         throw new Error('No storage path specified.');
    }
    
    // --- TEMPORARY TESTING LOGIC ---
    // This creates a temporary URL from the file in the browser's memory.
    // It allows the UI to be tested without actual Firebase uploads.
    // WARNING: This URL is temporary and will not work across sessions or for other users.
    // To enable real uploads, remove this block and re-enable the Firebase logic below.
    console.warn("DEVELOPMENT MODE: File upload is using a temporary local blob URL. Files are not being saved to Firebase Storage.");
    return Promise.resolve(URL.createObjectURL(file));
    // --- END OF TEMPORARY LOGIC ---


    /*
    // --- PRODUCTION FIREBASE UPLOAD LOGIC ---
    // To enable real uploads, uncomment this section and remove the temporary block above.
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file, { contentType: file.type });

    return new Promise((resolve, reject) => {
        uploadTask.on(
            'state_changed',
            (snapshot: UploadTaskSnapshot) => {
                // Optional: handle progress updates here
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Upload is ' + progress + '% done');
            },
            (error) => {
                // Handle unsuccessful uploads
                console.error("Upload failed in storage service:", error);
                 switch (error.code) {
                    case 'storage/unauthorized':
                        reject(new Error("Permission denied. Please check your storage security rules and ensure your project is on the Blaze plan."));
                        break;
                    case 'storage/canceled':
                         reject(new Error("Upload was canceled."));
                        break;
                    case 'storage/unknown':
                    default:
                        reject(new Error("An unknown error occurred during upload. Please try again."));
                        break;
                }
            },
            async () => {
                // Handle successful uploads on complete
                try {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    resolve(downloadURL);
                } catch (getUrlError) {
                    console.error("Failed to get download URL:", getUrlError);
                    reject(new Error("File uploaded, but failed to get the download URL."));
                }
            }
        );
    });
    */
}
