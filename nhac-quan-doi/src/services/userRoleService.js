import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';

const USERS_COLLECTION = 'users';

export async function ensureUserProfile(firebaseUser, extra = {}) {
  if (!isFirebaseConfigured || !db || !firebaseUser?.uid) {
    return {
      uid: firebaseUser?.uid || '',
      email: firebaseUser?.email || '',
      displayName: firebaseUser?.displayName || '',
      role: 'user',
    };
  }

  const userRef = doc(db, USERS_COLLECTION, firebaseUser.uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    const newProfile = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName:
        extra.displayName ||
        firebaseUser.displayName ||
        (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Chiến sĩ'),
      role: 'user',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(userRef, newProfile);
    return newProfile;
  }

  return {
    uid: firebaseUser.uid,
    ...snap.data(),
  };
}

export async function fetchUserRole(uid) {
  if (!isFirebaseConfigured || !db || !uid) return 'user';
  const snap = await getDoc(doc(db, USERS_COLLECTION, uid));
  if (!snap.exists()) return 'user';
  return snap.data()?.role === 'admin' ? 'admin' : 'user';
}

export async function updateUserDisplayName(uid, displayName) {
  if (!isFirebaseConfigured || !db || !uid) return;
  const userRef = doc(db, USERS_COLLECTION, uid);
  await updateDoc(userRef, {
    displayName: displayName.trim(),
    updatedAt: new Date().toISOString(),
  });
}