// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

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
let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
