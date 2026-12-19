import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { getPublishedLaptops, submitWebOrder, type WebsiteLaptop } from '../lib/firebase';
import { formatImageUrl } from '../lib/imageUtils';
import { ALGERIA_WILAYAS } from '../lib/wilayas';
import { useCart } from '../lib/CartContext';
import { useToast } from '../lib/ToastContext';
import {
  Laptop, Search, Loader2, Cpu, HardDrive, Monitor,
  Shield, ShoppingCart, X, CheckCircle, Phone, User, MapPin, MessageSquare, ArrowUpDown
} from 'lucide-react';

const PRODUCT_PLACEHOLDER = './assets/placeholder-product.svg';

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'stock_desc';

export default function VenteLaptopsPage() {
  const { lang } = useLanguage();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);

  const [laptops, setLaptops] = useState<WebsiteLaptop[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeBrand, setActiveBrand] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  // Order & Detail modal state
  const [detailLaptop, setDetailLaptop] = useState<WebsiteLaptop | null>(null);
  const [orderLaptop, setOrderLaptop] = useState<WebsiteLaptop | null>(null);
  const [orderForm, setOrderForm] = useState({ name: '', phone: '', email: '', wilaya: '16 - Alger', address: '', notes: '' });
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  useEffect(() => {
    getPublishedLaptops()
      .then(data => {
        setLaptops(data);
        const params = new URLSearchParams(window.location.hash.split('?')[1] || window.location.search);
        const qId = params.get('id');
        const qSearch = params.get('search');
        if (qId) {
          const match = data.find(l => l.id === qId);
          if (match) setDetailLaptop(match);
        } else if (qSearch) {
          const match = data.find(l => (l.name?.fr || l.name?.ar || '').toLowerCase().includes(qSearch.toLowerCase()));
          if (match) setDetailLaptop(match);
          else setSearchQuery(qSearch);
        }
      })
      .catch(err => console.error('[WEBSITE] Failed to load laptops:', err))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const cats = new Set(laptops.map(l => l.category).filter(Boolean));
    return ['all', ...Array.from(cats)];
  }, [laptops]);

  const brands = useMemo(() => {
    const b = new Set(laptops.map(l => l.brand).filter(Boolean));
    return ['all', ...Array.from(b)];
  }, [laptops]);

  const filteredLaptops = useMemo(() => {
    const filtered = laptops.filter(l => {
      const name = l.name?.fr || l.name?.ar || '';
      const q = searchQuery.toLowerCase();
      const matchSearch = !searchQuery || name.toLowerCase().includes(q) || (l.brand || '').toLowerCase().includes(q) || (l.specs?.cpu || '').toLowerCase().includes(q);
      const matchCat = activeCategory === 'all' || l.category === activeCategory;
      const matchBrand = activeBrand === 'all' || l.brand === activeBrand;
      return matchSearch && matchCat && matchBrand;
    });

    if (sortBy === 'price_asc') return [...filtered].sort((a, b) => (a.price || 0) - (b.price || 0));
    if (sortBy === 'price_desc') return [...filtered].sort((a, b) => (b.price || 0) - (a.price || 0));
    if (sortBy === 'stock_desc') return [...filtered].sort((a, b) => (b.stock || 0) - (a.stock || 0));
    return filtered;
  }, [laptops, searchQuery, activeCategory, activeBrand, sortBy]);

  const getLaptopName = (l: WebsiteLaptop) => (isAr ? l.name?.ar : l.name?.fr) || l.name?.fr || l.name?.ar || '';

  const handleOrder = async () => {
    if (!orderLaptop || !orderForm.name.trim() || !orderForm.phone.trim()) return;
    setOrderSubmitting(true);
    try {
      const fullAddress = orderForm.address.trim()
        ? `${orderForm.wilaya} - ${orderForm.address.trim()}`
        : orderForm.wilaya;
      const orderId = await submitWebOrder({
        productId: orderLaptop.id,
        productName: getLaptopName(orderLaptop),
        productType: 'laptop',
        quantity: 1,
        unitPrice: orderLaptop.price,
        customerName: orderForm.name,
        customerPhone: orderForm.phone,
        customerEmail: orderForm.email || undefined,
        customerAddress: fullAddress,
        notes: orderForm.notes || undefined,
      });
      setOrderSuccess(orderId);
    } catch (err: any) {
      console.error('Order error:', err);
      showToast(err?.message || tr('Erreur lors de la validation de la commande.', 'حدث خطأ أثناء إرسال الطلب', 'Error while submitting your order.'), 'error');
    } finally {
      setOrderSubmitting(false);
    }
  };

  const closeOrderModal = () => {
    setOrderLaptop(null);
    setOrderForm({ name: '', phone: '', email: '', wilaya: '16 - Alger', address: '', notes: '' });
    setOrderSuccess(null);
  };

  const conditionLabel = (c: string) => {
    if (c === 'Neuf') return tr('Neuf', 'جديد', 'New');
    if (c === 'Reconditionné') return tr('Reconditionné', 'مُجدّد', 'Refurbished');
    if (c === 'Bon état') return tr('Bon état', 'حالة جيدة', 'Good Condition');
    return c || tr('Neuf', 'جديد', 'New');
  };

  const categoryLabel = (c: string) => {
    if (c === 'all') return tr('Tous', 'الكل', 'All');
    if (c === 'gaming') return tr('Gaming', 'ألعاب', 'Gaming');
    if (c === 'ultrabook') return tr('Ultrabook', 'ألترابوك', 'Ultrabook');
    if (c === 'office') return tr('Bureautique', 'مكتبي', 'Office');
    if (c === 'workstation') return tr('Workstation', 'ورشة عمل', 'Workstation');
    return c ? c.charAt(0).toUpperCase() + c.slice(1) : c;
  };

  return (
    <div className="page-enter">
      {/* HERO */}
      <div className="page-header">
        <div className="container">
          <h1><span className="gradient-text">{tr('Laptops en Vente', 'لابتوبات للبيع', 'Laptops for Sale')}</span></h1>
          <p>{tr('Découvrez notre sélection de laptops disponibles en stock', 'اكتشف مجموعتنا من اللابتوبات المتوفرة', 'Explore our selection of laptops available in stock')}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '24px', flexWrap: 'wrap' }}>
            <div className="hero-tagline" style={{ margin: 0 }}>
              <Laptop size={16} /> {laptops.length} {tr('produits disponibles', 'منتج متوفر', 'products available')}
            </div>
            <div className="hero-tagline" style={{ margin: 0, background: 'var(--bleu-clair)', color: 'var(--bleu)', borderColor: 'rgba(37, 99, 235, 0.2)' }}>
              <Shield size={16} /> {tr('Garantie incluse', 'ضمان متضمن', 'Warranty included')}
            </div>
          </div>
        </div>
      </div>

      <section className="section">
        <div className="container">
          {/* TOOLBAR */}
          <div className="catalogue-toolbar">
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="search-input-wrapper" style={{ flex: 1, minWidth: '220px' }}>
                <Search size={18} className="search-icon" />
                <input
                  type="text"
                  placeholder={tr('Rechercher un laptop...', 'بحث عن لابتوب...', 'Search laptops...')}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ArrowUpDown size={15} color="var(--text-secondary)" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label={tr('Trier par', 'الترتيب حسب', 'Sort by')}
                  style={{
                    padding: '9px 14px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-card)',
                    color: 'var(--text-primary)',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <option value="default">{tr('Tri par défaut', 'الترتيب الافتراضي', 'Default sort')}</option>
                  <option value="price_asc">{tr('Prix croissant', 'السعر: من الأقل للأعلى', 'Price: Low to High')}</option>
                  <option value="price_desc">{tr('Prix décroissant', 'السعر: من الأعلى للأقل', 'Price: High to Low')}</option>
                  <option value="stock_desc">{tr('Stock disponible', 'الأكثر توفراً', 'Most in stock')}</option>
                </select>
              </div>
            </div>

            <div className="filter-pills-row">
              {categories.map(cat => (
                <button key={cat} className={`filter-pill ${activeCategory === cat ? 'active' : ''}`} onClick={() => setActiveCategory(cat)}>
                  {categoryLabel(cat)}
                </button>
              ))}
            </div>

            {brands.length > 2 && (
              <div className="filter-pills-row" style={{ marginTop: '8px' }}>
                {brands.map(b => (
                  <button key={b} className={`filter-pill ${activeBrand === b ? 'active' : ''}`} onClick={() => setActiveBrand(b)} style={{ fontSize: '0.8rem' }}>
                    {b === 'all' ? tr('Toutes marques', 'كل العلامات', 'All brands') : b}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* COUNT */}
          <div style={{ marginBottom: '24px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {filteredLaptops.length} {tr('laptop(s) disponible(s)', 'لابتوب متوفر', 'laptop(s) available')}
          </div>

          {/* GRID */}
          {loading ? (
            <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Loader2 size={36} style={{ animation: 'spin 1s linear infinite' }} />
              <p style={{ marginTop: '12px' }}>{tr('Chargement...', 'جاري التحميل...', 'Loading...')}</p>
            </div>
          ) : filteredLaptops.length === 0 ? (
            <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Laptop size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
              <p>{tr('Aucun laptop disponible pour le moment', 'لا توجد لابتوبات متوفرة حالياً', 'No laptops available right now')}</p>
            </div>
          ) : (
            <div className="formations-grid">
              {filteredLaptops.map(laptop => {
                const name = getLaptopName(laptop);
                const imgSrc = formatImageUrl(laptop.image) || PRODUCT_PLACEHOLDER;
                return (
                  <div className="formation-card" key={laptop.id}>
                    <Link to={`/laptop/${laptop.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                      <div className="formation-card-image">
                        <img
                          src={imgSrc}
                          alt={name}
                          onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                        />
                        <span className="formation-badge-populaire">{conditionLabel(laptop.condition)}</span>
                      </div>
                    </Link>

                    <div className="formation-card-body">
                      {laptop.brand && (
                        <div className="formation-meta">
                          <span>{laptop.brand}</span>
                          {laptop.warrantyMonths > 0 && (
                            <>
                              <span>•</span>
                              <span><Shield size={12} /> {laptop.warrantyMonths} {tr('mois garantie', 'شهر ضمان', 'mo. warranty')}</span>
                            </>
                          )}
                        </div>
                      )}

                      <Link to={`/laptop/${laptop.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <h3>{name}</h3>
                      </Link>

                      <Link to={`/laptop/${laptop.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: '10px 0 16px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {laptop.specs?.cpu && <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Cpu size={13} color="var(--bleu)" /> {laptop.specs.cpu}</div>}
                          {(laptop.specs?.ram || laptop.specs?.ssd) && <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><HardDrive size={13} color="var(--bleu)" /> {[laptop.specs.ram, laptop.specs.ssd].filter(Boolean).join(' • ')}</div>}
                          {laptop.specs?.gpu && <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Monitor size={13} color="var(--bleu)" /> {laptop.specs.gpu}</div>}
                          {laptop.specs?.screen && <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Monitor size={13} color="var(--bleu)" /> {laptop.specs.screen}</div>}
                        </div>
                      </Link>

                      <div className="formation-footer">
                        <div className="formation-footer-price-row">
                          <span className="formation-price-label">{tr('Prix :', 'السعر:', 'Price:')}</span>
                          <span className="formation-price">{laptop.price?.toLocaleString()} DZD</span>
                        </div>

                        <div className="formation-actions-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ width: '100%', justifyContent: 'center' }}
                            onClick={(e) => addToCart({
                              id: laptop.id,
                              name,
                              price: laptop.price,
                              image: imgSrc,
                              maxStock: laptop.stock,
                              specs: [laptop.specs?.cpu, laptop.specs?.ram].filter(Boolean).join(' | '),
                              type: 'laptop'
                            }, e)}
                          >
                            <ShoppingCart size={14} /> {tr('+ Panier', 'السلة', '+ Cart')}
                          </button>

                          <button
                            className="btn btn-primary btn-sm"
                            style={{ width: '100%', justifyContent: 'center' }}
                            onClick={() => setOrderLaptop(laptop)}
                          >
                            {tr('Commander', 'طلب الآن', 'Order')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* QUICK DETAIL MODAL */}
      {detailLaptop && (
        <div className="modal-backdrop-web" onClick={() => setDetailLaptop(null)} style={{ zIndex: 9999 }}>
          <div className="modal-content-web" onClick={e => e.stopPropagation()} style={{ maxWidth: '640px', padding: '24px' }}>
            <button className="modal-close-btn" onClick={() => setDetailLaptop(null)} aria-label={tr('Fermer', 'إغلاق', 'Close')} style={{ background: 'var(--bg-tertiary)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
              <X size={18} />
            </button>

            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '0.78rem', background: 'var(--bg-accent-dynamic)', color: 'var(--color-accent-dynamic)', padding: '4px 12px', borderRadius: '12px', fontWeight: 800 }}>
                {conditionLabel(detailLaptop.condition)}
              </span>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 900, margin: '8px 0 4px' }}>
                {getLaptopName(detailLaptop)}
              </h2>
              {detailLaptop.brand && <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{detailLaptop.brand}</div>}
            </div>

            <div style={{ width: '100%', height: '240px', borderRadius: '16px', overflow: 'hidden', background: 'var(--bg-tertiary)', marginBottom: '18px', border: '1px solid var(--border-color)' }}>
              <img
                src={formatImageUrl(detailLaptop.image) || PRODUCT_PLACEHOLDER}
                alt={getLaptopName(detailLaptop)}
                onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ padding: '14px 20px', borderRadius: '14px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.25)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{tr('Prix officiel :', 'السعر النهائي:', 'Official price:')}</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#10B981' }}>{detailLaptop.price?.toLocaleString()} DZD</span>
            </div>

            <div style={{ background: 'var(--bg-tertiary)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border-color)', marginBottom: '20px' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Laptop size={16} color="var(--color-accent-dynamic)" />
                <span>{tr('Spécifications Techniques :', 'المواصفات التقنية:', 'Technical Specifications:')}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.84rem' }}>
                {detailLaptop.specs?.cpu && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-card)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Cpu size={15} color="var(--color-accent-dynamic)" />
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>CPU</div>
                      <div style={{ fontWeight: 800 }}>{detailLaptop.specs.cpu}</div>
                    </div>
                  </div>
                )}
                {detailLaptop.specs?.gpu && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-card)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Monitor size={15} color="var(--color-accent-dynamic)" />
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>GPU</div>
                      <div style={{ fontWeight: 800 }}>{detailLaptop.specs.gpu}</div>
                    </div>
                  </div>
                )}
                {detailLaptop.specs?.ram && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-card)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <HardDrive size={15} color="var(--color-accent-dynamic)" />
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>RAM</div>
                      <div style={{ fontWeight: 800 }}>{detailLaptop.specs.ram}</div>
                    </div>
                  </div>
                )}
                {detailLaptop.specs?.ssd && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-card)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <HardDrive size={15} color="var(--color-accent-dynamic)" />
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{tr('Stockage', 'التخزين', 'Storage')}</div>
                      <div style={{ fontWeight: 800 }}>{detailLaptop.specs.ssd}</div>
                    </div>
                  </div>
                )}
                {detailLaptop.specs?.screen && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-card)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Monitor size={15} color="var(--color-accent-dynamic)" />
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{tr('Écran', 'الشاشة', 'Display')}</div>
                      <div style={{ fontWeight: 800 }}>{detailLaptop.specs.screen}</div>
                    </div>
                  </div>
                )}
                {detailLaptop.warrantyMonths > 0 && (
                  <div style={{ padding: '8px 12px', background: 'var(--bg-card)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Shield size={15} color="#10B981" />
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{tr('Garantie', 'الضمان', 'Warranty')}</div>
                      <div style={{ fontWeight: 800 }}>{detailLaptop.warrantyMonths} {tr('Mois', 'شهراً', 'Months')}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                className="btn btn-secondary"
                style={{ justifyContent: 'center', height: '44px', borderRadius: '12px', fontWeight: 800 }}
                onClick={(e) => {
                  addToCart({
                    id: detailLaptop.id,
                    name: getLaptopName(detailLaptop),
                    price: detailLaptop.price,
                    image: formatImageUrl(detailLaptop.image) || PRODUCT_PLACEHOLDER,
                    maxStock: detailLaptop.stock,
                    specs: [detailLaptop.specs?.cpu, detailLaptop.specs?.ram].filter(Boolean).join(' | '),
                    type: 'laptop'
                  }, e);
                }}
              >
                <ShoppingCart size={16} /> {tr('Ajouter au Panier', 'إضافة للسلة', 'Add to Cart')}
              </button>

              <button
                className="btn btn-primary"
                style={{ justifyContent: 'center', height: '44px', borderRadius: '12px', fontWeight: 800 }}
                onClick={() => {
                  setOrderLaptop(detailLaptop);
                  setDetailLaptop(null);
                }}
              >
                {tr('Commander Maintenant', 'طلب الآن', 'Order Now')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER MODAL — protected against accidental backdrop click close */}
      {orderLaptop && (
        <div className="modal-backdrop-web">
          <div className="modal-content-web" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={closeOrderModal} aria-label={tr('Fermer', 'إغلاق', 'Close')}><X size={20} /></button>

            {orderSuccess ? (
              <div style={{ textAlign: 'center', padding: '30px 0' }}>
                <CheckCircle size={56} color="#10b981" />
                <h3 style={{ marginTop: '16px', fontSize: '1.3rem' }}>{tr('Commande envoyée !', 'تم إرسال طلبك!', 'Order submitted!')}</h3>
                <p style={{ color: 'var(--text-secondary)', margin: '10px 0' }}>{tr('N° de commande :', 'رقم الطلب:', 'Order ID:')} <strong>{orderSuccess}</strong></p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{tr('Nous vous contacterons très bientôt', 'سيتم الاتصال بك قريباً', 'We will contact you shortly')}</p>
                <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={closeOrderModal}>
                  {tr('Fermer', 'إغلاق', 'Close')}
                </button>
              </div>
            ) : (
              <>
                <h3 style={{ marginBottom: '6px' }}>{tr('Commander', 'طلب شراء', 'Place Order')}</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '0.9rem' }}>
                  {getLaptopName(orderLaptop)} — <strong>{orderLaptop.price?.toLocaleString()} DZD</strong>
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="modal-field">
                    <label><User size={14} /> {tr('Nom complet *', 'الاسم الكامل *', 'Full name *')}</label>
                    <input type="text" value={orderForm.name} onChange={e => setOrderForm(p => ({ ...p, name: e.target.value }))} placeholder={tr('Karim Benali', 'محمد أحمد', 'Karim Benali')} />
                  </div>
                  <div className="modal-field">
                    <label><Phone size={14} /> {tr('Téléphone *', 'رقم الهاتف *', 'Phone number *')}</label>
                    <input type="tel" value={orderForm.phone} onChange={e => setOrderForm(p => ({ ...p, phone: e.target.value }))} placeholder="0550 00 00 00" />
                  </div>
                  <div className="modal-field">
                    <label><MapPin size={14} /> {tr('Wilaya *', 'الولاية *', 'Wilaya *')}</label>
                    <select value={orderForm.wilaya} onChange={e => setOrderForm(p => ({ ...p, wilaya: e.target.value }))}>
                      {ALGERIA_WILAYAS.map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </div>
                  <div className="modal-field">
                    <label><MapPin size={14} /> {tr('Commune / Adresse', 'البلدية / العنوان', 'City / Address')}</label>
                    <input type="text" value={orderForm.address} onChange={e => setOrderForm(p => ({ ...p, address: e.target.value }))} placeholder={tr('Commune, quartier...', 'البلدية، الحي...', 'City, street...')} />
                  </div>
                  <div className="modal-field">
                    <label><MessageSquare size={14} /> {tr('Notes', 'ملاحظات', 'Notes')}</label>
                    <textarea value={orderForm.notes} onChange={e => setOrderForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder={tr('Remarques supplémentaires...', 'ملاحظات إضافية...', 'Additional notes...')} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={closeOrderModal}>
                    {tr('Annuler', 'إلغاء', 'Cancel')}
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={handleOrder}
                    disabled={orderSubmitting || !orderForm.name.trim() || !orderForm.phone.trim()}
                  >
                    {orderSubmitting ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <ShoppingCart size={16} />}
                    {tr('Confirmer', 'تأكيد الطلب', 'Confirm')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        .modal-backdrop-web {
          position: fixed; inset: 0; z-index: 9999;
          background: rgba(0,0,0,0.5); backdrop-filter: blur(6px);
          display: flex; align-items: center; justify-content: center;
          padding: 20px; animation: fadeIn 0.2s ease;
        }
        .modal-content-web {
          background: var(--bg-card, #fff); border-radius: 20px;
          padding: 32px; max-width: 480px; width: 100%;
          box-shadow: 0 20px 60px rgba(0,0,0,0.2); position: relative;
          max-height: 90vh; overflow-y: auto;
        }
        .modal-close-btn {
          position: absolute; top: 16px; right: 16px;
          background: none; border: none; cursor: pointer;
          color: var(--text-secondary); padding: 4px;
        }
        .modal-field { display: flex; flex-direction: column; gap: 5px; }
        .modal-field label { font-size: 0.82rem; font-weight: 600; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; }
        .modal-field input, .modal-field select, .modal-field textarea {
          padding: 10px 14px; border-radius: 10px; font-size: 0.9rem;
          border: 1.5px solid var(--border-input, #cbd5e1); background: var(--bg-tertiary, #f8fafc); color: var(--text-primary);
          transition: border-color 0.2s;
        }
        .modal-field input:focus, .modal-field select:focus, .modal-field textarea:focus { border-color: var(--bleu); outline: none; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}
