// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "talkfast",
  "appId": "1:968488653669:web:fec98f9e1d37f31bfc478c",
  "storageBucket": "talkfast.firebasestorage.app",
  "apiKey": "AIzaSyBTcIVk3j2NVG2sDH5Abqvue7E2Hihs-f4",
  "authDomain": "talkfast.firebaseapp.com",
  "messagingSenderId": "968488653669"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
