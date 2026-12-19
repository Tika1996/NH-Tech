import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { useCart } from '../lib/CartContext';
import { getPublishedLaptops, submitWebOrder, type WebsiteLaptop } from '../lib/firebase';
import { formatImageUrl } from '../lib/imageUtils';
import { ALGERIA_WILAYAS } from '../lib/wilayas';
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

  // Order form state
  const [orderForm, setOrderForm] = useState({ name: '', phone: '', email: '', wilaya: '16 - Alger', address: '', notes: '' });
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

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
    if (name) {
      document.title = `${name} — NH TECH`;
    }
  }, [name]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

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
      setOrderError(tr(`Désolé, la quantité disponible en stock est de ${availableStock} unité(s) maximum.`, `الكمية المتوفرة في المخزون هي ${availableStock} فقط`, `Maximum available stock is ${availableStock} unit(s).`));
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

  const mainImg = formatImageUrl(laptop?.image) || PRODUCT_PLACEHOLDER;
  const imagesGallery = Array.from(new Set([
    mainImg,
    ...(laptop?.galleryImages || []).map(img => formatImageUrl(img))
  ])).filter(Boolean);

  const realSpecItems = laptop ? [
    laptop.specs?.cpu ? { icon: Cpu, label: tr('Processeur', 'المعالج', 'Processor'), value: laptop.specs.cpu } : null,
    laptop.specs?.ram ? { icon: HardDrive, label: tr('Mémoire RAM', 'الذاكرة العشوائية RAM', 'RAM Memory'), value: laptop.specs.ram } : null,
    laptop.specs?.ssd ? { icon: HardDrive, label: tr('Stockage', 'التخزين', 'Storage'), value: laptop.specs.ssd } : null,
    laptop.specs?.gpu ? { icon: Monitor, label: tr('Carte Graphique', 'بطاقة الرسوميات', 'Graphics Card'), value: laptop.specs.gpu } : null,
    laptop.specs?.screen ? { icon: Monitor, label: tr('Écran', 'الشاشة', 'Display'), value: laptop.specs.screen } : null,
    laptop.condition ? { icon: Laptop, label: tr('État', 'الحالة', 'Condition'), value: laptop.condition === 'Neuf' ? tr('Neuf', 'جديد', 'New') : laptop.condition } : null,
    laptop.warrantyMonths > 0 ? { icon: Shield, label: tr('Garantie', 'الضمان', 'Warranty'), value: `${laptop.warrantyMonths} ${tr('mois', 'شهراً', 'months')}` } : null,
  ].filter(Boolean) as Array<{ icon: typeof Cpu; label: string; value: string }> : [];

  if (loading) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-secondary)' }}>
        <Loader2 size={42} style={{ animation: 'spin 1s linear infinite' }} />
        <p style={{ marginTop: '16px', fontWeight: 600 }}>{tr('Chargement du laptop...', 'جاري تحميل تفاصيل اللابتوب...', 'Loading laptop details...')}</p>
      </div>
    );
  }

  if (!laptop) {
    return (
      <div style={{ minHeight: '60vh', padding: '120px 20px 80px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <Laptop size={64} style={{ opacity: 0.3, marginBottom: '20px' }} />
        <h2>{tr('Produit introuvable', 'المنتج غير متوفر', 'Product not found')}</h2>
        <p style={{ marginTop: '8px' }}>{tr('Le produit demandé n\'existe pas ou a été retiré du catalogue.', 'الرابط الذي قمت بفتحه غير متاح أو تم حذف المنتج.', 'The requested product does not exist or has been removed.')}</p>
        <Link to="/vente-laptops" className="btn btn-primary" style={{ marginTop: '24px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <ArrowLeft size={16} />
          <span>{tr('Retour aux Laptops', 'العودة إلى قائمة اللابتوبات', 'Back to Laptops')}</span>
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
    <div className="product-detail-page-container animate-fade-in" style={{ padding: '110px 24px 80px', maxWidth: '1280px', margin: '0 auto' }}>
      {/* Top Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', gap: '12px', flexWrap: 'wrap' }}>
        <Link to="/vente-laptops" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem' }}>
          <ArrowLeft size={16} />
          <span>{tr('Retour au catalogue Laptops', 'العودة إلى Laptops', 'Back to Laptops')}</span>
        </Link>

        <button
          type="button"
          onClick={handleCopyLink}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 18px',
            borderRadius: '20px',
            background: copiedLink ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-card, #fff)',
            border: `1px solid ${copiedLink ? '#10B981' : 'var(--border-color, #e2e8f0)'}`,
            color: copiedLink ? '#10B981' : 'var(--text-primary)',
            fontWeight: 700,
            cursor: 'pointer',
            fontSize: '0.85rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
          }}
        >
          {copiedLink ? <CheckCircle size={15} /> : <Share2 size={15} />}
          <span>{copiedLink ? tr('Lien copié !', 'تم نسخ الرابط!', 'Link copied!') : tr('Copier le lien direct', 'نسخ رابط الصفحة', 'Copy direct link')}</span>
        </button>
      </div>

      {/* Main 2-Column Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px', alignItems: 'start', marginBottom: '40px' }}>

        {/* LEFT COLUMN: Gallery & Real Specifications */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

          {/* Gallery Card */}
          <div style={{ background: 'var(--bg-card, #fff)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-color, #e2e8f0)', boxShadow: '0 8px 30px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', gap: '16px', flexDirection: imagesGallery.length > 1 ? 'row' : 'column' }}>
              {imagesGallery.length > 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {imagesGallery.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '12px',
                        border: `2px solid ${activeImageIndex === idx ? '#1E60FF' : 'var(--border-color, #e2e8f0)'}`,
                        padding: '4px',
                        background: 'var(--bg-tertiary, #f8fafc)',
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
                style={{ flex: 1, height: '380px', borderRadius: '18px', background: 'var(--bg-tertiary, #f8fafc)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', cursor: 'zoom-in' }}
              >
                <img
                  src={imagesGallery[activeImageIndex]}
                  alt={name}
                  onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />

                <span style={{ position: 'absolute', top: '16px', right: '16px', background: '#1E60FF', color: '#FFFFFF', padding: '5px 16px', borderRadius: '20px', fontWeight: 800, fontSize: '0.8rem', boxShadow: '0 4px 12px rgba(30,96,255,0.3)' }}>
                  {conditionDisplay}
                </span>

                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{ position: 'absolute', bottom: '16px', display: 'flex', gap: '8px', background: 'var(--bg-header)', backdropFilter: 'blur(8px)', padding: '6px 12px', borderRadius: '20px', border: '1px solid var(--border-color)' }}
                >
                  {laptop.videoUrl && (
                    <>
                      <a
                        href={laptop.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ textDecoration: 'none', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', color: '#1E60FF' }}
                      >
                        <Video size={13} /> {tr('Vidéo', 'فيديو', 'Video')}
                      </a>
                      <span style={{ opacity: 0.3 }}>|</span>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--text-primary)' }}
                  >
                    <Maximize2 size={13} /> {tr('Agrandir', 'تكبير', 'Zoom')}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Real Technical Specifications Grid */}
          {realSpecItems.length > 0 && (
            <div style={{ background: 'var(--bg-card, #fff)', borderRadius: '24px', padding: '24px', border: '1px solid var(--border-color, #e2e8f0)', boxShadow: '0 8px 30px rgba(0,0,0,0.04)' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ padding: '8px', borderRadius: '10px', background: 'rgba(30,96,255,0.08)', color: '#1E60FF', display: 'inline-flex' }}>
                  <Cpu size={18} />
                </span>
                <span>{tr('Spécifications Techniques', 'المواصفات التقنية', 'Technical Specifications')}</span>
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px 20px' }}>
                {realSpecItems.map((spec, i) => {
                  const Icon = spec.icon;
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      <div style={{ padding: '8px', borderRadius: '10px', background: 'var(--bg-tertiary)', color: 'var(--color-primary)', flexShrink: 0 }}><Icon size={16} /></div>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{spec.label}</div>
                        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-primary)' }}>{spec.value}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Honest Shop Guarantees */}
          <div style={{ background: 'var(--bg-card, #fff)', borderRadius: '24px', padding: '20px 24px', border: '1px solid var(--border-color, #e2e8f0)', boxShadow: '0 8px 30px rgba(0,0,0,0.04)' }}>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '14px' }}>
              {tr('Garanties NH TECH incluses', 'ضمانات NH TECH المرفقة', 'Included NH TECH Guarantees')}
            </h4>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <span className="nh-spec-badge">{tr('Vérification complète en atelier', 'فحص شامل في الورشة', 'Full workshop inspection')}</span>
              <span className="nh-spec-badge">{tr('Facture & garantie officielle', 'فاتورة وضمان رسمي', 'Invoice & official warranty')}</span>
              <span className="nh-spec-badge">{tr('Paiement à la livraison', 'الدفع عند الاستلام', 'Cash on delivery')}</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Product Info & Order Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          <div>
            {laptop.brand && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#1E60FF', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.75rem' }}>
                  {laptop.brand[0]}
                </div>
                <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                  {laptop.brand}
                </span>
              </div>
            )}

            <h1 style={{ fontSize: '2.1rem', fontWeight: 900, color: 'var(--text-primary)', margin: '4px 0 6px', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {name}
            </h1>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', margin: 0 }}>
              {tr('Testé et garanti par l\'atelier NH TECH — Bab Ezzouar, Alger.', 'مفحوص ومضمون في ورشة NH TECH — باب الزوار، الجزائر.', 'Tested and guaranteed by NH TECH Workshop — Bab Ezzouar, Algiers.')}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#1E60FF' }}>
              {laptop.price?.toLocaleString()} DZD
            </div>

            {laptop.warrantyMonths > 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(16, 185, 129, 0.12)', color: '#10B981', fontWeight: 700, fontSize: '0.85rem' }}>
                <Shield size={14} />
                <span>{laptop.warrantyMonths} {tr('mois de garantie', 'شهراً ضمان', 'months warranty')}</span>
              </span>
            )}

            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 14px', borderRadius: '20px', background: laptop.stock > 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)', color: laptop.stock > 0 ? '#10B981' : '#EF4444', fontWeight: 700, fontSize: '0.85rem' }}>
              <CheckCircle size={14} />
              <span>{laptop.stock > 0 ? tr(`En stock (${laptop.stock})`, `متوفر (${laptop.stock})`, `In stock (${laptop.stock})`) : tr('Rupture de stock', 'نفذت الكمية', 'Out of stock')}</span>
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {laptop.specs?.cpu && (
              <span style={{ padding: '6px 12px', borderRadius: '10px', background: 'var(--bg-card, #fff)', border: '1px solid var(--border-color, #e2e8f0)', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Cpu size={13} color="#1E60FF" /> {laptop.specs.cpu}
              </span>
            )}
            {laptop.specs?.ram && (
              <span style={{ padding: '6px 12px', borderRadius: '10px', background: 'var(--bg-card, #fff)', border: '1px solid var(--border-color, #e2e8f0)', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <HardDrive size={13} color="#1E60FF" /> {laptop.specs.ram}
              </span>
            )}
            {laptop.specs?.ssd && (
              <span style={{ padding: '6px 12px', borderRadius: '10px', background: 'var(--bg-card, #fff)', border: '1px solid var(--border-color, #e2e8f0)', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <HardDrive size={13} color="#1E60FF" /> {laptop.specs.ssd}
              </span>
            )}
            {laptop.specs?.gpu && (
              <span style={{ padding: '6px 12px', borderRadius: '10px', background: 'var(--bg-card, #fff)', border: '1px solid var(--border-color, #e2e8f0)', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Monitor size={13} color="#1E60FF" /> {laptop.specs.gpu}
              </span>
            )}
          </div>

          {/* Primary CTA Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <button
              className="btn btn-secondary"
              style={{ justifyContent: 'center', height: '52px', borderRadius: '14px', fontWeight: 800, fontSize: '0.96rem', border: '1.5px solid var(--border-color, #e2e8f0)', background: 'var(--bg-card, #fff)' }}
              onClick={(e) => {
                addToCart({
                  id: laptop.id,
                  name,
                  price: laptop.price,
                  image: mainImg,
                  maxStock: laptop.stock,
                  specs: [laptop.specs?.cpu, laptop.specs?.ram].filter(Boolean).join(' | '),
                  type: 'laptop'
                }, e);
              }}
            >
              <ShoppingCart size={18} /> {tr('Ajouter au panier', 'إضافة للسلة', 'Add to cart')}
            </button>

            <button
              className="btn btn-primary"
              style={{ justifyContent: 'center', height: '52px', borderRadius: '14px', fontWeight: 800, fontSize: '0.96rem', background: '#1E60FF', boxShadow: '0 6px 20px rgba(30,96,255,0.35)' }}
              onClick={() => {
                const formEl = document.getElementById('order-checkout-card');
                if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <Zap size={18} /> {tr('Acheter directement', 'شراء مباشر', 'Buy now')}
            </button>
          </div>

          {/* Order Checkout Card */}
          <div id="order-checkout-card" style={{ background: 'var(--bg-card, #fff)', borderRadius: '24px', padding: '26px', border: '1px solid var(--border-color, #e2e8f0)', boxShadow: '0 8px 30px rgba(0,0,0,0.04)' }}>
            {orderSuccess ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <CheckCircle size={56} color="#10b981" style={{ marginBottom: '14px' }} />
                <h3 style={{ fontSize: '1.35rem', fontWeight: 900 }}>{tr('Commande envoyée avec succès !', 'تم إرسال طلبك بنجاح!', 'Order placed successfully!')}</h3>
                <p style={{ color: 'var(--text-secondary)', margin: '10px 0' }}>{tr('N° de suivi de commande :', 'رقم الطلب الخاص بك:', 'Order tracking ID:')} <strong>{orderSuccess}</strong></p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{tr('Notre équipe vous contactera par téléphone sous peu pour valider l\'expédition.', 'سيتم التواصل معك هاتفياً لتأكيد الشحن.', 'Our team will call you shortly to confirm shipping.')}</p>
              </div>
            ) : (
              <>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 4px' }}>
                  {tr('Commander ce Laptop', 'طلب هذا اللابتوب', 'Order This Laptop')}
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
                  {tr('Remplissez vos informations pour la livraison dans les 58 wilayas.', 'أدخل معلوماتك للتوصيل إلى جميع الولايات.', 'Enter your details for delivery across all 58 wilayas.')}
                </p>

                {orderError && (
                  <div className="nh-error-box">
                    <AlertCircle size={16} />
                    <span>{orderError}</span>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                        <User size={13} /> {tr('Nom & Prénom *', 'الاسم الكامل *', 'Full Name *')}
                      </label>
                      <input
                        type="text"
                        value={orderForm.name}
                        onChange={e => setOrderForm(p => ({ ...p, name: e.target.value }))}
                        placeholder={tr('Ex : Karim Benali', 'مثال: كريم بن علي', 'e.g. Karim Benali')}
                        style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: '1.5px solid var(--border-input)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                        <Phone size={13} /> {tr('Téléphone *', 'رقم الهاتف *', 'Phone *')}
                      </label>
                      <input
                        type="tel"
                        value={orderForm.phone}
                        onChange={e => setOrderForm(p => ({ ...p, phone: e.target.value }))}
                        placeholder="0550 12 34 56"
                        style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: '1.5px solid var(--border-input)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                        <ShoppingCart size={13} /> {tr('Quantité *', 'الكمية *', 'Qty *')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={laptop.stock || 1}
                        value={orderQuantity}
                        onChange={e => setOrderQuantity(Math.max(1, Math.min(laptop.stock || 1, Number(e.target.value))))}
                        style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: '1.5px solid var(--border-input)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 800, outline: 'none' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                        <MapPin size={13} /> {tr('Wilaya *', 'الولاية *', 'Wilaya *')}
                      </label>
                      <select
                        value={orderForm.wilaya}
                        onChange={e => setOrderForm(p => ({ ...p, wilaya: e.target.value }))}
                        style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: '1.5px solid var(--border-input)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none' }}
                      >
                        {ALGERIA_WILAYAS.map(w => <option key={w} value={w}>{w}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <MapPin size={13} /> {tr('Commune / Adresse', 'البلدية / العنوان', 'City / Address')}
                    </label>
                    <input
                      type="text"
                      value={orderForm.address}
                      onChange={e => setOrderForm(p => ({ ...p, address: e.target.value }))}
                      placeholder={tr('Commune, quartier...', 'البلدية، الحي...', 'City, street...')}
                      style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: '1.5px solid var(--border-input)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <MessageSquare size={13} /> {tr('Remarques (Optionnel)', 'ملاحظات إضافية', 'Notes (Optional)')}
                    </label>
                    <textarea
                      value={orderForm.notes}
                      onChange={e => setOrderForm(p => ({ ...p, notes: e.target.value }))}
                      rows={2}
                      placeholder={tr('Instructions spécifiques pour le livreur...', 'توجيهات للموزع...', 'Delivery instructions...')}
                      style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: '1.5px solid var(--border-input)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', resize: 'vertical' }}
                    />
                  </div>
                </div>

                <button
                  className="btn btn-primary"
                  style={{
                    width: '100%',
                    marginTop: '20px',
                    height: '50px',
                    borderRadius: '14px',
                    fontWeight: 900,
                    fontSize: '0.98rem',
                    background: (laptop.stock || 0) <= 0 ? '#94A3B8' : '#1E60FF',
                    justifyContent: 'center',
                    boxShadow: (laptop.stock || 0) <= 0 ? 'none' : '0 6px 20px rgba(30,96,255,0.35)',
                    cursor: (laptop.stock || 0) <= 0 ? 'not-allowed' : 'pointer'
                  }}
                  onClick={handleOrder}
                  disabled={orderSubmitting || !orderForm.name.trim() || !orderForm.phone.trim() || (laptop.stock || 0) <= 0}
                >
                  {orderSubmitting ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <ShoppingCart size={18} />}
                  <span>
                    {(laptop.stock || 0) <= 0
                      ? tr('Rupture de Stock', 'غير متوفر في المخزون', 'Out of Stock')
                      : tr(`Confirmer la Commande (${orderQuantity})`, `تأكيد وشراء (${orderQuantity})`, `Confirm Order (${orderQuantity})`)}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Trust Badges Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', background: 'var(--bg-card, #fff)', padding: '24px', borderRadius: '24px', border: '1px solid var(--border-color, #e2e8f0)', boxShadow: '0 8px 30px rgba(0,0,0,0.03)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ padding: '12px', borderRadius: '14px', background: 'rgba(30,96,255,0.08)', color: '#1E60FF' }}><Truck size={22} /></div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{tr('Livraison rapide', 'توصيل سريع', 'Fast delivery')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tr('24h - 48h dans 58 wilayas', '24-48 سا لـ 58 ولاية', '24-48h across 58 wilayas')}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ padding: '12px', borderRadius: '14px', background: 'rgba(30,96,255,0.08)', color: '#1E60FF' }}><CreditCard size={22} /></div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{tr('Paiement à la livraison', 'الدفع عند الاستلام', 'Cash on delivery')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tr('Payez à la réception du colis', 'ادفع عند استلام الطرد', 'Pay when you receive it')}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ padding: '12px', borderRadius: '14px', background: 'rgba(30,96,255,0.08)', color: '#1E60FF' }}><Shield size={22} /></div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{tr('Produits authentiques', 'منتجات أصلية', 'Genuine products')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tr('Garantie officielle incluse', 'ضمان رسمي مرفق', 'Official warranty included')}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ padding: '12px', borderRadius: '14px', background: 'rgba(30,96,255,0.08)', color: '#1E60FF' }}><Headphones size={22} /></div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{tr('Support expert', 'دعم تقني', 'Expert support')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tr('Sam–Jeu 9h–19h', 'السبت–الخميس 9:00–19:00', 'Sat–Thu 9AM–7PM')}</div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(5, 7, 11, 0.92)', backdropFilter: 'blur(8px)', zIndex: 4000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label={tr('Fermer', 'إغلاق', 'Close')}
            style={{ position: 'absolute', top: '20px', right: '20px', width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <X size={22} />
          </button>

          {imagesGallery.length > 1 && (
            <button
              type="button"
              aria-label={tr('Image précédente', 'الصورة السابقة', 'Previous image')}
              onClick={(e) => { e.stopPropagation(); setActiveImageIndex((i) => (i - 1 + imagesGallery.length) % imagesGallery.length); }}
              style={{ position: 'absolute', left: '20px', width: '46px', height: '46px', borderRadius: '50%', background: 'rgba(255,255,255,0.14)', border: 'none', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <ChevronLeft size={26} />
            </button>
          )}

          <img
            src={imagesGallery[activeImageIndex]}
            alt={name}
            onClick={(e) => e.stopPropagation()}
            onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
            style={{ maxWidth: '90vw', maxHeight: '82vh', objectFit: 'contain', borderRadius: '12px' }}
          />

          {imagesGallery.length > 1 && (
            <>
              <button
                type="button"
                aria-label={tr('Image suivante', 'الصورة التالية', 'Next image')}
                onClick={(e) => { e.stopPropagation(); setActiveImageIndex((i) => (i + 1) % imagesGallery.length); }}
                style={{ position: 'absolute', right: '20px', width: '46px', height: '46px', borderRadius: '50%', background: 'rgba(255,255,255,0.14)', border: 'none', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              >
                <ChevronRight size={26} />
              </button>
              <div style={{ position: 'absolute', bottom: '20px', color: '#FFFFFF', fontSize: '0.88rem', fontWeight: 700, background: 'rgba(0,0,0,0.5)', padding: '6px 14px', borderRadius: '20px' }}>
                {activeImageIndex + 1} / {imagesGallery.length}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
