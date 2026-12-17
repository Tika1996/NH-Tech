import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Plus,
  ShoppingBag,
  Wallet,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { useToast } from '../../components/ui';
import {
  computePartnerBalance,
  entryMatchesPartner,
  recordPartnerEntry,
  type LedgerPaymentMethod,
  type PartnerLedgerEntry,
} from '../../lib/partnerLedgerStore';

interface Transaction {
  id: string;
  date: string;
  items: { name: string; quantity: number; price: number }[];
  total: number;
  paymentMethod: string;
}

interface CustomerHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: {
    id: string;
    name: string;
    phone: string;
    type?: string;
    isSupplier?: boolean;
    totalSpent: number;
    visitCount: number;
  };
  transactions: Transaction[];
  ledgerEntries?: PartnerLedgerEntry[];
  canViewFinancials?: boolean;
  canEdit?: boolean;
}

const translations = {
  fr: {
    title: 'Compte Client & Fournisseur',
    transactions: 'Historique des opérations',
    noTransactions: 'Aucune opération enregistrée',
    totalSpent: 'Total achats (Client)',
    visits: 'Commandes',
    close: 'Fermer',
    cash: 'Espèces',
    card: 'Carte',
    baridimob: 'BaridiMob',
    transfer: 'Virement',
    cheque: 'Chèque',
    credit: 'Crédit',
    dzdSuffix: 'DZD',
    heOwesMe: 'Il me doit (Ventes)',
    iOweHim: 'Je lui dois (Stock)',
    netBalance: 'Solde Net entre nous',
    settled: 'Compte soldé (0 DZD)',
    theyOwePrefix: 'Il me doit',
    iOwePrefix: 'Je lui dois',
    recordSettlement: 'Enregistrer un règlement',
    theyPaidMe: "Il m'a payé",
    iPaidThem: "Je l'ai payé",
    amount: 'Montant (DZD)',
    settleFull: 'Solder',
    method: 'Mode de paiement',
    note: 'Note (optionnel)',
    confirmPayment: 'Valider le règlement',
    cancel: 'Annuler',
    tabAll: 'Tout',
    tabPurchases: 'Achats Stock',
    tabSales: 'Ventes',
    tabPayments: 'Règlements',
    paidLabel: 'Payé',
    remainingLabel: 'Reste',
    roleBoth: 'Client & Fournisseur',
    roleSupplier: 'Fournisseur',
    roleClient: 'Client',
    toastSaved: 'Règlement enregistré et solde mis à jour !',
    invalidAmount: 'Veuillez saisir un montant valide supérieur à 0.',
  },
  en: {
    title: 'Client & Supplier Account',
    transactions: 'Operations History',
    noTransactions: 'No operations recorded',
    totalSpent: 'Total Spent (Client)',
    visits: 'Orders',
    close: 'Close',
    cash: 'Cash',
    card: 'Card',
    baridimob: 'BaridiMob',
    transfer: 'Bank Transfer',
    cheque: 'Cheque',
    credit: 'Credit',
    dzdSuffix: 'DZD',
    heOwesMe: 'Owes Me (Sales)',
    iOweHim: 'I Owe (Stock)',
    netBalance: 'Net Balance',
    settled: 'Settled (0 DZD)',
    theyOwePrefix: 'Owes me',
    iOwePrefix: 'I owe',
    recordSettlement: 'Record a payment',
    theyPaidMe: 'Paid me',
    iPaidThem: 'I paid them',
    amount: 'Amount (DZD)',
    settleFull: 'Settle',
    method: 'Payment method',
    note: 'Note (optional)',
    confirmPayment: 'Save payment',
    cancel: 'Cancel',
    tabAll: 'All',
    tabPurchases: 'Stock Purchases',
    tabSales: 'Sales',
    tabPayments: 'Payments',
    paidLabel: 'Paid',
    remainingLabel: 'Remaining',
    roleBoth: 'Client & Supplier',
    roleSupplier: 'Supplier',
    roleClient: 'Client',
    toastSaved: 'Payment recorded and balance updated!',
    invalidAmount: 'Please enter a valid amount greater than 0.',
  },
  ar: {
    title: 'حساب العميل والمورد',
    transactions: 'سجل العمليات والحساب',
    noTransactions: 'لا توجد عمليات مسجلة',
    totalSpent: 'إجمالي مشترياته',
    visits: 'الطلبيات',
    close: 'إغلاق',
    cash: 'نقداً',
    card: 'بطاقة',
    baridimob: 'بريدي موب',
    transfer: 'تحويل بنكي',
    cheque: 'شيك',
    credit: 'بالدين',
    dzdSuffix: 'دج',
    heOwesMe: 'لي عليه (مبيعات)',
    iOweHim: 'عليّ له (مخزون)',
    netBalance: 'الصافي بيننا',
    settled: 'الحساب مصفّى (0 دج)',
    theyOwePrefix: 'لي عليه',
    iOwePrefix: 'عليّ له',
    recordSettlement: 'تسجيل دفعة / تسوية',
    theyPaidMe: 'دفع لي (قبض)',
    iPaidThem: 'دفعت له (سداد)',
    amount: 'المبلغ (دج)',
    settleFull: 'تصفية',
    method: 'طريقة الدفع',
    note: 'ملاحظة (اختياري)',
    confirmPayment: 'تأكيد الدفعة',
    cancel: 'إلغاء',
    tabAll: 'الكل',
    tabPurchases: 'مشتريات المخزون',
    tabSales: 'المبيعات',
    tabPayments: 'الدفعات',
    paidLabel: 'المدفوع',
    remainingLabel: 'المتبقي',
    roleBoth: 'عميل ومورد',
    roleSupplier: 'مورد',
    roleClient: 'عميل',
    toastSaved: 'تم تسجيل الدفعة وتحديث الرصيد بنجاح!',
    invalidAmount: 'يرجى إدخال مبلغ صحيح أكبر من 0.',
  },
};

export function CustomerHistoryModal({
  isOpen,
  onClose,
  customer,
  transactions,
  ledgerEntries = [],
  canViewFinancials = true,
  canEdit = true,
}: CustomerHistoryModalProps) {
  const { language } = useAppStore();
  const { showToast } = useToast();
  const t = translations[language as keyof typeof translations] || translations.fr;

  const partnerEntries = useMemo(
    () =>
      ledgerEntries
        .filter((e) => entryMatchesPartner(e, customer))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
    [ledgerEntries, customer]
  );

  const balance = useMemo(
    () => computePartnerBalance(partnerEntries, customer),
    [partnerEntries, customer]
  );

  const [activeTab, setActiveTab] = useState<'all' | 'purchases' | 'sales' | 'payments'>('all');
  const [showPayForm, setShowPayForm] = useState(false);
  const [payDirection, setPayDirection] = useState<'payment_from_client' | 'payment_to_supplier'>(
    balance.netBalance >= 0 ? 'payment_from_client' : 'payment_to_supplier'
  );
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<LedgerPaymentMethod>('cash');
  const [payNote, setPayNote] = useState('');

  if (!isOpen) return null;

  const formatCurrency = (amount?: number) => `${(amount || 0).toLocaleString()} ${t.dzdSuffix}`;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString(language === 'ar' ? 'ar-DZ' : 'fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getPaymentLabel = (method: string) => {
    switch (method) {
      case 'cash':
        return t.cash;
      case 'card':
        return t.card;
      case 'baridimob':
        return t.baridimob;
      case 'bank_transfer':
      case 'transfer':
        return t.transfer;
      case 'cheque':
        return t.cheque;
      case 'credit':
        return t.credit;
      default:
        return method;
    }
  };

  const isSup = Boolean(customer.isSupplier || customer.type === 'fournisseur' || balance.hasSupplierActivity);
  const isCli = customer.type !== 'fournisseur' || customer.visitCount > 0 || balance.hasClientCreditActivity;
  const roleLabel = isSup && isCli ? t.roleBoth : isSup ? t.roleSupplier : t.roleClient;

  // Merge non-duplicate legacy POS/Web invoices with ledger entries for the Sales/All views
  const ledgerInvoiceIds = new Set(partnerEntries.map((e) => e.invoiceId).filter(Boolean));
  const legacySales = transactions.filter((tx) => !ledgerInvoiceIds.has(tx.id));

  const filteredLedgerEntries = partnerEntries.filter((e) => {
    if (activeTab === 'purchases') return e.entryType === 'stock_purchase';
    if (activeTab === 'sales') return e.entryType === 'sale_credit';
    if (activeTab === 'payments')
      return e.entryType === 'payment_from_client' || e.entryType === 'payment_to_supplier';
    return true;
  });

  const showLegacySales = activeTab === 'all' || activeTab === 'sales';

  const handleOpenPayForm = () => {
    const defaultDir = balance.netBalance > 0 ? 'payment_from_client' : 'payment_to_supplier';
    setPayDirection(defaultDir);
    setPayAmount(balance.netBalance !== 0 ? String(Math.abs(balance.netBalance)) : '');
    setPayMethod('cash');
    setPayNote('');
    setShowPayForm(true);
  };

  const handleConfirmSettlement = () => {
    const num = Math.round(Number(payAmount || 0));
    if (!num || num <= 0) {
      showToast(t.invalidAmount, 'error');
      return;
    }

    recordPartnerEntry({
      partnerId: customer.id,
      partnerName: customer.name,
      partnerPhone: customer.phone,
      entryType: payDirection,
      totalAmount: num,
      paidAmount: num,
      remainingAmount: 0,
      paymentStatus: 'paid',
      paymentMethod: payMethod,
      notes: payNote.trim() || (payDirection === 'payment_from_client' ? t.theyPaidMe : t.iPaidThem),
    });

    showToast(t.toastSaved, 'success');
    setShowPayForm(false);
    setPayAmount('');
    setPayNote('');
  };

  return (
    <div className="modal-backdrop open">
      <div className="customer-history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>{t.title}</h3>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Partner Header */}
          <div className="customer-summary">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h4>{customer?.name || 'Client'}</h4>
              <span className="role-pill">{roleLabel}</span>
            </div>
            <p className="customer-phone">{customer?.phone || '-'}</p>

            <div className="summary-stats">
              <div className="stat">
                <DollarSign size={18} />
                <div>
                  <span className="stat-value">
                    {canViewFinancials ? formatCurrency(customer?.totalSpent || 0) : '**** DZD'}
                  </span>
                  <span className="stat-label">{t.totalSpent}</span>
                </div>
              </div>
              <div className="stat">
                <ShoppingBag size={18} />
                <div>
                  <span className="stat-value">{customer?.visitCount || 0}</span>
                  <span className="stat-label">{t.visits}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Card Balance Summary (Compte Courant) */}
          {canViewFinancials && (
            <div className="balance-grid">
              <div className="balance-card">
                <span className="bal-label">{t.heOwesMe}</span>
                <strong className="bal-val green">+{formatCurrency(balance.heOwesMe)}</strong>
              </div>
              <div className="balance-card">
                <span className="bal-label">{t.iOweHim}</span>
                <strong className="bal-val red">-{formatCurrency(balance.iOweHim)}</strong>
              </div>
              <div
                className={`balance-card net-card ${
                  balance.netBalance > 0 ? 'net-pos' : balance.netBalance < 0 ? 'net-neg' : 'net-zero'
                }`}
              >
                <span className="bal-label">{t.netBalance}</span>
                <strong className="bal-val">
                  {balance.netBalance === 0
                    ? t.settled
                    : balance.netBalance > 0
                    ? `${t.theyOwePrefix} +${formatCurrency(balance.netBalance)}`
                    : `${t.iOwePrefix} ${formatCurrency(Math.abs(balance.netBalance))}`}
                </strong>
              </div>
            </div>
          )}

          {/* Settlement Action / Form */}
          {canViewFinancials && canEdit && (
            <div>
              {!showPayForm ? (
                <button
                  type="button"
                  className="btn-record-settlement"
                  onClick={handleOpenPayForm}
                >
                  <Wallet size={16} />
                  <span>{t.recordSettlement}</span>
                </button>
              ) : (
                <div className="settlement-box">
                  <div className="settlement-dir-row">
                    <button
                      type="button"
                      className={`dir-btn ${payDirection === 'payment_from_client' ? 'active-pos' : ''}`}
                      onClick={() => setPayDirection('payment_from_client')}
                    >
                      <ArrowDownLeft size={14} />
                      <span>{t.theyPaidMe}</span>
                    </button>
                    <button
                      type="button"
                      className={`dir-btn ${payDirection === 'payment_to_supplier' ? 'active-neg' : ''}`}
                      onClick={() => setPayDirection('payment_to_supplier')}
                    >
                      <ArrowUpRight size={14} />
                      <span>{t.iPaidThem}</span>
                    </button>
                  </div>

                  <div className="settlement-fields">
                    <div>
                      <label>{t.amount}</label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="number"
                          min={1}
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          placeholder="0"
                        />
                        {balance.netBalance !== 0 && (
                          <button
                            type="button"
                            className="btn-settle-quick"
                            onClick={() => setPayAmount(String(Math.abs(balance.netBalance)))}
                          >
                            {t.settleFull}
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label>{t.method}</label>
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value as LedgerPaymentMethod)}
                      >
                        <option value="cash">{t.cash}</option>
                        <option value="baridimob">{t.baridimob}</option>
                        <option value="bank_transfer">{t.transfer}</option>
                        <option value="cheque">{t.cheque}</option>
                        <option value="card">{t.card}</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ marginTop: '8px' }}>
                    <input
                      type="text"
                      className="settlement-note-input"
                      placeholder={t.note}
                      value={payNote}
                      onChange={(e) => setPayNote(e.target.value)}
                    />
                  </div>

                  <div className="settlement-actions">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowPayForm(false)}>
                      {t.cancel}
                    </button>
                    <button type="button" className="btn btn-primary" onClick={handleConfirmSettlement}>
                      <CheckCircle2 size={15} />
                      <span>{t.confirmPayment}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* History Tabs */}
          <div className="transactions-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <h5 style={{ margin: 0 }}>{t.transactions}</h5>
              <div className="ledger-tabs">
                {(
                  [
                    { key: 'all', label: t.tabAll },
                    { key: 'purchases', label: t.tabPurchases },
                    { key: 'sales', label: t.tabSales },
                    { key: 'payments', label: t.tabPayments },
                  ] as const
                ).map((tb) => (
                  <button
                    key={tb.key}
                    type="button"
                    className={`ledger-tab ${activeTab === tb.key ? 'active' : ''}`}
                    onClick={() => setActiveTab(tb.key)}
                  >
                    {tb.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredLedgerEntries.length === 0 && (!showLegacySales || legacySales.length === 0) ? (
              <div className="no-transactions">
                <Calendar size={32} />
                <p>{t.noTransactions}</p>
              </div>
            ) : (
              <div className="transactions-list">
                {filteredLedgerEntries.map((entry) => {
                  const isPurchase = entry.entryType === 'stock_purchase';
                  const isSale = entry.entryType === 'sale_credit';
                  const isInPayment = entry.entryType === 'payment_from_client';

                  return (
                    <div key={entry.id} className="transaction-item">
                      <div className="tx-header">
                        <span className="tx-date">
                          {entry.dateStr} {entry.timeStr ? `• ${entry.timeStr}` : ''}
                        </span>
                        <span
                          className="tx-total"
                          style={{
                            color: isPurchase
                              ? '#ef4444'
                              : isInPayment
                              ? '#10b981'
                              : isSale
                              ? '#0055ff'
                              : '#f59e0b',
                          }}
                        >
                          {canViewFinancials
                            ? `${isPurchase ? '-' : isInPayment ? '+' : ''}${formatCurrency(entry.totalAmount)}`
                            : '**** DZD'}
                        </span>
                      </div>

                      <div className="tx-items" style={{ alignItems: 'center' }}>
                        <span className="tx-item" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          {isPurchase && <Building2 size={12} />}
                          {isSale && <ShoppingBag size={12} />}
                          {!isPurchase && !isSale && <Plus size={12} />}
                          {isPurchase
                            ? `${entry.quantity || 1}x ${entry.productName || 'Stock'}${
                                canViewFinancials && entry.unitCost ? ` (${entry.unitCost.toLocaleString()} DZD/u)` : ''
                              }`
                            : isSale
                            ? `${entry.invoiceId || 'Vente POS'}`
                            : isInPayment
                            ? t.theyPaidMe
                            : t.iPaidThem}
                        </span>
                        {canViewFinancials && (isPurchase || isSale) && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {t.paidLabel}: <strong>{formatCurrency(entry.paidAmount)}</strong>
                            {entry.remainingAmount > 0 && (
                              <>
                                {' '}• {t.remainingLabel}:{' '}
                                <strong style={{ color: '#ef4444' }}>{formatCurrency(entry.remainingAmount)}</strong>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="tx-payment">
                        {getPaymentLabel(entry.paymentMethod)}
                        {entry.notes ? ` • ${entry.notes}` : ''}
                      </div>
                    </div>
                  );
                })}

                {showLegacySales &&
                  legacySales.map((tx) => (
                    <div key={tx.id} className="transaction-item">
                      <div className="tx-header">
                        <span className="tx-date">{formatDate(tx.date)}</span>
                        <span className="tx-total">
                          {canViewFinancials ? formatCurrency(tx.total) : '**** DZD'}
                        </span>
                      </div>
                      <div className="tx-items">
                        {tx.items.map((item, idx) => (
                          <span key={idx} className="tx-item">
                            {item.quantity}x {item.name}
                          </span>
                        ))}
                      </div>
                      <div className="tx-payment">{getPaymentLabel(tx.paymentMethod)}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            {t.close}
          </button>
        </div>

        <style>{`
          .customer-history-modal {
            background: var(--bg-elevated);
            border-radius: var(--radius-xl);
            width: 100%;
            max-width: 660px;
            max-height: 92vh;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            border: 1px solid var(--border-secondary);
          }

          .modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: var(--space-4) var(--space-5);
            border-bottom: 1px solid var(--border-secondary);
          }

          .modal-header h3 { margin: 0; }

          .icon-btn {
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: transparent;
            border: none;
            color: var(--text-secondary);
            border-radius: var(--radius-md);
            cursor: pointer;
          }

          .modal-body {
            padding: var(--space-5);
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: var(--space-4);
          }

          .customer-summary {
            text-align: center;
            padding-bottom: var(--space-3);
            border-bottom: 1px solid var(--border-secondary);
          }

          .customer-summary h4 {
            margin: 0;
            font-size: var(--text-xl);
          }

          .role-pill {
            font-size: 0.72rem;
            font-weight: 700;
            padding: 3px 10px;
            border-radius: 999px;
            background: rgba(0, 85, 255, 0.12);
            color: #0055ff;
          }

          .customer-phone {
            color: var(--text-secondary);
            margin: var(--space-1) 0 var(--space-3) 0;
          }

          .summary-stats {
            display: flex;
            justify-content: center;
            gap: var(--space-6);
          }

          .stat {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            color: var(--color-brand);
          }

          .stat > div {
            display: flex;
            flex-direction: column;
            text-align: left;
          }

          .stat-value {
            font-weight: var(--font-bold);
            font-size: var(--text-base);
            color: var(--text-primary);
          }

          .stat-label {
            font-size: var(--text-xs);
            color: var(--text-tertiary);
          }

          .balance-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
            gap: 10px;
          }

          .balance-card {
            padding: 12px;
            border-radius: 12px;
            background: var(--bg-tertiary);
            border: 1px solid var(--border-secondary);
            display: flex;
            flex-direction: column;
            gap: 4px;
          }

          .bal-label {
            font-size: 0.73rem;
            color: var(--text-tertiary);
            font-weight: 600;
          }

          .bal-val {
            font-size: 0.96rem;
            font-weight: 800;
            color: var(--text-primary);
          }

          .bal-val.green { color: #10b981; }
          .bal-val.red { color: #ef4444; }

          .net-card.net-pos {
            background: rgba(16, 185, 129, 0.1);
            border-color: rgba(16, 185, 129, 0.35);
          }
          .net-card.net-pos .bal-val { color: #10b981; }

          .net-card.net-neg {
            background: rgba(239, 68, 68, 0.1);
            border-color: rgba(239, 68, 68, 0.35);
          }
          .net-card.net-neg .bal-val { color: #ef4444; }

          .btn-record-settlement {
            width: 100%;
            padding: 10px 14px;
            border-radius: 12px;
            border: 1px dashed #0055ff;
            background: rgba(0, 85, 255, 0.08);
            color: #0055ff;
            font-weight: 700;
            font-size: 0.86rem;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
          }

          .settlement-box {
            padding: 14px;
            border-radius: 14px;
            background: var(--bg-tertiary);
            border: 1px solid var(--border-secondary);
            display: flex;
            flex-direction: column;
            gap: 10px;
          }

          .settlement-dir-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
          }

          .dir-btn {
            padding: 8px 10px;
            border-radius: 10px;
            border: 1px solid var(--border-secondary);
            background: var(--bg-elevated);
            color: var(--text-secondary);
            font-weight: 700;
            font-size: 0.8rem;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
          }

          .dir-btn.active-pos {
            border-color: #10b981;
            background: rgba(16, 185, 129, 0.15);
            color: #10b981;
          }

          .dir-btn.active-neg {
            border-color: #ef4444;
            background: rgba(239, 68, 68, 0.15);
            color: #ef4444;
          }

          .settlement-fields {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
          }

          .settlement-fields label {
            display: block;
            font-size: 0.74rem;
            font-weight: 600;
            color: var(--text-secondary);
            margin-bottom: 4px;
          }

          .settlement-fields input,
          .settlement-fields select,
          .settlement-note-input {
            width: 100%;
            height: 36px;
            padding: 0 10px;
            border-radius: 8px;
            border: 1px solid var(--border-secondary);
            background: var(--bg-elevated);
            color: var(--text-primary);
            font-size: 0.84rem;
          }

          .btn-settle-quick {
            padding: 0 10px;
            border-radius: 8px;
            border: 1px solid #0055ff;
            background: rgba(0, 85, 255, 0.1);
            color: #0055ff;
            font-weight: 700;
            font-size: 0.75rem;
            cursor: pointer;
            white-space: nowrap;
          }

          .settlement-actions {
            display: flex;
            justify-content: flex-end;
            gap: 8px;
          }

          .ledger-tabs {
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
          }

          .ledger-tab {
            padding: 5px 10px;
            border-radius: 8px;
            border: 1px solid var(--border-secondary);
            background: var(--bg-tertiary);
            color: var(--text-secondary);
            font-size: 0.74rem;
            font-weight: 600;
            cursor: pointer;
          }

          .ledger-tab.active {
            background: #0055ff;
            border-color: #0055ff;
            color: #ffffff;
          }

          .transactions-list {
            display: flex;
            flex-direction: column;
            gap: var(--space-3);
            max-height: 270px;
            overflow-y: auto;
          }

          .transaction-item {
            padding: var(--space-3);
            background: var(--bg-tertiary);
            border-radius: var(--radius-lg);
          }

          .tx-header {
            display: flex;
            justify-content: space-between;
            margin-bottom: var(--space-2);
          }

          .tx-date {
            font-size: var(--text-sm);
            color: var(--text-secondary);
          }

          .tx-total {
            font-weight: var(--font-semibold);
            color: var(--color-brand);
          }

          .tx-items {
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-2);
            margin-bottom: var(--space-2);
          }

          .tx-item {
            font-size: var(--text-sm);
            background: var(--bg-elevated);
            padding: var(--space-1) var(--space-2);
            border-radius: var(--radius-sm);
          }

          .tx-payment {
            font-size: var(--text-xs);
            color: var(--text-tertiary);
          }

          .no-transactions {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-6);
            color: var(--text-tertiary);
          }

          .modal-footer {
            display: flex;
            justify-content: flex-end;
            padding: var(--space-4) var(--space-5);
            border-top: 1px solid var(--border-secondary);
          }

          .modal-backdrop {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: var(--z-modal-backdrop);
          }
        `}</style>
      </div>
    </div>
  );
}
