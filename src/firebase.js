// Couche de données en ligne : Firebase Auth (Google) + Firestore.
// Elle expose la même petite API que le mode local (doc().set/delete, collection().onSnapshot)
// pour que le jeu ne dépende pas du fournisseur.
import { firebaseConfig } from './firebase-config.js';

export const hasCloud = Boolean(firebaseConfig && firebaseConfig.apiKey);

let app, auth, fs, A, F;

async function boot() {
  if (app) return;
  const [{ initializeApp }, authMod, fsMod] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  A = authMod;
  F = fsMod;
  app = initializeApp(firebaseConfig);
  auth = A.getAuth(app);
  auth.languageCode = 'fr';
  fs = F.initializeFirestore(app, {
    localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
  });
}

/** Appelle cb(user | null) à chaque changement de session. */
export async function watchUser(cb) {
  await boot();
  return A.onAuthStateChanged(auth, cb);
}

export async function signIn() {
  await boot();
  const provider = new A.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return A.signInWithPopup(auth, provider);
}

export async function signOutUser() {
  await boot();
  return A.signOut(auth);
}

const wrap = (s) => ({
  docs: s.docs.map((d) => ({ id: d.id, data: () => d.data() })),
  metadata: s.metadata,
});

/** Base de données au format attendu par le jeu. */
export function cloudDb() {
  const query = (q) => ({
    where: (f, op, v) => query(F.query(q, F.where(f, op, v))),
    onSnapshot: (next, err) => F.onSnapshot(q, { includeMetadataChanges: true }, (s) => next(wrap(s)), err),
  });
  return {
    doc: (path) => {
      const ref = F.doc(fs, path);
      return {
        set: (data) => F.setDoc(ref, data),
        delete: () => F.deleteDoc(ref),
        get: async () => {
          const s = await F.getDoc(ref);
          return { exists: s.exists(), data: () => s.data() };
        },
      };
    },
    collection: (path) => query(F.collection(fs, path)),
    /** Écrit plusieurs documents d'un coup (pour les quêtes de départ). */
    batchSet: async (entries) => {
      const b = F.writeBatch(fs);
      for (const [path, data] of entries) b.set(F.doc(fs, path), data);
      await b.commit();
    },
  };
}
