import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDwr8oVUFefircqKZJxqCYyMnV926TCcJM",
    authDomain: "caro-react-tp.firebaseapp.com",
    projectId: "caro-react-tp",
    storageBucket: "caro-react-tp.firebasestorage.app",
    messagingSenderId: "508854954642",
    appId: "1:508854954642:web:4be8570fbbd84fd8d5d44b"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);