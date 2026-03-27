import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// DÁN ĐOẠN CODE CỦA BẠN ĐÈ LÊN ĐÂY NHÉ
const firebaseConfig = {
  apiKey: "AIzaSyDJj8uky9bybfXCiJfpUye6zgK5o8bSFxg",
  authDomain: "quan-ly-chi-tieu-92c61.firebaseapp.com",
  projectId: "quan-ly-chi-tieu-92c61",
  storageBucket: "quan-ly-chi-tieu-92c61.firebasestorage.app",
  messagingSenderId: "930702062284",
  appId: "1:930702062284:web:3b5dc6fb91fb43cb508869"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);