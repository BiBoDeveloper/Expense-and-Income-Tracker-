import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAAl5hAs65aIscPNtqO3EoW8QV1wM1XwZM",
  authDomain: "jittery-ace-vdpgw.firebaseapp.com",
  projectId: "jittery-ace-vdpgw",
  storageBucket: "jittery-ace-vdpgw.firebasestorage.app",
  messagingSenderId: "264289930966",
  appId: "1:264289930966:web:4e5f5a3cbed4fc22f94377"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Initialize Cloud Firestore using the databaseId provided by the platform
export const db = getFirestore(app, "ai-studio-b407270f-966a-42e6-8217-2b7e1932252d");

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
