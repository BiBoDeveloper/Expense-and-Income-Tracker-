import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC4z2mpvnJpfEy2VsbKt-h9aUg9lFh5GGo",
  authDomain: "chatapp-fdd48.firebaseapp.com",
  projectId: "chatapp-fdd48",
  storageBucket: "chatapp-fdd48.firebasestorage.app",
  messagingSenderId: "625919637034",
  appId: "1:625919637034:web:b83e3be9da06c94270f553",
  measurementId: "G-G70S9T65S4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Initialize Cloud Firestore using the databaseId provided by the platform
export const db = getFirestore(app, "(default)");

// Validate Connection to Firestore as required by the Firebase Integration Skill guidelines
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

testConnection();
