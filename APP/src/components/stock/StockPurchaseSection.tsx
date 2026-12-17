import { useMemo, useState } from 'react';
import { Building2, CheckCircle2, CreditCard, Phone, StickyNote, UserCheck } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { useCustomers, type Customer } from '../../lib/customersStore';
import {
  computePartnerBalance,
  computeStockPurchaseAmounts,
  usePartnerLedger,
  type LedgerPaymentMethod,
  type StockPurchaseFormValue,
} from '../../lib/partnerLedgerStore';

interface StockPurchaseSectionProps {
  value: StockPurchaseFormValue;
  onChange: (next: StockPurchaseFormValue) => void;
  quantity: number;
  unitCost: number;
  canViewFinancials?: boolean;
}

export function StockPurchaseSection({
  value,
  onChange,
  quantity,
  unitCost,
  canViewFinancials = true,
}: StockPurchaseSectionProps) {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const isEn = language === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);

  const { customers } = useCustomers();
  const { entries } = usePartnerLedger();
  const [showDropdown, setShowDropdown] = useState(false);

  const { totalAmount, paidAmount, remainingAmount } = useMemo(
    () => computeStockPurchaseAmounts(value, quantity, unitCost),
    [value, quantity, unitCost]
  );

  // Prioritize suppliers / revendeurs first, then other existing clients
  const suggestions = useMemo(() => {
    const q = value.supplierName.trim().toLowerCase();
    const sorted = [...customers].sort((a, b) => {
      const aSup = a.isSupplier || a.type === 'fournisseur' ? 0 : 1;
      const bSup = b.isSupplier || b.type === 'fournisseur' ? 0 : 1;
      if (aSup !== bSup) return aSup - bSup;
      return (a.name || '').localeCompare(b.name || '');
    });

    if (!q) return sorted.slice(0, 6);
    return sorted
      .filter(
        (c) =>
          (c.name || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [customers, value.supplierName]);

  const selectedPartnerBalance = useMemo(() => {
    if (!value.partnerId && !value.supplierName.trim()) return null;
    return computePartnerBalance(entries, {
      id: value.partnerId || undefined,
      name: value.supplierName,
      phone: value.supplierPhone,
    });
  }, [entries, value.partnerId, value.supplierName, value.supplierPhone]);

  const handleSelectPartner = (partner: Customer) => {
    onChange({
      ...value,
      partnerId: partner.id,
      supplierName: partner.name,
      supplierPhone: partner.phone || value.supplierPhone,
    });
    setShowDropdown(false);
  };

  const getRoleLabel = (c: Customer) => {
    const isSup = c.isSupplier || c.type === 'fournisseur';
    const isCli = c.type !== 'fournisseur';
    if (isSup && isCli) return tr('Client & Fournisseur', 'عميل ومورد', 'Client & Supplier');
    if (isSup) return tr('Fournisseur', 'مورد', 'Supplier');
    return tr('Client', 'عميل', 'Client');
  };

  return (
    <div
      style={{
        marginTop: '14px',
        padding: '14px',
        borderRadius: '14px',
        border: '1px solid var(--border-secondary)',
        background: 'var(--bg-tertiary)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      {/* Header + Toggle */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
          <Building2 size={16} color="#0055ff" />
          <span>{tr('Origine & Paiement du Stock', 'مصدر الشراء والدفع للمخزون', 'Stock Origin & Payment')}</span>
        </div>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
          />
          <span>{tr('Enregistrer l’achat fournisseur', 'تسجيل فاتورة الشراء', 'Record supplier purchase')}</span>
        </label>
      </div>

      {value.enabled && (
        <>
          {/* Supplier Name (with autocomplete over Clients & Suppliers) + Phone */}
          <div className="form-row-2">
            <div className="form-group" style={{ position: 'relative', marginBottom: 0 }}>
              <label>
                <UserCheck size={13} /> {tr('Fournisseur / Partenaire *', 'المورد / الشريك *', 'Supplier / Partner *')}
              </label>
              <input
                className="modal-input input-field"
                placeholder={tr('Choisir un client/fournisseur ou saisir un nom...', 'اختر مورداً أو عميلاً أو اكتب اسماً جديداً...', 'Pick partner or type name...')}
                value={value.supplierName}
                onFocus={() => setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
                onChange={(e) => {
                  onChange({
                    ...value,
                    partnerId: '',
                    supplierName: e.target.value,
                  });
                  setShowDropdown(true);
                }}
              />

              {showDropdown && suggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    marginTop: '4px',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-secondary)',
                    borderRadius: '10px',
                    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
                    zIndex: 40,
                    maxHeight: '190px',
                    overflowY: 'auto',
                    padding: '4px',
                  }}
                >
                  {suggestions.map((c) => {
                    const bal = computePartnerBalance(entries, c);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectPartner(c);
                        }}
                        style={{
                          width: '100%',
                          textAlign: isAr ? 'right' : 'left',
                          background: 'transparent',
                          border: 'none',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {c.name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                            {getRoleLabel(c)} {c.phone ? `• ${c.phone}` : ''}
                          </div>
                        </div>
                        {canViewFinancials && bal.netBalance !== 0 && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: '999px',
                              whiteSpace: 'nowrap',
                              background: bal.netBalance > 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                              color: bal.netBalance > 0 ? '#10b981' : '#ef4444',
                            }}
                          >
                            {bal.netBalance > 0
                              ? `+${bal.netBalance.toLocaleString()} DZD`
                              : `-${Math.abs(bal.netBalance).toLocaleString()} DZD`}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>
                <Phone size={13} /> {tr('Téléphone fournisseur', 'هاتف المورد', 'Supplier phone')}
              </label>
              <input
                className="modal-input input-field"
                placeholder="0550..."
                value={value.supplierPhone}
                onChange={(e) => onChange({ ...value, supplierPhone: e.target.value })}
              />
            </div>
          </div>

          {/* Existing Partner Balance Alert */}
          {canViewFinancials && selectedPartnerBalance && selectedPartnerBalance.netBalance !== 0 && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: '10px',
                fontSize: '0.78rem',
                fontWeight: 700,
                background:
                  selectedPartnerBalance.netBalance > 0
                    ? 'rgba(16, 185, 129, 0.12)'
                    : 'rgba(239, 68, 68, 0.12)',
                color: selectedPartnerBalance.netBalance > 0 ? '#10b981' : '#ef4444',
                border: `1px solid ${
                  selectedPartnerBalance.netBalance > 0
                    ? 'rgba(16, 185, 129, 0.3)'
                    : 'rgba(239, 68, 68, 0.3)'
                }`,
              }}
            >
              {selectedPartnerBalance.netBalance > 0
                ? tr(
                    `Solde actuel avec ce partenaire : Il vous doit +${selectedPartnerBalance.netBalance.toLocaleString()} DZD`,
                    `الرصيد الحالي مع هذا الشريك: لك عليه +${selectedPartnerBalance.netBalance.toLocaleString()} دج`,
                    `Current balance: Owes you +${selectedPartnerBalance.netBalance.toLocaleString()} DZD`
                  )
                : tr(
                    `Solde actuel avec ce partenaire : Vous lui devez ${Math.abs(selectedPartnerBalance.netBalance).toLocaleString()} DZD`,
                    `الرصيد الحالي مع هذا الشريك: عليك له ${Math.abs(selectedPartnerBalance.netBalance).toLocaleString()} دج`,
                    `Current balance: You owe ${Math.abs(selectedPartnerBalance.netBalance).toLocaleString()} DZD`
                  )}
            </div>
          )}

          {/* Payment Mode Pills */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {(
              [
                { key: 'paid', label: tr('Payé totalité', 'مدفوع كلياً', 'Paid in full') },
                { key: 'partial', label: tr('Paiement partiel', 'دفع جزئي', 'Partial payment') },
                { key: 'unpaid', label: tr('À crédit (0 DZD)', 'بالدين (0 دج)', 'On credit (0 DZD)') },
              ] as const
            ).map((opt) => {
              const active = value.paymentMode === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      paymentMode: opt.key,
                      paymentMethod: opt.key === 'unpaid' ? 'credit' : value.paymentMethod === 'credit' ? 'cash' : value.paymentMethod,
                      paidAmount: opt.key === 'paid' ? totalAmount : opt.key === 'unpaid' ? 0 : value.paidAmount,
                    })
                  }
                  style={{
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: active ? '1.5px solid #0055ff' : '1px solid var(--border-secondary)',
                    background: active ? 'rgba(0, 85, 255, 0.14)' : 'var(--bg-elevated)',
                    color: active ? '#0055ff' : 'var(--text-secondary)',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px',
                  }}
                >
                  {active && <CheckCircle2 size={13} />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Payment Method & Partial Amount */}
          <div className="form-row-2">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>
                <CreditCard size={13} /> {tr('Mode de paiement', 'طريقة الدفع', 'Payment method')}
              </label>
              <select
                className="modal-input input-field"
                value={value.paymentMethod}
                onChange={(e) => onChange({ ...value, paymentMethod: e.target.value as LedgerPaymentMethod })}
              >
                <option value="cash">{tr('Espèces', 'نقداً', 'Cash')}</option>
                <option value="baridimob">BaridiMob</option>
                <option value="bank_transfer">{tr('Virement bancaire', 'تحويل بنكي', 'Bank transfer')}</option>
                <option value="cheque">{tr('Chèque', 'شيك', 'Cheque')}</option>
                <option value="card">{tr('Carte CIB / Dahabia', 'بطاقة CIB / الذهبية', 'CIB / Dahabia')}</option>
                <option value="credit">{tr('Crédit / Différé', 'دين / مؤجل', 'Credit')}</option>
              </select>
            </div>

            {value.paymentMode === 'partial' ? (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>{tr('Montant payé (DZD) *', 'المبلغ المدفوع (دج) *', 'Paid amount (DZD) *')}</label>
                <input
                  className="modal-input input-field"
                  type="number"
                  min={0}
                  max={totalAmount > 0 ? totalAmount : undefined}
                  value={value.paidAmount || ''}
                  placeholder="0"
                  onChange={(e) => onChange({ ...value, paidAmount: Math.max(0, Number(e.target.value)) })}
                />
              </div>
            ) : (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>
                  <StickyNote size={13} /> {tr('Note (optionnel)', 'ملاحظة (اختياري)', 'Note (optional)')}
                </label>
                <input
                  className="modal-input input-field"
                  placeholder={tr('Ex: Bon N°12...', 'مثال: وصل رقم 12...', 'Ex: Slip #12...')}
                  value={value.notes}
                  onChange={(e) => onChange({ ...value, notes: e.target.value })}
                />
              </div>
            )}
          </div>

          {value.paymentMode === 'partial' && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>
                <StickyNote size={13} /> {tr('Note (optionnel)', 'ملاحظة (اختياري)', 'Note (optional)')}
              </label>
              <input
                className="modal-input input-field"
                placeholder={tr('Ex: Bon N°12 / Règlement prévu fin de mois', 'مثال: وصل رقم 12', 'Ex: Slip #12')}
                value={value.notes}
                onChange={(e) => onChange({ ...value, notes: e.target.value })}
              />
            </div>
          )}

          {/* Compact Live Summary */}
          {canViewFinancials && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-secondary)',
                fontSize: '0.8rem',
              }}
            >
              <div>
                <span style={{ color: 'var(--text-tertiary)' }}>{tr('Coût total :', 'التكلفة الإجمالية:', 'Total cost:')} </span>
                <strong style={{ color: 'var(--text-primary)' }}>{totalAmount.toLocaleString()} DZD</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-tertiary)' }}>{tr('Payé :', 'المدفوع:', 'Paid:')} </span>
                <strong style={{ color: '#10b981' }}>{paidAmount.toLocaleString()} DZD</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-tertiary)' }}>{tr('Reste à payer :', 'المتبقي:', 'Remaining:')} </span>
                <strong style={{ color: remainingAmount > 0 ? '#ef4444' : '#10b981' }}>
                  {remainingAmount.toLocaleString()} DZD
                </strong>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
