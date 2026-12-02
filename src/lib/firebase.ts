// Firebase web config for the ekiddy.com project (vitalize-storynest).
// This is the public web API key: Firebase web keys are public by design
// (they are restricted by authorized domain + API restrictions in Google
// Cloud). It must NEVER be confused with a server key, and no other
// provider key belongs in client code.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBsjgGNMjSpuwfd8FUt2gHSs8IdKs8N4ho",
  authDomain: "vitalize-storynest.firebaseapp.com",
  projectId: "vitalize-storynest",
  storageBucket: "vitalize-storynest.firebasestorage.app",
  messagingSenderId: "728498471886",
  appId: "1:728498471886:web:d961caae3b7b97b940a19f",
};

export const firebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
