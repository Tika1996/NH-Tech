import { useEffect, useState } from 'react';
import { generateNextId } from './idGenerator';
import { getAll, remove, set } from './firebaseOps';

export type LedgerPaymentMethod =
  | 'cash'
  | 'card'
  | 'baridimob'
  | 'bank_transfer'
  | 'cheque'
  | 'credit';

export type LedgerPaymentStatus = 'paid' | 'partial' | 'unpaid';

export type LedgerEntryType =
  | 'stock_purchase'
  | 'sale_credit'
  | 'payment_to_supplier'
  | 'payment_from_client';

export interface PartnerLedgerEntry {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerPhone: string;
  entryType: LedgerEntryType;
  productId?: string;
  productName?: string;
  productType?: 'laptop' | 'piece';
  quantity?: number;
  unitCost?: number;
  invoiceId?: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: LedgerPaymentStatus;
  paymentMethod: LedgerPaymentMethod;
  dateStr: string;
  timeStr: string;
  notes?: string;
  createdAt: number;
}

export interface PartnerBalanceSummary {
  totalPurchasedFromHim: number;
  totalPaidToHim: number;
  iOweHim: number;
  totalCreditSalesToHim: number;
  totalReceivedFromHim: number;
  heOwesMe: number;
  netBalance: number;
  status: 'he_owes_me' | 'i_owe_him' | 'settled';
  hasSupplierActivity: boolean;
  hasClientCreditActivity: boolean;
}

let globalLedgerEntries: PartnerLedgerEntry[] = [];
let ledgerLoaded = false;
const ledgerListeners = new Set<() => void>();

function notifyLedger() {
  ledgerListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* ignore */
    }
  });
}

function normalizePhone(phone?: string): string {
  return String(phone || '').replace(/[\s\-+()]/g, '').toLowerCase();
}

function normalizeName(name?: string): string {
  return String(name || '').trim().toLowerCase();
}

export function entryMatchesPartner(
  entry: PartnerLedgerEntry,
  partner: { id?: string; name?: string; phone?: string }
): boolean {
  if (partner.id && entry.partnerId && entry.partnerId === partner.id) {
    return true;
  }
  const pPhone = normalizePhone(partner.phone);
  const ePhone = normalizePhone(entry.partnerPhone);
  if (pPhone.length >= 6 && ePhone.length >= 6 && pPhone === ePhone) {
    return true;
  }
  const pName = normalizeName(partner.name);
  const eName = normalizeName(entry.partnerName);
  return Boolean(pName && eName && pName === eName);
}

export function computePartnerBalance(
  entries: PartnerLedgerEntry[],
  partner: { id?: string; name?: string; phone?: string }
): PartnerBalanceSummary {
  let totalPurchasedFromHim = 0;
  let totalPaidToHim = 0;
  let totalCreditSalesToHim = 0;
  let totalReceivedFromHim = 0;
  let hasSupplierActivity = false;
  let hasClientCreditActivity = false;

  for (const entry of entries) {
    if (!entryMatchesPartner(entry, partner)) continue;

    const total = Number(entry.totalAmount || 0);
    const paid = Number(entry.paidAmount || 0);

    switch (entry.entryType) {
      case 'stock_purchase':
        hasSupplierActivity = true;
        totalPurchasedFromHim += total;
        totalPaidToHim += paid;
        break;
      case 'payment_to_supplier':
        hasSupplierActivity = true;
        totalPaidToHim += paid > 0 ? paid : total;
        break;
      case 'sale_credit':
        hasClientCreditActivity = true;
        totalCreditSalesToHim += total;
        totalReceivedFromHim += paid;
        break;
      case 'payment_from_client':
        hasClientCreditActivity = true;
        totalReceivedFromHim += paid > 0 ? paid : total;
        break;
    }
  }

  const iOweHim = Math.max(0, totalPurchasedFromHim - totalPaidToHim);
  const heOwesMe = Math.max(0, totalCreditSalesToHim - totalReceivedFromHim);
  const netBalance = heOwesMe - iOweHim;

  const status: PartnerBalanceSummary['status'] =
    netBalance > 0 ? 'he_owes_me' : netBalance < 0 ? 'i_owe_him' : 'settled';

  return {
    totalPurchasedFromHim,
    totalPaidToHim,
    iOweHim,
    totalCreditSalesToHim,
    totalReceivedFromHim,
    heOwesMe,
    netBalance,
    status,
    hasSupplierActivity,
    hasClientCreditActivity,
  };
}

export async function loadPartnerLedger(): Promise<PartnerLedgerEntry[]> {
  try {
    const data = await getAll<PartnerLedgerEntry>('partnerTransactions');
    const items = Array.isArray(data) ? data : [];
    globalLedgerEntries = items
      .map((item) => ({
        ...item,
        totalAmount: Number(item.totalAmount || 0),
        paidAmount: Number(item.paidAmount || 0),
        remainingAmount: Number(item.remainingAmount || 0),
        createdAt: Number(item.createdAt || 0),
      }))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    ledgerLoaded = true;
    notifyLedger();
  } catch (err) {
    console.warn('[PARTNER_LEDGER] Load warning:', err);
    if (!ledgerLoaded) {
      ledgerLoaded = true;
      notifyLedger();
    }
  }
  return globalLedgerEntries;
}

export interface RecordPartnerEntryInput {
  partnerId: string;
  partnerName: string;
  partnerPhone?: string;
  entryType: LedgerEntryType;
  productId?: string;
  productName?: string;
  productType?: 'laptop' | 'piece';
  quantity?: number;
  unitCost?: number;
  invoiceId?: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount?: number;
  paymentStatus?: LedgerPaymentStatus;
  paymentMethod: LedgerPaymentMethod;
  notes?: string;
}

export function recordPartnerEntry(input: RecordPartnerEntryInput): PartnerLedgerEntry {
  const now = new Date();
  const totalAmount = Math.max(0, Math.round(Number(input.totalAmount || 0)));
  const paidAmount = Math.max(0, Math.round(Number(input.paidAmount || 0)));
  const remainingAmount =
    input.remainingAmount !== undefined
      ? Math.max(0, Math.round(Number(input.remainingAmount)))
      : Math.max(0, totalAmount - paidAmount);

  const paymentStatus: LedgerPaymentStatus =
    input.paymentStatus ||
    (remainingAmount === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid');

  const id = generateNextId(globalLedgerEntries, 'TXP', true, 4);

  const entry: PartnerLedgerEntry = {
    id,
    partnerId: input.partnerId,
    partnerName: input.partnerName.trim(),
    partnerPhone: (input.partnerPhone || '').trim(),
    entryType: input.entryType,
    ...(input.productId ? { productId: input.productId } : {}),
    ...(input.productName ? { productName: input.productName } : {}),
    ...(input.productType ? { productType: input.productType } : {}),
    ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
    ...(input.unitCost !== undefined ? { unitCost: input.unitCost } : {}),
    ...(input.invoiceId ? { invoiceId: input.invoiceId } : {}),
    totalAmount,
    paidAmount,
    remainingAmount,
    paymentStatus,
    paymentMethod: input.paymentMethod,
    dateStr: now.toLocaleDateString('fr-FR'),
    timeStr: now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    ...(input.notes ? { notes: input.notes.trim() } : {}),
    createdAt: Date.now(),
  };

  globalLedgerEntries = [entry, ...globalLedgerEntries];
  notifyLedger();
  set<PartnerLedgerEntry>('partnerTransactions', id, entry).catch((err) =>
    console.warn('[PARTNER_LEDGER] Persist warning:', err)
  );
  return entry;
}

export function deletePartnerEntry(id: string): void {
  globalLedgerEntries = globalLedgerEntries.filter((e) => e.id !== id);
  notifyLedger();
  remove('partnerTransactions', id).catch((err) =>
    console.warn('[PARTNER_LEDGER] Delete warning:', err)
  );
}

export function usePartnerLedger() {
  const [entries, setEntries] = useState<PartnerLedgerEntry[]>(globalLedgerEntries);

  useEffect(() => {
    if (!ledgerLoaded) {
      loadPartnerLedger();
    }
    const listener = () => setEntries([...globalLedgerEntries]);
    ledgerListeners.add(listener);
    return () => {
      ledgerListeners.delete(listener);
    };
  }, []);

  return {
    entries,
    reloadLedger: loadPartnerLedger,
    recordPartnerEntry,
    deletePartnerEntry,
  };
}

export interface StockPurchaseFormValue {
  enabled: boolean;
  partnerId: string;
  supplierName: string;
  supplierPhone: string;
  paymentMethod: LedgerPaymentMethod;
  paymentMode: 'paid' | 'partial' | 'unpaid';
  paidAmount: number;
  notes: string;
}

export function createDefaultStockPurchaseForm(enabled = true): StockPurchaseFormValue {
  return {
    enabled,
    partnerId: '',
    supplierName: '',
    supplierPhone: '',
    paymentMethod: 'cash',
    paymentMode: 'paid',
    paidAmount: 0,
    notes: '',
  };
}

export function computeStockPurchaseAmounts(
  value: StockPurchaseFormValue,
  quantity: number,
  unitCost: number
) {
  const safeQty = Math.max(0, Number(quantity || 0));
  const safeUnitCost = Math.max(0, Number(unitCost || 0));
  const totalAmount = Math.round(safeQty * safeUnitCost);
  let paidAmount = 0;

  if (value.paymentMode === 'paid') {
    paidAmount = totalAmount;
  } else if (value.paymentMode === 'partial') {
    paidAmount = Math.min(totalAmount, Math.max(0, Math.round(Number(value.paidAmount || 0))));
  } else {
    paidAmount = 0;
  }

  const remainingAmount = Math.max(0, totalAmount - paidAmount);
  const paymentStatus: LedgerPaymentStatus =
    remainingAmount === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid';

  return { totalAmount, paidAmount, remainingAmount, paymentStatus };
}
