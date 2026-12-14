import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { songsData as defaultSongsData } from '../data/songs';

const SONGS_COLLECTION = 'songs';

function sortSongsById(list) {
  return [...list].sort((a, b) => {
    const numA = Number(a.id);
    const numB = Number(b.id);
    if (!Number.isNaN(numA) && !Number.isNaN(numB)) return numA - numB;
    return String(a.id).localeCompare(String(b.id));
  });
}

export async function seedDefaultSongsToFirestore() {
  if (!isFirebaseConfigured || !db) return defaultSongsData;

  const batch = writeBatch(db);
  defaultSongsData.forEach((song) => {
    const ref = doc(db, SONGS_COLLECTION, String(song.id));
    batch.set(ref, {
      ...song,
      id: String(song.id),
      updatedAt: new Date().toISOString(),
    });
  });
  await batch.commit();
  return sortSongsById(defaultSongsData);
}

export async function fetchSongsFromFirebase({ autoSeedIfEmpty = true } = {}) {
  if (!isFirebaseConfigured || !db) {
    return {
      songs: sortSongsById(defaultSongsData),
      source: 'local',
    };
  }

  const snapshot = await getDocs(collection(db, SONGS_COLLECTION));
  if (snapshot.empty && autoSeedIfEmpty) {
    const seeded = await seedDefaultSongsToFirestore();
    return {
      songs: seeded,
      source: 'firestore-seeded',
    };
  }

  const items = snapshot.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  }));

  return {
    songs: sortSongsById(items),
    source: 'firestore',
  };
}

export async function saveSongToFirebase(songPayload) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase chưa được cấu hình đầy đủ trong file .env');
  }
  const songId = String(songPayload.id);
  const ref = doc(db, SONGS_COLLECTION, songId);
  await setDoc(
    ref,
    {
      ...songPayload,
      id: songId,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function updateSongFieldsInFirebase(songId, partialFields) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase chưa được cấu hình đầy đủ trong file .env');
  }
  const ref = doc(db, SONGS_COLLECTION, String(songId));
  await updateDoc(ref, {
    ...partialFields,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteSongFromFirebase(songId) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase chưa được cấu hình đầy đủ trong file .env');
  }
  await deleteDoc(doc(db, SONGS_COLLECTION, String(songId)));
}