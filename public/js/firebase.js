import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  initializeAuth, inMemoryPersistence, createUserWithEmailAndPassword,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, limit, serverTimestamp, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

export const configured = !String(firebaseConfig.apiKey).startsWith("YOUR_");

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export {
  onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, limit, serverTimestamp, writeBatch,
};

// Creating a user with the normal auth instance would sign the admin out and
// sign in as the new user, so new accounts are created on a second, in-memory
// Firebase app and signed out straight away.
let userAdminAuth = null;
export async function createAccount(email, password) {
  userAdminAuth ||= initializeAuth(initializeApp(firebaseConfig, "user-admin"), { persistence: inMemoryPersistence });
  const cred = await createUserWithEmailAndPassword(userAdminAuth, email, password);
  const uid = cred.user.uid;
  await signOut(userAdminAuth);
  return uid;
}
