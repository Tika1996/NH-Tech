import { doc, setDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { db, auth, isFirebaseConfigured } from './firebaseInit';
import { getAll, ensureFirestoreAuthReady } from './firebaseOps';

/**
 * Syncs sanitized, non-sensitive projections to `public_*` collections
 * so the public website never reads private collections (purchasePrice, PII, etc.).
 */

type SyncInput = object;
type SyncDict = Record<string, unknown>;

interface PublicOrderHistoryItem {
  status?: string;
  statusLabel?: unknown;
  dateStr?: string;
  timeStr?: string;
  note?: string;
}

interface PublicOrderItem {
  productName?: string;
  name?: string;
  quantity?: number;
}

function asDict(obj: SyncInput | null | undefined): SyncDict | null {
  if (!obj || typeof obj !== 'object') return null;
  return obj as SyncDict;
}

async function canSyncToCloud(): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  await ensureFirestoreAuthReady();
  return !!auth.currentUser;
}

function getLast4Digits(phone?: unknown): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 4) return digits;
  return digits.slice(-4);
}

function maskOrderAddress(address?: unknown, wilaya?: unknown): string {
  const raw = String(wilaya || address || '').trim();
  if (!raw) return 'Confidentiel';
  const parts = raw.split('-');
  if (parts.length >= 2) {
    return `${parts[0].trim()} — (Adresse masquée par sécurité 🔒)`;
  }
  const words = raw.split(' ');
  if (words.length > 0 && words[0].length >= 2) {
    return `${words[0]} — (Quartier/Rue masqué 🔒)`;
  }
  return 'Zone confidentielle 🔒';
}

export async function syncPublicLaptop(laptopInput: SyncInput | null | undefined): Promise<void> {
  const laptop = asDict(laptopInput);
  const id = typeof laptop?.id === 'string' ? laptop.id : '';
  if (!laptop || !id || !(await canSyncToCloud())) return;
  try {
    const ref = doc(db, 'public_laptops', id);
    if (laptop.publishedOnWebsite === false) {
      await deleteDoc(ref).catch(() => {});
      return;
    }
    const payload = {
      id,
      name: laptop.name || { fr: '', ar: '' },
      brand: laptop.brand || '',
      category: laptop.category || '',
      price: Number(laptop.price ?? 0),
      stock: Number(laptop.stock ?? 0),
      specs: laptop.specs || { cpu: '', ram: '', ssd: '', gpu: '', screen: '' },
      condition: laptop.condition || 'Neuf',
      warrantyMonths: Number(laptop.warrantyMonths ?? 12),
      image: laptop.image || '',
      galleryImages: Array.isArray(laptop.galleryImages) ? laptop.galleryImages : [],
      videoUrl: laptop.videoUrl || '',
      publishedOnWebsite: true,
      updatedAt: Timestamp.now(),
    };
    await setDoc(ref, payload);
  } catch (err) {
    console.warn('[PUBLIC_SYNC] Failed to sync public_laptop:', id, err);
  }
}

export async function deletePublicLaptop(id: string): Promise<void> {
  if (!id || !(await canSyncToCloud())) return;
  try {
    await deleteDoc(doc(db, 'public_laptops', id));
  } catch (err) {
    console.warn('[PUBLIC_SYNC] Failed to delete public_laptop:', id, err);
  }
}

export async function syncPublicPiece(pieceInput: SyncInput | null | undefined): Promise<void> {
  const piece = asDict(pieceInput);
  const id = typeof piece?.id === 'string' ? piece.id : '';
  if (!piece || !id || !(await canSyncToCloud())) return;
  try {
    const ref = doc(db, 'public_pieces', id);
    if (piece.publishedOnWebsite === false) {
      await deleteDoc(ref).catch(() => {});
      return;
    }
    const payload = {
      id,
      name: piece.name || '',
      ref: piece.ref || '',
      category: piece.category || '',
      categoryLabel: piece.categoryLabel || '',
      brand: piece.brand || '',
      price: Number(piece.price ?? 0),
      stock: Number(piece.stock ?? 0),
      specsShort: piece.specsShort || '',
      image: piece.image || '',
      galleryImages: Array.isArray(piece.galleryImages) ? piece.galleryImages : [],
      videoUrl: piece.videoUrl || '',
      publishedOnWebsite: true,
      updatedAt: Timestamp.now(),
    };
    await setDoc(ref, payload);
  } catch (err) {
    console.warn('[PUBLIC_SYNC] Failed to sync public_piece:', id, err);
  }
}

export async function deletePublicPiece(id: string): Promise<void> {
  if (!id || !(await canSyncToCloud())) return;
  try {
    await deleteDoc(doc(db, 'public_pieces', id));
  } catch (err) {
    console.warn('[PUBLIC_SYNC] Failed to delete public_piece:', id, err);
  }
}

export async function syncPublicRepair(repairInput: SyncInput | null | undefined): Promise<void> {
  const repair = asDict(repairInput);
  if (!repair || !(await canSyncToCloud())) return;
  const code = String(repair.trackingCode || repair.id || '').trim().toUpperCase();
  if (!code) return;
  try {
    const payload: SyncDict = {
      id: repair.id || code,
      status: repair.status || 'deposited',
      deviceBrand: repair.deviceBrand || '',
      deviceModel: repair.deviceModel || '',
      deviceType: repair.deviceType || 'laptop',
      depositDate: repair.depositDate || '',
      phoneLast4: getLast4Digits(repair.customerPhone),
      updatedAt: Timestamp.now(),
    };
    if (repair.completedDate) payload.completedDate = repair.completedDate;
    if (repair.pickupDate) payload.pickupDate = repair.pickupDate;

    await setDoc(doc(db, 'public_repairs', code), payload);
  } catch (err) {
    console.warn('[PUBLIC_SYNC] Failed to sync public_repair:', code, err);
  }
}

export async function deletePublicRepair(code: string): Promise<void> {
  if (!code || !(await canSyncToCloud())) return;
  const upperCode = String(code).trim().toUpperCase();
  if (!upperCode) return;
  try {
    await deleteDoc(doc(db, 'public_repairs', upperCode));
  } catch (err) {
    console.warn('[PUBLIC_SYNC] Failed to delete public_repair:', upperCode, err);
  }
}

export async function syncPublicOrder(orderInput: SyncInput | null | undefined): Promise<void> {
  const order = asDict(orderInput);
  const rawId = typeof order?.id === 'string' ? order.id : '';
  if (!order || !rawId || !(await canSyncToCloud())) return;
  const upperId = rawId.trim().toUpperCase();
  if (!upperId) return;
  try {
    const items = Array.isArray(order.items) ? (order.items as PublicOrderItem[]) : [];
    const firstItem = items.length > 0 ? items[0] : null;
    const totalQty = items.length > 0
      ? items.reduce((sum: number, i) => sum + Number(i.quantity || 1), 0)
      : Number(order.quantity || 1);

    const rawHistory = Array.isArray(order.history) ? (order.history as PublicOrderHistoryItem[]) : [];
    const sanitizedHistory = rawHistory.map((h) => ({
      status: h.status || 'pending',
      statusLabel: h.statusLabel || 'Statut',
      dateStr: h.dateStr || (typeof order.dateStr === 'string' ? order.dateStr : ''),
      timeStr: h.timeStr || (typeof order.timeStr === 'string' ? order.timeStr : ''),
      note: h.note ? String(h.note).replace(/N°\s*Suivi\s*:\s*\S+/gi, 'Expédié') : '',
      completed: true,
    }));

    const createdAtObj = order.createdAt as { toDate?: () => Date } | undefined;
    const fallbackDate = typeof createdAtObj?.toDate === 'function'
      ? createdAtObj.toDate().toLocaleDateString('fr-FR')
      : new Date().toLocaleDateString('fr-FR');

    const payload = {
      id: rawId,
      status: order.status || 'pending',
      maskedAddress: maskOrderAddress(order.customerAddress, order.customerWilaya),
      shippingCompany: order.shippingCompany || order.carrier || 'Yalidine Express',
      shippingType: order.shippingType || 'Livraison à Domicile',
      productName:
        firstItem?.productName ||
        firstItem?.name ||
        (typeof order.productName === 'string' ? order.productName : '') ||
        'Article Informatique NH TECH',
      quantity: totalQty,
      totalAmount: Number(order.totalAmount ?? 0),
      dateStr: (typeof order.dateStr === 'string' && order.dateStr) ? order.dateStr : fallbackDate,
      history: sanitizedHistory,
      phoneLast4: getLast4Digits(order.customerPhone),
      updatedAt: Timestamp.now(),
    };

    await setDoc(doc(db, 'public_orders', upperId), payload);
  } catch (err) {
    console.warn('[PUBLIC_SYNC] Failed to sync public_order:', upperId, err);
  }
}

export async function syncAllPublicData(): Promise<{
  synced: boolean;
  laptops: number;
  pieces: number;
  repairs: number;
  orders: number;
}> {
  const counts = { synced: false, laptops: 0, pieces: 0, repairs: 0, orders: 0 };
  if (!(await canSyncToCloud())) return counts;
  counts.synced = true;

  try {
    const [laptops, pieces, repairs, orders] = await Promise.all([
      getAll<SyncDict>('laptops').catch(() => []),
      getAll<SyncDict>('pieces').catch(() => []),
      getAll<SyncDict>('repairs').catch(() => []),
      getAll<SyncDict>('orders').catch(() => []),
    ]);

    await Promise.all([
      ...(laptops || []).map(async (l) => {
        await syncPublicLaptop(l);
        counts.laptops++;
      }),
      ...(pieces || []).map(async (p) => {
        await syncPublicPiece(p);
        counts.pieces++;
      }),
      ...(repairs || []).map(async (r) => {
        await syncPublicRepair(r);
        counts.repairs++;
      }),
      ...(orders || []).map(async (o) => {
        await syncPublicOrder(o);
        counts.orders++;
      }),
    ]);
  } catch (err) {
    console.warn('[PUBLIC_SYNC] syncAllPublicData warning:', err);
  }

  return counts;
}
