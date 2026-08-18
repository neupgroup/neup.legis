// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "neuplegis",
  "appId": "1:40721040021:web:4fbde6c9653f377786119c",
  "storageBucket": "neuplegis.firebasestorage.app",
  "apiKey": "AIzaSyBTfF9pvSZmlEd-B5HiDGugOehxgnVwXFQ",
  "authDomain": "neuplegis.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "40721040021"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
