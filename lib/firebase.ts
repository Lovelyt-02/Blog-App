import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// @ts-ignore
import { initializeAuth, getReactNativePersistence, getAuth } from "firebase/auth";
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCoDNneA0Ya3veeMK0IE2iCFVPSB6aJpMw",
  authDomain: "myapp-10f67.firebaseapp.com",
  projectId: "myapp-10f67",
  storageBucket: "myapp-10f67.firebasestorage.app",
  messagingSenderId: "716920782113",
  appId: "1:716920782113:web:eaba0a562a973378f49260",
  measurementId: "G-7JCKBHQJ1F"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

const initializeFirebaseAuth = () => {
  if (Platform.OS === 'web') {
    return getAuth(app);
  }

  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage),
    });
  } catch (error) {
    return getAuth(app);
  }
};

export const auth = initializeFirebaseAuth();

export const db = getFirestore(app);
