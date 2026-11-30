// ============================================================
//  متجر مكتب الغرابي — app.js
//  PWA ثنائي اللغة (عربي / English) على Firebase (Auth + Firestore)
//  التعديل مسموح فقط لحساب المالك (OWNER_EMAIL) — ويُفرض ذلك في firestore.rules
// ============================================================
import { firebaseConfig, OWNER_EMAIL, DEFAULT_STORE, APP_VERSION } from "./config.js";
import { SEED_MODELS, BRANDS } from "./seed-models.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, onSnapshot, setDoc, addDoc, deleteDoc, updateDoc, writeBatch, query, orderBy, limit, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js";

/* ------------------------------------------------------------------ */
/*  Firebase                                                            */
/* ------------------------------------------------------------------ */
const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
let db;
try {
  db = initializeFirestore(fbApp, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
} catch (e) {
  db = getFirestore(fbApp);
}
isSupported().then((ok) => ok && getAnalytics(fbApp)).catch(() => {});

const OWNER = OWNER_EMAIL.trim().toLowerCase();

/* ------------------------------------------------------------------ */
/*  Static data                                                         */
/* ------------------------------------------------------------------ */
const SECTIONS = [
  { key: "parts", ar: "قطع غيار أجهزة", en: "Phone parts", icon: "🔧" },
  { key: "lines", ar: "خطوط أثير وآسيا", en: "Athir & Asiacell lines", icon: "📶" },
  { key: "accessories", ar: "اكسسوارات", en: "Accessories", icon: "🎧" },
  { key: "devices", ar: "أجهزة جديد ومستعمل", en: "New & used phones", icon: "📱" },
];

const SUBS = {
  lines: [
    { k: "athir-normal", ar: "أثير خط عادي", en: "Athir — Regular" },
    { k: "athir-silver", ar: "أثير خط مميز", en: "Athir — Special" },
    { k: "athir-gold", ar: "أثير خط ذهبي", en: "Athir — Gold" },
    { k: "athir-vip", ar: "أثير خط VIP", en: "Athir — VIP" },
    { k: "athir-credit", ar: "أثير رصيد", en: "Athir — Credit" },
    { k: "asia-normal", ar: "آسيا خط عادي", en: "Asiacell — Regular" },
    { k: "asia-silver", ar: "آسيا خط مميز", en: "Asiacell — Special" },
    { k: "asia-gold", ar: "آسيا خط ذهبي", en: "Asiacell — Gold" },
    { k: "asia-vip", ar: "آسيا خط VIP", en: "Asiacell — VIP" },
    { k: "asia-credit", ar: "آسيا رصيد", en: "Asiacell — Credit" },
  ],
  accessories: [
    { k: "cases", ar: "كفرات", en: "Cases" },
    { k: "protectors", ar: "لاصقات وحماية", en: "Screen protectors" },
    { k: "chargers", ar: "شواحن وكابلات", en: "Chargers & cables" },
    { k: "headphones", ar: "سماعات", en: "Headphones" },
    { k: "watches", ar: "ساعات واكسسوارات", en: "Watches & more" },
  ],
  devices: [
    { k: "new", ar: "جديد", en: "New" },
    { k: "used", ar: "مستعمل", en: "Used" },
  ],
};

const PARTS = [
  { key: "screen", ar: "شاشة", en: "Screen", note_ar: "تركيب وفحص قبل التسليم", note_en: "Fitted & tested before delivery" },
  { key: "battery", ar: "بطارية", en: "Battery", note_ar: "سعة أصلية • فحص الشحن", note_en: "Original capacity • charge tested" },
  { key: "back", ar: "ظهر", en: "Back cover", note_ar: "لون مطابق للجهاز", note_en: "Colour matched to the phone" },
  { key: "speaker", ar: "سماعات", en: "Speakers", note_ar: "فحص الصوت قبل التسليم", note_en: "Sound tested before delivery" },
  { key: "charge", ar: "منفذ شحن", en: "Charging port", note_ar: "تركيب وفحص الشحن", note_en: "Fitted & charging tested" },
  { key: "unlock", ar: "فتح رمز", en: "Unlock service", note_ar: "خدمة فتح — أكّد نوع القفل قبل الطلب", note_en: "Unlock service — confirm the lock type before ordering", single: true },
];

const ORDER_STATUS = ["new", "confirmed", "delivered", "cancelled"];

const I18N = {
  ar: {
    search: "ابحث…", all: "الكل", iqd: "د.ع", callForPrice: "اتصل للسعر", from: "ابتداءً من",
    agency: "أصلي وكالة", first: "أصلي درجة أولى", service: "الخدمة", price: "السعر",
    unavailable: "غير متوفر", available: "متوفر", order: "اطلب", noResults: "لا توجد نتائج",
    loading: "جارٍ التحميل…", call: "اتصال", whatsapp: "واتساب", install: "تثبيت",
    iosInstall: "افتح قائمة المشاركة ثم «إضافة إلى الشاشة الرئيسية»",
    installed: "التطبيق مثبّت أو غير مدعوم في هذا المتصفح",
    orderTitle: "إتمام الطلب", yourName: "الاسم", yourPhone: "رقم الهاتف", notes: "ملاحظات (اختياري)",
    sendOrder: "إرسال الطلب عبر واتساب", cancel: "إلغاء", close: "إغلاق",
    orderSent: "تم تسجيل طلبك — سيتواصل معك المكتب", phoneInvalid: "اكتب رقم هاتف صحيح",
    loadError: "تعذّر تحميل البيانات. تأكد من الإنترنت ومن نشر قواعد Firestore.",
    noModels: "لم تُضف أجهزة بعد.", noItems: "لا توجد عناصر في هذا القسم بعد.",
    // admin
    adminPanel: "لوحة التحكم", back: "عودة للموقع", logout: "خروج", loginFail: "هذا الحساب غير مصرّح له بالتعديل",
    loginErr: "تعذّر تسجيل الدخول", tab_items: "الأيتمات", tab_parts: "قطع الغيار", tab_orders: "الطلبات",
    tab_settings: "الإعدادات", tab_tools: "أدوات", add: "إضافة", edit: "تعديل", del: "حذف", save: "حفظ",
    saved: "تم الحفظ", deleted: "تم الحذف", confirmDelete: "متأكد من الحذف؟", section: "القسم", category: "التصنيف",
    titleAr: "الاسم بالعربي", titleEn: "الاسم بالإنجليزي", descAr: "الوصف بالعربي", descEn: "الوصف بالإنجليزي",
    image: "صورة", pickImage: "اختيار صورة", removeImage: "حذف الصورة", isAvailable: "متوفر", newItem: "أيتم جديد", editItem: "تعديل الأيتم",
    brand: "الشركة", model: "الموديل", year: "السنة", addModel: "إضافة موديل", modelExists: "هذا الموديل موجود أصلاً",
    modelPrices: "أسعار القطع", priceHint: "اترك السعر 0 ليظهر «اتصل للسعر».", pricedParts: "أسعار",
    noOrders: "لا توجد طلبات بعد.", st_new: "جديد", st_confirmed: "مؤكد", st_delivered: "تم التسليم", st_cancelled: "ملغي",
    contactCustomer: "مراسلة الزبون", storeSettings: "إعدادات المتجر", storeNameAr: "اسم المتجر (عربي)", storeNameEn: "اسم المتجر (إنجليزي)",
    phone: "رقم الهاتف", wa: "رقم الواتساب (بصيغة دولية بدون +)", addrAr: "العنوان (عربي)", addrEn: "العنوان (إنجليزي)",
    bannerAr: "شريط الإعلان (عربي)", bannerEn: "شريط الإعلان (إنجليزي)",
    seedTitle: "استيراد قائمة الأجهزة", seedDesc: "يضيف {n} جهازاً بدون أسعار (الموجود أصلاً لا يتغير)، ثم تدخل الأسعار من تبويب قطع الغيار.",
    seedNow: "استيراد الآن", seedDone: "تمت إضافة {n} جهازاً", seedNothing: "كل الأجهزة موجودة أصلاً",
    backupTitle: "نسخة احتياطية", backupDesc: "تنزيل كل البيانات (الأجهزة والأيتمات والطلبات والإعدادات) كملف JSON.", backupNow: "تنزيل النسخة",
    items: "عنصر", noImage: "بدون صورة",
  },
  en: {
    search: "Search…", all: "All", iqd: "IQD", callForPrice: "Call for price", from: "From",
    agency: "Original (Agency)", first: "Original (Grade A)", service: "Service", price: "Price",
    unavailable: "Unavailable", available: "In stock", order: "Order", noResults: "No results",
    loading: "Loading…", call: "Call", whatsapp: "WhatsApp", install: "Install",
    iosInstall: "Tap Share, then “Add to Home Screen”",
    installed: "The app is already installed or not supported in this browser",
    orderTitle: "Complete your order", yourName: "Name", yourPhone: "Phone number", notes: "Notes (optional)",
    sendOrder: "Send order via WhatsApp", cancel: "Cancel", close: "Close",
    orderSent: "Your order was recorded — the office will contact you", phoneInvalid: "Enter a valid phone number",
    loadError: "Could not load data. Check your connection and that the Firestore rules are published.",
    noModels: "No devices added yet.", noItems: "Nothing in this section yet.",
    adminPanel: "Control panel", back: "Back to site", logout: "Sign out", loginFail: "This account is not allowed to edit",
    loginErr: "Sign-in failed", tab_items: "Items", tab_parts: "Parts", tab_orders: "Orders",
    tab_settings: "Settings", tab_tools: "Tools", add: "Add", edit: "Edit", del: "Delete", save: "Save",
    saved: "Saved", deleted: "Deleted", confirmDelete: "Delete this?", section: "Section", category: "Category",
    titleAr: "Title (Arabic)", titleEn: "Title (English)", descAr: "Description (Arabic)", descEn: "Description (English)",
    image: "Image", pickImage: "Choose image", removeImage: "Remove image", isAvailable: "In stock", newItem: "New item", editItem: "Edit item",
    brand: "Brand", model: "Model", year: "Year", addModel: "Add model", modelExists: "This model already exists",
    modelPrices: "Part prices", priceHint: "Leave the price at 0 to show “Call for price”.", pricedParts: "priced",
    noOrders: "No orders yet.", st_new: "New", st_confirmed: "Confirmed", st_delivered: "Delivered", st_cancelled: "Cancelled",
    contactCustomer: "Message customer", storeSettings: "Store settings", storeNameAr: "Store name (Arabic)", storeNameEn: "Store name (English)",
    phone: "Phone", wa: "WhatsApp number (international, no +)", addrAr: "Address (Arabic)", addrEn: "Address (English)",
    bannerAr: "Announcement bar (Arabic)", bannerEn: "Announcement bar (English)",
    seedTitle: "Import device list", seedDesc: "Adds {n} devices without prices (existing ones are untouched). Then set prices from the Parts tab.",
    seedNow: "Import now", seedDone: "{n} devices added", seedNothing: "All devices already exist",
    backupTitle: "Backup", backupDesc: "Download all data (devices, items, orders, settings) as a JSON file.", backupNow: "Download backup",
    items: "items", noImage: "No image",
  },
};

/* ------------------------------------------------------------------ */
/*  State                                                               */
/* ------------------------------------------------------------------ */
const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

const state = {
  lang: safeGet("lang") === "en" ? "en" : "ar",
  view: "parts",
  brand: "all",
  sub: "all",
  q: "",
  store: { ...DEFAULT_STORE },
  models: [],
  items: [],
  orders: [],
  loaded: { models: false, items: false },
  errors: {},
  user: null,
  isOwner: false,
  admin: false,
  adminTab: "items",
  adminSection: "all",
};

let draft = {}; // draft of the modal being edited (image etc.)
let deferredInstall = null;

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const t = (k) => I18N[state.lang][k] ?? I18N.ar[k] ?? k;
const L = (o, f) => o?.[`${f}_${state.lang}`] || o?.[`${f}_ar`] || o?.[`${f}_en`] || "";
const lbl = (o) => o[state.lang] || o.ar;
const fmt = (n) => new Intl.NumberFormat("en-US").format(Math.round(Number(n) || 0));
const money = (n) => (Number(n) > 0 ? `${fmt(n)} ${t("iqd")}` : t("callForPrice"));
const num = (v) => Math.max(0, Math.round(Number(String(v).replace(/[^\d.]/g, "")) || 0));
const isRTL = () => state.lang === "ar";
const digits = (s) => String(s || "").replace(/[^\d]/g, "");
const waNumber = (s) => { const d = digits(s); return d.startsWith("0") ? "964" + d.slice(1) : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const store = () => ({ ...DEFAULT_STORE, ...state.store });

let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
}

const slug = (s) => String(s).trim().toLowerCase().replace(/\+/g, "-plus").replace(/[^a-z0-9؀-ۿ]+/g, "-").replace(/^-+|-+$/g, "");
const modelId = (m) => `${slug(m.brand)}-${m.year}-${slug(m.model)}`;
const emptyParts = () => Object.fromEntries(PARTS.map((p) => [p.key, { agency: 0, first: 0, availAgency: true, availFirst: true }]));

function brandIndex(b) { const i = BRANDS.indexOf(b); return i < 0 ? 99 : i; }
function sortModels(list) {
  return [...list].sort((a, b) =>
    brandIndex(a.brand) - brandIndex(b.brand) || a.brand.localeCompare(b.brand) || b.year - a.year || a.model.localeCompare(b.model, "en", { numeric: true }));
}
function minPrice(m) {
  const vals = [];
  for (const p of PARTS) {
    if (p.single) continue;
    const d = m.parts?.[p.key];
    if (!d) continue;
    if (d.availAgency && d.agency > 0) vals.push(d.agency);
    if (d.availFirst && d.first > 0) vals.push(d.first);
  }
  return vals.length ? Math.min(...vals) : 0;
}
const subLabel = (section, k) => { const s = (SUBS[section] || []).find((x) => x.k === k); return s ? lbl(s) : ""; };

function fmtDate(ts) {
  const d = ts?.toDate ? ts.toDate() : ts instanceof Date ? ts : null;
  if (!d) return "…";
  return d.toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" });
}

async function compressImage(file, max = 640, quality = 0.72) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    let out = c.toDataURL("image/jpeg", quality);
    if (out.length > 300000) out = c.toDataURL("image/jpeg", 0.5);
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ------------------------------------------------------------------ */
/*  Firestore listeners (lazy)                                          */
/* ------------------------------------------------------------------ */
const unsubs = {};
function listen(name, ref, onData) {
  if (unsubs[name]) return;
  unsubs[name] = onSnapshot(
    ref,
    (snap) => { delete state.errors[name]; onData(snap); renderContent(); },
    (err) => { console.error(name, err); state.errors[name] = err; state.loaded[name] = true; renderContent(); },
  );
}
function stopListening(name) { if (unsubs[name]) { unsubs[name](); delete unsubs[name]; } }

function startSettings() {
  listen("settings", doc(db, "settings", "store"), (snap) => {
    state.store = snap.exists() ? { ...DEFAULT_STORE, ...snap.data() } : { ...DEFAULT_STORE };
    renderHeader();
  });
}
function startModels() {
  listen("models", collection(db, "models"), (snap) => {
    state.models = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    state.loaded.models = true;
  });
}
function startItems() {
  listen("items", collection(db, "items"), (snap) => {
    state.items = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.order || 0) - (a.order || 0));
    state.loaded.items = true;
  });
}
function startOrders() {
  listen("orders", query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(300)), (snap) => {
    state.orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderHeader();
  });
}
function ensureData() {
  if (state.admin) {
    if (state.adminTab === "items") startItems();
    if (state.adminTab === "parts") startModels();
    if (state.adminTab === "tools") { startItems(); startModels(); }
    return;
  }
  if (state.view === "parts") startModels(); else startItems();
}

/* ------------------------------------------------------------------ */
/*  Auth                                                                */
/* ------------------------------------------------------------------ */
const isOwnerUser = (u) => !!u && (u.email || "").toLowerCase() === OWNER && u.emailVerified !== false;

onAuthStateChanged(auth, (user) => {
  if (user && !isOwnerUser(user)) {
    toast(t("loginFail"));
    signOut(auth).catch(() => {});
    return;
  }
  state.user = user;
  state.isOwner = !!user;
  if (user) {
    startOrders();
  } else {
    state.admin = false;
    state.orders = [];
    stopListening("orders");
  }
  ensureData();
  renderAll();
});

async function login() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ login_hint: OWNER_EMAIL, prompt: "select_account" });
  try {
    await signInWithPopup(auth, provider);
    state.admin = true;
    ensureData();
    renderAll();
  } catch (e) {
    if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"].includes(e.code)) {
      try { await signInWithRedirect(auth, provider); return; } catch (e2) { e = e2; }
    }
    if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e.code)) {
      console.error(e);
      toast(`${t("loginErr")}: ${e.code || e.message}`);
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Rendering — page shell                                              */
/* ------------------------------------------------------------------ */
function applyLang() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = isRTL() ? "rtl" : "ltr";
  document.title = L(store(), "name");
}

function renderAll() {
  applyLang();
  $("#page").innerHTML = `<div id="head"></div><main id="content"></main><div id="foot"></div>`;
  renderHeader();
  renderContent();
}

function renderHeader() {
  const head = $("#head");
  if (!head) return;
  const s = store();
  const canInstall = !!deferredInstall || (/iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone);
  const newOrders = state.orders.filter((o) => o.status === "new").length;
  const wa = `https://wa.me/${waNumber(s.whatsapp)}`;
  document.title = L(s, "name");

  head.innerHTML = `
    <header class="top">
      <div class="brand">
        <div class="logo">غ</div>
        <div><h1>${esc(L(s, "name"))}</h1><small>📍 ${esc(L(s, "address"))}</small></div>
      </div>
      <div class="tools">
        ${canInstall ? `<button class="icon-btn" data-act="install" title="${esc(t("install"))}">⬇ ${esc(t("install"))}</button>` : ""}
        <button class="icon-btn" data-act="lang">${isRTL() ? "EN" : "ع"}</button>
        <button class="icon-btn ${state.admin ? "on" : ""}" data-act="admin" aria-label="admin">${state.isOwner ? "⚙️" : "🔒"}${newOrders ? `<span class="badge" style="background:#d64545;color:#fff;border-radius:99px;font-size:11px;padding:0 6px">${newOrders}</span>` : ""}</button>
      </div>
    </header>
    ${L(s, "banner") && !state.admin ? `<div class="banner">${esc(L(s, "banner"))}</div>` : ""}
    ${state.admin ? "" : `
    <div class="contact">
      <a href="tel:${esc(digits(s.phone) ? "+" + waNumber(s.phone) : s.phone)}">📞 ${esc(t("call"))} <span dir="ltr">${esc(s.phone)}</span></a>
      <a class="wa" href="${wa}" target="_blank" rel="noopener">💬 ${esc(t("whatsapp"))}</a>
    </div>`}
  `;

  const foot = $("#foot");
  if (foot) foot.innerHTML = `<footer>© ${new Date().getFullYear()} ${esc(L(s, "name"))} — ${esc(L(s, "address"))} • v${esc(APP_VERSION)}</footer>`;
}

/* ------------------------------------------------------------------ */
/*  Rendering — content                                                 */
/* ------------------------------------------------------------------ */
function renderContent() {
  const el = $("#content");
  if (!el) return;
  const active = document.activeElement;
  const keepFocus = active && active.id === "q" ? { pos: active.selectionStart } : null;

  el.innerHTML = state.admin && state.isOwner ? adminHTML() : publicHTML();

  if (keepFocus) {
    const q = $("#q");
    if (q) { q.focus(); try { q.setSelectionRange(keepFocus.pos, keepFocus.pos); } catch { /* ignore */ } }
  }
}

function tabsHTML() {
  return `<nav class="tabs">${SECTIONS.map((s) =>
    `<button class="tab ${state.view === s.key ? "on" : ""}" data-act="view" data-v="${s.key}">${s.icon} ${esc(lbl(s))}</button>`).join("")}</nav>`;
}

function chipsHTML(list, current, act) {
  return `<div class="chips">
    <button class="chip ${current === "all" ? "on" : ""}" data-act="${act}" data-v="all">${esc(t("all"))}</button>
    ${list.map((c) => `<button class="chip ${current === c.k ? "on" : ""}" data-act="${act}" data-v="${esc(c.k)}">${esc(c.label)}</button>`).join("")}
  </div>`;
}

const searchHTML = () => `<div class="search"><input id="q" type="search" placeholder="${esc(t("search"))}" value="${esc(state.q)}" autocomplete="off" /></div>`;

function publicHTML() {
  let body = "";
  if (state.view === "parts") body = partsListHTML(false);
  else body = itemsGridHTML();
  return `${tabsHTML()}<div class="filters">${state.view === "parts" ? chipsHTML(BRANDS.map((b) => ({ k: b, label: b })), state.brand, "brand")
      : chipsHTML(SUBS[state.view].map((s) => ({ k: s.k, label: lbl(s) })), state.sub, "sub")}${searchHTML()}</div>${body}`;
}

function filteredModels() {
  const q = state.q.trim().toLowerCase();
  return sortModels(state.models.filter((m) =>
    (state.brand === "all" || m.brand === state.brand) &&
    (!q || `${m.brand} ${m.model} ${m.year}`.toLowerCase().includes(q))));
}

function partsListHTML(admin) {
  if (state.errors.models) return `<div class="error">${esc(t("loadError"))}</div>`;
  if (!state.loaded.models) return `<div class="loading">${esc(t("loading"))}</div>`;
  const list = filteredModels();
  if (!list.length) return `<div class="empty">${esc(state.models.length ? t("noResults") : t("noModels"))}</div>`;
  return `<div class="list">${list.map((m) => {
    const mp = minPrice(m);
    const priced = PARTS.filter((p) => m.parts?.[p.key] && (m.parts[p.key].agency > 0 || m.parts[p.key].first > 0)).length;
    return `<button class="row" data-act="${admin ? "edit-model" : "open-model"}" data-id="${esc(m.id)}">
      <span><span class="name">${esc(m.model)}</span><br><span class="sub">${esc(m.brand)} • ${esc(m.year)}</span></span>
      <span style="text-align:end">${admin
        ? `<span class="sub">${priced}/${PARTS.length} ${esc(t("pricedParts"))}</span>`
        : mp ? `<span class="sub">${esc(t("from"))}</span><br><span class="price">${esc(money(mp))}</span>` : ""}
      </span>
    </button>`;
  }).join("")}</div>`;
}

function filteredItems(section, sub) {
  const q = state.q.trim().toLowerCase();
  return state.items.filter((i) =>
    i.section === section && (sub === "all" || i.sub === sub) &&
    (!q || `${i.title_ar || ""} ${i.title_en || ""} ${i.desc_ar || ""} ${i.desc_en || ""}`.toLowerCase().includes(q)));
}

function itemsGridHTML() {
  if (state.errors.items) return `<div class="error">${esc(t("loadError"))}</div>`;
  if (!state.loaded.items) return `<div class="loading">${esc(t("loading"))}</div>`;
  const list = filteredItems(state.view, state.sub);
  if (!list.length) return `<div class="empty">${esc(state.items.some((i) => i.section === state.view) ? t("noResults") : t("noItems"))}</div>`;
  return `<div class="grid">${list.map((i) => `
    <article class="card">
      <div class="img" ${i.image ? `style="background-image:url('${esc(i.image)}')"` : ""}>${i.image ? "" : SECTIONS.find((s) => s.key === i.section)?.icon || "📦"}
        <span class="tag ${i.available ? "" : "out"}">${esc(i.available ? subLabel(i.section, i.sub) : t("unavailable"))}</span></div>
      <div class="body">
        <h3>${esc(L(i, "title"))}</h3>
        ${L(i, "desc") ? `<p>${esc(L(i, "desc"))}</p>` : ""}
        <div class="price">${esc(money(i.price))}</div>
        <button class="btn sm block" data-act="order-item" data-id="${esc(i.id)}" ${i.available ? "" : "disabled"}>${esc(t("order"))}</button>
      </div>
    </article>`).join("")}</div>`;
}

/* ------------------------------------------------------------------ */
/*  Modals                                                              */
/* ------------------------------------------------------------------ */
function openModal(html) {
  const m = $("#modal");
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  m.hidden = false;
  document.body.style.overflow = "hidden";
}
function closeModal() {
  const m = $("#modal");
  m.hidden = true;
  m.innerHTML = "";
  document.body.style.overflow = "";
  draft = {};
}
const headHTML = (title, sub = "") => `<div class="sheet-head"><div><h2>${esc(title)}</h2>${sub ? `<small>${esc(sub)}</small>` : ""}</div><button class="x" data-act="close" aria-label="${esc(t("close"))}">✕</button></div>`;

function openModelSheet(id) {
  const m = state.models.find((x) => x.id === id);
  if (!m) return;
  const rows = PARTS.map((p) => {
    const d = m.parts?.[p.key] || { agency: 0, first: 0, availAgency: true, availFirst: true };
    const opt = (label, price, avail, kind) => `
      <div class="opt ${avail ? "" : "off"}">
        <span class="lbl">${esc(label)}</span>
        <span class="pr">${esc(money(price))}</span>
        ${avail
          ? `<button class="btn sm" data-act="order-part" data-id="${esc(m.id)}" data-part="${p.key}" data-kind="${kind}">${esc(t("order"))}</button>`
          : `<span class="sub" style="font-size:12px;color:var(--bad)">${esc(t("unavailable"))}</span>`}
      </div>`;
    return `<div class="part"><h4>${esc(lbl(p))}</h4><div class="note">${esc(L(p, "note"))}</div>
      <div class="opts ${p.single ? "one" : ""}">
        ${p.single ? opt(t("service"), d.agency, d.availAgency, "agency")
          : opt(t("agency"), d.agency, d.availAgency, "agency") + opt(t("first"), d.first, d.availFirst, "first")}
      </div></div>`;
  }).join("");
  openModal(`${headHTML(m.model, `${m.brand} • ${m.year}`)}${rows}`);
}

function openOrderModal(order) {
  draft = { order };
  openModal(`${headHTML(t("orderTitle"), order.title)}
    <div class="box"><b>${esc(order.title)}</b><br><span class="sub" style="color:var(--muted)">${esc(order.details)}</span><br><span class="price" style="color:var(--gold-d);font-weight:800">${esc(money(order.price))}</span></div>
    <form data-form="order">
      <div class="field"><label>${esc(t("yourName"))}</label><input name="name" maxlength="80" autocomplete="name" /></div>
      <div class="field"><label>${esc(t("yourPhone"))} *</label><input name="phone" type="tel" inputmode="tel" required maxlength="25" autocomplete="tel" dir="ltr" /></div>
      <div class="field"><label>${esc(t("notes"))}</label><textarea name="note" maxlength="500"></textarea></div>
      <div class="actions"><button type="button" class="btn sec" data-act="close">${esc(t("cancel"))}</button><button class="btn" style="background:#25d366;color:#fff">💬 ${esc(t("sendOrder"))}</button></div>
    </form>`);
}

/* ---------------- order submit ---------------- */
async function submitOrder(form) {
  const o = draft.order;
  const fd = new FormData(form);
  const name = String(fd.get("name") || "").trim();
  const phone = String(fd.get("phone") || "").trim();
  const note = String(fd.get("note") || "").trim();
  if (digits(phone).length < 6) { toast(t("phoneInvalid")); return; }

  const s = store();
  const price = Number(o.price) || 0;
  const lines = state.lang === "ar"
    ? [`مرحباً ${s.name_ar}، أريد طلب:`, o.title, o.details, `السعر: ${money(price)}`, name && `الاسم: ${name}`, `الهاتف: ${phone}`, note && `ملاحظات: ${note}`]
    : [`Hello ${s.name_en}, I would like to order:`, o.title, o.details, `Price: ${money(price)}`, name && `Name: ${name}`, `Phone: ${phone}`, note && `Notes: ${note}`];
  const waUrl = `https://wa.me/${waNumber(s.whatsapp)}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;

  // 1) سجّل الطلب في Firestore (في الخلفية)  2) افتح واتساب مباشرة
  const saving = addDoc(collection(db, "orders"), {
    createdAt: serverTimestamp(), status: "new", name, phone, note,
    kind: o.kind, title: o.title.slice(0, 200), details: o.details.slice(0, 400), price, lang: state.lang,
  }).catch((e) => { console.error("order save failed", e); return null; });

  const w = window.open(waUrl, "_blank", "noopener");
  if (!w) { await Promise.race([saving, sleep(1500)]); location.href = waUrl; return; }
  closeModal();
  toast(t("orderSent"));
}

/* ------------------------------------------------------------------ */
/*  Admin views                                                         */
/* ------------------------------------------------------------------ */
function adminHTML() {
  const newOrders = state.orders.filter((o) => o.status === "new").length;
  const tabs = ["items", "parts", "orders", "settings", "tools"].map((k) =>
    `<button class="tab ${state.adminTab === k ? "on" : ""}" data-act="atab" data-v="${k}">${esc(t("tab_" + k))}${k === "orders" && newOrders ? `<span class="badge">${newOrders}</span>` : ""}</button>`).join("");
  const body = { items: adminItemsHTML, parts: adminPartsHTML, orders: adminOrdersHTML, settings: adminSettingsHTML, tools: adminToolsHTML }[state.adminTab]();
  return `<div class="admin-bar" style="padding-inline:0">
      <div><b>${esc(t("adminPanel"))}</b><div class="who">${esc(state.user?.email || "")}</div></div>
      <div style="display:flex;gap:6px"><button class="btn sm sec" data-act="admin">${esc(t("back"))}</button><button class="btn sm danger" data-act="logout">${esc(t("logout"))}</button></div>
    </div>
    <nav class="tabs" style="padding-inline:0">${tabs}</nav>${body}`;
}

function adminItemsHTML() {
  if (state.errors.items) return `<div class="error">${esc(t("loadError"))}</div>`;
  if (!state.loaded.items) return `<div class="loading">${esc(t("loading"))}</div>`;
  const secs = SECTIONS.filter((s) => s.key !== "parts");
  const list = state.items.filter((i) => state.adminSection === "all" || i.section === state.adminSection);
  return `<div class="chips" style="padding-inline:0">
      <button class="chip ${state.adminSection === "all" ? "on" : ""}" data-act="asec" data-v="all">${esc(t("all"))}</button>
      ${secs.map((s) => `<button class="chip ${state.adminSection === s.key ? "on" : ""}" data-act="asec" data-v="${s.key}">${esc(lbl(s))}</button>`).join("")}
    </div>
    <div class="actions" style="margin:0 0 10px"><button class="btn" data-act="new-item">＋ ${esc(t("newItem"))}</button></div>
    ${list.length ? `<div class="list">${list.map((i) => `
      <div class="arow">
        <div class="thumb" ${i.image ? `style="background-image:url('${esc(i.image)}')"` : ""}>${i.image ? "" : "📦"}</div>
        <div class="info"><b>${esc(i.title_ar || i.title_en)}</b><small>${esc(subLabel(i.section, i.sub))} • ${esc(money(i.price))}</small></div>
        <div class="ops">
          <button class="btn sm ${i.available ? "ok" : "danger"}" data-act="toggle-item" data-id="${esc(i.id)}">${esc(i.available ? t("available") : t("unavailable"))}</button>
          <button class="btn sm sec" data-act="edit-item" data-id="${esc(i.id)}">✏️</button>
          <button class="btn sm danger" data-act="del-item" data-id="${esc(i.id)}">🗑</button>
        </div>
      </div>`).join("")}</div>` : `<div class="empty">${esc(t("noItems"))}</div>`}`;
}

function adminPartsHTML() {
  return `${chipsHTML(BRANDS.map((b) => ({ k: b, label: b })), state.brand, "brand").replace('class="chips"', 'class="chips" style="padding-inline:0"')}
    <div class="search" style="padding-inline:0"><input id="q" type="search" placeholder="${esc(t("search"))}" value="${esc(state.q)}" autocomplete="off" />
      <button class="btn" data-act="new-model">＋ ${esc(t("addModel"))}</button></div>
    ${partsListHTML(true)}`;
}

function adminOrdersHTML() {
  if (state.errors.orders) return `<div class="error">${esc(t("loadError"))}</div>`;
  if (!state.orders.length) return `<div class="empty">${esc(t("noOrders"))}</div>`;
  return `<div class="list">${state.orders.map((o) => `
    <div class="order">
      <div class="h"><div><b>${esc(o.title)}</b><div class="meta">${esc(o.details)}</div></div><span class="st ${esc(o.status)}">${esc(t("st_" + o.status))}</span></div>
      <div style="margin-top:6px"><b style="color:var(--gold-d)">${esc(money(o.price))}</b></div>
      <div class="meta">👤 ${esc(o.name || "—")} • 📞 <span dir="ltr">${esc(o.phone)}</span> • <span dir="ltr">${esc(fmtDate(o.createdAt))}</span></div>
      ${o.note ? `<div class="meta">📝 ${esc(o.note)}</div>` : ""}
      <div class="ops">
        ${ORDER_STATUS.filter((s) => s !== o.status).map((s) => `<button class="btn sm sec" data-act="order-status" data-id="${esc(o.id)}" data-v="${s}">${esc(t("st_" + s))}</button>`).join("")}
        <a class="btn sm ok" href="tel:+${waNumber(o.phone)}">📞</a>
        <a class="btn sm ok" href="https://wa.me/${waNumber(o.phone)}" target="_blank" rel="noopener">💬 ${esc(t("contactCustomer"))}</a>
        <button class="btn sm danger" data-act="del-order" data-id="${esc(o.id)}">🗑</button>
      </div>
    </div>`).join("")}</div>`;
}

function adminSettingsHTML() {
  const s = store();
  const f = (name, label, dir = "") => `<div class="field"><label>${esc(t(label))}</label><input name="${name}" value="${esc(s[name])}" ${dir ? `dir="${dir}"` : ""} /></div>`;
  return `<form class="box" data-form="settings"><h3>${esc(t("storeSettings"))}</h3>
    <div class="two">${f("name_ar", "storeNameAr")}${f("name_en", "storeNameEn", "ltr")}</div>
    <div class="two">${f("phone", "phone", "ltr")}${f("whatsapp", "wa", "ltr")}</div>
    <div class="two">${f("address_ar", "addrAr")}${f("address_en", "addrEn", "ltr")}</div>
    <div class="two">${f("banner_ar", "bannerAr")}${f("banner_en", "bannerEn", "ltr")}</div>
    <button class="btn block">${esc(t("save"))}</button></form>`;
}

function missingSeed() {
  const have = new Set(state.models.map((m) => m.id));
  return SEED_MODELS.filter((m) => !have.has(modelId(m)));
}

function adminToolsHTML() {
  const loaded = state.loaded.models;
  const n = loaded ? missingSeed().length : SEED_MODELS.length;
  return `<div class="box"><h3>${esc(t("seedTitle"))}</h3><p class="hint">${esc(t("seedDesc").replace("{n}", n))}</p>
      <button class="btn block" data-act="seed" ${loaded ? "" : "disabled"}>${esc(t("seedNow"))}</button></div>
    <div class="box"><h3>${esc(t("backupTitle"))}</h3><p class="hint">${esc(t("backupDesc"))}</p>
      <button class="btn block sec" data-act="backup">${esc(t("backupNow"))}</button></div>`;
}

/* ---------------- admin modals ---------------- */
const subOptions = (section, cur) => (SUBS[section] || []).map((s) => `<option value="${esc(s.k)}" ${s.k === cur ? "selected" : ""}>${esc(lbl(s))}</option>`).join("");

function openItemModal(item) {
  const it = item || { section: "accessories", sub: SUBS.accessories[0].k, title_ar: "", title_en: "", desc_ar: "", desc_en: "", price: 0, available: true, image: "" };
  draft = { id: item?.id, image: it.image || "" };
  const secs = SECTIONS.filter((s) => s.key !== "parts");
  openModal(`${headHTML(item ? t("editItem") : t("newItem"))}
    <form data-form="item">
      <div class="two">
        <div class="field"><label>${esc(t("section"))}</label><select name="section" data-change="item-section">${secs.map((s) => `<option value="${s.key}" ${s.key === it.section ? "selected" : ""}>${esc(lbl(s))}</option>`).join("")}</select></div>
        <div class="field"><label>${esc(t("category"))}</label><select name="sub">${subOptions(it.section, it.sub)}</select></div>
      </div>
      <div class="field"><label>${esc(t("titleAr"))} *</label><input name="title_ar" required maxlength="120" value="${esc(it.title_ar)}" /></div>
      <div class="field"><label>${esc(t("titleEn"))}</label><input name="title_en" maxlength="120" dir="ltr" value="${esc(it.title_en)}" /></div>
      <div class="field"><label>${esc(t("descAr"))}</label><textarea name="desc_ar" maxlength="400">${esc(it.desc_ar)}</textarea></div>
      <div class="field"><label>${esc(t("descEn"))}</label><textarea name="desc_en" maxlength="400" dir="ltr">${esc(it.desc_en)}</textarea></div>
      <div class="two">
        <div class="field"><label>${esc(t("price"))} (${esc(t("iqd"))})</label><input name="price" inputmode="numeric" value="${esc(it.price || 0)}" dir="ltr" /></div>
        <div class="field"><label>&nbsp;</label><label class="check"><input type="checkbox" name="available" ${it.available ? "checked" : ""} /> ${esc(t("isAvailable"))}</label></div>
      </div>
      <div class="field"><label>${esc(t("image"))}</label>
        <img id="preview" class="preview" alt="" ${draft.image ? `src="${esc(draft.image)}"` : "hidden"} />
        <div class="actions" style="margin:0">
          <label class="btn sec" style="cursor:pointer">📷 ${esc(t("pickImage"))}<input type="file" accept="image/*" data-change="item-image" hidden /></label>
          <button type="button" class="btn danger" data-act="clear-image">${esc(t("removeImage"))}</button>
        </div>
      </div>
      <div class="actions"><button type="button" class="btn sec" data-act="close">${esc(t("cancel"))}</button><button class="btn">${esc(t("save"))}</button></div>
    </form>`);
}

function openNewModelModal() {
  draft = {};
  openModal(`${headHTML(t("addModel"))}
    <form data-form="new-model">
      <div class="field"><label>${esc(t("brand"))}</label><input name="brand" list="brands" required value="${state.brand !== "all" ? esc(state.brand) : ""}" dir="ltr" /><datalist id="brands">${BRANDS.map((b) => `<option value="${esc(b)}">`).join("")}</datalist></div>
      <div class="field"><label>${esc(t("model"))}</label><input name="model" required maxlength="80" dir="ltr" /></div>
      <div class="field"><label>${esc(t("year"))}</label><input name="year" type="number" min="2000" max="2100" required value="${new Date().getFullYear()}" dir="ltr" /></div>
      <div class="actions"><button type="button" class="btn sec" data-act="close">${esc(t("cancel"))}</button><button class="btn">${esc(t("save"))}</button></div>
    </form>`);
}

function openModelEditor(id) {
  const m = state.models.find((x) => x.id === id);
  if (!m) return;
  draft = { id };
  const rows = PARTS.map((p) => {
    const d = m.parts?.[p.key] || { agency: 0, first: 0, availAgency: true, availFirst: true };
    const col = (kind, label) => `<div><div class="field"><label>${esc(label)}</label><input name="${p.key}-${kind}" inputmode="numeric" dir="ltr" value="${esc(d[kind] || 0)}" /></div>
      <label class="check"><input type="checkbox" name="${p.key}-avail-${kind}" ${d[kind === "agency" ? "availAgency" : "availFirst"] !== false ? "checked" : ""} /> ${esc(t("isAvailable"))}</label></div>`;
    return `<div class="pedit"><h4>${esc(lbl(p))}</h4><div class="two">${p.single ? col("agency", t("price")) : col("agency", t("agency")) + col("first", t("first"))}</div></div>`;
  }).join("");
  openModal(`${headHTML(m.model, `${m.brand} • ${m.year}`)}
    <p class="hint">${esc(t("priceHint"))}</p>
    <form data-form="model">${rows}
      <div class="actions"><button type="button" class="btn danger" data-act="del-model" data-id="${esc(id)}">🗑 ${esc(t("del"))}</button><button class="btn">${esc(t("save"))}</button></div>
    </form>`);
}

/* ------------------------------------------------------------------ */
/*  Actions (click delegation)                                          */
/* ------------------------------------------------------------------ */
const find = (arr, id) => arr.find((x) => x.id === id);

const actions = {
  close: () => closeModal(),
  lang: () => { state.lang = isRTL() ? "en" : "ar"; safeSet("lang", state.lang); renderAll(); },
  view: (el) => { state.view = el.dataset.v; state.sub = "all"; state.brand = "all"; state.q = ""; ensureData(); renderContent(); },
  brand: (el) => { state.brand = el.dataset.v; renderContent(); },
  sub: (el) => { state.sub = el.dataset.v; renderContent(); },
  install: async () => {
    if (deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice.catch(() => {}); deferredInstall = null; renderHeader(); }
    else toast(t("iosInstall"));
  },
  admin: () => {
    if (!state.isOwner) { login(); return; }
    state.admin = !state.admin; state.q = ""; state.brand = "all";
    ensureData(); renderAll();
  },
  logout: async () => { await signOut(auth); state.admin = false; renderAll(); },
  atab: (el) => { state.adminTab = el.dataset.v; state.q = ""; state.brand = "all"; ensureData(); renderContent(); },
  asec: (el) => { state.adminSection = el.dataset.v; renderContent(); },

  "open-model": (el) => openModelSheet(el.dataset.id),
  "order-part": (el) => {
    const m = find(state.models, el.dataset.id);
    const p = PARTS.find((x) => x.key === el.dataset.part);
    if (!m || !p) return;
    const d = m.parts?.[p.key] || {};
    const kind = el.dataset.kind;
    const typeLabel = p.single ? t("service") : kind === "agency" ? t("agency") : t("first");
    openOrderModal({
      kind: "part", title: `${m.brand} ${m.model} — ${lbl(p)}`,
      details: `${typeLabel} • ${m.year}`, price: Number(d[kind]) || 0,
    });
  },
  "order-item": (el) => {
    const i = find(state.items, el.dataset.id);
    if (!i) return;
    openOrderModal({ kind: "item", title: L(i, "title"), details: [lbl(SECTIONS.find((s) => s.key === i.section)), subLabel(i.section, i.sub)].filter(Boolean).join(" • "), price: Number(i.price) || 0 });
  },

  "new-item": () => openItemModal(null),
  "edit-item": (el) => openItemModal(find(state.items, el.dataset.id)),
  "del-item": async (el) => { if (confirm(t("confirmDelete"))) { await guard(() => deleteDoc(doc(db, "items", el.dataset.id))); toast(t("deleted")); } },
  "toggle-item": async (el) => {
    const i = find(state.items, el.dataset.id);
    if (i) await guard(() => updateDoc(doc(db, "items", i.id), { available: !i.available }));
  },
  "clear-image": () => { draft.image = ""; const p = $("#preview"); if (p) { p.hidden = true; p.removeAttribute("src"); } },

  "new-model": () => openNewModelModal(),
  "edit-model": (el) => openModelEditor(el.dataset.id),
  "del-model": async (el) => {
    if (!confirm(t("confirmDelete"))) return;
    await guard(() => deleteDoc(doc(db, "models", el.dataset.id)));
    closeModal(); toast(t("deleted"));
  },

  "order-status": async (el) => { await guard(() => updateDoc(doc(db, "orders", el.dataset.id), { status: el.dataset.v })); },
  "del-order": async (el) => { if (confirm(t("confirmDelete"))) await guard(() => deleteDoc(doc(db, "orders", el.dataset.id))); },

  seed: async () => {
    const todo = missingSeed();
    if (!todo.length) { toast(t("seedNothing")); return; }
    for (let i = 0; i < todo.length; i += 400) {
      const batch = writeBatch(db);
      for (const m of todo.slice(i, i + 400)) batch.set(doc(db, "models", modelId(m)), { ...m, parts: emptyParts(), updatedAt: Date.now() });
      await guard(() => batch.commit());
    }
    toast(t("seedDone").replace("{n}", todo.length));
  },
  backup: () => {
    const data = {
      exportedAt: new Date().toISOString(), version: APP_VERSION, settings: store(),
      models: state.models, items: state.items,
      orders: state.orders.map((o) => ({ ...o, createdAt: o.createdAt?.toDate ? o.createdAt.toDate().toISOString() : null })),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = `algharabi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
};

async function guard(fn) {
  try { return await fn(); } catch (e) { console.error(e); toast(e.code === "permission-denied" ? t("loginFail") : `${e.code || ""} ${e.message || e}`); throw e; }
}

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (el && actions[el.dataset.act]) { e.preventDefault(); Promise.resolve(actions[el.dataset.act](el, e)).catch(() => {}); return; }
  if (e.target.id === "modal") closeModal();
});

document.addEventListener("input", (e) => {
  if (e.target.id === "q") { state.q = e.target.value; renderContent(); }
});

document.addEventListener("change", async (e) => {
  const kind = e.target.dataset?.change;
  if (kind === "item-section") {
    const sel = e.target.form.elements.sub;
    sel.innerHTML = subOptions(e.target.value, "");
  } else if (kind === "item-image" && e.target.files?.[0]) {
    try {
      draft.image = await compressImage(e.target.files[0]);
      const p = $("#preview"); p.src = draft.image; p.hidden = false;
    } catch { toast("⚠️ image"); }
  }
});

/* ---------------- forms ---------------- */
const forms = {
  order: (f) => submitOrder(f),

  item: async (f) => {
    const fd = new FormData(f);
    const section = fd.get("section");
    const data = {
      section, sub: fd.get("sub") || SUBS[section][0].k,
      title_ar: String(fd.get("title_ar")).trim(), title_en: String(fd.get("title_en")).trim(),
      desc_ar: String(fd.get("desc_ar")).trim(), desc_en: String(fd.get("desc_en")).trim(),
      price: num(fd.get("price")), available: fd.get("available") === "on", image: draft.image || "",
    };
    const id = draft.id || doc(collection(db, "items")).id;
    if (!draft.id) data.order = Date.now();
    await guard(() => setDoc(doc(db, "items", id), data, { merge: true }));
    closeModal(); toast(t("saved"));
  },

  "new-model": async (f) => {
    const fd = new FormData(f);
    const m = { brand: String(fd.get("brand")).trim(), model: String(fd.get("model")).trim(), year: Number(fd.get("year")) };
    const id = modelId(m);
    if (state.models.some((x) => x.id === id)) { toast(t("modelExists")); return; }
    await guard(() => setDoc(doc(db, "models", id), { ...m, parts: emptyParts(), updatedAt: Date.now() }));
    closeModal(); toast(t("saved"));
    openModelEditor(id);
  },

  model: async (f) => {
    const fd = new FormData(f);
    const parts = {};
    for (const p of PARTS) {
      parts[p.key] = {
        agency: num(fd.get(`${p.key}-agency`)), availAgency: fd.get(`${p.key}-avail-agency`) === "on",
        first: p.single ? 0 : num(fd.get(`${p.key}-first`)), availFirst: p.single ? false : fd.get(`${p.key}-avail-first`) === "on",
      };
    }
    await guard(() => setDoc(doc(db, "models", draft.id), { parts, updatedAt: Date.now() }, { merge: true }));
    closeModal(); toast(t("saved"));
  },

  settings: async (f) => {
    const fd = new FormData(f);
    const data = {};
    for (const k of Object.keys(DEFAULT_STORE)) data[k] = String(fd.get(k) ?? "").trim();
    await guard(() => setDoc(doc(db, "settings", "store"), data, { merge: true }));
    toast(t("saved"));
  },
};

document.addEventListener("submit", (e) => {
  const f = e.target.closest("form[data-form]");
  if (!f) return;
  e.preventDefault();
  Promise.resolve(forms[f.dataset.form](f)).catch(() => {});
});

document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });

/* ------------------------------------------------------------------ */
/*  PWA                                                                 */
/* ------------------------------------------------------------------ */
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; renderHeader(); });
window.addEventListener("appinstalled", () => { deferredInstall = null; renderHeader(); });

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch((e) => console.warn("SW", e)));
}

/* ------------------------------------------------------------------ */
/*  Boot                                                                */
/* ------------------------------------------------------------------ */
renderAll();
startSettings();
ensureData();
