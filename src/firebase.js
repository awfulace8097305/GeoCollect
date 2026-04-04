import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCsG3NfXPET2En5K4pwV0m-5MSt7D76x_Q",
  authDomain: "geocollect-d97b1.firebaseapp.com",
  projectId: "geocollect-d97b1",
  storageBucket: "geocollect-d97b1.firebasestorage.app",
  messagingSenderId: "978027740248",
  appId: "1:978027740248:web:38433de5848e3385455e2d",
  measurementId: "G-GPM7S0S4NK"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export default app;
