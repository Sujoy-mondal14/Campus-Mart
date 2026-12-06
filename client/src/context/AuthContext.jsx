import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { account } from '../lib/appwrite';
import { db, firebaseAuth, signInFirebaseWithToken, signOutFirebase } from '../lib/firebase';
import api, { clearJwtCache } from '../api/axios';

const AuthContext = createContext(null);
let inflightRefresh = null;

export function AuthProvider({ children }) {
  const [appwriteUser, setAppwriteUser] = useState(null);
  const [dbUser, setDbUser] = useState(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [unreadChats, setUnreadChats] = useState(0);
  const [loading, setLoading] = useState(true);

  const ensureFirebaseAuth = useCallback(async (uid) => {
    if (firebaseAuth.currentUser?.uid === uid) {
      setFirebaseReady(true);
      return;
    }
    const { data } = await api.post('/auth/firebase-token');
    await signInFirebaseWithToken(data.firebaseToken);
    setFirebaseReady(true);
  }, []);

  const refreshAuth = useCallback(async () => {
    if (inflightRefresh) return inflightRefresh;
    inflightRefresh = (async () => {
      try {
        const awUser = await account.get();
        setAppwriteUser(awUser);
        try {
          const { data } = await api.get('/auth/me');
          setDbUser(data.user);
          if (data.user?.isPhoneVerified) {
            await ensureFirebaseAuth(awUser.$id);
          }
        } catch {
          setDbUser(null);
          setFirebaseReady(false);
        }
      } catch {
        setAppwriteUser(null);
        setDbUser(null);
        setFirebaseReady(false);
      } finally {
        setLoading(false);
        inflightRefresh = null;
      }
    })();
    return inflightRefresh;
  }, [ensureFirebaseAuth]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    if (!firebaseReady || !appwriteUser?.$id) {
      setUnreadChats(0);
      return undefined;
    }
    const q = query(
      collection(db, 'rooms'),
      where('participants', 'array-contains', appwriteUser.$id)
    );
    const unsub = onSnapshot(q, (snap) => {
      const openRooms = snap.docs.filter((d) => !d.data().orderId).length;
      setUnreadChats(openRooms);
    });
    return () => unsub();
  }, [firebaseReady, appwriteUser?.$id]);

  const logout = useCallback(async () => {
    try {
      await account.deleteSession('current');
    } catch {
      // Ignore if session already expired
    }
    await signOutFirebase();
    clearJwtCache();
    setAppwriteUser(null);
    setDbUser(null);
    setFirebaseReady(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        appwriteUser,
        dbUser,
        firebaseReady,
        unreadChats,
        loading,
        refreshAuth,
        ensureFirebaseAuth,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
