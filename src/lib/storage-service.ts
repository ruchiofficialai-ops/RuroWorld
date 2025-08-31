
'use server';

import { storage } from './firebase';
import { ref, uploadBytesResumable, getDownloadURL, type UploadMetadata } from 'firebase/storage';

/**
 * Uploads a file to the configured storage service.
 * Currently uses Firebase Storage. To switch providers, change the implementation of this function.
 * @param file The file or blob to upload.
 * @param path The desired path in the storage bucket (e.g., 'profile_pictures/user123.jpg').
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(file: File | Blob, path: string): Promise<string> {
    return new Promise((resolve, reject) => {
        // 1. Get a reference to the storage location
        const storageRef = ref(storage, path);

        // 2. Create metadata object, crucial for blobs
        const metadata: UploadMetadata = {
            contentType: file.type,
        };

        // 3. Start the resumable upload
        const uploadTask = uploadBytesResumable(storageRef, file, metadata);

        // 4. Monitor the upload state
        uploadTask.on('state_changed',
            (snapshot) => {
                // You can observe progress here if needed
                // const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                // console.log('Upload is ' + progress + '% done');
            },
            (error) => {
                // Handle unsuccessful uploads
                console.error("Upload failed:", error);
                reject(error);
            },
            () => {
                // Handle successful uploads on complete
                getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                    resolve(downloadURL);
                }).catch(reject);
            }
        );
    });
}
