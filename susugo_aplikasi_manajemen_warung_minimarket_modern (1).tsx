import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  runTransaction,
  writeBatch,
  serverTimestamp,
  getDocs
} from 'firebase/firestore';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  Truck,
  Receipt,
  Wallet,
  BarChart3,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Printer,
  Download,
  Upload,
  LogOut,
  Shield,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Box,
  CreditCard,
  Banknote,
  QrCode,
  RefreshCw,
  Eye,
  Info,
  Sparkles,
  Calendar,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Ban,
  Check,
  Mail,
  KeyRound,
  UserPlus,
  Users
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

// ============================================================================
// 1. INISIALISASI FIREBASE (WAJIB DI LUAR KOMPONEN)
// ============================================================================
const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : {
        apiKey: 'demo-api-key',
        authDomain: 'demo.firebaseapp.com',
        projectId: 'demo-susugo',
        storageBucket: 'demo.appspot.com',
        messagingSenderId: '000000000000',
        appId: '1:000000000000:web:demo'
      };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'susugo-default-app';

// Helper path Firestore sesuai aturan (RULE 1: Strict Paths)
const colRef = (name) => collection(db, 'artifacts', appId, 'public', 'data', name);
const docRef = (name, id) => doc(db, 'artifacts', appId, 'public', 'data', name, id);

// ============================================================================
// 2. UTILITAS FORMAT INDONESIA (RUPIAH, TANGGAL ASIA/JAKARTA, CSV)
// ============================================================================
const formatRupiah = (amount) => {
  const num = Number(amount) || 0;
  const isNeg = num < 0;
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.abs(num));
  return isNeg ? `-${formatted.replace(/\s/g, '')}` : formatted.replace(/\s/g, '');
};

const toDateObj = (val) => {
  if (!val) return new Date();
  if (val.toDate) return val.toDate();
  if (typeof val === 'string' || typeof val === 'number') return new Date(val);
  if (val.seconds) return new Date(val.seconds * 1000);
  return new Date();
};

const formatTanggalID = (val, includeTime = false) => {
  const d = toDateObj(val);
  if (isNaN(d.getTime())) return '-';
  const opts = {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {})
  };
  return new Intl.DateTimeFormat('id-ID', opts).format(d);
};

const formatISODate = (val = new Date()) => {
  const d = toDateObj(val);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
  return parts; // YYYY-MM-DD
};

const generateUniqueId = (prefix) => {
  const now = new Date();
  const ymd = formatISODate(now).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${ymd}-${rand}`;
};

const exportToCSV = (filename, headers, rows) => {
  const csvContent = [
    headers.join(','),
    ...rows.map((r) =>
      r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
    )
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}_${formatISODate()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// ============================================================================
// 3. ASET VISUAL PLAYFUL SUSUGO (LOGO, MASKOT SAPI, BOTOL SUSUGO, MOTIF TOTOL)
// ============================================================================
const COW_SPOT_BG = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg width='120' height='120' viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M22 18c8-5 19-2 22 6 3 8-4 17-13 18-9 1-17-5-16-13 1-5 3-8 7-11zm64 8c6-3 14 1 15 8 1 7-6 13-13 11-7-2-10-14-2-19zm-46 56c10-6 23-1 26 9 3 10-6 20-18 20-12 0-20-9-18-18 1-5 5-8 10-11zm62 6c5-2 12 2 11 8-1 6-8 9-13 6-5-3-4-11 2-14z' fill='%230284c7' fill-opacity='0.05'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'repeat'
};

const SusuGoLogo = ({ size = 44, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 120 120"
    className={`shrink-0 drop-shadow-sm ${className}`}
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="60" cy="60" r="56" fill="#ffffff" stroke="#0284c7" strokeWidth="5" />
    <circle cx="60" cy="60" r="50" fill="#7dd3fc" />
    {/* Cipratan susu bawah */}
    <path
      d="M18 88 Q35 72 48 86 Q60 66 74 84 Q88 70 102 88 A48 48 0 0 1 18 88 Z"
      fill="#ffffff"
    />
    {/* Kuping Sapi */}
    <ellipse cx="32" cy="40" rx="11" ry="6" transform="rotate(-20 32 40)" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    <ellipse cx="32" cy="40" rx="6" ry="3" transform="rotate(-20 32 40)" fill="#fbcfe8" />
    <ellipse cx="88" cy="40" rx="11" ry="6" transform="rotate(20 88 40)" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    <ellipse cx="88" cy="40" rx="6" ry="3" transform="rotate(20 88 40)" fill="#fbcfe8" />
    {/* Tanduk */}
    <path d="M44 26 Q42 16 49 20" fill="#fed7aa" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
    <path d="M76 26 Q78 16 71 20" fill="#fed7aa" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
    {/* Kepala Sapi */}
    <ellipse cx="60" cy="44" rx="24" ry="20" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    {/* Totol kepala */}
    <path d="M40 34 Q48 26 52 34 Q48 42 40 38 Z" fill="#334155" />
    <path d="M72 28 Q80 30 78 38 Q71 36 72 28 Z" fill="#334155" />
    {/* Mata tersenyum */}
    <path d="M47 42 Q50 38 53 42" fill="none" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M67 42 Q70 38 73 42" fill="none" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
    {/* Pipi & Moncong */}
    <ellipse cx="60" cy="53" rx="14" ry="9" fill="#fbcfe8" />
    <path d="M55 53 Q60 58 65 53" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
    {/* Percikan kuning playful */}
    <line x1="94" y1="50" x2="101" y2="46" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
    <line x1="95" y1="57" x2="103" y2="57" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
    {/* Teks Susu-Go! */}
    <rect x="14" y="64" width="92" height="24" rx="12" fill="#0369a1" />
    <text
      x="60"
      y="81"
      textAnchor="middle"
      fill="#ffffff"
      fontSize="16"
      fontWeight="900"
      fontFamily="system-ui, sans-serif"
    >
      Susu-Go!
    </text>
  </svg>
);

const CuteCowMascot = ({ className = 'w-20 h-20' }) => (
  <svg viewBox="0 0 140 120" className={className} xmlns="http://www.w3.org/2000/svg">
    {/* Badan sapi */}
    <rect x="42" y="54" width="66" height="42" rx="18" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    {/* Totol badan */}
    <ellipse cx="62" cy="70" rx="10" ry="7" fill="#1e293b" />
    <ellipse cx="88" cy="78" rx="12" ry="9" fill="#1e293b" />
    <circle cx="76" cy="64" r="4" fill="#1e293b" />
    {/* Kaki */}
    <rect x="48" y="90" width="9" height="18" rx="4" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    <rect x="62" y="90" width="9" height="18" rx="4" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    <rect x="82" y="90" width="9" height="18" rx="4" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    <rect x="95" y="90" width="9" height="18" rx="4" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    {/* Kuku */}
    <rect x="48" y="102" width="9" height="6" rx="2" fill="#334155" />
    <rect x="62" y="102" width="9" height="6" rx="2" fill="#334155" />
    <rect x="82" y="102" width="9" height="6" rx="2" fill="#334155" />
    <rect x="95" y="102" width="9" height="6" rx="2" fill="#334155" />
    {/* Ekor */}
    <path d="M108 66 Q122 68 120 84" fill="none" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="120" cy="87" rx="4" ry="6" fill="#1e293b" />
    {/* Kepala */}
    <ellipse cx="38" cy="46" rx="24" ry="20" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
    {/* Tanduk */}
    <path d="M24 28 Q18 16 28 22" fill="#fde68a" stroke="#1e293b" strokeWidth="2.5" />
    <path d="M52 28 Q58 16 48 22" fill="#fde68a" stroke="#1e293b" strokeWidth="2.5" />
    {/* Kuping */}
    <ellipse cx="14" cy="40" rx="8" ry="4" transform="rotate(-15 14 40)" fill="#ffffff" stroke="#1e293b" strokeWidth="2.5" />
    <ellipse cx="62" cy="40" rx="8" ry="4" transform="rotate(15 62 40)" fill="#ffffff" stroke="#1e293b" strokeWidth="2.5" />
    {/* Mata */}
    <circle cx="30" cy="42" r="4" fill="#1e293b" />
    <circle cx="29" cy="41" r="1.5" fill="#ffffff" />
    <circle cx="46" cy="42" r="4" fill="#1e293b" />
    <circle cx="45" cy="41" r="1.5" fill="#ffffff" />
    {/* Moncong */}
    <ellipse cx="38" cy="56" rx="16" ry="10" fill="#fbcfe8" stroke="#1e293b" strokeWidth="2.5" />
    <circle cx="32" cy="54" r="2" fill="#9d174d" />
    <circle cx="44" cy="54" r="2" fill="#9d174d" />
    <path d="M33 60 Q38 64 43 60" fill="none" stroke="#9d174d" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const SusuGoBottleArt = ({ variant = 'milk', className = 'w-16 h-24' }) => {
  const fillCol = variant === 'coffee' ? '#d6a984' : '#f0fdf4';
  const capCol = variant === 'coffee' ? '#e11d48' : '#ca8a04';
  return (
    <svg viewBox="0 0 80 120" className={className} xmlns="http://www.w3.org/2000/svg">
      {/* Tutup botol */}
      <rect x="24" y="8" width="32" height="10" rx="3" fill={capCol} stroke="#1e293b" strokeWidth="2.5" />
      {/* Leher botol */}
      <path d="M27 18 L27 32 L16 46 L16 104 Q16 112 24 112 L56 112 Q64 112 64 104 L64 46 L53 32 L53 18 Z" fill={fillCol} stroke="#0284c7" strokeWidth="3" />
      {/* Stiker SusuGo */}
      <circle cx="40" cy="74" r="17" fill="#38bdf8" stroke="#0369a1" strokeWidth="2.5" />
      <circle cx="40" cy="68" r="7" fill="#ffffff" />
      <ellipse cx="40" cy="72" rx="4.5" ry="3" fill="#fbcfe8" />
      <text x="40" y="84" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="900" fontFamily="sans-serif">
        Susu-Go!
      </text>
      {/* Kilau kaca */}
      <line x1="22" y1="50" x2="22" y2="96" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
};

// ============================================================================
// 4. KONSTANTA HAK AKSES & MENU NAVIGASI
// ============================================================================
const ROLES = {
  owner: {
    label: 'Owner',
    color: 'bg-sky-100 text-sky-800 border-sky-200',
    menus: ['dashboard', 'pos', 'products', 'stock_in', 'stock_out', 'suppliers', 'history', 'finance', 'reports', 'settings']
  },
  admin: {
    label: 'Admin',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    menus: ['dashboard', 'products', 'stock_in', 'stock_out', 'suppliers', 'history', 'reports']
  },
  kasir: {
    label: 'Kasir',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    menus: ['pos', 'history']
  }
};

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', label: 'Kasir / POS', icon: ShoppingCart },
  { id: 'products', label: 'Data Barang', icon: Package },
  { id: 'stock_in', label: 'Stok Masuk', icon: ArrowDownToLine },
  { id: 'stock_out', label: 'Stok Keluar', icon: ArrowUpFromLine },
  { id: 'suppliers', label: 'Supplier', icon: Truck },
  { id: 'history', label: 'Riwayat Transaksi', icon: Receipt },
  { id: 'finance', label: 'Keuangan', icon: Wallet },
  { id: 'reports', label: 'Laporan', icon: BarChart3 },
  { id: 'settings', label: 'Pengaturan', icon: Settings }
];

const UNITS = ['botol', 'pcs', 'pak', 'kg', 'dus', 'cup', 'liter'];
const STOCK_OUT_REASONS = [
  'Barang Rusak',
  'Barang Kedaluwarsa',
  'Barang Hilang',
  'Digunakan Sendiri',
  'Sampel / Promosi',
  'Koreksi Stok Fisik'
];
const PAYMENT_METHODS = ['Tunai', 'QRIS', 'Transfer Bank', 'Lainnya'];
const CHART_COLORS = ['#0284c7', '#10b981', '#f59e0b', '#38bdf8', '#6366f1', '#ec4899'];

// ============================================================================
// 5. KOMPONEN UI REUSABLE (TOAST, MODAL KONFIRMASI, EMPTY STATE)
// ============================================================================
const ToastContainer = ({ toasts, removeToast }) => (
  <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
    {toasts.map((t) => (
      <div
        key={t.id}
        className={`flex items-start gap-3 p-4 rounded-2xl shadow-lg border bg-white transition-all ${
          t.type === 'error'
            ? 'border-rose-200 text-rose-800'
            : t.type === 'warning'
            ? 'border-amber-200 text-amber-800'
            : 'border-emerald-200 text-emerald-800'
        }`}
      >
        {t.type === 'error' ? (
          <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
        ) : t.type === 'warning' ? (
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
        )}
        <div className="flex-1 text-sm font-medium">{t.message}</div>
        <button onClick={() => removeToast(t.id)} className="text-slate-400 hover:text-slate-600">
          <X className="w-4 h-4" />
        </button>
      </div>
    ))}
  </div>
);

const ConfirmModal = ({ isOpen, title, message, confirmText = 'Ya, Lanjutkan', danger = false, onConfirm, onCancel, loading }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-sky-100">
        <div className="flex items-center gap-3 mb-3">
          <div className={`p-3 rounded-2xl ${danger ? 'bg-rose-100 text-rose-600' : 'bg-sky-100 text-sky-600'}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">{title}</h3>
        </div>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2">
          <button
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
          >
            Batal
          </button>
          <button
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition flex items-center gap-2 ${
              danger ? 'bg-rose-500 hover:bg-rose-600' : 'bg-sky-500 hover:bg-sky-600'
            } disabled:opacity-50`}
          >
            {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

const EmptyState = ({ title, subtitle, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-sky-50/40 rounded-3xl border border-dashed border-sky-200">
    <CuteCowMascot className="w-24 h-20 mb-3 opacity-90" />
    <h4 className="text-base font-bold text-slate-700">{title}</h4>
    <p className="text-sm text-slate-500 max-w-sm mt-1">{subtitle}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="mt-4 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-sm font-semibold shadow-sm transition flex items-center gap-2"
      >
        <Plus className="w-4 h-4" /> {actionLabel}
      </button>
    )}
  </div>
);

// ============================================================================
// 6. APLIKASI UTAMA SUSUGO
// ============================================================================
export default function App() {
  // --- Auth & Session State ---
  const [fbUser, setFbUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessionUser, setSessionUser] = useState(null); // { uid, name, email, role, storeId }
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register' | 'reset'
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [googleFallbackModal, setGoogleFallbackModal] = useState(false);
  const [googleFallbackEmail, setGoogleFallbackEmail] = useState('');

  // --- UI & Navigation State ---
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [syncStatus, setSyncStatus] = useState('connected'); // connected | syncing | error
  const [confirmState, setConfirmState] = useState({ isOpen: false });

  // --- Firestore Data State (Isolated by storeId) ---
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [movements, setMovements] = useState([]);
  const [cashTransactions, setCashTransactions] = useState([]);
  const [supplierPayments, setSupplierPayments] = useState([]);
  const [storeProfile, setStoreProfile] = useState({
    name: 'SusuGo Mart Pusat',
    address: 'Jl. Raya Cakung Timur No. 88, Jakarta Timur',
    phone: '0812-8899-7766',
    receiptFooter: 'Terima kasih sudah belanja di SusuGo! Segar & Hemat Setiap Hari.'
  });

  const addToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // 1. Firebase Auth Initialization (RULE 3: Auth Before Queries)
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Firebase auth init error:', err);
      } finally {
        setAuthReady(true);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (user) {
        // Pulihkan sesi aktif dari Firestore agar tidak ter-logout saat refresh
        try {
          const sessRef = doc(db, 'artifacts', appId, 'users', user.uid, 'sessions', 'active');
          const sessSnap = await getDoc(sessRef);
          if (sessSnap.exists() && sessSnap.data().email) {
            const restored = sessSnap.data();
            setSessionUser(restored);
            const allowed = ROLES[restored.role]?.menus || ['dashboard'];
            setActiveMenu((prev) => (allowed.includes(prev) ? prev : allowed[0]));
          }
        } catch (err) {
          console.error('Restore session error:', err);
        }
      }
    });
    return () => unsub();
  }, []);

  // Helper simpan sesi aktif ke Firestore (tanpa localStorage)
  const persistSession = async (userObj) => {
    const activeUid = auth.currentUser?.uid || fbUser?.uid;
    if (activeUid) {
      try {
        await setDoc(doc(db, 'artifacts', appId, 'users', activeUid, 'sessions', 'active'), {
          ...userObj,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.error('Persist session error:', err);
      }
    }
    setSessionUser(userObj);
    setActiveMenu(ROLES[userObj.role]?.menus[0] || 'dashboard');
    setShowWelcomePopup(true);
  };

  // Helper pastikan Firebase Auth aktif sebelum query Firestore
  const ensureFirebaseSession = async () => {
    if (auth.currentUser) return auth.currentUser;
    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
      const res = await signInWithCustomToken(auth, __initial_auth_token);
      return res.user;
    }
    const res = await signInAnonymously(auth);
    return res.user;
  };

  // Helper cari atau tautkan profil user di Firestore berdasarkan email (case-insensitive)
  const findOrLinkUserProfile = async (emailRaw, fallbackName, uid, defaultRole = 'owner') => {
    const normalizedEmail = emailRaw.trim().toLowerCase();
    const snap = await getDocs(colRef('users'));
    const allUsers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const matched = allUsers.find((u) => (u.email || '').trim().toLowerCase() === normalizedEmail);

    if (matched) {
      return {
        uid: uid || matched.uid || matched.id,
        name: matched.name || fallbackName || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        role: ROLES[matched.role] ? matched.role : 'kasir',
        storeId: matched.storeId || 'store-susugo-01'
      };
    }

    // Jika belum ada profil di Firestore, buatkan otomatis agar tidak mentok
    const newProfile = {
      uid: uid || generateUniqueId('USR'),
      name: fallbackName || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      role: defaultRole,
      storeId: 'store-susugo-01',
      createdAt: serverTimestamp()
    };
    await setDoc(docRef('users', newProfile.uid), newProfile);
    return {
      uid: newProfile.uid,
      name: newProfile.name,
      email: newProfile.email,
      role: newProfile.role,
      storeId: newProfile.storeId
    };
  };

  // 2. Realtime Firestore Subscriptions (RULE 2: No Complex Queries, filter by storeId in JS)
  // --- Login Handler (Email / Gmail Terdaftar + Fallback Firestore) ---
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!normalizedEmail || !loginPassword) {
      addToast('Masukkan email/Gmail dan password terlebih dahulu.', 'warning');
      return;
    }
    setLoginLoading(true);
    try {
      // 1. Coba autentikasi resmi Firebase Email/Password
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, loginPassword);
      const userObj = await findOrLinkUserProfile(
        normalizedEmail,
        cred.user.displayName || normalizedEmail.split('@')[0],
        cred.user.uid,
        'owner'
      );
      await persistSession(userObj);
      addToast(`Selamat datang kembali, ${userObj.name}!`);
    } catch (authErr) {
      // 2. Fallback untuk akun Gmail yang terdaftar di Firestore `users` atau batasan sandbox
      try {
        const activeUser = await ensureFirebaseSession();
        const userSnap = await getDocs(colRef('users'));
        const matched = userSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .find((u) => (u.email || '').trim().toLowerCase() === normalizedEmail);

        if (matched) {
          if (matched.password && matched.password !== loginPassword) {
            addToast('Password yang Anda masukkan salah. Silakan periksa kembali atau gunakan Lupa Password.', 'error');
            return;
          }
          const userObj = {
            uid: activeUser.uid,
            name: matched.name || normalizedEmail.split('@')[0],
            email: normalizedEmail,
            role: ROLES[matched.role] ? matched.role : 'kasir',
            storeId: matched.storeId || 'store-susugo-01'
          };
          await persistSession(userObj);
          addToast(`Berhasil masuk sebagai ${userObj.name} (${ROLES[userObj.role].label})!`);
          return;
        }

        // Pesan error spesifik Bahasa Indonesia
        const code = authErr?.code || '';
        if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
          addToast('Email belum terdaftar atau password salah. Pastikan Gmail sudah didaftarkan.', 'error');
        } else if (code === 'auth/user-not-found') {
          addToast('Gmail ini belum terdaftar. Silakan daftar terlebih dahulu atau hubungi Owner.', 'error');
        } else if (code === 'auth/network-request-failed') {
          addToast('Gangguan jaringan internet. Periksa koneksi Anda lalu coba lagi.', 'error');
        } else {
          addToast('Akun Gmail tidak ditemukan. Silakan klik tab Daftar atau gunakan Akun Demo di bawah.', 'error');
        }
      } catch (fbErr) {
        addToast('Terjadi kendala saat memeriksa akun. Coba lagi beberapa saat.', 'error');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  // --- Register Handler (Deteksi Gmail Sudah Terdaftar) ---
  const handleRegister = async (e) => {
    e.preventDefault();
    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!loginName.trim() || !normalizedEmail || loginPassword.length < 6) {
      addToast('Isi nama lengkap, Gmail valid, dan password minimal 6 karakter.', 'warning');
      return;
    }
    setLoginLoading(true);
    try {
      await ensureFirebaseSession();
      // Cek dulu di Firestore apakah Gmail sudah terdaftar
      const snap = await getDocs(colRef('users'));
      const existing = snap.docs.find((d) => (d.data().email || '').trim().toLowerCase() === normalizedEmail);
      if (existing) {
        addToast('Gmail ini sudah terdaftar, silakan langsung Masuk.', 'warning');
        setAuthTab('login');
        return;
      }

      let uid = generateUniqueId('USR');
      try {
        const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, loginPassword);
        uid = cred.user.uid;
      } catch (regErr) {
        if (regErr?.code === 'auth/email-already-in-use') {
          addToast('Gmail ini sudah terdaftar, silakan langsung Masuk.', 'warning');
          setAuthTab('login');
          return;
        }
        // Jika sandbox memblokir createUserWithEmailAndPassword, lanjut simpan ke Firestore
      }

      const activeUser = await ensureFirebaseSession();
      const newProfile = {
        uid,
        name: loginName.trim(),
        email: normalizedEmail,
        password: loginPassword,
        role: 'owner',
        storeId: 'store-susugo-01',
        createdAt: serverTimestamp()
      };
      await setDoc(docRef('users', uid), newProfile);

      await persistSession({
        uid: activeUser.uid,
        name: newProfile.name,
        email: normalizedEmail,
        role: 'owner',
        storeId: 'store-susugo-01'
      });
      addToast(`Pendaftaran berhasil! Selamat datang di SusuGo, ${newProfile.name}.`);
    } catch (err) {
      addToast('Gagal mendaftarkan akun. Periksa koneksi Anda.', 'error');
    } finally {
      setLoginLoading(false);
    }
  };

  // --- Login dengan Google (Gmail) + Fallback Iframe Preview ---
  const handleGoogleLogin = async () => {
    setLoginLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const gmail = (cred.user.email || '').trim().toLowerCase();
      const userObj = await findOrLinkUserProfile(gmail, cred.user.displayName, cred.user.uid, 'owner');
      await persistSession(userObj);
      addToast(`Berhasil masuk dengan Google (${gmail})!`);
    } catch (err) {
      const code = err?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/unauthorized-domain' ||
        code === 'auth/operation-not-allowed' ||
        code === 'auth/configuration-not-found'
      ) {
        addToast('Popup Google dibatasi oleh browser/preview. Gunakan verifikasi cepat Gmail terdaftar.', 'warning');
        setGoogleFallbackEmail(loginEmail);
        setGoogleFallbackModal(true);
      } else if (code !== 'auth/popup-closed-by-user') {
        addToast('Gagal masuk dengan Google. Silakan gunakan verifikasi Gmail terdaftar.', 'error');
        setGoogleFallbackEmail(loginEmail);
        setGoogleFallbackModal(true);
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGoogleFallbackSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = googleFallbackEmail.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      return addToast('Masukkan alamat Gmail yang valid.', 'warning');
    }
    setLoginLoading(true);
    try {
      const activeUser = await ensureFirebaseSession();
      const userObj = await findOrLinkUserProfile(normalizedEmail, normalizedEmail.split('@')[0], activeUser.uid, 'owner');
      await persistSession(userObj);
      setGoogleFallbackModal(false);
      addToast(`Berhasil masuk dengan Gmail ${normalizedEmail}!`);
    } catch (err) {
      addToast('Gagal memverifikasi Gmail. Coba lagi.', 'error');
    } finally {
      setLoginLoading(false);
    }
  };

  // --- Lupa Password Handler ---
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!normalizedEmail) return addToast('Masukkan email/Gmail Anda.', 'warning');
    setLoginLoading(true);
    try {
      await ensureFirebaseSession();
      const snap = await getDocs(colRef('users'));
      const matchedDoc = snap.docs.find((d) => (d.data().email || '').trim().toLowerCase() === normalizedEmail);

      if (matchedDoc && newResetPassword.length >= 6) {
        await updateDoc(matchedDoc.ref, { password: newResetPassword, updatedAt: serverTimestamp() });
        addToast('Password akun berhasil diperbarui! Silakan masuk dengan password baru Anda.');
        setNewResetPassword('');
        setAuthTab('login');
        return;
      }

      await sendPasswordResetEmail(auth, normalizedEmail);
      addToast(`Link reset password telah dikirim ke ${normalizedEmail}.`);
      setAuthTab('login');
    } catch (err) {
      if (newResetPassword.length < 6) {
        addToast('Untuk reset langsung di lingkungan preview, isi Password Baru minimal 6 karakter.', 'warning');
      } else {
        addToast('Email tidak ditemukan di database akun.', 'error');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleDemoRoleLogin = async (role) => {
    const mapUser = {
      owner: { uid: fbUser?.uid || 'demo-owner', name: 'Budi Santoso (Owner)', email: 'owner@susugo.id', role: 'owner', storeId: 'store-susugo-01' },
      admin: { uid: fbUser?.uid || 'demo-admin', name: 'Siti Rahma (Admin)', email: 'admin@susugo.id', role: 'admin', storeId: 'store-susugo-01' },
      kasir: { uid: fbUser?.uid || 'demo-kasir', name: 'Rizky Pratama (Kasir)', email: 'kasir@susugo.id', role: 'kasir', storeId: 'store-susugo-01' }
    };
    const u = mapUser[role];
    await persistSession(u);
    addToast(`Masuk sebagai ${u.name} (${ROLES[role].label})`);
  };

  const handleLogout = async () => {
    const activeUid = auth.currentUser?.uid || fbUser?.uid;
    if (activeUid) {
      try {
        await deleteDoc(doc(db, 'artifacts', appId, 'users', activeUid, 'sessions', 'active'));
      } catch (err) {
        console.error('Clear session error:', err);
      }
    }
    setSessionUser(null);
    setShowWelcomePopup(false);
    addToast('Anda telah keluar dari SusuGo.');
  };

  // 2. Realtime Firestore Subscriptions (Filter by storeId in JS)
  useEffect(() => {
    if (!authReady || !fbUser || !sessionUser?.storeId) return;
    const sId = sessionUser.storeId;
    setSyncStatus('syncing');

    const sortByDateDesc = (arr) =>
      [...arr].sort((a, b) => toDateObj(b.createdAt).getTime() - toDateObj(a.createdAt).getTime());

    const bindCol = (name, setter, sortDesc = true) =>
      onSnapshot(
        colRef(name),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((item) => item.storeId === sId);
          setter(sortDesc ? sortByDateDesc(items) : items);
          setSyncStatus('connected');
        },
        (err) => {
          console.error(`Error listening ${name}:`, err);
          setSyncStatus('error');
        }
      );

    const unsubs = [
      bindCol('products', setProducts, false),
      bindCol('categories', setCategories, false),
      bindCol('suppliers', setSuppliers, false),
      bindCol('sales', setSales, true),
      bindCol('purchases', setPurchases, true),
      bindCol('inventoryMovements', setMovements, true),
      bindCol('cashTransactions', setCashTransactions, true),
      bindCol('supplierPayments', setSupplierPayments, true),
      onSnapshot(
        docRef('settings', sId),
        (snap) => {
          if (snap.exists()) {
            setStoreProfile((prev) => ({ ...prev, ...snap.data() }));
          }
        },
        (err) => console.error('Error listening settings:', err)
      )
    ];

    return () => unsubs.forEach((u) => u && u());
  }, [authReady, fbUser, sessionUser]);

  const lowStockProducts = useMemo(
    () =>
      products.filter(
        (p) => p.isActive !== false && Number(p.stock || 0) <= Number(p.minStock || 5)
      ),
    [products]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-sky-50 flex flex-col items-center justify-center p-6" style={COW_SPOT_BG}>
        <SusuGoLogo size={68} className="animate-bounce mb-4" />
        <p className="text-sm font-bold text-sky-700">Menghubungkan SusuGo ke Cloud Firestore...</p>
      </div>
    );
  }

  if (!sessionUser) {
    return (
      <div className="min-h-screen bg-sky-50 flex items-center justify-center p-4" style={COW_SPOT_BG}>
        <ToastContainer toasts={toasts} removeToast={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
        <div className="max-w-4xl w-full bg-white rounded-3xl shadow-xl border border-sky-100 overflow-hidden grid md:grid-cols-2">
          {/* Panel Kiri: Branding Playful SusuGo */}
          <div className="bg-sky-500 text-white p-8 flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <SusuGoLogo size={54} />
                <div>
                  <h1 className="text-2xl font-black tracking-tight">SusuGo</h1>
                  <p className="text-sky-100 text-xs font-medium">Sistem Minimarket & Warung Modern</p>
                </div>
              </div>
              <h2 className="text-2xl font-extrabold leading-snug mb-3">
                Kelola Stok, Transaksi, dan Keuangan dalam Satu Sistem.
              </h2>
              <p className="text-sky-100 text-sm leading-relaxed">
                Terinspirasi dari ketepatan operasional minimarket modern, dirancang khusus agar ringan, playful, dan mudah dipakai usaha kecil & menengah di Indonesia.
              </p>
            </div>
            <div className="relative z-10 mt-8 flex items-end justify-between bg-sky-400/40 rounded-2xl p-4 border border-sky-300/40">
              <div className="flex items-center gap-2">
                <SusuGoBottleArt variant="milk" className="w-12 h-16" />
                <SusuGoBottleArt variant="coffee" className="w-12 h-16 -ml-3" />
              </div>
              <CuteCowMascot className="w-24 h-20" />
            </div>
          </div>

          {/* Panel Kanan: Form Login, Daftar, Google & Akses Role Demo */}
          <div className="p-8 flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-5 bg-sky-50 p-1 rounded-2xl border border-sky-100">
              <button
                type="button"
                onClick={() => setAuthTab('login')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${authTab === 'login' ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-600 hover:text-sky-700'}`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('register')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${authTab === 'register' ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-600 hover:text-sky-700'}`}
              >
                Daftar Baru
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('reset')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${authTab === 'reset' ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-600 hover:text-sky-700'}`}
              >
                Lupa Sandi
              </button>
            </div>

            {authTab === 'login' && (
              <>
                <h3 className="text-xl font-bold text-slate-800 mb-1">Masuk ke SusuGo</h3>
                <p className="text-xs text-slate-500 mb-4">Gunakan akun Gmail/email yang sudah terdaftar atau tombol Google di bawah.</p>

                <button
                  type="button"
                  disabled={loginLoading}
                  onClick={handleGoogleLogin}
                  className="w-full mb-4 py-2.5 px-4 rounded-xl bg-white border-2 border-sky-200 hover:bg-sky-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition"
                >
                  <Mail className="w-4 h-4 text-sky-600" />
                  Masuk dengan Google (Gmail)
                </button>

                <form onSubmit={handleEmailLogin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Email / Gmail Terdaftar</label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="contoh@gmail.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 outline-none text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2"
                  >
                    {loginLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
                    Masuk dengan Email
                  </button>
                </form>
              </>
            )}

            {authTab === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <h3 className="text-xl font-bold text-slate-800 mb-1">Daftar Akun Warung</h3>
                <p className="text-xs text-slate-500 mb-2">Daftarkan Gmail Anda untuk mulai mengelola SusuGo.</p>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="Nama Pemilik / Staf"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-400 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Email / Gmail</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="contoh@gmail.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-400 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Password (min. 6 karakter)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-400 outline-none text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2"
                >
                  {loginLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
                  Daftar & Masuk
                </button>
              </form>
            )}

            {authTab === 'reset' && (
              <form onSubmit={handleForgotPassword} className="space-y-3.5">
                <h3 className="text-xl font-bold text-slate-800 mb-1">Reset Password</h3>
                <p className="text-xs text-slate-500 mb-2">Masukkan Gmail terdaftar dan password baru Anda.</p>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Email / Gmail Terdaftar</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="contoh@gmail.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-400 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Password Baru (min. 6 karakter)</label>
                  <input
                    type="password"
                    minLength={6}
                    value={newResetPassword}
                    onChange={(e) => setNewResetPassword(e.target.value)}
                    placeholder="Isi untuk reset cepat"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-400 outline-none text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4" /> Reset Password
                </button>
              </form>
            )}

            <div className="my-5 flex items-center gap-3">
              <div className="h-px bg-slate-200 flex-1" />
              <span className="text-[11px] font-semibold text-slate-400">ATAU MASUK CEPAT DEMO</span>
              <div className="h-px bg-slate-200 flex-1" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleDemoRoleLogin('owner')}
                className="p-3 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 transition text-center"
              >
                <Shield className="w-5 h-5 mx-auto mb-1 text-sky-600" />
                <div className="text-xs font-bold">Owner</div>
                <div className="text-[10px] text-sky-600">Akses Penuh</div>
              </button>
              <button
                onClick={() => handleDemoRoleLogin('admin')}
                className="p-3 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition text-center"
              >
                <Package className="w-5 h-5 mx-auto mb-1 text-emerald-600" />
                <div className="text-xs font-bold">Admin</div>
                <div className="text-[10px] text-emerald-600">Stok & Laporan</div>
              </button>
              <button
                onClick={() => handleDemoRoleLogin('kasir')}
                className="p-3 rounded-2xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 transition text-center"
              >
                <ShoppingCart className="w-5 h-5 mx-auto mb-1 text-amber-600" />
                <div className="text-xs font-bold">Kasir</div>
                <div className="text-[10px] text-amber-600">POS & Riwayat</div>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Fallback Verifikasi Cepat Gmail saat Popup Google Dibatasi Iframe */}
        {googleFallbackModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form onSubmit={handleGoogleFallbackSubmit} className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-sky-100 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-slate-800 text-base">Masuk dengan Gmail Terdaftar</h4>
                <button type="button" onClick={() => setGoogleFallbackModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <p className="text-xs text-slate-500">
                Masukkan alamat Gmail Anda yang sudah terdaftar di SusuGo untuk masuk langsung tanpa popup Google.
              </p>
              <input
                type="email"
                required
                value={googleFallbackEmail}
                onChange={(e) => setGoogleFallbackEmail(e.target.value)}
                placeholder="namaanda@gmail.com"
                className="w-full px-4 py-2.5 rounded-xl border border-sky-300 text-sm outline-none"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setGoogleFallbackModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>
                <button type="submit" disabled={loginLoading} className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold">
                  {loginLoading ? 'Memverifikasi...' : 'Lanjutkan Masuk'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Filter menu sesuai role
  const allowedMenuIds = ROLES[sessionUser.role]?.menus || [];
  const visibleMenus = MENU_ITEMS.filter((m) => allowedMenuIds.includes(m.id));

  // ============================================================================
  // 8. RENDER LAYOUT UTAMA (SIDEBAR + HEADER + KONTEN + POPUP)
  // ============================================================================
  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-800 font-sans">
      <ToastContainer toasts={toasts} removeToast={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
      <ConfirmModal {...confirmState} />

      {/* POP-UP INTERAKTIF WELCOME & INFO STOK SUSUGO */}
      {showWelcomePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border-2 border-sky-200">
            <div className="bg-sky-500 p-5 text-white flex items-center justify-between" style={COW_SPOT_BG}>
              <div className="flex items-center gap-3">
                <SusuGoLogo size={46} />
                <div>
                  <span className="inline-block px-2 py-0.5 bg-amber-300 text-amber-950 rounded-full text-[10px] font-black uppercase">
                    Info SusuGo
                  </span>
                  <h3 className="text-lg font-extrabold">Halo, {sessionUser.name.split(' ')[0]}!</h3>
                </div>
              </div>
              <button onClick={() => setShowWelcomePopup(false)} className="p-1.5 rounded-full bg-white/20 hover:bg-white/30">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4 bg-sky-50 p-3.5 rounded-2xl border border-sky-100">
                <CuteCowMascot className="w-20 h-16 shrink-0" />
                <div className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-sky-700 block mb-0.5">Status Warung Hari Ini:</strong>
                  Terdapat <strong>{products.filter((p) => p.isActive !== false).length} produk aktif</strong> dan{' '}
                  <strong className={lowStockProducts.length > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                    {lowStockProducts.length} produk stok menipis
                  </strong>.
                </div>
              </div>
              {products.length === 0 && sessionUser.role === 'owner' && (
                <div className="mb-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  <strong>Baru pertama kali?</strong> Buka menu <b>Pengaturan</b> lalu klik <b>"Isi Data Demo"</b> untuk langsung mengisi 20 produk warung & botol SusuGo beserta grafik transaksi!
                </div>
              )}
              <div className="flex justify-end gap-2">
                {sessionUser.role === 'owner' && products.length === 0 && (
                  <button
                    onClick={() => { setShowWelcomePopup(false); setActiveMenu('settings'); }}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 text-xs font-bold transition"
                  >
                    Ke Pengaturan Demo
                  </button>
                )}
                <button
                  onClick={() => setShowWelcomePopup(false)}
                  className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold transition"
                >
                  Mulai Kelola
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR OVERLAY MOBILE */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* SIDEBAR NAVIGASI KIRI */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-sky-100 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={COW_SPOT_BG}
      >
        <div className="p-5 flex items-center justify-between border-b border-sky-100 bg-white/80">
          <div className="flex items-center gap-3">
            <SusuGoLogo size={42} />
            <div>
              <h1 className="text-lg font-black text-sky-700 leading-none">SusuGo</h1>
              <span className="text-[10px] font-semibold text-slate-400">POS & Manajemen Stok</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleMenus.map((item) => {
            const Icon = item.icon;
            const active = activeMenu === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveMenu(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition ${
                  active
                    ? 'bg-sky-500 text-white shadow-sm shadow-sky-200'
                    : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.id === 'products' && lowStockProducts.length > 0 && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${active ? 'bg-white text-sky-600' : 'bg-rose-100 text-rose-600'}`}>
                    {lowStockProducts.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Sidebar dengan Aksen Sapi Lucu */}
        <div className="p-3 border-t border-sky-100 bg-sky-50/70">
          <div className="flex items-center gap-2 mb-2 px-1">
            <CuteCowMascot className="w-12 h-10 shrink-0" />
            <div className="text-[11px] leading-tight">
              <div className="font-bold text-sky-800">{storeProfile.name}</div>
              <div className="flex items-center gap-1 text-emerald-600 font-medium mt-0.5">
                <span className={`w-2 h-2 rounded-full ${syncStatus === 'connected' ? 'bg-emerald-500' : syncStatus === 'syncing' ? 'bg-amber-400 animate-pulse' : 'bg-rose-500'}`} />
                {syncStatus === 'connected' ? 'Cloud Tersinkron' : syncStatus === 'syncing' ? 'Menyinkronkan...' : 'Gangguan Jaringan'}
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold text-rose-600 bg-white border border-rose-100 hover:bg-rose-50 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar Akun
          </button>
        </div>
      </aside>

      {/* AREA KONTEN UTAMA */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* HEADER */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-sky-100 px-4 lg:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative max-w-md w-full hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Cari cepat produk, transaksi, atau supplier..."
                className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-50 border border-slate-200 focus:border-sky-400 focus:bg-white outline-none text-sm transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowWelcomePopup(true)}
              title="Info & Peringatan SusuGo"
              className="relative p-2.5 rounded-2xl bg-sky-50 hover:bg-sky-100 text-sky-600 transition"
            >
              <Bell className="w-5 h-5" />
              {lowStockProducts.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-slate-800">{sessionUser.name}</div>
                <div className="text-[10px] text-slate-400">{sessionUser.email}</div>
                <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${ROLES[sessionUser.role].color}`}>
                  {ROLES[sessionUser.role].label}
                </span>
              </div>
              <div className="w-9 h-9 rounded-2xl bg-sky-500 text-white font-black flex items-center justify-center text-sm shadow-xs">
                {sessionUser.name.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* HALAMAN AKTIF */}
        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          {activeMenu === 'dashboard' && (
            <DashboardPage
              products={products}
              sales={sales}
              cashTransactions={cashTransactions}
              lowStockProducts={lowStockProducts}
              setActiveMenu={setActiveMenu}
              storeProfile={storeProfile}
            />
          )}
          {activeMenu === 'pos' && (
            <POSPage
              products={products}
              sessionUser={sessionUser}
              storeProfile={storeProfile}
              addToast={addToast}
            />
          )}
          {activeMenu === 'products' && (
            <ProductsPage
              products={products}
              categories={categories}
              suppliers={suppliers}
              sales={sales}
              sessionUser={sessionUser}
              globalSearch={globalSearch}
              addToast={addToast}
              setConfirmState={setConfirmState}
            />
          )}
          {activeMenu === 'stock_in' && (
            <StockInPage
              products={products}
              suppliers={suppliers}
              purchases={purchases}
              sessionUser={sessionUser}
              addToast={addToast}
            />
          )}
          {activeMenu === 'stock_out' && (
            <StockOutPage
              products={products}
              movements={movements}
              sessionUser={sessionUser}
              addToast={addToast}
            />
          )}
          {activeMenu === 'suppliers' && (
            <SuppliersPage
              suppliers={suppliers}
              purchases={purchases}
              supplierPayments={supplierPayments}
              sessionUser={sessionUser}
              addToast={addToast}
              setConfirmState={setConfirmState}
            />
          )}
          {activeMenu === 'history' && (
            <HistoryPage
              sales={sales}
              sessionUser={sessionUser}
              storeProfile={storeProfile}
              addToast={addToast}
              setConfirmState={setConfirmState}
            />
          )}
          {activeMenu === 'finance' && (
            <FinancePage
              sales={sales}
              cashTransactions={cashTransactions}
              sessionUser={sessionUser}
              addToast={addToast}
            />
          )}
          {activeMenu === 'reports' && (
            <ReportsPage
              products={products}
              sales={sales}
              purchases={purchases}
              movements={movements}
              cashTransactions={cashTransactions}
              suppliers={suppliers}
            />
          )}
          {activeMenu === 'settings' && (
            <SettingsPage
              storeProfile={storeProfile}
              sessionUser={sessionUser}
              addToast={addToast}
              setConfirmState={setConfirmState}
            />
          )}
        </main>
      </div>
    </div>
  );
}

// ============================================================================
// MODUL 1: DASHBOARD (STATISTIK REAL FIREBASE & GRAFIK RECHARTS)
// ============================================================================
function DashboardPage({ products, sales, cashTransactions, lowStockProducts, setActiveMenu, storeProfile }) {
  const [dateRange, setDateRange] = useState('today'); // today | 7days | month | custom
  const [customStart, setCustomStart] = useState(formatISODate());
  const [customEnd, setCustomEnd] = useState(formatISODate());

  const { filteredSales, filteredCash } = useMemo(() => {
    const todayStr = formatISODate();
    const now = new Date();
    const inRange = (val) => {
      const dStr = formatISODate(val);
      if (dateRange === 'today') return dStr === todayStr;
      if (dateRange === '7days') {
        const diff = (now.getTime() - toDateObj(val).getTime()) / (1000 * 60 * 60 * 24);
        return diff <= 7;
      }
      if (dateRange === 'month') return dStr.slice(0, 7) === todayStr.slice(0, 7);
      return dStr >= customStart && dStr <= customEnd;
    };
    return {
      filteredSales: sales.filter((s) => s.status !== 'cancelled' && inRange(s.createdAt)),
      filteredCash: cashTransactions.filter((c) => inRange(c.createdAt))
    };
  }, [sales, cashTransactions, dateRange, customStart, customEnd]);

  const stats = useMemo(() => {
    const omzet = filteredSales.reduce((s, x) => s + Number(x.total || 0), 0);
    const totalCost = filteredSales.reduce((s, x) => s + Number(x.totalCost || 0), 0);
    const grossProfit = omzet - totalCost;
    const activeProducts = products.filter((p) => p.isActive !== false);
    const inventoryValue = activeProducts.reduce((s, p) => s + Number(p.stock || 0) * Number(p.costPrice || 0), 0);
    const cashIn = filteredCash
      .filter((c) => c.type === 'in' && c.category !== 'Transfer Antar Rekening')
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    const cashOut = filteredCash
      .filter((c) => c.type === 'out' && c.category !== 'Transfer Antar Rekening')
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    const totalCashBalance = cashTransactions.reduce(
      (s, c) => s + (c.type === 'in' ? Number(c.amount || 0) : -Number(c.amount || 0)),
      0
    );
    return {
      omzet,
      txCount: filteredSales.length,
      activeCount: activeProducts.length,
      lowStockCount: lowStockProducts.length,
      inventoryValue,
      cashIn,
      cashOut,
      totalCashBalance,
      grossProfit
    };
  }, [filteredSales, filteredCash, products, lowStockProducts, cashTransactions]);

  const dailySalesChart = useMemo(() => {
    const map = {};
    filteredSales.forEach((s) => {
      const k = formatISODate(s.createdAt).slice(5);
      map[k] = (map[k] || 0) + Number(s.total || 0);
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([tanggal, omzet]) => ({ tanggal, omzet }));
  }, [filteredSales]);

  const monthlyTrendChart = useMemo(() => {
    const map = {};
    sales
      .filter((s) => s.status !== 'cancelled')
      .forEach((s) => {
        const k = formatISODate(s.createdAt).slice(0, 7);
        map[k] = (map[k] || 0) + Number(s.total || 0);
      });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([bulan, omzet]) => ({ bulan, omzet }));
  }, [sales]);

  const { topProducts, topCategories } = useMemo(() => {
    const prodMap = {};
    const catMap = {};
    filteredSales.forEach((s) => {
      (s.items || []).forEach((it) => {
        prodMap[it.name] = (prodMap[it.name] || 0) + Number(it.qty || 0);
        const cat = it.category || 'Umum';
        catMap[cat] = (catMap[cat] || 0) + Number(it.qty || 0) * Number(it.sellPrice || 0);
      });
    });
    return {
      topProducts: Object.entries(prodMap)
        .map(([name, qty]) => ({ name, qty }))
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 5),
      topCategories: Object.entries(catMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)
    };
  }, [filteredSales]);

  const statCards = [
    { label: 'Total Omzet Periode', val: formatRupiah(stats.omzet), icon: TrendingUp, color: 'text-sky-600 bg-sky-50' },
    { label: 'Total Transaksi', val: `${stats.txCount} Struk`, icon: Receipt, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Produk Aktif', val: `${stats.activeCount} SKU`, icon: Package, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Stok Menipis', val: `${stats.lowStockCount} Produk`, icon: AlertTriangle, color: stats.lowStockCount > 0 ? 'text-rose-600 bg-rose-50' : 'text-emerald-600 bg-emerald-50' },
    { label: 'Nilai Persediaan (Modal)', val: formatRupiah(stats.inventoryValue), icon: Box, color: 'text-sky-700 bg-sky-50' },
    { label: 'Pemasukan Kas', val: formatRupiah(stats.cashIn), icon: ArrowDownToLine, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Pengeluaran Kas', val: formatRupiah(stats.cashOut), icon: ArrowUpFromLine, color: 'text-rose-600 bg-rose-50' },
    { label: 'Saldo Kas Saat Ini', val: formatRupiah(stats.totalCashBalance), icon: Wallet, color: 'text-sky-700 bg-sky-50' },
    { label: 'Estimasi Laba Kotor', val: formatRupiah(stats.grossProfit), icon: DollarSign, color: 'text-amber-700 bg-amber-50' }
  ];

  return (
    <div className="space-y-6">
      {/* Banner Playful SusuGo */}
      <div className="bg-sky-500 text-white rounded-3xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm" style={COW_SPOT_BG}>
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center -space-x-3 bg-white/15 p-2 rounded-2xl border border-white/25">
            <SusuGoBottleArt variant="milk" className="w-10 h-14" />
            <SusuGoBottleArt variant="coffee" className="w-10 h-14" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight">{storeProfile.name}</h2>
            <p className="text-xs text-sky-100 mt-0.5">Kelola Stok, Transaksi, dan Keuangan dalam Satu Sistem • {formatTanggalID(new Date())}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: 'today', label: 'Hari Ini' },
            { id: '7days', label: '7 Hari' },
            { id: 'month', label: 'Bulan Ini' },
            { id: 'custom', label: 'Rentang' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setDateRange(f.id)}
              className={`px-3 py-1.5 rounded-xl font-bold transition ${dateRange === f.id ? 'bg-white text-sky-700 shadow-xs' : 'bg-sky-600/60 text-white hover:bg-sky-600'}`}
            >
              {f.label}
            </button>
          ))}
          {dateRange === 'custom' && (
            <div className="flex items-center gap-1 bg-white/20 p-1 rounded-xl">
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-2 py-1 rounded-lg text-slate-800 text-[11px]" />
              <span>-</span>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-2 py-1 rounded-lg text-slate-800 text-[11px]" />
            </div>
          )}
        </div>
      </div>

      {/* 9 Kartu Statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div key={idx} className="bg-white p-4 rounded-3xl border border-sky-100 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">{c.label}</div>
                <div className="text-lg font-black text-slate-800 mt-1">{c.val}</div>
              </div>
              <div className={`p-3 rounded-2xl ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grafik Penjualan & Tren */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-sky-100 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Grafik Penjualan Harian</h3>
          <div className="h-56">
            {dailySalesChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySalesChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="tanggal" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v / 1000}k`} />
                  <Tooltip formatter={(v) => formatRupiah(v)} />
                  <Area type="monotone" dataKey="omzet" stroke="#0284c7" fill="#bae6fd" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Belum ada penjualan pada periode ini.</div>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-sky-100 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Tren Omzet Bulanan</h3>
          <div className="h-56">
            {monthlyTrendChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrendChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="bulan" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v / 1000}k`} />
                  <Tooltip formatter={(v) => formatRupiah(v)} />
                  <Bar dataKey="omzet" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Belum ada data omzet bulanan.</div>
            )}
          </div>
        </div>
      </div>

      {/* Produk Terlaris, Kategori Terlaris & Stok Hampir Habis */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-sky-100 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Produk Terlaris</h3>
          <div className="space-y-2.5 text-xs">
            {topProducts.map((p, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 rounded-2xl bg-sky-50/60">
                <span className="font-bold text-slate-700 truncate pr-2">{i + 1}. {p.name}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500 text-white font-bold shrink-0">{p.qty} terjual</span>
              </div>
            ))}
            {topProducts.length === 0 && <p className="text-slate-400 text-center py-6">Belum ada data penjualan.</p>}
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-sky-100 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Kategori Terlaris</h3>
          <div className="h-48">
            {topCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={topCategories} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={68} innerRadius={34}>
                    {topCategories.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatRupiah(v)} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Belum ada kategori terjual.</div>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-sky-100 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-800">Stok Hampir Habis</h3>
            <button onClick={() => setActiveMenu('stock_in')} className="text-[11px] font-bold text-sky-600 hover:underline">Restok →</button>
          </div>
          <div className="space-y-2 text-xs max-h-48 overflow-y-auto">
            {lowStockProducts.slice(0, 6).map((p) => (
              <div key={p.id} className="flex items-center justify-between p-2.5 rounded-2xl bg-rose-50/70 border border-rose-100">
                <div className="truncate pr-2">
                  <div className="font-bold text-slate-800 truncate">{p.name}</div>
                  <div className="text-[10px] text-slate-500">Min: {p.minStock || 5} {p.unit}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white font-black shrink-0">{p.stock} {p.unit}</span>
              </div>
            ))}
            {lowStockProducts.length === 0 && (
              <div className="text-center py-6 text-emerald-600 font-semibold">Semua stok aman terkendali!</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODUL 2: KASIR / POINT OF SALE (POS) — ATOMIC FIRESTORE TRANSACTION
// ============================================================================
function POSPage({ products, sessionUser, storeProfile, addToast }) {
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Tunai');
  const [cashReceived, setCashReceived] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receiptModal, setReceiptModal] = useState(null);
  const idempotencyRef = useRef(generateUniqueId('TRX'));

  const activeProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (p.isActive === false) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q)
      );
    });
  }, [products, search]);

  const addToCart = (prod) => {
    if (Number(prod.stock || 0) <= 0) {
      return addToast(`Stok ${prod.name} sedang habis!`, 'error');
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === prod.id);
      if (idx >= 0) {
        const nextQty = prev[idx].qty + 1;
        if (nextQty > Number(prod.stock)) {
          addToast(`Maksimal stok ${prod.name} hanya ${prod.stock} ${prod.unit}.`, 'warning');
          return prev;
        }
        return prev.map((it, i) => (i === idx ? { ...it, qty: nextQty } : it));
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          category: prod.category || 'Umum',
          unit: prod.unit || 'pcs',
          sellPrice: Number(prod.sellPrice || 0),
          costPrice: Number(prod.costPrice || 0),
          maxStock: Number(prod.stock || 0),
          qty: 1
        }
      ];
    });
  };

  const updateQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((it) => {
          if (it.productId !== productId) return it;
          const next = it.qty + delta;
          if (next > it.maxStock) {
            addToast(`Stok tersedia hanya ${it.maxStock}.`, 'warning');
            return it;
          }
          return { ...it, qty: next };
        })
        .filter((it) => it.qty > 0)
    );
  };

  const subtotal = cart.reduce((s, it) => s + it.sellPrice * it.qty, 0);
  const totalCost = cart.reduce((s, it) => s + it.costPrice * it.qty, 0);
  const safeDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const grandTotal = Math.max(0, subtotal - safeDiscount);
  const cashNum = paymentMethod === 'Tunai' ? Number(cashReceived || 0) : grandTotal;
  const change = Math.max(0, cashNum - grandTotal);

  const handleCheckout = async () => {
    if (cart.length === 0) return addToast('Keranjang masih kosong.', 'warning');
    if (paymentMethod === 'Tunai' && cashNum < grandTotal) {
      return addToast('Nominal uang tunai pelanggan kurang dari total bayar.', 'error');
    }
    setProcessing(true);
    const invoiceNo = idempotencyRef.current;

    try {
      await runTransaction(db, async (trx) => {
        const saleRef = docRef('sales', invoiceNo);
        const existingSale = await trx.get(saleRef);
        if (existingSale.exists()) throw new Error('Transaksi ini sudah tercatat (pencegahan duplikasi).');

        const snaps = [];
        for (const it of cart) {
          const pRef = docRef('products', it.productId);
          const pSnap = await trx.get(pRef);
          if (!pSnap.exists()) throw new Error(`Produk ${it.name} tidak ditemukan.`);
          const currentStock = Number(pSnap.data().stock || 0);
          if (currentStock < it.qty) {
            throw new Error(`Stok ${it.name} tidak mencukupi (tersedia ${currentStock}).`);
          }
          snaps.push({ pRef, currentStock, it });
        }

        for (const { pRef, currentStock, it } of snaps) {
          const afterStock = currentStock - it.qty;
          trx.update(pRef, { stock: afterStock, updatedAt: serverTimestamp() });
          trx.set(docRef('inventoryMovements', `${invoiceNo}_${it.productId}`), {
            storeId: sessionUser.storeId,
            productId: it.productId,
            productName: it.name,
            type: 'sale',
            qtyChange: -it.qty,
            beforeStock: currentStock,
            afterStock,
            reason: `Penjualan POS (${invoiceNo})`,
            referenceId: invoiceNo,
            userName: sessionUser.name,
            createdAt: serverTimestamp()
          });
        }

        const salePayload = {
          storeId: sessionUser.storeId,
          invoiceNo,
          items: cart.map(({ maxStock, ...rest }) => rest),
          subtotal,
          discount: safeDiscount,
          total: grandTotal,
          totalCost,
          paymentMethod,
          cashReceived: cashNum,
          change,
          status: 'completed',
          cashierName: sessionUser.name,
          createdAt: serverTimestamp()
        };
        trx.set(saleRef, salePayload);

        trx.set(docRef('cashTransactions', `CASH_${invoiceNo}`), {
          storeId: sessionUser.storeId,
          type: 'in',
          category: 'Penjualan POS',
          amount: grandTotal,
          paymentMethod,
          account: paymentMethod === 'Tunai' ? 'Kas Tunai' : 'Saldo Bank',
          description: `Penjualan POS ${invoiceNo}`,
          referenceId: invoiceNo,
          userName: sessionUser.name,
          createdAt: serverTimestamp()
        });
      });

      setReceiptModal({
        invoiceNo,
        items: [...cart],
        subtotal,
        discount: safeDiscount,
        total: grandTotal,
        paymentMethod,
        cashReceived: cashNum,
        change,
        cashierName: sessionUser.name,
        createdAt: new Date()
      });
      setCart([]);
      setDiscount(0);
      setCashReceived('');
      idempotencyRef.current = generateUniqueId('TRX');
      addToast(`Transaksi ${invoiceNo} berhasil! Stok & kas otomatis diperbarui.`);
    } catch (err) {
      addToast(err.message || 'Transaksi gagal diproses.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-5 items-start">
      {/* Katalog Produk */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white p-3.5 rounded-2xl border border-sky-100 flex items-center gap-2">
          <Search className="w-4 h-4 text-sky-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Scan barcode atau ketik nama / SKU produk..."
            className="flex-1 text-sm outline-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[68vh] overflow-y-auto pr-1">
          {activeProducts.map((p) => {
            const out = Number(p.stock || 0) <= 0;
            return (
              <button
                key={p.id}
                disabled={out}
                onClick={() => addToCart(p)}
                className={`text-left p-3.5 rounded-2xl border transition flex flex-col justify-between ${
                  out
                    ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                    : 'bg-white border-sky-100 hover:border-sky-400 hover:shadow-sm'
                }`}
              >
                <div>
                  <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">{p.category}</span>
                  <h4 className="font-bold text-slate-800 text-xs mt-1.5 line-clamp-2">{p.name}</h4>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100 flex items-end justify-between">
                  <span className="font-black text-sky-700 text-xs">{formatRupiah(p.sellPrice)}</span>
                  <span className={`text-[10px] font-bold ${out ? 'text-rose-500' : 'text-slate-400'}`}>
                    Stok: {p.stock}
                  </span>
                </div>
              </button>
            );
          })}
          {activeProducts.length === 0 && (
            <div className="col-span-full py-12 text-center text-xs text-slate-400">Produk tidak ditemukan.</div>
          )}
        </div>
      </div>

      {/* Keranjang & Pembayaran */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-sky-100 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-sky-100 pb-3">
          <h3 className="font-black text-slate-800 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-sky-500" /> Keranjang Kasir
          </h3>
          {cart.length > 0 && (
            <button onClick={() => setCart([])} className="text-xs font-bold text-rose-500 hover:underline">Kosongkan</button>
          )}
        </div>

        <div className="space-y-2.5 max-h-60 overflow-y-auto">
          {cart.map((it) => (
            <div key={it.productId} className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-sky-50/50 text-xs">
              <div className="flex-1 min-w-0">
                <div className="font-bold text-slate-800 truncate">{it.name}</div>
                <div className="text-slate-500">{formatRupiah(it.sellPrice)} / {it.unit}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => updateQty(it.productId, -1)} className="w-6 h-6 rounded-lg bg-white border border-slate-200 font-bold">-</button>
                <span className="w-6 text-center font-black">{it.qty}</span>
                <button onClick={() => updateQty(it.productId, 1)} className="w-6 h-6 rounded-lg bg-sky-500 text-white font-bold">+</button>
              </div>
              <div className="w-20 text-right font-black text-slate-800">{formatRupiah(it.sellPrice * it.qty)}</div>
            </div>
          ))}
          {cart.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-400">Klik produk di sebelah kiri untuk menambahkan ke keranjang.</div>
          )}
        </div>

        <div className="space-y-2.5 pt-3 border-t border-sky-100 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal</span>
            <span className="font-bold">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Diskon (Rp)</span>
            <input
              type="number"
              min="0"
              max={subtotal}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="w-28 text-right px-2.5 py-1 rounded-xl border border-slate-200 font-bold"
            />
          </div>
          <div className="flex justify-between text-base font-black text-sky-700 pt-1">
            <span>TOTAL BAYAR</span>
            <span>{formatRupiah(grandTotal)}</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentMethod(m)}
                className={`py-2 rounded-xl font-bold border transition ${
                  paymentMethod === m ? 'bg-sky-500 text-white border-sky-500' : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {paymentMethod === 'Tunai' && (
            <div className="space-y-2 pt-1">
              <label className="block font-bold text-slate-600">Uang Tunai Pelanggan (Rp)</label>
              <input
                type="number"
                min="0"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                placeholder="Masukkan nominal tunai..."
                className="w-full px-3.5 py-2 rounded-xl border border-sky-300 font-bold text-sm"
              />
              <div className="flex justify-between font-bold text-emerald-600">
                <span>Kembalian:</span>
                <span>{formatRupiah(change)}</span>
              </div>
            </div>
          )}

          <button
            disabled={processing || cart.length === 0}
            onClick={handleCheckout}
            className="w-full mt-2 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {processing && <RefreshCw className="w-4 h-4 animate-spin" />}
            {processing ? 'Memproses Transaksi...' : 'Bayar & Cetak Struk'}
          </button>
        </div>
      </div>

      {/* Modal Struk Belanja */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-3">
            <div className="text-center">
              <SusuGoLogo size={48} className="mx-auto mb-2" />
              <h3 className="font-black text-slate-800">{storeProfile.name}</h3>
              <p className="text-[11px] text-slate-500">{storeProfile.address}</p>
              <p className="text-[11px] text-slate-400 mt-1">{receiptModal.invoiceNo} • {formatTanggalID(receiptModal.createdAt, true)}</p>
            </div>
            <div className="border-y border-dashed border-slate-300 py-3 space-y-1.5 text-xs">
              {receiptModal.items.map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>{it.name} ({it.qty}x)</span>
                  <span className="font-bold">{formatRupiah(it.sellPrice * it.qty)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatRupiah(receiptModal.subtotal)}</span></div>
              {receiptModal.discount > 0 && (
                <div className="flex justify-between text-rose-600"><span>Diskon</span><span>-{formatRupiah(receiptModal.discount)}</span></div>
              )}
              <div className="flex justify-between font-black text-sm text-sky-700"><span>TOTAL</span><span>{formatRupiah(receiptModal.total)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Bayar ({receiptModal.paymentMethod})</span><span>{formatRupiah(receiptModal.cashReceived)}</span></div>
              {receiptModal.paymentMethod === 'Tunai' && (
                <div className="flex justify-between text-emerald-600 font-bold"><span>Kembalian</span><span>{formatRupiah(receiptModal.change)}</span></div>
              )}
            </div>
            <p className="text-[10px] text-center text-slate-400 pt-2">{storeProfile.receiptFooter}</p>
            <div className="flex gap-2 pt-2">
              <button onClick={() => window.print()} className="flex-1 py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5">
                <Printer className="w-4 h-4" /> Cetak Struk
              </button>
              <button onClick={() => setReceiptModal(null)} className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-bold">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODUL 3: MANAJEMEN DATA BARANG (SKU UNIK, SOFT DELETE, EKSPOR CSV)
// ============================================================================
function ProductsPage({ products, categories, suppliers, sales, sessionUser, globalSearch, addToast, setConfirmState }) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', sku: '', barcode: '', category: 'Minuman SusuGo', unit: 'botol',
    costPrice: 0, sellPrice: 0, stock: 0, minStock: 5, supplierId: ''
  });

  const effectiveSearch = (search || globalSearch || '').trim().toLowerCase();

  const filtered = useMemo(() => {
    let arr = products.filter((p) => {
      if (effectiveSearch) {
        const hit =
          (p.name || '').toLowerCase().includes(effectiveSearch) ||
          (p.sku || '').toLowerCase().includes(effectiveSearch) ||
          (p.barcode || '').toLowerCase().includes(effectiveSearch);
        if (!hit) return false;
      }
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      const st = Number(p.stock || 0);
      const minSt = Number(p.minStock || 5);
      if (stockFilter === 'out' && st > 0) return false;
      if (stockFilter === 'low' && (st <= 0 || st > minSt)) return false;
      if (stockFilter === 'safe' && st <= minSt) return false;
      return true;
    });
    if (sortBy === 'name') arr.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    else if (sortBy === 'price') arr.sort((a, b) => Number(b.sellPrice || 0) - Number(a.sellPrice || 0));
    else if (sortBy === 'stock') arr.sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0));
    return arr;
  }, [products, effectiveSearch, catFilter, stockFilter, sortBy]);

  const perPage = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '', sku: generateUniqueId('SKU').slice(0, 10), barcode: '',
      category: 'Minuman SusuGo', unit: 'botol', costPrice: 0, sellPrice: 0, stock: 0, minStock: 5, supplierId: ''
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name || '', sku: p.sku || '', barcode: p.barcode || '',
      category: p.category || 'Umum', unit: p.unit || 'pcs',
      costPrice: p.costPrice || 0, sellPrice: p.sellPrice || 0,
      stock: p.stock || 0, minStock: p.minStock || 5, supplierId: p.supplierId || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const skuNorm = form.sku.trim().toUpperCase();
    if (!form.name.trim() || !skuNorm) return addToast('Nama produk dan SKU wajib diisi.', 'warning');
    if (Number(form.costPrice) < 0 || Number(form.sellPrice) < 0 || Number(form.stock) < 0) {
      return addToast('Harga dan stok tidak boleh bernilai negatif.', 'error');
    }
    const dupSku = products.find((p) => (p.sku || '').toUpperCase() === skuNorm && p.id !== editing?.id);
    if (dupSku) return addToast(`SKU ${skuNorm} sudah dipakai produk lain.`, 'error');

    setSaving(true);
    try {
      const payload = {
        storeId: sessionUser.storeId,
        name: form.name.trim(),
        sku: skuNorm,
        barcode: form.barcode.trim(),
        category: form.category.trim() || 'Umum',
        unit: form.unit,
        costPrice: Number(form.costPrice),
        sellPrice: Number(form.sellPrice),
        stock: Number(form.stock),
        minStock: Number(form.minStock),
        supplierId: form.supplierId || null,
        isActive: editing ? editing.isActive !== false : true,
        updatedAt: serverTimestamp()
      };
      if (editing) {
        await updateDoc(docRef('products', editing.id), payload);
        addToast('Produk berhasil diperbarui.');
      } else {
        await addDoc(colRef('products'), { ...payload, createdAt: serverTimestamp() });
        addToast('Produk baru berhasil ditambahkan.');
      }
      setModalOpen(false);
    } catch (err) {
      addToast('Gagal menyimpan produk.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = (p) => {
    const nextActive = p.isActive === false;
    setConfirmState({
      isOpen: true,
      title: nextActive ? `Aktifkan ${p.name}?` : `Nonaktifkan ${p.name}?`,
      message: nextActive
        ? 'Produk akan tampil kembali di Kasir POS.'
        : 'Produk tidak dihapus permanen agar histori transaksi tetap terjaga, tetapi akan disembunyikan dari Kasir POS.',
      danger: !nextActive,
      confirmText: nextActive ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
      onCancel: () => setConfirmState({ isOpen: false }),
      onConfirm: async () => {
        await updateDoc(docRef('products', p.id), { isActive: nextActive, updatedAt: serverTimestamp() });
        addToast(`Status produk ${p.name} diperbarui.`);
        setConfirmState({ isOpen: false });
      }
    });
  };

  const handleExportCSV = () => {
    exportToCSV(
      'data_barang_susugo',
      ['SKU', 'Barcode', 'Nama Produk', 'Kategori', 'Satuan', 'Harga Modal', 'Harga Jual', 'Laba/Unit', 'Stok', 'Stok Min', 'Status'],
      filtered.map((p) => [
        p.sku, p.barcode || '-', p.name, p.category, p.unit,
        p.costPrice, p.sellPrice, Number(p.sellPrice) - Number(p.costPrice),
        p.stock, p.minStock, p.isActive !== false ? 'Aktif' : 'Nonaktif'
      ])
    );
    addToast('Data barang berhasil diekspor ke CSV.');
  };

  const uniqueCats = [...new Set([...categories.map((c) => c.name), ...products.map((p) => p.category).filter(Boolean)])];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-800">Data Barang</h2>
          <p className="text-xs text-slate-500">Kelola katalog produk, SKU unik, harga modal, harga jual, dan batas stok minimum.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleExportCSV} className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-bold hover:bg-sky-50 flex items-center gap-1.5">
            <Download className="w-4 h-4" /> Ekspor CSV
          </button>
          <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-xs flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Tambah Produk
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-sky-100 flex flex-wrap gap-2.5 items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Cari nama, SKU, barcode..."
          className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-sky-400"
        />
        <select value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold">
          <option value="all">Semua Kategori</option>
          {uniqueCats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={stockFilter} onChange={(e) => { setStockFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold">
          <option value="all">Semua Status Stok</option>
          <option value="safe">Stok Aman</option>
          <option value="low">Stok Menipis</option>
          <option value="out">Stok Habis</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold">
          <option value="name">Urutkan: Nama (A-Z)</option>
          <option value="price">Urutkan: Harga Tertinggi</option>
          <option value="stock">Urutkan: Stok Terendah</option>
        </select>
      </div>

      {/* Tabel Produk */}
      {paginated.length === 0 ? (
        <EmptyState title="Belum ada produk" subtitle="Tambahkan produk pertama Anda atau aktifkan Data Demo di Pengaturan." actionLabel="Tambah Produk" onAction={openAdd} />
      ) : (
        <div className="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sky-50 text-sky-800 font-bold">
                <tr>
                  <th className="p-3.5">Produk & SKU</th>
                  <th className="p-3.5">Kategori</th>
                  <th className="p-3.5">Modal</th>
                  <th className="p-3.5">Jual</th>
                  <th className="p-3.5">Laba/Unit</th>
                  <th className="p-3.5">Stok</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((p) => {
                  const profit = Number(p.sellPrice) - Number(p.costPrice);
                  const isOut = Number(p.stock) <= 0;
                  const isLow = !isOut && Number(p.stock) <= Number(p.minStock || 5);
                  return (
                    <tr key={p.id} className={`hover:bg-sky-50/40 ${p.isActive === false ? 'opacity-50' : ''}`}>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-800">{p.name}</div>
                        <div className="text-[10px] text-slate-400">{p.sku} {p.barcode ? `• ${p.barcode}` : ''}</div>
                      </td>
                      <td className="p-3.5">{p.category}</td>
                      <td className="p-3.5">{formatRupiah(p.costPrice)}</td>
                      <td className="p-3.5 font-bold text-sky-700">{formatRupiah(p.sellPrice)}</td>
                      <td className="p-3.5 font-bold text-emerald-600">{formatRupiah(profit)}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                          isOut ? 'bg-rose-100 text-rose-700' : isLow ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {p.stock} {p.unit} ({isOut ? 'Habis' : isLow ? 'Menipis' : 'Aman'})
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.isActive !== false ? 'bg-sky-100 text-sky-700' : 'bg-slate-200 text-slate-600'}`}>
                          {p.isActive !== false ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-1">
                        <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100" title="Edit">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleToggleActive(p)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100" title="Nonaktifkan / Aktifkan">
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="p-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Menampilkan {paginated.length} dari {filtered.length} produk</span>
            <div className="flex items-center gap-1.5">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
              <span className="font-bold px-2">{page} / {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Produk */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleSave} className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-sky-100 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-800">{editing ? 'Edit Produk' : 'Tambah Produk Baru'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="font-bold text-slate-600 block mb-1">Nama Produk *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" placeholder="Contoh: SusuGo Original 250ml" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">SKU Unik *</label>
                <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Barcode (Opsional)</label>
                <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Kategori</label>
                <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" list="cat-list" />
                <datalist id="cat-list">{uniqueCats.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Satuan</label>
                <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Harga Modal (Rp) *</label>
                <input type="number" min="0" required value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Harga Jual (Rp) *</label>
                <input type="number" min="0" required value={form.sellPrice} onChange={(e) => setForm({ ...form, sellPrice: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Jumlah Stok</label>
                <input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Stok Minimum</label>
                <input type="number" min="0" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div className="col-span-2">
                <label className="font-bold text-slate-600 block mb-1">Supplier Utama (Opsional)</label>
                <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option value="">-- Pilih Supplier --</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold">
                {saving ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODUL 4: STOK MASUK (MULTI-PRODUK, STATUS BAYAR & UTANG SUPPLIER)
// ============================================================================
function StockInPage({ products, suppliers, purchases, sessionUser, addToast }) {
  const [supplierId, setSupplierId] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('paid'); // unpaid | partial | paid
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Tunai');
  const [items, setItems] = useState([{ productId: '', qty: 1, costPrice: 0 }]);
  const [saving, setSaving] = useState(false);

  const totalPurchase = items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.costPrice || 0), 0);

  const handleItemChange = (idx, field, val) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        if (field === 'productId') {
          const prod = products.find((p) => p.id === val);
          return { ...it, productId: val, costPrice: prod ? Number(prod.costPrice) : 0 };
        }
        return { ...it, [field]: val };
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.productId && Number(i.qty) > 0);
    if (validItems.length === 0) return addToast('Pilih minimal 1 produk dengan jumlah > 0.', 'warning');

    const actualPaid =
      paymentStatus === 'paid'
        ? totalPurchase
        : paymentStatus === 'unpaid'
        ? 0
        : Math.min(totalPurchase, Math.max(0, Number(paidAmount) || 0));
    const debtRemaining = totalPurchase - actualPaid;

    setSaving(true);
    const poNo = generateUniqueId('PO');
    const supName = suppliers.find((s) => s.id === supplierId)?.name || 'Stok Awal / Umum';

    try {
      await runTransaction(db, async (trx) => {
        const poRef = docRef('purchases', poNo);
        const prodSnaps = [];
        for (const it of validItems) {
          const pRef = docRef('products', it.productId);
          const snap = await trx.get(pRef);
          if (!snap.exists()) throw new Error('Produk tidak ditemukan.');
          prodSnaps.push({ pRef, data: snap.data(), it });
        }

        for (const { pRef, data, it } of prodSnaps) {
          const before = Number(data.stock || 0);
          const after = before + Number(it.qty);
          trx.update(pRef, {
            stock: after,
            costPrice: Number(it.costPrice),
            updatedAt: serverTimestamp()
          });
          trx.set(docRef('inventoryMovements', `${poNo}_${it.productId}`), {
            storeId: sessionUser.storeId,
            productId: it.productId,
            productName: data.name,
            type: 'stock_in',
            qtyChange: Number(it.qty),
            beforeStock: before,
            afterStock: after,
            reason: `Stok Masuk (${poNo}) - ${supName}`,
            referenceId: poNo,
            userName: sessionUser.name,
            createdAt: serverTimestamp()
          });
        }

        trx.set(poRef, {
          storeId: sessionUser.storeId,
          purchaseNo: poNo,
          supplierId: supplierId || null,
          supplierName: supName,
          invoiceNo: invoiceNo.trim(),
          notes: notes.trim(),
          items: prodSnaps.map(({ data, it }) => ({
            productId: it.productId,
            name: data.name,
            qty: Number(it.qty),
            costPrice: Number(it.costPrice)
          })),
          totalAmount: totalPurchase,
          paidAmount: actualPaid,
          debtRemaining,
          paymentStatus,
          paymentMethod,
          userName: sessionUser.name,
          createdAt: serverTimestamp()
        });

        // Hanya catat pengeluaran kas jika benar-benar ada uang yang dibayar
        if (actualPaid > 0) {
          trx.set(docRef('cashTransactions', `CASH_${poNo}`), {
            storeId: sessionUser.storeId,
            type: 'out',
            category: 'Pembelian Barang',
            amount: actualPaid,
            paymentMethod,
            account: paymentMethod === 'Tunai' ? 'Kas Tunai' : 'Saldo Bank',
            description: `Pembelian ${poNo} (${supName})`,
            referenceId: poNo,
            userName: sessionUser.name,
            createdAt: serverTimestamp()
          });
        }
      });

      addToast(`Penerimaan ${poNo} berhasil disimpan! Stok bertambah otomatis.`);
      setItems([{ productId: '', qty: 1, costPrice: 0 }]);
      setInvoiceNo('');
      setNotes('');
      setPaidAmount('');
    } catch (err) {
      addToast(err.message || 'Gagal menyimpan stok masuk.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black text-slate-800">Stok Masuk (Penerimaan Barang)</h2>
        <p className="text-xs text-slate-500">Pembelian belum dibayar otomatis dicatat sebagai utang supplier dan tidak mengurangi saldo kas.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-4">
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-600 block mb-1">Supplier</label>
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
              <option value="">Stok Awal / Tanpa Supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-600 block mb-1">No. Invoice Supplier (Opsional)</label>
            <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="INV-001" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <div>
            <label className="font-bold text-slate-600 block mb-1">Catatan</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Restok mingguan..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">Daftar Barang Masuk</span>
            <button type="button" onClick={() => setItems([...items, { productId: '', qty: 1, costPrice: 0 }])} className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Tambah Baris
            </button>
          </div>
          {items.map((it, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
              <select
                value={it.productId}
                onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                className="col-span-5 px-3 py-2 rounded-xl border border-slate-200"
              >
                <option value="">-- Pilih Produk --</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Stok: {p.stock})</option>)}
              </select>
              <input
                type="number" min="1" value={it.qty}
                onChange={(e) => handleItemChange(idx, 'qty', Number(e.target.value))}
                placeholder="Qty" className="col-span-2 px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="number" min="0" value={it.costPrice}
                onChange={(e) => handleItemChange(idx, 'costPrice', Number(e.target.value))}
                placeholder="Harga Modal" className="col-span-3 px-3 py-2 rounded-xl border border-slate-200"
              />
              <div className="col-span-2 flex items-center justify-between">
                <span className="font-bold text-slate-700 truncate">{formatRupiah(Number(it.qty) * Number(it.costPrice))}</span>
                {items.length > 1 && (
                  <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-rose-500"><X className="w-4 h-4" /></button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-sky-100 text-xs items-end">
          <div>
            <label className="font-bold text-slate-600 block mb-1">Status Pembayaran</label>
            <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold">
              <option value="paid">Lunas (Kurangi Kas Penuh)</option>
              <option value="partial">Dibayar Sebagian (Sisa Utang)</option>
              <option value="unpaid">Belum Dibayar (Catat Utang)</option>
            </select>
          </div>
          {paymentStatus === 'partial' && (
            <div>
              <label className="font-bold text-slate-600 block mb-1">Nominal Dibayar Sekarang (Rp)</label>
              <input type="number" min="0" max={totalPurchase} value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-sky-300" />
            </div>
          )}
          {paymentStatus !== 'unpaid' && (
            <div>
              <label className="font-bold text-slate-600 block mb-1">Sumber Dana</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                <option value="Tunai">Kas Tunai</option>
                <option value="Transfer Bank">Saldo Bank / Transfer</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="text-sm font-black text-sky-700">Total Pembelian: {formatRupiah(totalPurchase)}</div>
          <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs disabled:opacity-50">
            {saving ? 'Menyimpan...' : 'Simpan Penerimaan Barang'}
          </button>
        </div>
      </form>

      {/* Riwayat Penerimaan */}
      <div className="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-sky-100 font-bold text-sm text-slate-800">Riwayat Stok Masuk</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-sky-800 font-bold">
              <tr>
                <th className="p-3">No. Penerimaan</th>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Supplier</th>
                <th className="p-3">Total</th>
                <th className="p-3">Dibayar</th>
                <th className="p-3">Sisa Utang</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchases.map((po) => (
                <tr key={po.id}>
                  <td className="p-3 font-bold text-sky-700">{po.purchaseNo}</td>
                  <td className="p-3">{formatTanggalID(po.createdAt)}</td>
                  <td className="p-3">{po.supplierName}</td>
                  <td className="p-3 font-bold">{formatRupiah(po.totalAmount)}</td>
                  <td className="p-3 text-emerald-600 font-semibold">{formatRupiah(po.paidAmount)}</td>
                  <td className="p-3 text-rose-600 font-semibold">{formatRupiah(po.debtRemaining)}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      po.debtRemaining <= 0 ? 'bg-emerald-100 text-emerald-700' : po.paidAmount > 0 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {po.debtRemaining <= 0 ? 'Lunas' : po.paidAmount > 0 ? 'Sebagian' : 'Belum Dibayar'}
                    </span>
                  </td>
                </tr>
              ))}
              {purchases.length === 0 && (
                <tr><td colSpan="7" className="p-6 text-center text-slate-400">Belum ada riwayat penerimaan barang.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODUL 5: STOK KELUAR (KHUSUS NON-PENJUALAN)
// ============================================================================
function StockOutPage({ products, movements, sessionUser, addToast }) {
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState(STOCK_OUT_REASONS[0]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const nonSaleMovements = movements.filter((m) => m.type === 'stock_out');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!productId || Number(qty) <= 0) return addToast('Pilih produk dan jumlah yang valid.', 'warning');
    setSaving(true);
    const outId = generateUniqueId('OUT');
    try {
      await runTransaction(db, async (trx) => {
        const pRef = docRef('products', productId);
        const snap = await trx.get(pRef);
        if (!snap.exists()) throw new Error('Produk tidak ditemukan.');
        const before = Number(snap.data().stock || 0);
        if (before < Number(qty)) throw new Error(`Stok tidak cukup! Tersedia ${before}, tidak boleh menjadi negatif.`);

        trx.update(pRef, { stock: before - Number(qty), updatedAt: serverTimestamp() });
        trx.set(docRef('inventoryMovements', outId), {
          storeId: sessionUser.storeId,
          productId,
          productName: snap.data().name,
          type: 'stock_out',
          qtyChange: -Number(qty),
          beforeStock: before,
          afterStock: before - Number(qty),
          reason,
          notes: notes.trim(),
          userName: sessionUser.name,
          createdAt: serverTimestamp()
        });
      });
      addToast('Stok keluar non-penjualan berhasil dicatat.');
      setQty(1);
      setNotes('');
    } catch (err) {
      addToast(err.message || 'Gagal mencatat stok keluar.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong>Penting:</strong> Halaman ini <b>khusus barang keluar non-penjualan</b> (rusak, kedaluwarsa, hilang, sampel, koreksi fisik). Penjualan ke pelanggan wajib melalui menu <b>Kasir / POS</b> agar stok tidak berkurang dua kali.
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs grid sm:grid-cols-4 gap-3 text-xs items-end">
        <div className="sm:col-span-2">
          <label className="font-bold text-slate-600 block mb-1">Produk</label>
          <select required value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
            <option value="">-- Pilih Produk --</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Stok: {p.stock} {p.unit})</option>)}
          </select>
        </div>
        <div>
          <label className="font-bold text-slate-600 block mb-1">Jumlah Keluar</label>
          <input type="number" min="1" required value={qty} onChange={(e) => setQty(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>
        <div>
          <label className="font-bold text-slate-600 block mb-1">Alasan</label>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
            {STOCK_OUT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="sm:col-span-3">
          <label className="font-bold text-slate-600 block mb-1">Catatan Tambahan</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Keterangan pemeriksaan fisik / kondisi barang..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>
        <button type="submit" disabled={saving} className="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold">
          {saving ? 'Menyimpan...' : 'Catat Stok Keluar'}
        </button>
      </form>

      <div className="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-sky-100 font-bold text-sm text-slate-800">Riwayat Stok Keluar Non-Penjualan</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-sky-800 font-bold">
              <tr>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Produk</th>
                <th className="p-3">Jumlah</th>
                <th className="p-3">Alasan</th>
                <th className="p-3">Petugas</th>
                <th className="p-3">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {nonSaleMovements.map((m) => (
                <tr key={m.id}>
                  <td className="p-3">{formatTanggalID(m.createdAt, true)}</td>
                  <td className="p-3 font-bold">{m.productName}</td>
                  <td className="p-3 text-rose-600 font-black">{m.qtyChange}</td>
                  <td className="p-3">{m.reason}</td>
                  <td className="p-3">{m.userName}</td>
                  <td className="p-3 text-slate-500">{m.notes || '-'}</td>
                </tr>
              ))}
              {nonSaleMovements.length === 0 && (
                <tr><td colSpan="6" className="p-6 text-center text-slate-400">Belum ada catatan stok keluar non-penjualan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODUL 6: SUPPLIER & PEMBAYARAN UTANG SUPPLIER
// ============================================================================
function SuppliersPage({ suppliers, purchases, supplierPayments, sessionUser, addToast, setConfirmState }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [payModal, setPayModal] = useState(null); // purchase doc to pay
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Tunai');
  const [form, setForm] = useState({ name: '', contact: '', phone: '', address: '', notes: '' });

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await addDoc(colRef('suppliers'), {
      storeId: sessionUser.storeId,
      ...form,
      createdAt: serverTimestamp()
    });
    addToast('Supplier berhasil ditambahkan.');
    setForm({ name: '', contact: '', phone: '', address: '', notes: '' });
    setModalOpen(false);
  };

  const handlePayDebt = async (e) => {
    e.preventDefault();
    const amt = Number(payAmount);
    if (!payModal || amt <= 0 || amt > Number(payModal.debtRemaining)) {
      return addToast('Nominal pembayaran tidak valid.', 'error');
    }
    const payId = generateUniqueId('PAY');
    try {
      await runTransaction(db, async (trx) => {
        const poRef = docRef('purchases', payModal.id);
        const snap = await trx.get(poRef);
        const currDebt = Number(snap.data().debtRemaining || 0);
        const currPaid = Number(snap.data().paidAmount || 0);
        const nextDebt = Math.max(0, currDebt - amt);

        trx.update(poRef, {
          paidAmount: currPaid + amt,
          debtRemaining: nextDebt,
          paymentStatus: nextDebt <= 0 ? 'paid' : 'partial'
        });

        trx.set(docRef('supplierPayments', payId), {
          storeId: sessionUser.storeId,
          paymentNo: payId,
          supplierId: payModal.supplierId,
          supplierName: payModal.supplierName,
          purchaseId: payModal.id,
          purchaseNo: payModal.purchaseNo,
          amount: amt,
          paymentMethod: payMethod,
          userName: sessionUser.name,
          createdAt: serverTimestamp()
        });

        trx.set(docRef('cashTransactions', `CASH_${payId}`), {
          storeId: sessionUser.storeId,
          type: 'out',
          category: 'Pembayaran Utang Supplier',
          amount: amt,
          paymentMethod: payMethod,
          account: payMethod === 'Tunai' ? 'Kas Tunai' : 'Saldo Bank',
          description: `Bayar utang ${payModal.purchaseNo} (${payModal.supplierName})`,
          referenceId: payId,
          userName: sessionUser.name,
          createdAt: serverTimestamp()
        });
      });
      addToast('Pembayaran utang supplier berhasil dicatat!');
      setPayModal(null);
      setPayAmount('');
    } catch (err) {
      addToast('Gagal mencatat pembayaran utang.', 'error');
    }
  };

  const unpaidPurchases = purchases.filter((p) => Number(p.debtRemaining || 0) > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800">Supplier & Utang Pembelian</h2>
          <p className="text-xs text-slate-500">Kelola pemasok dan lunasi utang pembelian tanpa mendobel biaya pembelian.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Tambah Supplier
        </button>
      </div>

      {/* Daftar Supplier */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map((s) => {
          const supPurchases = purchases.filter((p) => p.supplierId === s.id);
          const totalBuy = supPurchases.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
          const totalDebt = supPurchases.reduce((sum, p) => sum + Number(p.debtRemaining || 0), 0);
          return (
            <div key={s.id} className="bg-white rounded-3xl p-4 border border-sky-100 shadow-xs space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">{s.name}</h4>
                  <p className="text-xs text-slate-500">{s.contact} • {s.phone}</p>
                </div>
                <Truck className="w-5 h-5 text-sky-400" />
              </div>
              <p className="text-[11px] text-slate-400">{s.address || '-'}</p>
              <div className="pt-2 border-t border-slate-100 flex justify-between text-xs">
                <div><span className="text-slate-400 block text-[10px]">Total Pembelian</span><strong>{formatRupiah(totalBuy)}</strong></div>
                <div className="text-right"><span className="text-slate-400 block text-[10px]">Utang Belum Lunas</span><strong className={totalDebt > 0 ? 'text-rose-600' : 'text-emerald-600'}>{formatRupiah(totalDebt)}</strong></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Daftar Utang Pembelian yang Belum Lunas */}
      <div className="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-sky-100 font-bold text-sm text-slate-800">Tagihan Utang Supplier Belum Lunas</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-sky-800 font-bold">
              <tr>
                <th className="p-3">No. PO</th>
                <th className="p-3">Supplier</th>
                <th className="p-3">Total Tagihan</th>
                <th className="p-3">Sisa Utang</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unpaidPurchases.map((po) => (
                <tr key={po.id}>
                  <td className="p-3 font-bold text-sky-700">{po.purchaseNo}</td>
                  <td className="p-3">{po.supplierName}</td>
                  <td className="p-3">{formatRupiah(po.totalAmount)}</td>
                  <td className="p-3 font-black text-rose-600">{formatRupiah(po.debtRemaining)}</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => { setPayModal(po); setPayAmount(po.debtRemaining); }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[11px]"
                    >
                      Bayar Utang
                    </button>
                  </td>
                </tr>
              ))}
              {unpaidPurchases.length === 0 && (
                <tr><td colSpan="5" className="p-6 text-center text-slate-400">Tidak ada utang supplier yang belum dibayar.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleSaveSupplier} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="text-base font-black text-slate-800">Tambah Supplier Baru</h3>
            <input required placeholder="Nama Supplier *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <input placeholder="Nama Kontak (PIC)" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <input placeholder="Nomor Telepon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <input placeholder="Alamat" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold">Batal</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-sky-500 text-white font-bold">Simpan</button>
            </div>
          </form>
        </div>
      )}

      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handlePayDebt} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="text-base font-black text-slate-800">Bayar Utang {payModal.purchaseNo}</h3>
            <p className="text-slate-500">Supplier: <b>{payModal.supplierName}</b> • Sisa Utang: <b className="text-rose-600">{formatRupiah(payModal.debtRemaining)}</b></p>
            <input type="number" min="1" max={payModal.debtRemaining} required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-sky-300 font-bold" />
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
              <option value="Tunai">Kas Tunai</option>
              <option value="Transfer Bank">Saldo Bank / Transfer</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold">Batal</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-500 text-white font-bold">Konfirmasi Bayar</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODUL 7: RIWAYAT TRANSAKSI & PEMBATALAN ATOMIC (PULIHKAN STOK & KOREKSI KAS)
// ============================================================================
function HistoryPage({ sales, sessionUser, storeProfile, addToast, setConfirmState }) {
  const [methodFilter, setMethodFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);

  const filtered = sales.filter((s) => {
    if (methodFilter !== 'all' && s.paymentMethod !== methodFilter) return false;
    if (dateFilter && formatISODate(s.createdAt) !== dateFilter) return false;
    return true;
  });

  const handleCancelSale = (sale) => {
    if (sale.status === 'cancelled') return;
    setConfirmState({
      isOpen: true,
      title: `Batalkan Transaksi ${sale.invoiceNo}?`,
      message: 'Stok seluruh item akan dikembalikan secara otomatis, dan catatan koreksi kas akan dibuat terhubung dengan transaksi ini.',
      danger: true,
      confirmText: 'Ya, Batalkan & Pulihkan Stok',
      onCancel: () => setConfirmState({ isOpen: false }),
      onConfirm: async () => {
        try {
          await runTransaction(db, async (trx) => {
            const sRef = docRef('sales', sale.id);
            const sSnap = await trx.get(sRef);
            if (sSnap.data().status === 'cancelled') throw new Error('Transaksi sudah dibatalkan.');

            for (const item of sale.items || []) {
              const pRef = docRef('products', item.productId);
              const pSnap = await trx.get(pRef);
              if (pSnap.exists()) {
                const before = Number(pSnap.data().stock || 0);
                trx.update(pRef, { stock: before + Number(item.qty), updatedAt: serverTimestamp() });
                trx.set(docRef('inventoryMovements', `CANCEL_${sale.id}_${item.productId}`), {
                  storeId: sessionUser.storeId,
                  productId: item.productId,
                  productName: item.name,
                  type: 'sale_cancel',
                  qtyChange: Number(item.qty),
                  beforeStock: before,
                  afterStock: before + Number(item.qty),
                  reason: `Pembatalan Transaksi ${sale.invoiceNo}`,
                  referenceId: sale.invoiceNo,
                  userName: sessionUser.name,
                  createdAt: serverTimestamp()
                });
              }
            }

            trx.update(sRef, { status: 'cancelled', cancelledAt: serverTimestamp(), cancelledBy: sessionUser.name });

            trx.set(docRef('cashTransactions', `CANCEL_CASH_${sale.id}`), {
              storeId: sessionUser.storeId,
              type: 'out',
              category: 'Koreksi Pembatalan Penjualan',
              amount: Number(sale.total || 0),
              paymentMethod: sale.paymentMethod,
              account: sale.paymentMethod === 'Tunai' ? 'Kas Tunai' : 'Saldo Bank',
              description: `Koreksi pembatalan ${sale.invoiceNo}`,
              referenceId: sale.invoiceNo,
              userName: sessionUser.name,
              createdAt: serverTimestamp()
            });
          });
          addToast(`Transaksi ${sale.invoiceNo} dibatalkan & stok dipulihkan.`);
        } catch (err) {
          addToast(err.message || 'Gagal membatalkan transaksi.', 'error');
        } finally {
          setConfirmState({ isOpen: false });
        }
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-800">Riwayat Transaksi POS</h2>
          <p className="text-xs text-slate-500">Lihat detail struk, cetak ulang, atau lakukan pembatalan transaksi yang aman.</p>
        </div>
        <div className="flex gap-2 text-xs">
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-sky-200 bg-white" />
          <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-sky-200 bg-white font-semibold">
            <option value="all">Semua Metode</option>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-sky-800 font-bold">
              <tr>
                <th className="p-3.5">No. Transaksi</th>
                <th className="p-3.5">Waktu</th>
                <th className="p-3.5">Kasir</th>
                <th className="p-3.5">Metode</th>
                <th className="p-3.5">Total</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className={s.status === 'cancelled' ? 'bg-rose-50/40' : ''}>
                  <td className="p-3.5 font-bold text-sky-700">{s.invoiceNo}</td>
                  <td className="p-3.5">{formatTanggalID(s.createdAt, true)}</td>
                  <td className="p-3.5">{s.cashierName}</td>
                  <td className="p-3.5">{s.paymentMethod}</td>
                  <td className="p-3.5 font-black">{formatRupiah(s.total)}</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.status === 'cancelled' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {s.status === 'cancelled' ? 'Dibatalkan' : 'Selesai'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-1.5">
                    <button onClick={() => setSelectedSale(s)} className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 font-bold hover:bg-sky-100">Struk</button>
                    {s.status !== 'cancelled' && (
                      <button onClick={() => handleCancelSale(s)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold hover:bg-rose-100">Batalkan</button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="7" className="p-8 text-center text-slate-400">Belum ada riwayat transaksi.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="font-black text-center text-slate-800">{storeProfile.name}</h3>
            <p className="text-[11px] text-center text-slate-500 mb-3">{selectedSale.invoiceNo} • {formatTanggalID(selectedSale.createdAt, true)}</p>
            <div className="space-y-1 text-xs border-y border-dashed py-3 my-3">
              {(selectedSale.items || []).map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>{it.name} ({it.qty}x)</span>
                  <span>{formatRupiah(it.sellPrice * it.qty)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-black text-sm mb-4">
              <span>TOTAL</span><span>{formatRupiah(selectedSale.total)}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => window.print()} className="flex-1 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold">Cetak</button>
              <button onClick={() => setSelectedSale(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODUL 8: KEUANGAN (KAS TUNAI VS BANK, LABA KOTOR/BERSIH, ARUS KAS)
// ============================================================================
function FinancePage({ sales, cashTransactions, sessionUser, addToast }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [txType, setTxType] = useState('out'); // in | out | transfer
  const [category, setCategory] = useState('Biaya Listrik');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState('Kas Tunai');
  const [description, setDescription] = useState('');

  const summary = useMemo(() => {
    let cashBal = 0;
    let bankBal = 0;
    let totalIn = 0;
    let totalOut = 0;
    let opEx = 0;

    const opCats = ['Biaya Listrik', 'Biaya Air', 'Biaya Sewa', 'Gaji Karyawan', 'Transportasi', 'Pengeluaran Operasional Lainnya'];

    cashTransactions.forEach((c) => {
      const amt = Number(c.amount || 0);
      if (c.account === 'Saldo Bank') {
        bankBal += c.type === 'in' ? amt : -amt;
      } else {
        cashBal += c.type === 'in' ? amt : -amt;
      }
      if (c.category !== 'Transfer Antar Rekening') {
        if (c.type === 'in') totalIn += amt;
        else totalOut += amt;
      }
      if (c.type === 'out' && opCats.includes(c.category)) opEx += amt;
    });

    const validSales = sales.filter((s) => s.status !== 'cancelled');
    const omzet = validSales.reduce((s, x) => s + Number(x.total || 0), 0);
    const hpp = validSales.reduce((s, x) => s + Number(x.totalCost || 0), 0);
    const grossProfit = omzet - hpp;
    const netProfit = grossProfit - opEx;

    return { cashBal, bankBal, totalIn, totalOut, omzet, grossProfit, opEx, netProfit };
  }, [cashTransactions, sales]);

  const handleAddCash = async (e) => {
    e.preventDefault();
    const amt = Number(amount);
    if (amt <= 0) return addToast('Nominal harus lebih dari 0.', 'warning');

    try {
      if (txType === 'transfer') {
        const refId = generateUniqueId('TRF');
        const targetAcc = account === 'Kas Tunai' ? 'Saldo Bank' : 'Kas Tunai';
        const batch = writeBatch(db);
        batch.set(docRef('cashTransactions', `${refId}_OUT`), {
          storeId: sessionUser.storeId, type: 'out', category: 'Transfer Antar Rekening',
          amount: amt, paymentMethod: 'Transfer', account, description: `Transfer ke ${targetAcc}: ${description}`,
          referenceId: refId, userName: sessionUser.name, createdAt: serverTimestamp()
        });
        batch.set(docRef('cashTransactions', `${refId}_IN`), {
          storeId: sessionUser.storeId, type: 'in', category: 'Transfer Antar Rekening',
          amount: amt, paymentMethod: 'Transfer', account: targetAcc, description: `Transfer dari ${account}: ${description}`,
          referenceId: refId, userName: sessionUser.name, createdAt: serverTimestamp()
        });
        await batch.commit();
        addToast('Transfer antar rekening dicatat (netral terhadap arus kas bersih).');
      } else {
        await addDoc(colRef('cashTransactions'), {
          storeId: sessionUser.storeId,
          type: txType,
          category,
          amount: amt,
          paymentMethod: account === 'Kas Tunai' ? 'Tunai' : 'Transfer Bank',
          account,
          description: description.trim() || category,
          userName: sessionUser.name,
          createdAt: serverTimestamp()
        });
        addToast('Catatan keuangan berhasil disimpan.');
      }
      setModalOpen(false);
      setAmount('');
      setDescription('');
    } catch (err) {
      addToast('Gagal menyimpan transaksi keuangan.', 'error');
    }
  };

  const chartData = [
    { name: 'Uang Masuk', nilai: summary.totalIn },
    { name: 'Uang Keluar', nilai: summary.totalOut },
    { name: 'Laba Kotor', nilai: Math.max(0, summary.grossProfit) },
    { name: 'Est. Laba Bersih', nilai: Math.max(0, summary.netProfit) }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-800">Manajemen Keuangan</h2>
          <p className="text-xs text-slate-500">Pemisahan jelas antara Omzet, Keuntungan Kotor/Bersih, Saldo Kas Tunai, dan Saldo Bank.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Catat Kas / Transfer
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-3xl border border-sky-100"><span className="text-xs text-slate-500">Saldo Kas (Tunai)</span><div className="text-lg font-black text-sky-700 mt-1">{formatRupiah(summary.cashBal)}</div></div>
        <div className="bg-white p-4 rounded-3xl border border-sky-100"><span className="text-xs text-slate-500">Saldo Bank (Transfer/QRIS)</span><div className="text-lg font-black text-indigo-700 mt-1">{formatRupiah(summary.bankBal)}</div></div>
        <div className="bg-white p-4 rounded-3xl border border-emerald-100"><span className="text-xs text-slate-500">Keuntungan Kotor (Omzet - HPP)</span><div className="text-lg font-black text-emerald-600 mt-1">{formatRupiah(summary.grossProfit)}</div></div>
        <div className="bg-white p-4 rounded-3xl border border-amber-100"><span className="text-xs text-slate-500">Est. Keuntungan Bersih</span><div className="text-lg font-black text-amber-700 mt-1">{formatRupiah(summary.netProfit)}</div></div>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 mb-3">Ringkasan Arus Kas & Profitabilitas</h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v) => formatRupiah(v)} />
              <Bar dataKey="nilai" fill="#0284c7" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-sky-100 font-bold text-sm text-slate-800">Riwayat Arus Kas</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-sky-800 font-bold">
              <tr>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">Akun</th>
                <th className="p-3">Deskripsi</th>
                <th className="p-3 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cashTransactions.slice(0, 30).map((c) => (
                <tr key={c.id}>
                  <td className="p-3">{formatTanggalID(c.createdAt, true)}</td>
                  <td className="p-3 font-semibold">{c.category}</td>
                  <td className="p-3">{c.account || 'Kas Tunai'}</td>
                  <td className="p-3 text-slate-500">{c.description}</td>
                  <td className={`p-3 text-right font-black ${c.type === 'in' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {c.type === 'in' ? '+' : '-'}{formatRupiah(c.amount)}
                  </td>
                </tr>
              ))}
              {cashTransactions.length === 0 && (
                <tr><td colSpan="5" className="p-6 text-center text-slate-400">Belum ada transaksi keuangan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleAddCash} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 text-xs">
            <h3 className="text-base font-black text-slate-800">Catat Transaksi Keuangan</h3>
            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" onClick={() => { setTxType('in'); setCategory('Modal Tambahan'); }} className={`py-2 rounded-xl font-bold ${txType === 'in' ? 'bg-emerald-500 text-white' : 'bg-slate-100'}`}>Uang Masuk</button>
              <button type="button" onClick={() => { setTxType('out'); setCategory('Biaya Listrik'); }} className={`py-2 rounded-xl font-bold ${txType === 'out' ? 'bg-rose-500 text-white' : 'bg-slate-100'}`}>Uang Keluar</button>
              <button type="button" onClick={() => setTxType('transfer')} className={`py-2 rounded-xl font-bold ${txType === 'transfer' ? 'bg-sky-500 text-white' : 'bg-slate-100'}`}>Transfer</button>
            </div>
            {txType !== 'transfer' && (
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                {txType === 'in' ? (
                  <>
                    <option>Penerimaan Pembayaran Piutang</option>
                    <option>Modal Tambahan</option>
                    <option>Pendapatan Lainnya</option>
                  </>
                ) : (
                  <>
                    <option>Biaya Listrik</option>
                    <option>Biaya Air</option>
                    <option>Biaya Sewa</option>
                    <option>Gaji Karyawan</option>
                    <option>Transportasi</option>
                    <option>Pengeluaran Operasional Lainnya</option>
                  </>
                )}
              </select>
            )}
            <select value={account} onChange={(e) => setAccount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
              <option value="Kas Tunai">{txType === 'transfer' ? 'Dari Kas Tunai → Saldo Bank' : 'Kas Tunai'}</option>
              <option value="Saldo Bank">{txType === 'transfer' ? 'Dari Saldo Bank → Kas Tunai' : 'Saldo Bank'}</option>
            </select>
            <input type="number" min="1" required placeholder="Nominal (Rp)" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            <input placeholder="Deskripsi / Keterangan" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold">Batal</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-sky-500 text-white font-bold">Simpan</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODUL 9: LAPORAN KOMPREHENSIF + EKSPOR CSV
// ============================================================================
function ReportsPage({ products, sales, purchases, movements, cashTransactions }) {
  const [tab, setTab] = useState('sales');

  const validSales = sales.filter((s) => s.status !== 'cancelled');
  const cancelledSales = sales.filter((s) => s.status === 'cancelled');

  const handleExport = () => {
    if (tab === 'sales') {
      exportToCSV('laporan_penjualan', ['No Transaksi', 'Tanggal', 'Kasir', 'Metode', 'Total', 'HPP', 'Laba Kotor'],
        validSales.map((s) => [s.invoiceNo, formatTanggalID(s.createdAt), s.cashierName, s.paymentMethod, s.total, s.totalCost, Number(s.total) - Number(s.totalCost)]));
    } else if (tab === 'inventory') {
      exportToCSV('laporan_persediaan', ['SKU', 'Produk', 'Stok', 'Harga Modal', 'Nilai Persediaan'],
        products.map((p) => [p.sku, p.name, p.stock, p.costPrice, Number(p.stock) * Number(p.costPrice)]));
    } else if (tab === 'movements') {
      exportToCSV('laporan_pergerakan_stok', ['Tanggal', 'Produk', 'Tipe', 'Perubahan', 'Alasan', 'Petugas'],
        movements.map((m) => [formatTanggalID(m.createdAt, true), m.productName, m.type, m.qtyChange, m.reason, m.userName]));
    } else {
      exportToCSV('laporan_pembatalan', ['No Transaksi', 'Tanggal', 'Total', 'Dibatalkan Oleh'],
        cancelledSales.map((s) => [s.invoiceNo, formatTanggalID(s.createdAt), s.total, s.cancelledBy || '-']));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-800">Laporan Terpadu</h2>
          <p className="text-xs text-slate-500">Data konsisten langsung dari Cloud Firestore dan siap diekspor ke CSV.</p>
        </div>
        <button onClick={handleExport} className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5">
          <Download className="w-4 h-4" /> Ekspor CSV Tab Aktif
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'sales', label: 'Penjualan & Laba' },
          { id: 'inventory', label: 'Nilai Persediaan' },
          { id: 'movements', label: 'Stok Masuk & Keluar' },
          { id: 'cancelled', label: `Pembatalan (${cancelledSales.length})` }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${tab === t.id ? 'bg-sky-500 text-white' : 'bg-white border border-sky-200 text-slate-600'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'sales' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-sky-50 text-sky-800 font-bold">
                <tr><th className="p-3">Invoice</th><th className="p-3">Tanggal</th><th className="p-3">Omzet</th><th className="p-3">HPP</th><th className="p-3">Laba Kotor</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {validSales.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-bold">{s.invoiceNo}</td>
                    <td className="p-3">{formatTanggalID(s.createdAt)}</td>
                    <td className="p-3 font-bold">{formatRupiah(s.total)}</td>
                    <td className="p-3">{formatRupiah(s.totalCost)}</td>
                    <td className="p-3 font-bold text-emerald-600">{formatRupiah(Number(s.total) - Number(s.totalCost))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'inventory' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-sky-50 text-sky-800 font-bold">
                <tr><th className="p-3">Produk</th><th className="p-3">Stok</th><th className="p-3">Modal/Unit</th><th className="p-3">Total Nilai Persediaan</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-bold">{p.name}</td>
                    <td className="p-3">{p.stock} {p.unit}</td>
                    <td className="p-3">{formatRupiah(p.costPrice)}</td>
                    <td className="p-3 font-bold text-sky-700">{formatRupiah(Number(p.stock) * Number(p.costPrice))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'movements' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-sky-50 text-sky-800 font-bold">
                <tr><th className="p-3">Waktu</th><th className="p-3">Produk</th><th className="p-3">Perubahan</th><th className="p-3">Alasan</th><th className="p-3">Petugas</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.slice(0, 40).map((m) => (
                  <tr key={m.id}>
                    <td className="p-3">{formatTanggalID(m.createdAt, true)}</td>
                    <td className="p-3 font-bold">{m.productName}</td>
                    <td className={`p-3 font-black ${m.qtyChange > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange}</td>
                    <td className="p-3">{m.reason}</td>
                    <td className="p-3">{m.userName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'cancelled' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-sky-50 text-sky-800 font-bold">
                <tr><th className="p-3">Invoice</th><th className="p-3">Tanggal</th><th className="p-3">Total</th><th className="p-3">Dibatalkan Oleh</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cancelledSales.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-bold text-rose-600">{s.invoiceNo}</td>
                    <td className="p-3">{formatTanggalID(s.createdAt, true)}</td>
                    <td className="p-3">{formatRupiah(s.total)}</td>
                    <td className="p-3">{s.cancelledBy || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODUL 10: PENGATURAN & MODE DEMO (KHUSUS OWNER — 20 PRODUK WARUNG + SUSUGO)
// ============================================================================
function SettingsPage({ storeProfile, sessionUser, addToast, setConfirmState }) {
  const [profile, setProfile] = useState(storeProfile);
  const [demoLoading, setDemoLoading] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [staffForm, setStaffForm] = useState({ name: '', email: '', password: '', role: 'kasir' });
  const [savingStaff, setSavingStaff] = useState(false);

  useEffect(() => {
    if (sessionUser.role !== 'owner') return;
    const unsub = onSnapshot(
      colRef('users'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((u) => u.storeId === sessionUser.storeId);
        setStaffList(list);
      },
      (err) => console.error('Error listening users:', err)
    );
    return () => unsub();
  }, [sessionUser]);

  const handleAddStaff = async (e) => {
    e.preventDefault();
    const normalizedEmail = staffForm.email.trim().toLowerCase();
    if (!staffForm.name.trim() || !normalizedEmail || staffForm.password.length < 6) {
      return addToast('Isi nama, Gmail valid, dan password minimal 6 karakter.', 'warning');
    }
    const dup = staffList.find((u) => (u.email || '').trim().toLowerCase() === normalizedEmail);
    if (dup) return addToast('Gmail ini sudah terdaftar di daftar akun toko.', 'error');

    setSavingStaff(true);
    try {
      const uid = generateUniqueId('STF');
      await setDoc(docRef('users', uid), {
        uid,
        name: staffForm.name.trim(),
        email: normalizedEmail,
        password: staffForm.password,
        role: staffForm.role,
        storeId: sessionUser.storeId,
        createdAt: serverTimestamp()
      });
      addToast(`Akun ${normalizedEmail} (${ROLES[staffForm.role].label}) berhasil didaftarkan dan siap login!`);
      setStaffForm({ name: '', email: '', password: '', role: 'kasir' });
    } catch (err) {
      addToast('Gagal mendaftarkan akun staf.', 'error');
    } finally {
      setSavingStaff(false);
    }
  };

  const handleDeleteStaff = (u) => {
    setConfirmState({
      isOpen: true,
      title: `Hapus Akses ${u.name}?`,
      message: `Akun ${u.email} tidak akan bisa login lagi ke toko ini.`,
      danger: true,
      confirmText: 'Ya, Hapus Akun',
      onCancel: () => setConfirmState({ isOpen: false }),
      onConfirm: async () => {
        await deleteDoc(docRef('users', u.id));
        addToast(`Akun ${u.email} dihapus.`);
        setConfirmState({ isOpen: false });
      }
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    await setDoc(docRef('settings', sessionUser.storeId), {
      storeId: sessionUser.storeId,
      ...profile,
      updatedAt: serverTimestamp()
    });
    addToast('Pengaturan profil warung berhasil disimpan.');
  };

  const handleSeedDemo = async () => {
    if (sessionUser.role !== 'owner') return;
    setDemoLoading(true);
    try {
      const batch = writeBatch(db);
      const sId = sessionUser.storeId;

      const demoCats = ['Minuman SusuGo', 'Sembako', 'Mi & Instan', 'Makanan Ringan', 'Kebutuhan Rumah'];
      demoCats.forEach((name, idx) => {
        batch.set(docRef('categories', `demo-cat-${idx}`), { storeId: sId, name, isDemo: true, createdAt: serverTimestamp() });
      });

      const demoSups = [
        { id: 'demo-sup-1', name: 'Peternakan SusuGo Segar', contact: 'Pak Hendra', phone: '0812-1111-2222', address: 'Lembang, Bandung' },
        { id: 'demo-sup-2', name: 'PT Sumber Makmur Sembako', contact: 'Ibu Ratna', phone: '0813-3333-4444', address: 'Cakung, Jakarta Timur' },
        { id: 'demo-sup-3', name: 'CV Jajanan Nusantara', contact: 'Mas Dedi', phone: '0856-5555-6666', address: 'Bekasi Barat' },
        { id: 'demo-sup-4', name: 'Distribusi Kebersihan Jaya', contact: 'Ibu Yuli', phone: '0818-7777-8888', address: 'Pulogadung, Jakarta' }
      ];
      demoSups.forEach((s) => batch.set(docRef('suppliers', s.id), { storeId: sId, ...s, isDemo: true, createdAt: serverTimestamp() }));

      const demoProducts = [
        { sku: 'SG-001', name: 'SusuGo Original Botol 250ml', cat: 'Minuman SusuGo', unit: 'botol', cost: 7000, sell: 12000, stock: 36, min: 10 },
        { sku: 'SG-002', name: 'SusuGo Kopi Aren Cup 300ml', cat: 'Minuman SusuGo', unit: 'cup', cost: 8000, sell: 15000, stock: 28, min: 10 },
        { sku: 'SG-003', name: 'SusuGo Cokelat Belgian 250ml', cat: 'Minuman SusuGo', unit: 'botol', cost: 7500, sell: 13000, stock: 22, min: 10 },
        { sku: 'SG-004', name: 'SusuGo Matcha Latte 250ml', cat: 'Minuman SusuGo', unit: 'botol', cost: 8000, sell: 14000, stock: 4, min: 8 },
        { sku: 'SG-005', name: 'Air Mineral 600ml', cat: 'Minuman SusuGo', unit: 'botol', cost: 2200, sell: 4000, stock: 48, min: 12 },
        { sku: 'SG-006', name: 'Indomie Goreng Original', cat: 'Mi & Instan', unit: 'pcs', cost: 2600, sell: 3500, stock: 60, min: 15 },
        { sku: 'SG-007', name: 'Indomie Kuah Soto Mie', cat: 'Mi & Instan', unit: 'pcs', cost: 2500, sell: 3500, stock: 40, min: 15 },
        { sku: 'SG-008', name: 'Kopi Sachet Kapal Api Mix', cat: 'Mi & Instan', unit: 'pak', cost: 12000, sell: 16000, stock: 18, min: 5 },
        { sku: 'SG-009', name: 'Teh Celup SariWangi 25s', cat: 'Mi & Instan', unit: 'pak', cost: 5500, sell: 7500, stock: 20, min: 5 },
        { sku: 'SG-010', name: 'Beras Premium Pandan Wangi 5kg', cat: 'Sembako', unit: 'pak', cost: 68000, sell: 78000, stock: 12, min: 4 },
        { sku: 'SG-011', name: 'Telur Ayam Negeri', cat: 'Sembako', unit: 'kg', cost: 25000, sell: 29000, stock: 15, min: 5 },
        { sku: 'SG-012', name: 'Gula Pasir Gulaku 1kg', cat: 'Sembako', unit: 'kg', cost: 15500, sell: 18000, stock: 24, min: 6 },
        { sku: 'SG-013', name: 'Minyak Goreng Bimoli 1L', cat: 'Sembako', unit: 'pcs', cost: 16500, sell: 19500, stock: 3, min: 8 },
        { sku: 'SG-014', name: 'Tepung Terigu Segitiga Biru 1kg', cat: 'Sembako', unit: 'kg', cost: 11500, sell: 14000, stock: 14, min: 5 },
        { sku: 'SG-015', name: 'Chitato Sapi Panggang 68g', cat: 'Makanan Ringan', unit: 'pcs', cost: 8500, sell: 11500, stock: 20, min: 6 },
        { sku: 'SG-016', name: 'Biskuit Roma Kelapa 300g', cat: 'Makanan Ringan', unit: 'pak', cost: 9000, sell: 12000, stock: 16, min: 5 },
        { sku: 'SG-017', name: 'Roti Tawar Kupas Susu', cat: 'Makanan Ringan', unit: 'pak', cost: 12000, sell: 16000, stock: 2, min: 5 },
        { sku: 'SG-018', name: 'Sabun Mandi Lifebuoy 85g', cat: 'Kebutuhan Rumah', unit: 'pcs', cost: 3500, sell: 5000, stock: 30, min: 10 },
        { sku: 'SG-019', name: 'Detergen Rinso Anti Noda 770g', cat: 'Kebutuhan Rumah', unit: 'pak', cost: 21000, sell: 26000, stock: 10, min: 4 },
        { sku: 'SG-020', name: 'Sabun Cuci Piring Sunlight 650ml', cat: 'Kebutuhan Rumah', unit: 'pcs', cost: 13000, sell: 16500, stock: 14, min: 5 }
      ];
      demoProducts.forEach((p, idx) => {
        batch.set(docRef('products', `demo-prod-${idx + 1}`), {
          storeId: sId, name: p.name, sku: p.sku, barcode: `899100${1000 + idx}`,
          category: p.cat, unit: p.unit, costPrice: p.cost, sellPrice: p.sell,
          stock: p.stock, minStock: p.min, isActive: true, isDemo: true, createdAt: serverTimestamp()
        });
      });

      // Contoh 3 Transaksi Penjualan Demo + Kas Masuk
      const demoSales = [
        { id: 'DEMO-TRX-01', total: 54000, cost: 31000, method: 'QRIS', items: [{ productId: 'demo-prod-1', name: 'SusuGo Original Botol 250ml', category: 'Minuman SusuGo', qty: 2, sellPrice: 12000, costPrice: 7000 }, { productId: 'demo-prod-2', name: 'SusuGo Kopi Aren Cup 300ml', category: 'Minuman SusuGo', qty: 2, sellPrice: 15000, costPrice: 8000 }] },
        { id: 'DEMO-TRX-02', total: 107000, cost: 93000, method: 'Tunai', items: [{ productId: 'demo-prod-10', name: 'Beras Premium Pandan Wangi 5kg', category: 'Sembako', qty: 1, sellPrice: 78000, costPrice: 68000 }, { productId: 'demo-prod-11', name: 'Telur Ayam Negeri', category: 'Sembako', qty: 1, sellPrice: 29000, costPrice: 25000 }] },
        { id: 'DEMO-TRX-03', total: 42000, cost: 28000, method: 'Tunai', items: [{ productId: 'demo-prod-6', name: 'Indomie Goreng Original', category: 'Mi & Instan', qty: 6, sellPrice: 3500, costPrice: 2600 }, { productId: 'demo-prod-1', name: 'SusuGo Original Botol 250ml', category: 'Minuman SusuGo', qty: 1, sellPrice: 12000, costPrice: 7000 }] }
      ];
      demoSales.forEach((s) => {
        batch.set(docRef('sales', s.id), {
          storeId: sId, invoiceNo: s.id, items: s.items, subtotal: s.total, discount: 0,
          total: s.total, totalCost: s.cost, paymentMethod: s.method, cashReceived: s.total, change: 0,
          status: 'completed', cashierName: sessionUser.name, isDemo: true, createdAt: serverTimestamp()
        });
        batch.set(docRef('cashTransactions', `CASH_${s.id}`), {
          storeId: sId, type: 'in', category: 'Penjualan POS', amount: s.total,
          paymentMethod: s.method, account: s.method === 'Tunai' ? 'Kas Tunai' : 'Saldo Bank',
          description: `Penjualan Demo ${s.id}`, referenceId: s.id, userName: sessionUser.name, isDemo: true, createdAt: serverTimestamp()
        });
      });

      // Modal Awal & Biaya Listrik Demo
      batch.set(docRef('cashTransactions', 'DEMO-CASH-MODAL'), {
        storeId: sId, type: 'in', category: 'Modal Tambahan', amount: 2500000,
        paymentMethod: 'Tunai', account: 'Kas Tunai', description: 'Modal Kas Awal Demo', isDemo: true, createdAt: serverTimestamp()
      });
      batch.set(docRef('cashTransactions', 'DEMO-CASH-LISTRIK'), {
        storeId: sId, type: 'out', category: 'Biaya Listrik', amount: 150000,
        paymentMethod: 'Transfer Bank', account: 'Saldo Bank', description: 'Token Listrik Warung (Demo)', isDemo: true, createdAt: serverTimestamp()
      });

      await batch.commit();
      addToast('20 Produk Warung & SusuGo, 4 Supplier, dan transaksi demo berhasil dimuat!');
    } catch (err) {
      addToast('Gagal mengisi data demo.', 'error');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleClearDemo = () => {
    setConfirmState({
      isOpen: true,
      title: 'Bersihkan Semua Data Demo?',
      message: 'Hanya dokumen bertanda isDemo: true yang akan dihapus. Data asli transaksi Anda tetap aman.',
      danger: true,
      confirmText: 'Ya, Bersihkan Demo',
      onCancel: () => setConfirmState({ isOpen: false }),
      onConfirm: async () => {
        setDemoLoading(true);
        try {
          const cols = ['products', 'categories', 'suppliers', 'sales', 'purchases', 'inventoryMovements', 'cashTransactions', 'supplierPayments'];
          const batch = writeBatch(db);
          for (const c of cols) {
            const snap = await getDocs(colRef(c));
            snap.docs.forEach((d) => {
              if (d.data().isDemo === true && d.data().storeId === sessionUser.storeId) {
                batch.delete(d.ref);
              }
            });
          }
          await batch.commit();
          addToast('Semua data demo berhasil dibersihkan.');
        } catch (err) {
          addToast('Gagal membersihkan data demo.', 'error');
        } finally {
          setDemoLoading(false);
          setConfirmState({ isOpen: false });
        }
      }
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-black text-slate-800">Pengaturan Warung & Mode Demo</h2>
        <p className="text-xs text-slate-500">Kelola identitas struk SusuGo, metode pencatatan HPP, dan data demo.</p>
      </div>

      <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-3 text-xs">
        <h3 className="text-sm font-bold text-slate-800">Profil Warung SusuGo</h3>
        <div>
          <label className="font-bold text-slate-600 block mb-1">Nama Warung</label>
          <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>
        <div>
          <label className="font-bold text-slate-600 block mb-1">Alamat</label>
          <input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>
        <div>
          <label className="font-bold text-slate-600 block mb-1">Footer Struk Belanja</label>
          <input value={profile.receiptFooter} onChange={(e) => setProfile({ ...profile, receiptFooter: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold">Simpan Profil</button>
      </form>

      <div className="bg-sky-50 rounded-3xl p-5 border border-sky-200 text-xs space-y-2">
        <h3 className="text-sm font-bold text-sky-900">Metode Pencatatan Harga Modal (HPP)</h3>
        <p className="text-sky-800 leading-relaxed">
          SusuGo menggunakan metode <b>Harga Modal Tersimpan per Item Transaksi (Snapshot Cost)</b>. Setiap kali penjualan terjadi di POS, harga modal produk saat itu langsung dikunci pada dokumen transaksi sehingga perubahan harga modal di masa depan tidak merusak perhitungan laba kotor historis.
        </p>
      </div>

      {sessionUser.role === 'owner' && (
        <div className="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-600" />
            <div>
              <h3 className="text-sm font-black text-slate-800">Manajemen Akun & Gmail Staf</h3>
              <p className="text-xs text-slate-500">Daftarkan email Gmail Admin/Kasir agar mereka bisa langsung masuk memakai Gmail tersebut.</p>
            </div>
          </div>

          <form onSubmit={handleAddStaff} className="grid sm:grid-cols-2 gap-2.5 text-xs">
            <input
              required
              placeholder="Nama Lengkap"
              value={staffForm.name}
              onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="email"
              required
              placeholder="Email / Gmail Staf"
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min. 6 karakter)"
              value={staffForm.password}
              onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200"
            />
            <div className="flex gap-2">
              <select
                value={staffForm.role}
                onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-semibold"
              >
                <option value="kasir">Kasir</option>
                <option value="admin">Admin</option>
                <option value="owner">Owner</option>
              </select>
              <button
                type="submit"
                disabled={savingStaff}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold flex items-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" /> Tambah
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
            {staffList.map((u) => (
              <div key={u.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-800">{u.name}</div>
                  <div className="text-[11px] text-slate-500">{u.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${ROLES[u.role]?.color || 'bg-slate-100'}`}>
                    {ROLES[u.role]?.label || u.role}
                  </span>
                  {u.email !== sessionUser.email && (
                    <button onClick={() => handleDeleteStaff(u)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {staffList.length === 0 && (
              <p className="text-xs text-slate-400 py-2">Belum ada akun staf terdaftar.</p>
            )}
          </div>
        </div>
      )}

      {sessionUser.role === 'owner' && (
        <div className="bg-white rounded-3xl p-5 border border-amber-200 shadow-xs space-y-3">
          <div className="flex items-center gap-3">
            <CuteCowMascot className="w-16 h-14 shrink-0" />
            <div>
              <h3 className="text-sm font-black text-slate-800">Mode Demo (Khusus Owner)</h3>
              <p className="text-xs text-slate-500">Isi 20 produk warung Indonesia (termasuk varian SusuGo), 5 kategori, 4 supplier, dan contoh transaksi untuk langsung melihat grafik.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={demoLoading} onClick={handleSeedDemo} className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 text-xs font-black flex items-center gap-1.5 disabled:opacity-50">
              <Sparkles className="w-4 h-4" /> {demoLoading ? 'Memproses...' : 'Isi Data Demo'}
            </button>
            <button disabled={demoLoading} onClick={handleClearDemo} className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
              <Trash2 className="w-4 h-4" /> Bersihkan Data Demo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}