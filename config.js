// =========================================================
// config.js — الملف الوحيد الذي تحتاجه لتعديله
// =========================================================

// إعدادات Firebase (من Project settings ← Your apps ← Web)
export const firebaseConfig = {
  apiKey: "AIzaSyABcSdAHBzgGt1EtRVCwBK0kYKKNdw6ZVM",
  authDomain: "algharabi-1f0d4.firebaseapp.com",
  projectId: "algharabi-1f0d4",
  storageBucket: "algharabi-1f0d4.firebasestorage.app",
  messagingSenderId: "836522887513",
  appId: "1:836522887513:web:b1036d4a73817022822448",
  measurementId: "G-0VS9GR6LHX"
};

// الإيميل الوحيد المسموح له بالتعديل. إذا غيّرته لازم تغيّره داخل firestore.rules أيضاً ثم Publish.
export const OWNER_EMAIL = "07818558986aliali@gmail.com";

// القيم الافتراضية للمتجر (تتغير بعدها من لوحة التحكم ← الإعدادات)
export const DEFAULT_STORE = {
  name_ar: "مكتب الغرابي",
  name_en: "Al-Gharabi Office",
  phone: "+964 781 653 6913",
  whatsapp: "9647816536913",
  address_ar: "الكوفة - النجف",
  address_en: "Najaf - Kufa",
  banner_ar: "",
  banner_en: ""
};

// غيّرها عند كل تحديث كبير حتى يتحدث الكاش عند الزبائن
export const APP_VERSION = "1.0.0";
