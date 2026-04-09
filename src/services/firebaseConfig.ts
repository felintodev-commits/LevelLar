import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
    // @ts-ignore
  getReactNativePersistence
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage'; // 👈 1. Importar o Storage
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyCvtryUGgBZryPacu-EHexpaGDJrzeutqg",
  authDomain: "levellar-aca36.firebaseapp.com",
  projectId: "levellar-aca36",
  storageBucket: "levellar-aca36.firebasestorage.app",
  messagingSenderId: "183168831816",
  appId: "1:183168831816:web:3f78621fd7c926fa0aa37d",
  measurementId: "G-6BSCFWDQXP"
};

const app = initializeApp(firebaseConfig);

// Inicializamos o Auth garantindo a persistência para o ambiente Mobile
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

// Inicializamos o Firestore
const db = getFirestore(app);

// 👈 2. Inicializamos o Storage explicitamente
const storage = getStorage(app);

// 👈 3. Exportamos tudo
export { auth, db, storage };