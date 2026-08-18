import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  GoogleAuthProvider,
  signInWithPopup,
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { auth } from '../firebase';
import { fetchWithAuth } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [appUser, setAppUser] = useState(null);
  const [devToken, setDevToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch PostgreSQL user profile from Spring Boot backend (/api/me)
  const fetchAppUser = async (token) => {
    try {
      const res = await fetchWithAuth('/me', { method: 'GET' }, token);
      if (res.ok) {
        const data = await res.json();
        setAppUser(data);
        return data;
      } else {
        setAppUser(null);
      }
    } catch (err) {
      console.error('Failed to fetch CareBridge application user profile:', err);
      setAppUser(null);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const token = await user.getIdToken();
          await fetchAppUser(token);
        } catch (e) {
          console.error('Error getting Firebase ID token:', e);
        }
      } else if (!devToken) {
        setAppUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [devToken]);

  const login = async (email, password) => {
    setDevToken(null);
    const result = await signInWithEmailAndPassword(auth, email, password);
    const token = await result.user.getIdToken();
    await fetchAppUser(token);
    return result;
  };

  const loginWithGoogle = async () => {
    setDevToken(null);
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const token = await result.user.getIdToken();
    const userProfile = await fetchAppUser(token); // Auto-provisions user as PATIENT in PostgreSQL
    return { result, userProfile };
  };

  const register = async (email, password) => {
    setDevToken(null);
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const token = await result.user.getIdToken();
    await fetchAppUser(token); // Auto-provisions user as PATIENT in PostgreSQL
    return result;
  };

  const devLogin = async (email) => {
    const token = `dev-token:${email.trim().toLowerCase()}`;
    setDevToken(token);
    const userProfile = await fetchAppUser(token);
    setLoading(false);
    return userProfile;
  };

  const logout = async () => {
    setDevToken(null);
    setAppUser(null);
    if (firebaseUser) {
      await signOut(auth);
    }
  };

  const getIdToken = async () => {
    if (devToken) return devToken;
    if (firebaseUser) return await firebaseUser.getIdToken();
    return null;
  };

  return (
    <AuthContext.Provider value={{
      firebaseUser,
      appUser,
      loading,
      login,
      loginWithGoogle,
      register,
      devLogin,
      logout,
      getIdToken,
      fetchAppUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
