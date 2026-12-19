import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { useCart } from '../lib/CartContext';
import { getPublishedLaptops, submitWebOrder, type WebsiteLaptop } from '../lib/firebase';
import { formatImageUrl } from '../lib/imageUtils';
import { ALGERIA_WILAYAS } from '../lib/wilayas';
import { useScrollReveal, handleSpotlightMove } from '../lib/useScrollEffects';
import {
  Laptop, Cpu, HardDrive, Monitor, Shield, ShoppingCart,
  ArrowLeft, CheckCircle, Phone, User, MapPin, MessageSquare, Loader2, Share2,
  Zap, CreditCard, Headphones, Truck, Video, Maximize2, AlertCircle, X, ChevronLeft, ChevronRight
} from 'lucide-react';

const PRODUCT_PLACEHOLDER = './assets/placeholder-product.svg';

export default function LaptopDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { lang } = useLanguage();
  const { addToCart } = useCart();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);

  const [laptop, setLaptop] = useState<WebsiteLaptop | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [orderForm, setOrderForm] = useState({ name: '', phone: '', email: '', wilaya: '16 - Alger', address: '', notes: '' });
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);
  useScrollReveal([id]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLaptop(null);
    setActiveImageIndex(0);
    getPublishedLaptops()
      .then(data => {
        const cleanId = id.trim().toLowerCase();
        const match = data.find(l => l.id.trim().toLowerCase() === cleanId);
        setLaptop(match || null);
      })
      .catch(err => console.error('[LAPTOP DETAIL] Error:', err))
      .finally(() => setLoading(false));
  }, [id]);

  const name = laptop ? ((isAr ? laptop.name?.ar : laptop.name?.fr) || laptop.name?.fr || laptop.name?.ar || '') : '';

  useEffect(() => {
    if (name) document.title = `${name} — NH TECH`;
  }, [name]);

  const mainImg = formatImageUrl(laptop?.image) || PRODUCT_PLACEHOLDER;
  const imagesGallery = Array.from(new Set([
    mainImg,
    ...(laptop?.galleryImages || []).map(img => formatImageUrl(img))
  ])).filter(Boolean);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (imagesGallery.length > 1 && e.key === 'ArrowRight') {
        setActiveImageIndex(i => (i + 1) % imagesGallery.length);
      }
      if (imagesGallery.length > 1 && e.key === 'ArrowLeft') {
        setActiveImageIndex(i => (i - 1 + imagesGallery.length) % imagesGallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, imagesGallery.length]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleOrder = async () => {
    setOrderError(null);
    if (!laptop || !orderForm.name.trim() || !orderForm.phone.trim()) return;

    const availableStock = laptop.stock ?? 0;
    if (availableStock <= 0) {
      setOrderError(tr('Désolé, ce produit est actuellement en rupture de stock.', 'هذا المنتج غير متوفر في المخزون حالياً', 'Sorry, this product is currently out of stock.'));
      return;
    }

    if (orderQuantity > availableStock) {
      setOrderError(tr(`Quantité maximale disponible : ${availableStock}.`, `الكمية المتوفرة هي ${availableStock} فقط.`, `Maximum available quantity: ${availableStock}.`));
      return;
    }

    setOrderSubmitting(true);
    try {
      const fullAddress = orderForm.address.trim()
        ? `${orderForm.wilaya} - ${orderForm.address.trim()}`
        : orderForm.wilaya;
      const orderId = await submitWebOrder({
        productId: laptop.id,
        productName: name,
        productType: 'laptop',
        quantity: orderQuantity,
        unitPrice: laptop.price,
        customerName: orderForm.name,
        customerPhone: orderForm.phone,
        customerEmail: orderForm.email || undefined,
        customerAddress: fullAddress,
        notes: orderForm.notes || undefined,
      });
      setOrderSuccess(orderId);
    } catch (err: any) {
      console.error('Order error:', err);
      setOrderError(err?.message || tr('Erreur lors de la réservation', 'حدث خطأ أثناء الطلب', 'Error submitting order'));
    } finally {
      setOrderSubmitting(false);
    }
  };

  const realSpecItems = laptop ? [
    laptop.specs?.cpu ? { icon: Cpu, label: tr('Processeur', 'المعالج', 'Processor'), value: laptop.specs.cpu } : null,
    laptop.specs?.ram ? { icon: HardDrive, label: tr('Mémoire RAM', 'الذاكرة العشوائية', 'Memory RAM'), value: laptop.specs.ram } : null,
    laptop.specs?.ssd ? { icon: HardDrive, label: tr('Stockage', 'التخزين', 'Storage'), value: laptop.specs.ssd } : null,
    laptop.specs?.gpu ? { icon: Monitor, label: tr('Carte graphique', 'بطاقة الرسوميات', 'Graphics'), value: laptop.specs.gpu } : null,
    laptop.specs?.screen ? { icon: Monitor, label: tr('Écran', 'الشاشة', 'Display'), value: laptop.specs.screen } : null,
    laptop.condition ? { icon: Laptop, label: tr('État', 'الحالة', 'Condition'), value: laptop.condition === 'Neuf' ? tr('Neuf', 'جديد', 'New') : laptop.condition } : null,
    laptop.warrantyMonths > 0 ? { icon: Shield, label: tr('Garantie', 'الضمان', 'Warranty'), value: `${laptop.warrantyMonths} ${tr('mois', 'شهراً', 'months')}` } : null,
  ].filter(Boolean) as Array<{ icon: typeof Cpu; label: string; value: string }> : [];

  if (loading) {
    return (
      <div className="detail-page">
        <div className="detail-grid">
          <div className="nh-skeleton" style={{ aspectRatio: '4 / 3', width: '100%' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="nh-skeleton" style={{ height: '32px', width: '75%' }} />
            <div className="nh-skeleton" style={{ height: '44px', width: '45%' }} />
            <div className="nh-skeleton" style={{ height: '240px', width: '100%' }} />
          </div>
        </div>
      </div>
    );
  }

  if (!laptop) {
    return (
      <div className="detail-page" style={{ textAlign: 'center', paddingTop: '140px' }}>
        <Laptop size={56} color="var(--text-tertiary)" style={{ margin: '0 auto 18px' }} />
        <h2>{tr('Produit introuvable', 'المنتج غير متوفر', 'Product not found')}</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '10px 0 24px' }}>
          {tr('Le laptop demandé n\'existe pas ou a été retiré du catalogue.', 'الرابط غير متاح أو تم حذف المنتج.', 'This laptop does not exist or has been removed.')}
        </p>
        <Link to="/vente-laptops" className="btn btn-primary">
          <ArrowLeft size={16} /> {tr('Retour aux Laptops', 'العودة إلى اللابتوبات', 'Back to Laptops')}
        </Link>
      </div>
    );
  }

  const conditionDisplay = laptop.condition === 'Neuf'
    ? tr('Neuf', 'جديد', 'New')
    : laptop.condition === 'Reconditionné'
      ? tr('Reconditionné', 'مُجدّد', 'Refurbished')
      : laptop.condition || tr('Neuf', 'جديد', 'New');

  return (
    <div className="detail-page page-enter">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', gap: '12px', flexWrap: 'wrap' }}>
        <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
          <Link to="/" style={{ textDecoration: 'none' }}>{tr('Accueil', 'الرئيسية', 'Home')}</Link>
          <span>/</span>
          <Link to="/vente-laptops" style={{ textDecoration: 'none' }}>{tr('Laptops', 'لابتوبات', 'Laptops')}</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{name}</span>
        </nav>

        <button type="button" onClick={handleCopyLink} className="btn btn-secondary btn-sm">
          {copiedLink ? <CheckCircle size={14} color="#22C55E" /> : <Share2 size={14} />}
          <span>{copiedLink ? tr('Lien copié !', 'تم نسخ الرابط!', 'Copied!') : tr('Copier le lien', 'نسخ الرابط', 'Copy link')}</span>
        </button>
      </div>

      <div className="detail-grid" style={{ marginBottom: '36px' }}>
        {/* Sticky Left Column */}
        <div className="detail-sticky" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', gap: '12px', flexDirection: imagesGallery.length > 1 ? 'row' : 'column' }}>
              {imagesGallery.length > 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
                  {imagesGallery.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '8px',
                        border: `2px solid ${activeImageIndex === idx ? '#00F0FF' : 'var(--border-color)'}`,
                        padding: '3px',
                        background: 'var(--bg-tertiary)',
                        cursor: 'pointer',
                        overflow: 'hidden'
                      }}
                    >
                      <img src={img} alt={`${name} ${idx + 1}`} onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    </button>
                  ))}
                </div>
              )}

              <div
                onClick={() => setLightboxOpen(true)}
                style={{ flex: 1, aspectRatio: '4 / 3', borderRadius: '12px', background: '#0F131A', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', cursor: 'zoom-in', overflow: 'hidden' }}
              >
                <img
                  src={imagesGallery[activeImageIndex]}
                  alt={name}
                  fetchPriority="high"
                  onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />

                <span className="product-badge">{conditionDisplay}</span>

                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{ position: 'absolute', bottom: '12px', display: 'flex', gap: '8px', background: 'rgba(11,12,16,0.82)', padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(192,198,204,0.2)' }}
                >
                  {laptop.videoUrl && (
                    <a
                      href={laptop.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ textDecoration: 'none', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#00F0FF' }}
                    >
                      <Video size={13} /> {tr('Vidéo', 'فيديو', 'Video')}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#FFFFFF' }}
                  >
                    <Maximize2 size={13} /> {tr('Agrandir', 'تكبير', 'Zoom')}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {realSpecItems.length > 0 && (
            <div className="card nh-reveal" data-reveal>
              <h2 style={{ fontSize: '1.05rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Cpu size={17} color="var(--accent-text)" />
                <span>{tr('Spécifications techniques', 'المواصفات التقنية', 'Technical Specifications')}</span>
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
                {realSpecItems.map((spec, i) => {
                  const Icon = spec.icon;
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px', borderRadius: '8px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
                      <Icon size={15} color="var(--accent-text)" style={{ flexShrink: 0, marginTop: '3px' }} />
                      <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>{spec.label}</div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary)' }}>{spec.value}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Title, Price, CTAs & Order Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            {laptop.brand && (
              <div className="nh-pillar-num" style={{ marginBottom: '6px' }}>{laptop.brand}</div>
            )}
            <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', lineHeight: 1.2, marginBottom: '8px' }}>{name}</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              {tr('Vérifié en atelier NH TECH — Cité Bousehaki, Bab Ezzouar.', 'مفحوص في ورشة NH TECH — حي بوسحاقي، باب الزوار.', 'Inspected at NH TECH Workshop — Cité Bousehaki, Bab Ezzouar.')}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <span className="product-price" style={{ fontSize: 'clamp(1.65rem, 3vw, 2.2rem)' }}>
              {laptop.price?.toLocaleString()} DZD
            </span>
            {laptop.warrantyMonths > 0 && (
              <span className="nh-spec-badge" style={{ color: 'var(--status-success)', borderColor: 'rgba(34,197,94,0.35)' }}>
                <Shield size={14} /> {laptop.warrantyMonths} {tr('mois garantie', 'شهر ضمان', 'mo. warranty')}
              </span>
            )}
            <span className="nh-spec-badge" style={{ color: laptop.stock > 0 ? 'var(--status-success)' : 'var(--status-error)' }}>
              <CheckCircle size={14} /> {laptop.stock > 0 ? tr(`En stock (${laptop.stock})`, `متوفر (${laptop.stock})`, `In stock (${laptop.stock})`) : tr('Rupture', 'نفذ', 'Out of stock')}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={(e) => addToCart({
                id: laptop.id,
                name,
                price: laptop.price,
                image: mainImg,
                maxStock: laptop.stock,
                specs: [laptop.specs?.cpu, laptop.specs?.ram].filter(Boolean).join(' | '),
                type: 'laptop'
              }, e)}
            >
              <ShoppingCart size={17} /> {tr('Ajouter au panier', 'إضافة للسلة', 'Add to cart')}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => document.getElementById('order-checkout-card')?.scrollIntoView({ behavior: 'smooth' })}
            >
              <Zap size={17} /> {tr('Commander', 'شراء مباشر', 'Buy now')}
            </button>
          </div>

          <div id="order-checkout-card" className="card nh-spotlight" onPointerMove={handleSpotlightMove}>
            {orderSuccess ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <CheckCircle size={50} color="#22C55E" style={{ margin: '0 auto 12px' }} />
                <h3 style={{ fontSize: '1.3rem', marginBottom: '8px' }}>{tr('Commande confirmée !', 'تم إرسال طلبك!', 'Order confirmed!')}</h3>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 8px' }}>{tr('N° de suivi :', 'رقم الطلب:', 'Tracking ID:')} <strong>{orderSuccess}</strong></p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                  {tr('Notre équipe vous appelle sous peu pour valider la livraison.', 'سنتصل بك قريباً لتأكيد التوصيل.', 'Our team will call you shortly to confirm shipping.')}
                </p>
              </div>
            ) : (
              <>
                <h3 style={{ fontSize: '1.08rem', marginBottom: '4px' }}>{tr('Commander ce Laptop', 'طلب هذا اللابتوب', 'Order This Laptop')}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0 0 18px' }}>
                  {tr('Paiement à la livraison dans les 58 wilayas.', 'الدفع عند الاستلام في 58 ولاية.', 'Cash on delivery across all 58 wilayas.')}
                </p>

                {orderError && (
                  <div className="nh-error-box">
                    <AlertCircle size={16} />
                    <span>{orderError}</span>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="grid-2" style={{ gap: '12px' }}>
                    <div className="modal-field">
                      <label><User size={13} /> {tr('Nom complet *', 'الاسم الكامل *', 'Full name *')}</label>
                      <input type="text" value={orderForm.name} onChange={e => setOrderForm(p => ({ ...p, name: e.target.value }))} placeholder={tr('Votre nom', 'الاسم الكامل', 'Your name')} />
                    </div>
                    <div className="modal-field">
                      <label><Phone size={13} /> {tr('Téléphone *', 'رقم الهاتف *', 'Phone *')}</label>
                      <input type="tel" value={orderForm.phone} onChange={e => setOrderForm(p => ({ ...p, phone: e.target.value }))} placeholder="05XX XX XX XX" />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '12px' }}>
                    <div className="modal-field">
                      <label><ShoppingCart size={13} /> {tr('Qté *', 'الكمية *', 'Qty *')}</label>
                      <input type="number" min={1} max={laptop.stock || 1} value={orderQuantity} onChange={e => setOrderQuantity(Math.max(1, Math.min(laptop.stock || 1, Number(e.target.value))))} />
                    </div>
                    <div className="modal-field">
                      <label><MapPin size={13} /> {tr('Wilaya *', 'الولاية *', 'Wilaya *')}</label>
                      <select value={orderForm.wilaya} onChange={e => setOrderForm(p => ({ ...p, wilaya: e.target.value }))}>
                        {ALGERIA_WILAYAS.map(w => <option key={w} value={w}>{w}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="modal-field">
                    <label><MapPin size={13} /> {tr('Commune / Adresse', 'البلدية / العنوان', 'City / Address')}</label>
                    <input type="text" value={orderForm.address} onChange={e => setOrderForm(p => ({ ...p, address: e.target.value }))} placeholder={tr('Commune, quartier...', 'البلدية، الحي...', 'City, street...')} />
                  </div>

                  <div className="modal-field">
                    <label><MessageSquare size={13} /> {tr('Remarques', 'ملاحظات', 'Notes')}</label>
                    <textarea rows={2} value={orderForm.notes} onChange={e => setOrderForm(p => ({ ...p, notes: e.target.value }))} placeholder={tr('Instructions pour le livreur...', 'توجيهات للموزع...', 'Delivery instructions...')} />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', marginTop: '18px' }}
                  onClick={handleOrder}
                  disabled={orderSubmitting || !orderForm.name.trim() || !orderForm.phone.trim() || (laptop.stock || 0) <= 0}
                >
                  {orderSubmitting ? <Loader2 size={16} className="spin-icon" /> : <ShoppingCart size={16} />}
                  <span>
                    {(laptop.stock || 0) <= 0
                      ? tr('Rupture de stock', 'نفذت الكمية', 'Out of stock')
                      : tr(`Confirmer (${(laptop.price * orderQuantity).toLocaleString()} DZD)`, `تأكيد (${(laptop.price * orderQuantity).toLocaleString()} DZD)`, `Confirm (${(laptop.price * orderQuantity).toLocaleString()} DZD)`)}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Trust Row */}
      <div className="stats-strip nh-reveal" data-reveal style={{ textAlign: 'start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="hero-dock-icon"><Truck size={18} /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{tr('Livraison 24h–48h', 'توصيل 24-48 سا', '24–48h Delivery')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tr('58 wilayas', '58 ولاية', '58 wilayas')}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="hero-dock-icon"><CreditCard size={18} /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{tr('Paiement à la livraison', 'الدفع عند الاستلام', 'Cash on delivery')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tr('Vérification à la réception', 'فحص عند الاستلام', 'Check on arrival')}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="hero-dock-icon"><Shield size={18} /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{tr('Garantie officielle', 'ضمان رسمي', 'Official warranty')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tr('Facture atelier', 'فاتورة المحل', 'Shop invoice')}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="hero-dock-icon"><Headphones size={18} /></div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{tr('Support technique', 'دعم تقني', 'Tech support')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tr('Sam–Jeu 9h–19h', 'السبت–الخميس 9:00–19:00', 'Sat–Thu 9AM–7PM')}</div>
          </div>
        </div>
      </div>

      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(5,7,11,0.94)', zIndex: 4000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
        >
          <button type="button" onClick={() => setLightboxOpen(false)} aria-label={tr('Fermer', 'إغلاق', 'Close')} className="modal-close-btn" style={{ position: 'fixed', top: '20px', right: '20px' }}>
            <X size={20} />
          </button>
          {imagesGallery.length > 1 && (
            <button type="button" aria-label={tr('Précédent', 'السابق', 'Previous')} onClick={(e) => { e.stopPropagation(); setActiveImageIndex(i => (i - 1 + imagesGallery.length) % imagesGallery.length); }} className="icon-btn" style={{ position: 'fixed', left: '20px', width: '44px', height: '44px' }}>
              <ChevronLeft size={22} />
            </button>
          )}
          <img src={imagesGallery[activeImageIndex]} alt={name} onClick={(e) => e.stopPropagation()} onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }} style={{ maxWidth: '90vw', maxHeight: '82vh', objectFit: 'contain', borderRadius: '10px' }} />
          {imagesGallery.length > 1 && (
            <>
              <button type="button" aria-label={tr('Suivant', 'التالي', 'Next')} onClick={(e) => { e.stopPropagation(); setActiveImageIndex(i => (i + 1) % imagesGallery.length); }} className="icon-btn" style={{ position: 'fixed', right: '20px', width: '44px', height: '44px' }}>
                <ChevronRight size={22} />
              </button>
              <div style={{ position: 'fixed', bottom: '20px', color: '#FFFFFF', fontSize: '0.84rem', fontWeight: 700, background: 'rgba(11,12,16,0.75)', padding: '6px 14px', borderRadius: '8px' }}>
                {activeImageIndex + 1} / {imagesGallery.length}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
