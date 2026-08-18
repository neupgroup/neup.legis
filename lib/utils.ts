import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';


export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export async function fileToDataUrl(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base64 = buffer.toString('base64');
  return `data:${file.type};base64,${base64}`;
}


export async function logError(error: any, context: Record<string, any> = {}) {
    try {
        await addDoc(collection(db, "error_logs"), {
            message: error.message || "An unknown error occurred",
            stack: error.stack || null,
            context: context,
            createdAt: serverTimestamp(),
        });
    } catch (loggingError) {
        console.error("Failed to log error to Firestore:", loggingError);
    }
}
