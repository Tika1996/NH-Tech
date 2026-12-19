import { useState, useEffect } from 'react';
import { X, Search, Truck, AlertCircle, Loader2, Clock, Wrench, CheckCircle2, PackageCheck, MapPin, Calendar, Laptop, ShieldCheck, Lock, Phone } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { trackDeliveryPackage, trackRepair, type TrackingDeliveryResult, type TrackingRepairResult } from '../lib/firebase';

interface ClientSpaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCode?: string;
  initialPhone?: string;
  initialTab?: 'delivery' | 'repair';
}

export function ClientSpaceModal({ isOpen, onClose, initialCode, initialPhone, initialTab }: ClientSpaceModalProps) {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);

  const [activeTab, setActiveTab] = useState<'delivery' | 'repair'>(initialTab || 'repair');
  const [inputCode, setInputCode] = useState(initialCode || '');
  const [inputPhone, setInputPhone] = useState(initialPhone || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deliveryResult, setDeliveryResult] = useState<TrackingDeliveryResult | null>(null);
  const [repairResult, setRepairResult] = useState<TrackingRepairResult | null>(null);

  // Sync initialTab, Escape key close, and reset stale alerts/results on modal open
  useEffect(() => {
    if (!isOpen) return;
    if (initialTab) {
      setActiveTab(initialTab);
    }
    if (!initialCode) {
      setError('');
      setDeliveryResult(null);
      setRepairResult(null);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, initialTab, initialCode, onClose]);

  // Auto-search immediately when initialCode (and optionally initialPhone) are provided via QR code / URL link
  useEffect(() => {
    if (!isOpen) return;

    const codeToUse = (initialCode || '').trim();
    const phoneToUse = (initialPhone || '').trim();
    if (!codeToUse) return;

    setInputCode(codeToUse);
    if (phoneToUse) setInputPhone(phoneToUse);

    const pick = (fr: string, ar: string, en: string) => (lang === 'ar' ? ar : lang === 'en' ? en : fr);

    if (phoneToUse) {
      setLoading(true);
      setError('');
      setDeliveryResult(null);
      setRepairResult(null);

      let cancelled = false;
      const doAutoTrack = async () => {
        try {
          const repairRes = await trackRepair(codeToUse, phoneToUse);
          if (cancelled) return;
          if (repairRes) {
            setActiveTab('repair');
            setRepairResult(repairRes);
            return;
          }

          const deliveryRes = await trackDeliveryPackage(codeToUse, phoneToUse);
          if (cancelled) return;
          if (deliveryRes) {
            setActiveTab('delivery');
            setDeliveryResult(deliveryRes);
            return;
          }

          setError(
            pick(
              'Aucun dossier SAV ne correspond à ce N° de dossier et ce N° de téléphone.',
              'لم يتم العثور على ملف صيانة يطابق هذا الرقم ورقم الهاتف',
              'No repair dossier matches this tracking number and phone number.'
            )
          );
        } catch (err) {
          if (cancelled) return;
          console.error('Auto track error:', err);
          setError(
            pick(
              'Impossible de vérifier le suivi pour le moment. Réessayez.',
              'تعذر التحقق من التتبع حالياً. حاول مرة أخرى.',
              'Unable to check tracking right now. Please try again.'
            )
          );
        } finally {
          if (!cancelled) setLoading(false);
        }
      };

      doAutoTrack();
      return () => {
        cancelled = true;
      };
    } else {
      setActiveTab('repair');
      setError(
        pick(
          'Entrez votre numéro de téléphone (ou les 4 derniers chiffres) pour afficher l\'état de votre réparation.',
          'أدخل رقم هاتفك (أو آخر 4 أرقام) لعرض حالة جهازك.',
          'Enter your phone number (or last 4 digits) to view your repair status.'
        )
      );
    }
  }, [isOpen, initialCode, initialPhone, lang]);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanCode = inputCode.trim();
    const cleanPhone = inputPhone.trim();

    if (!cleanCode || !cleanPhone || cleanPhone.replace(/\D/g, '').length < 4) {
      setError(
        tr(
          'Sécurité : Veuillez saisir votre N° de suivi ET votre N° de téléphone pour vérifier votre identité 🔒',
          'يرجى إدخال رقم الطلبية/الصيانة وَ رقم الهاتف للتحقق من هويتك وحماية خصوصيتك 🔒',
          'Security: Please enter BOTH your tracking number and phone number to verify your identity 🔒'
        )
      );
      return;
    }

    setLoading(true);
    setDeliveryResult(null);
    setRepairResult(null);

    try {
      if (activeTab === 'delivery') {
        const res = await trackDeliveryPackage(cleanCode, cleanPhone);
        if (res) {
          setDeliveryResult(res);
        } else {
          setError(
            tr(
              'Aucune commande ne correspond à ce N° de suivi et ce numéro de téléphone.',
              'لم يتم العثور على طلبية تطابق هذا الرقم ورقم الهاتف',
              'No order matches this tracking number and phone number.'
            )
          );
        }
      } else {
        const res = await trackRepair(cleanCode, cleanPhone);
        if (res) {
          setRepairResult(res);
        } else {
          setError(
            tr(
              'Aucun dossier SAV ne correspond à ce N° de dossier et ce numéro de téléphone.',
              'لم يتم العثور على ملف صيانة يطابق هذا الرقم ورقم الهاتف',
              'No repair dossier matches this dossier number and phone number.'
            )
          );
        }
      }
    } catch (err) {
      console.error(err);
      setError(tr('Erreur lors de la recherche du suivi', 'حدث خطأ أثناء البحث', 'Error while checking tracking status'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 2500 }}>
      <div
        className="modal-container page-enter"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '620px',
          width: '92%',
          padding: '28px',
          borderRadius: '24px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.4)'
        }}
      >
        {/* Modal Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #0055FF 0%, #00D4FF 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 6px 20px rgba(0, 85, 255, 0.35)'
            }}>
              {activeTab === 'delivery' ? <Truck size={24} color="#ffffff" /> : <Wrench size={24} color="#ffffff" />}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {tr('Espace Client — Suivi de Services', 'فضاء الزبون — متابعة الخدمات', 'Client Space — Service Tracking')}
              </h3>
              <p style={{ margin: '3px 0 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {tr(
                  'Suivez la livraison de votre commande ou le diagnostic de votre réparation.',
                  'تتبع حالة طلبيتك أو حالة تصليح جهازك في الصيانة',
                  'Track your order delivery or your device repair status.'
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Segmented Glass Tabs */}
        <div style={{
          display: 'flex',
          gap: '6px',
          padding: '6px',
          borderRadius: '16px',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          marginBottom: '22px'
        }}>
          <button
            type="button"
            onClick={() => { setActiveTab('delivery'); setError(''); setDeliveryResult(null); setRepairResult(null); }}
            style={{
              flex: 1,
              padding: '11px 16px',
              border: 'none',
              borderRadius: '12px',
              background: activeTab === 'delivery' ? 'linear-gradient(135deg, #0055FF 0%, #0044CC 100%)' : 'transparent',
              color: activeTab === 'delivery' ? '#FFFFFF' : 'var(--text-secondary)',
              fontWeight: activeTab === 'delivery' ? 800 : 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: activeTab === 'delivery' ? '0 4px 16px rgba(0, 85, 255, 0.35)' : 'none'
            }}
          >
            <Truck size={18} />
            <span>{tr('Suivi de Commande', 'تتبع الطلبيات', 'Order Tracking')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('repair'); setError(''); setDeliveryResult(null); setRepairResult(null); }}
            style={{
              flex: 1,
              padding: '11px 16px',
              border: 'none',
              borderRadius: '12px',
              background: activeTab === 'repair' ? 'linear-gradient(135deg, #0055FF 0%, #0044CC 100%)' : 'transparent',
              color: activeTab === 'repair' ? '#FFFFFF' : 'var(--text-secondary)',
              fontWeight: activeTab === 'repair' ? 800 : 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: activeTab === 'repair' ? '0 4px 16px rgba(0, 85, 255, 0.35)' : 'none'
            }}
          >
            <Wrench size={18} />
            <span>{tr('Suivi Réparation SAV', 'تتبع الصيانة SAV', 'SAV Repair Tracking')}</span>
          </button>
        </div>

        {/* Modal Body */}
        <div>
          {/* Security Notice Banner */}
          <div style={{
            background: 'rgba(0, 85, 255, 0.06)',
            border: '1px solid rgba(0, 85, 255, 0.2)',
            borderRadius: '14px',
            padding: '10px 14px',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '16px'
          }}>
            <ShieldCheck size={18} color="#0055FF" style={{ flexShrink: 0 }} />
            <span>
              {tr(
                'Suivi sécurisé : saisissez votre N° de suivi et votre téléphone pour afficher votre dossier.',
                'تتبع آمن ومباشر: أدخل رقم التتبع ورقم الهاتف لعرض حالة ملفك.',
                'Secure tracking: enter your tracking ID and phone number to view your status.'
              )}
            </span>
          </div>

          {/* Search Form with Dual Inputs */}
          <form onSubmit={handleSearch} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder={
                    activeTab === 'delivery'
                      ? tr('1. N° de commande (CMD-2026-xxxx)', '1. رقم الطلبية (CMD-2026-xxxx)', '1. Order ID (CMD-2026-xxxx)')
                      : tr('1. N° de dossier (REP-2026-xxxx)', '1. رقم الملف (REP-2026-xxxx)', '1. Dossier ID (REP-2026-xxxx)')
                  }
                  value={inputCode}
                  onChange={e => setInputCode(e.target.value)}
                  style={{
                    width: '100%',
                    height: '46px',
                    paddingLeft: isAr ? '14px' : '40px',
                    paddingRight: isAr ? '40px' : '14px',
                    borderRadius: '12px',
                    background: 'var(--bg-secondary)',
                    border: '1.5px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    outline: 'none'
                  }}
                />
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: isAr ? 'auto' : '12px',
                    right: isAr ? '12px' : 'auto',
                    pointerEvents: 'none',
                    color: 'var(--text-tertiary)'
                  }}
                />
              </div>

              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type="tel"
                  placeholder={tr('2. N° de téléphone (Requis)...', '2. رقم الهاتف (إجباري)...', '2. Phone number (Required)...')}
                  value={inputPhone}
                  onChange={e => setInputPhone(e.target.value)}
                  style={{
                    width: '100%',
                    height: '46px',
                    paddingLeft: isAr ? '14px' : '40px',
                    paddingRight: isAr ? '40px' : '14px',
                    borderRadius: '12px',
                    background: 'var(--bg-secondary)',
                    border: '1.5px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    outline: 'none'
                  }}
                />
                <Phone
                  size={16}
                  style={{
                    position: 'absolute',
                    left: isAr ? 'auto' : '12px',
                    right: isAr ? '12px' : 'auto',
                    pointerEvents: 'none',
                    color: 'var(--text-tertiary)'
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                height: '46px',
                width: '100%',
                borderRadius: '12px',
                border: 'none',
                background: 'linear-gradient(135deg, #0055FF 0%, #0044CC 100%)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.92rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 6px 20px rgba(0, 85, 255, 0.35)',
                transition: 'all 0.2s ease'
              }}
            >
              {loading ? <Loader2 size={18} className="spin-icon" /> : <Lock size={18} />}
              <span>{tr('Vérifier l\'identité & Afficher le Suivi', 'التحقق وعرض التتبع', 'Verify Identity & Show Tracking')}</span>
            </button>
          </form>

          {/* Error Message Alert */}
          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#ef4444',
              padding: '14px 18px',
              borderRadius: '14px',
              fontSize: '0.86rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '20px'
            }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Delivery Result Card */}
          {activeTab === 'delivery' && deliveryResult && (
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px'
            }}>
              {/* Status Banner Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{tr('N° COMMANDE', 'رقم الطلبية', 'ORDER ID')}</span>
                  <h4 style={{ margin: '2px 0 0 0', fontSize: '1.2rem', fontWeight: 900, color: '#0055FF' }}>{deliveryResult.id}</h4>
                </div>
                <div style={{
                  padding: '6px 16px',
                  borderRadius: '24px',
                  background: `${deliveryResult.statusColor}15`,
                  border: `1px solid ${deliveryResult.statusColor}40`,
                  color: deliveryResult.statusColor,
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Clock size={15} />
                  <span>{isAr ? (deliveryResult.statusLabelAr || deliveryResult.statusLabel) : isEn ? (deliveryResult.statusLabelEn || deliveryResult.statusLabel) : deliveryResult.statusLabel}</span>
                </div>
              </div>

              {/* Delivery Details Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '14px',
                paddingTop: '14px',
                borderTop: '1px solid var(--border-color)'
              }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <MapPin size={18} color="var(--text-tertiary)" />
                  <div>
                    <span style={{ color: 'var(--text-tertiary)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>{tr('Wilaya / Adresse', 'الولاية / العنوان', 'Wilaya / Address')}</span>
                    <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>{deliveryResult.customerAddress}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <Truck size={18} color="var(--text-tertiary)" />
                  <div>
                    <span style={{ color: 'var(--text-tertiary)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>{tr('Transporteur', 'شركة التوصيل', 'Carrier')}</span>
                    <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>{deliveryResult.shippingCompany}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <PackageCheck size={18} color="#10B981" />
                  <div>
                    <span style={{ color: 'var(--text-tertiary)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>{tr('Montant Total', 'المبلغ الإجمالي', 'Total Amount')}</span>
                    <strong style={{ color: '#10B981', fontSize: '0.95rem' }}>{deliveryResult.totalAmount?.toLocaleString()} DZD</strong>
                  </div>
                </div>
              </div>

              {/* Interactive Timeline Stepper / Historique de Suivi */}
              {deliveryResult.history && deliveryResult.history.length > 0 && (
                <div style={{
                  paddingTop: '16px',
                  borderTop: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-tertiary)' }}>
                    {tr('Historique & Étapes de Suivi', 'مراحل تتبع الشحنة', 'Tracking Timeline')}
                  </span>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {deliveryResult.history.map((step, idx) => {
                      const isCompleted = step.completed;
                      return (
                        <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                          <div style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            background: isCompleted ? '#10B981' : 'var(--bg-card)',
                            border: `2px solid ${isCompleted ? '#10B981' : 'var(--border-color)'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: isCompleted ? '#FFFFFF' : 'var(--text-secondary)',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            flexShrink: 0,
                            marginTop: '2px'
                          }}>
                            {isCompleted ? <CheckCircle2 size={16} /> : (idx + 1)}
                          </div>

                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.88rem', fontWeight: isCompleted ? 700 : 500, color: isCompleted ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                                {typeof step.statusLabel === 'object' ? ((step.statusLabel as any)[lang] || (step.statusLabel as any).fr) : step.statusLabel}
                              </span>
                              <span style={{
                                fontSize: '0.75rem',
                                color: isCompleted ? '#0055FF' : 'var(--text-tertiary)',
                                fontWeight: 700,
                                background: isCompleted ? 'rgba(0, 85, 255, 0.08)' : 'var(--bg-card)',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: isCompleted ? '1px solid rgba(0, 85, 255, 0.2)' : '1px solid var(--border-color)',
                                whiteSpace: 'nowrap'
                              }}>
                                📅 {step.dateStr} {step.timeStr ? `🕒 ${step.timeStr}` : ''}
                              </span>
                            </div>
                            {step.note && (
                              <span style={{ fontSize: '0.78rem', color: '#0055FF', fontWeight: 600, display: 'block', marginTop: '2px' }}>
                                {step.note}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Repair SAV Result Card */}
          {activeTab === 'repair' && repairResult && (
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px'
            }}>
              {/* Status Banner Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{tr('DOSSIER SAV', 'ملف الصيانة', 'REPAIR DOSSIER')}</span>
                  <h4 style={{ margin: '2px 0 0 0', fontSize: '1.2rem', fontWeight: 900, color: '#0055FF' }}>{repairResult.id}</h4>
                </div>
                <div style={{
                  padding: '6px 16px',
                  borderRadius: '24px',
                  background: `${repairResult.statusColor}15`,
                  border: `1px solid ${repairResult.statusColor}40`,
                  color: repairResult.statusColor,
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Clock size={15} />
                  <span>{isAr ? (repairResult.statusLabelAr || repairResult.statusLabel) : isEn ? (repairResult.statusLabelEn || repairResult.statusLabel) : repairResult.statusLabel}</span>
                </div>
              </div>

              {/* Repair Details Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '14px',
                paddingTop: '14px',
                borderTop: '1px solid var(--border-color)'
              }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <Laptop size={18} color="var(--text-tertiary)" />
                  <div>
                    <span style={{ color: 'var(--text-tertiary)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>{tr('Appareil', 'الجهاز', 'Device')}</span>
                    <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>{repairResult.deviceBrand} {repairResult.deviceModel} ({repairResult.deviceType})</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <Calendar size={18} color="var(--text-tertiary)" />
                  <div>
                    <span style={{ color: 'var(--text-tertiary)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>{tr('Date de Dépôt', 'تاريخ الإيداع', 'Drop-off Date')}</span>
                    <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>{repairResult.depositDate}</strong>
                  </div>
                </div>

                {repairResult.completedDate && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <CheckCircle2 size={18} color="#10B981" />
                    <div>
                      <span style={{ color: 'var(--text-tertiary)', display: 'block', fontSize: '0.72rem', fontWeight: 600 }}>{tr('Date d\'Achèvement', 'تاريخ الانتهاء', 'Completed Date')}</span>
                      <strong style={{ color: '#10B981', fontSize: '0.88rem' }}>{repairResult.completedDate}</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
