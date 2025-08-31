
'use client'; // This is now a client-side utility

import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytesResumable, UploadTaskSnapshot } from 'firebase/storage';

/**
 * Uploads a file to Firebase Storage from the client using a more robust method.
 * @param file The file object to upload.
 * @param path The desired path in Firebase Storage.
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(file: File, path: string): Promise<string> {
    if (!file) {
        throw new Error('No file provided for upload.');
    }
    if (!path) {
         throw new Error('No storage path specified.');
    }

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
                        reject(new Error("Permission denied. Please check your storage security rules."));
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
}
