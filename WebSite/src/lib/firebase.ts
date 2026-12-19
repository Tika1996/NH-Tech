import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, addDoc, setDoc, doc, Timestamp, getDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

function getConfig() {
  if (firebaseConfig.apiKey && firebaseConfig.projectId) return firebaseConfig;

  try {
    const stored = localStorage.getItem('nhtech_firebase_config');
    if (stored) {
      const config = JSON.parse(stored);
      if (config.apiKey && config.projectId) return config;
    }
  } catch { /* ignore */ }

  return {
    apiKey: firebaseConfig.apiKey || 'AIzaSyDemoDummyKeyForAppStartup12345',
    authDomain: firebaseConfig.authDomain || 'demo-nhtech.firebaseapp.com',
    projectId: firebaseConfig.projectId || 'demo-nhtech',
    storageBucket: firebaseConfig.storageBucket || 'demo-nhtech.appspot.com',
    messagingSenderId: firebaseConfig.messagingSenderId || '123456789012',
    appId: firebaseConfig.appId || '1:123456789012:web:demo1234567890',
  };
}

function isRealFirebaseConfigured(config: ReturnType<typeof getConfig>): boolean {
  return !!(
    config.apiKey &&
    config.projectId &&
    config.projectId !== 'demo-nhtech'
  );
}

const app = initializeApp(getConfig());
export const db = getFirestore(app);

// ============================================================
// CATALOG TYPES (Sanitized public projections — no purchasePrice)
// ============================================================
export interface WebsiteLaptop {
  id: string;
  name: { fr: string; ar: string };
  brand: string;
  category: string;
  price: number;
  stock: number;
  specs: {
    cpu: string;
    ram: string;
    ssd: string;
    gpu: string;
    screen: string;
  };
  condition: string;
  warrantyMonths: number;
  image: string;
  galleryImages?: string[];
  videoUrl?: string;
  publishedOnWebsite: boolean;
}

export interface WebsitePiece {
  id: string;
  name: string;
  ref: string;
  category: string;
  categoryLabel: string;
  brand: string;
  price: number;
  stock: number;
  specsShort: string;
  image: string;
  galleryImages?: string[];
  videoUrl?: string;
  publishedOnWebsite: boolean;
}

// ============================================================
// CACHE: Laptops & Pieces Catalog (30-minute TTL)
// ============================================================
interface CatalogCacheEntry<T> {
  data: T;
  timestamp: number;
}

const CATALOG_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

let _cachedLaptops: CatalogCacheEntry<WebsiteLaptop[]> | null = null;
let _cachedPieces: CatalogCacheEntry<WebsitePiece[]> | null = null;

function loadFromSessionCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed: CatalogCacheEntry<T> = JSON.parse(raw);
    if (Date.now() - parsed.timestamp < CATALOG_CACHE_TTL_MS && Array.isArray(parsed.data) && parsed.data.length > 0) {
      return parsed.data;
    }
  } catch { /* ignore */ }
  return null;
}

function saveToSessionCache<T>(key: string, data: T) {
  try {
    const serialized = JSON.stringify({ data, timestamp: Date.now() } as CatalogCacheEntry<T>);
    localStorage.setItem(key, serialized);
    sessionStorage.setItem(key, serialized);
  } catch { /* ignore */ }
}

export async function getPublishedLaptops(forceRefresh = false): Promise<WebsiteLaptop[]> {
  if (!forceRefresh) {
    if (_cachedLaptops && (Date.now() - _cachedLaptops.timestamp < CATALOG_CACHE_TTL_MS)) {
      return _cachedLaptops.data;
    }
    const sessionData = loadFromSessionCache<WebsiteLaptop[]>('nhtech_cached_laptops');
    if (sessionData && sessionData.length > 0) {
      _cachedLaptops = { data: sessionData, timestamp: Date.now() };
      return sessionData;
    }
  }

  try {
    const config = getConfig();
    if (isRealFirebaseConfigured(config)) {
      const snapshot = await getDocs(collection(db, 'public_laptops'));
      const results = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as WebsiteLaptop))
        .filter(l => l.publishedOnWebsite !== false && (l.stock ?? 0) > 0);

      _cachedLaptops = { data: results, timestamp: Date.now() };
      saveToSessionCache('nhtech_cached_laptops', results);
      return results;
    }
  } catch (error) {
    console.warn('[WEBSITE] Error fetching public laptops:', error);
  }
  return [];
}

export async function getPublishedPieces(forceRefresh = false): Promise<WebsitePiece[]> {
  if (!forceRefresh) {
    if (_cachedPieces && (Date.now() - _cachedPieces.timestamp < CATALOG_CACHE_TTL_MS)) {
      return _cachedPieces.data;
    }
    const sessionData = loadFromSessionCache<WebsitePiece[]>('nhtech_cached_pieces');
    if (sessionData && sessionData.length > 0) {
      _cachedPieces = { data: sessionData, timestamp: Date.now() };
      return sessionData;
    }
  }

  try {
    const config = getConfig();
    if (isRealFirebaseConfigured(config)) {
      const snapshot = await getDocs(collection(db, 'public_pieces'));
      const results = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as WebsitePiece))
        .filter(p => p.publishedOnWebsite !== false && (p.stock ?? 0) > 0);

      _cachedPieces = { data: results, timestamp: Date.now() };
      saveToSessionCache('nhtech_cached_pieces', results);
      return results;
    }
  } catch (error) {
    console.warn('[WEBSITE] Error fetching public pieces:', error);
  }
  return [];
}

// ============================================================
// WRITE: Submit a web order (laptop or piece)
// ============================================================
export interface WebOrderItem {
  productId: string;
  productName: string;
  productType: 'laptop' | 'piece';
  quantity: number;
  unitPrice: number;
  image?: string;
}

export interface WebOrderData {
  items?: WebOrderItem[];

  // Single-item backward compatibility
  productId?: string;
  productName?: string;
  productType?: 'laptop' | 'piece';
  quantity?: number;
  unitPrice?: number;

  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress?: string;
  shippingFee?: number;
  notes?: string;
}

function generateCollisionFreeOrderId(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `CMD-${year}-${suffix}`;
}

export async function submitWebOrder(data: WebOrderData): Promise<string> {
  const orderItems: WebOrderItem[] = data.items && data.items.length > 0
    ? data.items
    : (data.productId ? [{
        productId: data.productId,
        productName: data.productName || 'Article NH TECH',
        productType: data.productType || 'piece',
        quantity: data.quantity || 1,
        unitPrice: data.unitPrice || 0,
      }] : []);

  if (orderItems.length === 0) {
    throw new Error('Votre panier est vide.');
  }

  const itemsTotal = orderItems.reduce((s, i) => s + Number(i.unitPrice || 0) * Number(i.quantity || 1), 0);
  const shippingFee = Number(data.shippingFee || 0);
  const totalAmount = itemsTotal + shippingFee;

  const orderId = generateCollisionFreeOrderId();
  const config = getConfig();
  const now = new Date();
  const dateStr = now.toLocaleDateString('fr-FR');
  const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  // Read-only stock verification against public catalog projections
  if (isRealFirebaseConfigured(config)) {
    try {
      for (const item of orderItems) {
        if (!item.productId) continue;
        const collectionName = item.productType === 'laptop' ? 'public_laptops' : 'public_pieces';
        const docSnap = await getDoc(doc(db, collectionName, item.productId));

        if (docSnap.exists()) {
          const productData = docSnap.data();
          const currentStock = Number(productData.stock ?? 0);
          if (item.quantity > currentStock) {
            throw new Error(`Rupture de stock pour "${item.productName}" ! Stock disponible: ${currentStock}`);
          }
        }
      }
    } catch (error: any) {
      if (error?.message && error.message.includes('Rupture de stock')) {
        throw error;
      }
      console.warn('[WEBSITE] Order stock check notice:', error);
    }
  }

  // Strictly match firestore.rules `orders` create schema
  const orderDoc = {
    id: orderId,
    customerName: data.customerName.trim(),
    customerPhone: data.customerPhone.trim(),
    customerEmail: (data.customerEmail || '').trim(),
    customerAddress: (data.customerAddress || 'Alger').trim(),
    customerWilaya: (data.customerAddress || 'Alger').trim(),
    items: orderItems,
    shippingFee,
    totalAmount,
    status: 'pending' as const,
    source: 'website' as const,
    notes: (data.notes || '').trim(),
    dateStr,
    timeStr,
  };

  if (isRealFirebaseConfigured(config)) {
    try {
      await setDoc(doc(db, 'orders', orderId), {
        ...orderDoc,
        createdAt: Timestamp.now(),
      });
      return orderId;
    } catch (error) {
      console.warn('[WEBSITE] Order submission failed, saving locally:', error);
    }
  }

  // Local fallback when offline / demo
  const localOrders = JSON.parse(localStorage.getItem('nhtech_website_orders') || '[]');
  localOrders.push({ ...orderDoc, createdAt: now.toISOString() });
  localStorage.setItem('nhtech_website_orders', JSON.stringify(localOrders));
  return orderId;
}

// ============================================================
// WRITE: Contact Message & Newsletter
// ============================================================
export interface ContactMessageInput {
  name: string;
  email?: string;
  phone: string;
  subject: string;
  message: string;
}

export async function submitContactMessage(form: ContactMessageInput): Promise<void> {
  const config = getConfig();
  if (!isRealFirebaseConfigured(config)) {
    throw new Error('Firebase non configuré');
  }
  const now = new Date();
  await addDoc(collection(db, 'contact_messages'), {
    name: form.name.trim(),
    email: (form.email || '').trim(),
    phone: form.phone.trim(),
    subject: (form.subject || 'devis_pc').trim(),
    message: form.message.trim(),
    status: 'unread',
    createdAt: Timestamp.now(),
    dateStr: now.toLocaleDateString('fr-FR'),
    timeStr: now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
  });
}

export async function subscribeNewsletter(email: string, lang = 'fr'): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
    throw new Error('Adresse email invalide');
  }
  const config = getConfig();
  if (!isRealFirebaseConfigured(config)) {
    throw new Error('Service indisponible hors connexion');
  }
  await addDoc(collection(db, 'newsletter_subscribers'), {
    email: normalized,
    lang: (lang || 'fr').slice(0, 10),
    createdAt: Timestamp.now(),
  });
}

// ============================================================
// TRACKING: Suivi de Livraison Web (reads public_orders/{code} only)
// ============================================================

export interface TrackingHistoryItem {
  status: string;
  statusLabel: string;
  dateStr: string;
  timeStr: string;
  note?: string;
  completed: boolean;
}

export interface TrackingDeliveryResult {
  id: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  wilaya?: string;
  commune?: string;
  productName?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount?: number;
  trackingNumber?: string;
  shippingCompany?: string;
  shippingType?: string;
  status: 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled' | string;
  statusLabel: string;
  statusLabelAr?: string;
  statusLabelEn?: string;
  statusColor: string;
  dateStr: string;
  history?: TrackingHistoryItem[];
}

export function maskAddress(address?: string): string {
  if (!address) return 'Confidentiel';
  const parts = address.split('-');
  if (parts.length >= 2) {
    const wilaya = parts[0].trim();
    return `${wilaya} — (Adresse masquée par sécurité 🔒)`;
  }
  const words = address.split(' ');
  if (words.length > 0 && words[0].length >= 2) {
    return `${words[0]} — (Quartier/Rue masqué 🔒)`;
  }
  return 'Zone confidentielle 🔒';
}

export function maskPhone(phone?: string): string {
  if (!phone) return '•• •• •• ••';
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 4) return '••••••••';
  if (clean.length < 8) return '•••• ' + clean.slice(-4);
  return clean.slice(0, 4) + ' •• •• ' + clean.slice(-2);
}

export async function trackDeliveryPackage(code: string, phone: string): Promise<TrackingDeliveryResult | null> {
  const cleanCode = (code || '').trim().toUpperCase();
  const cleanPhone = (phone || '').replace(/\D/g, '');

  if (!cleanCode || cleanPhone.length < 4) return null;

  try {
    const config = getConfig();
    if (isRealFirebaseConfigured(config)) {
      const directSnap = await getDoc(doc(db, 'public_orders', cleanCode));
      if (directSnap.exists()) {
        const data = directSnap.data() || {};
        const phoneLast4 = String(data.phoneLast4 || '').replace(/\D/g, '');
        if (!phoneLast4 || !cleanPhone.endsWith(phoneLast4)) {
          return null;
        }

        const rawStatus = data.status || 'pending';
        const statusMap: Record<string, { fr: string; ar: string; en: string; color: string }> = {
          pending: { fr: 'Commande reçue — En cours de préparation par l\'équipe NH TECH', ar: 'تم استلام الطلب — تجهيز الطرد', en: 'Order received — Being prepared by NH TECH', color: '#F59E0B' },
          confirmed: { fr: 'Commande confirmée — En cours d\'emballage & prêt pour expédition', ar: 'تم تأكيد الطلب — قيد التغليف', en: 'Order confirmed — Packing & ready to ship', color: '#3B82F6' },
          shipping: { fr: 'En cours de livraison avec le livreur / transporteur', ar: 'قيد التوصيل مع الموزع', en: 'Out for delivery with carrier', color: '#00F0FF' },
          delivered: { fr: 'Colis livré avec succès à destination', ar: 'تم تسليم الطرد بنجاح', en: 'Package successfully delivered', color: '#10B981' },
          cancelled: { fr: 'Commande annulée', ar: 'طلب ملغى', en: 'Order cancelled', color: '#EF4444' },
          returned: { fr: 'Commande retournée / remboursée', ar: 'طلب مسترجَع', en: 'Order returned / refunded', color: '#EF4444' },
        };

        const statusInfo = statusMap[rawStatus] || { fr: 'En cours de traitement', ar: 'قيد المعالجة', en: 'In progress', color: '#3B82F6' };
        const orderDate = data.dateStr || new Date().toLocaleDateString('fr-FR');
        const orderTime = data.timeStr || '10:00';

        const isStep2Done = ['confirmed', 'shipping', 'delivered'].includes(rawStatus);
        const isStep3Done = ['shipping', 'delivered'].includes(rawStatus);
        const isStep4Done = rawStatus === 'delivered';

        const rawHistory = Array.isArray(data.history) ? data.history : [];
        const historyList: TrackingHistoryItem[] = rawHistory.length > 0 ? rawHistory.map((h: any) => ({
          status: h.status || 'pending',
          statusLabel: typeof h.statusLabel === 'object' ? (h.statusLabel?.fr || h.statusLabel?.ar || 'Statut') : (h.statusLabel || 'Statut'),
          dateStr: h.dateStr || orderDate,
          timeStr: h.timeStr || orderTime,
          note: h.note || '',
          completed: true,
        })) : [
          {
            status: 'pending',
            statusLabel: 'Commande reçue & enregistrée par le système',
            dateStr: orderDate,
            timeStr: orderTime,
            completed: true,
          },
          {
            status: 'confirmed',
            statusLabel: 'Commande confirmée — En cours de préparation & emballage',
            dateStr: isStep2Done ? orderDate : 'En attente',
            timeStr: isStep2Done ? orderTime : '',
            completed: isStep2Done,
          },
          {
            status: 'shipping',
            statusLabel: `Expédiée avec le transporteur (${data.shippingCompany || 'Yalidine Express'})`,
            dateStr: isStep3Done ? orderDate : 'En attente',
            timeStr: isStep3Done ? orderTime : '',
            completed: isStep3Done,
          },
          {
            status: 'delivered',
            statusLabel: 'Colis livré avec succès à destination',
            dateStr: isStep4Done ? orderDate : 'En attente',
            timeStr: isStep4Done ? orderTime : '',
            completed: isStep4Done,
          },
        ];

        const firstItem = Array.isArray(data.items) && data.items.length > 0 ? data.items[0] : null;
        return {
          id: data.id || directSnap.id,
          customerName: 'Client Confidentiel 🔒',
          customerPhone: maskPhone(cleanPhone),
          customerAddress: data.maskedAddress || 'Zone confidentielle 🔒',
          productName: data.productName || firstItem?.productName || firstItem?.name || 'Article Informatique NH TECH',
          quantity: data.quantity || firstItem?.quantity || 1,
          unitPrice: data.unitPrice || firstItem?.unitPrice || firstItem?.price || data.totalAmount || 0,
          totalAmount: data.totalAmount || 0,
          trackingNumber: 'Masqué par sécurité 🔒',
          shippingCompany: data.shippingCompany || 'Yalidine Express',
          shippingType: data.shippingType || 'Livraison à Domicile',
          status: rawStatus,
          statusLabel: statusInfo.fr,
          statusLabelAr: statusInfo.ar,
          statusLabelEn: statusInfo.en,
          statusColor: statusInfo.color,
          dateStr: orderDate,
          history: historyList,
        };
      }
    }
  } catch (err) {
    console.warn('[WEBSITE] Delivery tracking fetch error:', err);
  }

  // Also check local stored website orders if offline / just submitted locally
  try {
    const stored = localStorage.getItem('nhtech_website_orders');
    if (stored) {
      const localOrders = JSON.parse(stored);
      if (Array.isArray(localOrders)) {
        const found = localOrders.find((o: any) => {
          const docId = (o.id || '').toUpperCase();
          const rawPhone = String(o.customerPhone || '').replace(/\D/g, '');
          const codeMatch = docId === cleanCode;
          const phoneMatch = rawPhone.length >= 4 && (rawPhone.endsWith(cleanPhone) || cleanPhone.endsWith(rawPhone.slice(-4)));
          return codeMatch && phoneMatch;
        });

        if (found) {
          const orderDate = found.dateStr || new Date().toLocaleDateString('fr-FR');
          return {
            id: found.id || cleanCode,
            customerName: 'Client Confidentiel 🔒',
            customerPhone: maskPhone(found.customerPhone),
            customerAddress: maskAddress(found.customerAddress || found.wilaya),
            wilaya: found.wilaya || '',
            productName: found.items?.[0]?.productName || found.items?.[0]?.name || 'Article NH TECH',
            quantity: found.items?.[0]?.quantity || 1,
            unitPrice: found.items?.[0]?.unitPrice || found.items?.[0]?.price || 0,
            totalAmount: found.totalAmount || 0,
            trackingNumber: 'Masqué par sécurité 🔒',
            shippingCompany: 'Yalidine Express',
            shippingType: 'Livraison à Domicile',
            status: found.status || 'pending',
            statusLabel: 'Commande enregistrée — En cours de traitement',
            statusColor: '#F59E0B',
            dateStr: orderDate,
            history: [
              { status: 'pending', statusLabel: 'Commande enregistrée & en attente de confirmation', dateStr: orderDate, timeStr: found.timeStr || '10:00', completed: true }
            ]
          };
        }
      }
    }
  } catch { /* ignore */ }

  return null;
}

// ============================================================
// TRACKING: Suivi de Réparation / SAV (reads public_repairs/{code} only)
// ============================================================

export interface TrackingRepairResult {
  id: string;
  status: string;
  statusLabel: string;
  statusLabelAr?: string;
  statusLabelEn?: string;
  statusColor: string;
  deviceBrand: string;
  deviceModel: string;
  deviceType: string;
  depositDate: string;
  completedDate?: string;
  pickupDate?: string;
  customerName: string;
}

const REPAIR_STATUS_MAP: Record<string, { fr: string; ar: string; en: string; color: string }> = {
  deposited:        { fr: 'Appareil reçu — En attente de diagnostic', ar: 'تم استلام الجهاز — في انتظار التشخيص', en: 'Device received — Pending diagnostics', color: '#3B82F6' },
  diagnosing:       { fr: 'Diagnostic en cours', ar: 'جارٍ التشخيص', en: 'Diagnostics in progress', color: '#F59E0B' },
  waiting_approval: { fr: 'Devis envoyé — En attente de votre accord', ar: 'تم إرسال التسعيرة — في انتظار موافقتكم', en: 'Quote sent — Awaiting your approval', color: '#EA580C' },
  approved:         { fr: 'Devis approuvé — Réparation planifiée', ar: 'تمت الموافقة — الإصلاح مبرمج', en: 'Quote approved — Repair scheduled', color: '#16A34A' },
  repairing:        { fr: 'Réparation en cours', ar: 'جارٍ الإصلاح', en: 'Repair in progress', color: '#3B82F6' },
  waiting_parts:    { fr: 'En attente de pièces de rechange', ar: 'في انتظار قطع الغيار', en: 'Waiting for spare parts', color: '#F59E0B' },
  completed:        { fr: 'Réparation terminée — Prêt à récupérer', ar: 'تم الإصلاح — جاهز للاستلام', en: 'Repair completed — Ready for pickup', color: '#16A34A' },
  notified:         { fr: 'Réparation terminée — Vous avez été contacté', ar: 'تم الإصلاح — تم الاتصال بكم', en: 'Repair completed — You have been notified', color: '#059669' },
  picked_up:        { fr: 'Appareil remis au client', ar: 'تم تسليم الجهاز', en: 'Device picked up by customer', color: '#64748B' },
  unreachable:      { fr: 'Réparation terminée — Veuillez nous contacter', ar: 'تم الإصلاح — يرجى الاتصال بنا', en: 'Repair completed — Please contact us', color: '#EF4444' },
  out_of_service:   { fr: 'Appareil Hors Service (Non réparable)', ar: 'الجهاز خارج الخدمة (غير قابل للإصلاح)', en: 'Device out of service (Unrepairable)', color: '#EF4444' },
  cancelled:        { fr: 'Dossier annulé', ar: 'ملف ملغى', en: 'Dossier cancelled', color: '#475569' },
};

export async function trackRepair(code: string, phone: string): Promise<TrackingRepairResult | null> {
  const rawTrimmed = (code || '').trim();
  const cleanCode = rawTrimmed.toUpperCase();
  const cleanPhone = (phone || '').replace(/\D/g, '');

  if (!cleanCode) return null;

  try {
    const config = getConfig();
    if (isRealFirebaseConfigured(config)) {
      let directSnap = await getDoc(doc(db, 'public_repairs', cleanCode));
      if (!directSnap.exists() && rawTrimmed && rawTrimmed !== cleanCode) {
        directSnap = await getDoc(doc(db, 'public_repairs', rawTrimmed));
      }
      if (directSnap.exists()) {
        const data = directSnap.data() || {};
        const phoneLast4 = String(data.phoneLast4 || '').replace(/\D/g, '');
        if (phoneLast4 && (cleanPhone.length < 4 || !cleanPhone.endsWith(phoneLast4))) {
          return null;
        }

        const rawStatus = data.status || 'deposited';
        const statusInfo = REPAIR_STATUS_MAP[rawStatus] || { fr: 'En cours de traitement', ar: 'قيد المعالجة', en: 'In progress', color: '#3B82F6' };

        return {
          id: data.id || directSnap.id,
          status: rawStatus,
          statusLabel: statusInfo.fr,
          statusLabelAr: statusInfo.ar,
          statusLabelEn: statusInfo.en,
          statusColor: statusInfo.color,
          deviceBrand: data.deviceBrand || '',
          deviceModel: data.deviceModel || '',
          deviceType: data.deviceType || 'laptop',
          depositDate: data.depositDate || '',
          completedDate: data.completedDate,
          pickupDate: data.pickupDate,
          customerName: 'Client Confidentiel 🔒',
        };
      }
    }
  } catch (err) {
    console.warn('[WEBSITE] Repair tracking fetch error:', err);
  }

  return null;
}
