// src/contexts/AuthContext.tsx
import React, { createContext, useState, useEffect, useContext } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore'; // ← updateDoc adicionado
import { auth, db } from '../services/firebaseConfig';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'child' | null;
  familyId: string | null;
}

type AuthContextType = {
  user: UserProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // ✅ CORREÇÃO: Limpar familyId e role no Firestore antes de deslogar
  async function signOut() {
    try {
      if (user?.uid) {
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, {
          familyId: null,
          role: 'admin', // Resetar para admin
        });
      }
      
      setUser(null);
      await firebaseSignOut(auth);
    } catch (error) {
      console.error("Erro ao deslogar:", error);
    }
  }

  useEffect(() => {
    let unsubscribeDoc: (() => void) | null = null;
    
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        if (unsubscribeDoc) {
          unsubscribeDoc();
          unsubscribeDoc = null;
        }
        setUser(null);
        setLoading(false);
        return;
      }

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      
      unsubscribeDoc = onSnapshot(userDocRef, (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setUser({
            uid:      firebaseUser.uid,
            email:    firebaseUser.email || '',
            name:     d.name || firebaseUser.displayName || 'Usuário',
            role:     d.role || 'admin',
            familyId: d.familyId || null,
          });
        } else {
          setUser({
            uid:      firebaseUser.uid,
            email:    firebaseUser.email || '',
            name:     firebaseUser.displayName || 'Novo Integrante',
            role:     'admin',
            familyId: null,
          });
        }
        setLoading(false);
      }, (error) => {
        console.log("Aguardando sincronização do Firestore...");
        
        if (!user) {
          setUser({
            uid:      firebaseUser.uid,
            email:    firebaseUser.email || '',
            name:     firebaseUser.displayName || 'Usuário',
            role:     'admin',
            familyId: null,
          });
        }
        setLoading(false);
      });
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);