
'use client'; 

import { storage } from './firebase';
import { ref, getDownloadURL, uploadBytesResumable, UploadTaskSnapshot } from 'firebase/storage';

const useCustomServer = false; // <<<--- SET THIS TO true TO USE YOUR OWN SERVER

/**
 * Uploads a file.
 * This function is designed to be switched between Firebase Storage and your custom server.
 * @param file The file object to upload.
 * @param path The desired path for the file.
 * @param maxSize The maximum size of the file in bytes.
 * @returns The public download URL of the uploaded file.
 */
export async function uploadFile(file: File, path: string, maxSize?: number): Promise<string> {
    if (!file) {
        throw new Error('No file provided for upload.');
    }
    if (!path) {
         throw new Error('No storage path specified.');
    }
    if (maxSize && file.size > maxSize) {
        throw new Error(`File is too large. Max size is ${Math.round(maxSize / 1024 / 1024)}MB.`);
    }


    if (useCustomServer) {
        // --- YOUR CUSTOM SERVER LOGIC GOES HERE ---
        // 1. Create a FormData object to send the file
        const formData = new FormData();
        formData.append('file', file);
        formData.append('path', path); // You can send the path or other data

        // 2. Send the file to your server's upload endpoint
        const response = await fetch('https://your-server-url.com/upload', {
            method: 'POST',
            body: formData,
            // Add any necessary headers, like authorization tokens
            // headers: { 'Authorization': 'Bearer YOUR_TOKEN' }
        });

        if (!response.ok) {
            throw new Error('Custom server upload failed.');
        }

        // 3. Get the public URL from your server's response
        const result = await response.json();
        if (!result.url) {
            throw new Error('Custom server did not return a file URL.');
        }
        
        return result.url;
        // --- END OF CUSTOM SERVER LOGIC ---
        
    } else {
        // --- PRODUCTION FIREBASE UPLOAD LOGIC ---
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
    }
}
