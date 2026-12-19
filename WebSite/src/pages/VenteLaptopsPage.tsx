import { useEffect, useState, useMemo, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { getPublishedLaptops, submitWebOrder, type WebsiteLaptop } from '../lib/firebase';
import { formatImageUrl } from '../lib/imageUtils';
import { ALGERIA_WILAYAS } from '../lib/wilayas';
import { useCart } from '../lib/CartContext';
import { useToast } from '../lib/ToastContext';
import { useScrollReveal, handleSpotlightMove } from '../lib/useScrollEffects';
import {
  Laptop, Search, Loader2, Cpu, HardDrive, Monitor,
  Shield, ShoppingCart, X, CheckCircle, Phone, User, MapPin, MessageSquare, ArrowUpDown, RotateCcw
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
    const q = searchQuery.toLowerCase();
    const filtered = laptops.filter(l => {
      const name = l.name?.fr || l.name?.ar || '';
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

  const hasFilters = searchQuery !== '' || activeCategory !== 'all' || activeBrand !== 'all' || sortBy !== 'default';

  useScrollReveal([filteredLaptops.length, activeCategory, activeBrand, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
    setActiveBrand('all');
    setSortBy('default');
  };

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
      <div className="page-header nh-cyber-pattern">
        <div className="container">
          <h1><span className="gradient-text">{tr('Laptops en vente', 'لابتوبات للبيع', 'Laptops for Sale')}</span></h1>
          <p>{tr('Machines vérifiées en atelier avec garantie officielle et livraison dans 58 wilayas.', 'حواسيب مفحوصة في الورشة مع ضمان رسمي وتوصيل إلى 58 ولاية.', 'Workshop-inspected laptops with official warranty and 58-wilaya delivery.')}</p>
        </div>
      </div>

      <section className="section" style={{ paddingTop: '36px' }}>
        <div className="container">
          <div className="catalogue-toolbar">
            <div className="toolbar-top-row">
              <div className="search-input-wrapper">
                <Search size={17} className="search-icon" />
                <input
                  type="text"
                  placeholder={tr('Rechercher un modèle, processeur, marque...', 'ابحث عن موديل، معالج، ماركة...', 'Search model, CPU, brand...')}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ArrowUpDown size={15} color="var(--text-secondary)" />
                <select
                  className="nh-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label={tr('Trier par', 'الترتيب حسب', 'Sort by')}
                  style={{ width: 'auto', minWidth: '170px', height: '44px' }}
                >
                  <option value="default">{tr('Tri par défaut', 'الترتيب الافتراضي', 'Default sort')}</option>
                  <option value="price_asc">{tr('Prix croissant', 'السعر: من الأقل للأعلى', 'Price: Low to High')}</option>
                  <option value="price_desc">{tr('Prix décroissant', 'السعر: من الأعلى للأقل', 'Price: High to Low')}</option>
                  <option value="stock_desc">{tr('Stock disponible', 'الأكثر توفراً', 'Most in stock')}</option>
                </select>
              </div>
            </div>

            {categories.length > 2 && (
              <div className="filter-pills-row">
                {categories.map(cat => (
                  <button key={cat} type="button" className={`filter-pill ${activeCategory === cat ? 'active' : ''}`} onClick={() => setActiveCategory(cat)}>
                    {categoryLabel(cat)}
                  </button>
                ))}
              </div>
            )}

            {brands.length > 2 && (
              <div className="filter-pills-row">
                {brands.map(b => (
                  <button key={b} type="button" className={`filter-pill ${activeBrand === b ? 'active' : ''}`} onClick={() => setActiveBrand(b)}>
                    {b === 'all' ? tr('Toutes marques', 'كل العلامات', 'All brands') : b}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {filteredLaptops.length} {tr('laptop(s) disponible(s)', 'لابتوب متوفر', 'laptop(s) available')}
            </div>
            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
                <RotateCcw size={14} /> {tr('Réinitialiser', 'إعادة ضبط', 'Reset filters')}
              </button>
            )}
          </div>

          {loading ? (
            <div className="product-grid">
              {[0, 1, 2, 3, 4, 5].map(idx => (
                <div key={idx} className="product-card" style={{ padding: '14px', gap: '12px' }}>
                  <div className="nh-skeleton" style={{ aspectRatio: '16 / 10', width: '100%' }} />
                  <div className="nh-skeleton" style={{ height: '18px', width: '75%' }} />
                  <div className="nh-skeleton" style={{ height: '14px', width: '55%' }} />
                  <div className="nh-skeleton" style={{ height: '40px', width: '100%' }} />
                </div>
              ))}
            </div>
          ) : filteredLaptops.length === 0 ? (
            <div className="card" style={{ padding: '56px 20px', textAlign: 'center' }}>
              <Laptop size={44} color="var(--text-tertiary)" style={{ margin: '0 auto 14px' }} />
              <p style={{ color: 'var(--text-secondary)', margin: '0 0 18px' }}>
                {hasFilters
                  ? tr('Aucun laptop ne correspond à vos filtres actuels.', 'لا يوجد لابتوب يطابق معايير البحث الحالية.', 'No laptops match your current filters.')
                  : tr('Aucun laptop disponible pour le moment.', 'لا توجد لابتوبات متوفرة حالياً.', 'No laptops available right now.')}
              </p>
              {hasFilters && (
                <button type="button" className="btn btn-primary btn-sm" onClick={resetFilters}>
                  <RotateCcw size={14} /> {tr('Réinitialiser les filtres', 'إعادة ضبط الفلاتر', 'Reset filters')}
                </button>
              )}
            </div>
          ) : (
            <div className="product-grid">
              {filteredLaptops.map((laptop, idx) => {
                const name = getLaptopName(laptop);
                const imgSrc = formatImageUrl(laptop.image) || PRODUCT_PLACEHOLDER;
                return (
                  <article
                    className="product-card nh-spotlight nh-reveal-card"
                    key={laptop.id}
                    data-reveal
                    style={{ '--stagger-i': idx % 4 } as CSSProperties}
                    onPointerMove={handleSpotlightMove}
                  >
                    <Link to={`/laptop/${laptop.id}`} className="product-card-media">
                      <img
                        src={imgSrc}
                        alt={name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                      />
                      <span className="product-badge">{conditionLabel(laptop.condition)}</span>
                    </Link>

                    <div className="product-card-body">
                      <div className="product-meta">
                        {laptop.brand && <span>{laptop.brand}</span>}
                        {laptop.warrantyMonths > 0 && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--status-success)' }}>
                            <Shield size={12} /> {laptop.warrantyMonths} {tr('mois', 'شهر', 'mo.')}
                          </span>
                        )}
                      </div>

                      <Link to={`/laptop/${laptop.id}`} style={{ textDecoration: 'none' }}>
                        <h3 className="product-card-title">{name}</h3>
                      </Link>

                      <div className="spec-chips">
                        {laptop.specs?.cpu && <span className="spec-chip"><Cpu size={12} /> {laptop.specs.cpu}</span>}
                        {laptop.specs?.ram && <span className="spec-chip"><HardDrive size={12} /> {laptop.specs.ram}</span>}
                        {laptop.specs?.ssd && <span className="spec-chip"><HardDrive size={12} /> {laptop.specs.ssd}</span>}
                        {laptop.specs?.gpu && <span className="spec-chip"><Monitor size={12} /> {laptop.specs.gpu}</span>}
                      </div>

                      <div className="product-card-footer">
                        <div className="product-price-row">
                          <span className="product-price">{laptop.price?.toLocaleString()} DZD</span>
                          <span className={laptop.stock > 2 ? 'product-stock-ok' : 'product-stock-low'}>
                            {laptop.stock > 2 ? tr('En stock', 'متوفر', 'In stock') : tr(`${laptop.stock} restant`, `${laptop.stock} فقط`, `${laptop.stock} left`)}
                          </span>
                        </div>

                        <div className="product-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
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
                            <ShoppingCart size={14} /> {tr('Panier', 'السلة', 'Cart')}
                          </button>

                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setOrderLaptop(laptop)}
                          >
                            {tr('Commander', 'طلب الآن', 'Order')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* QUICK DETAIL MODAL */}
      {detailLaptop && (
        <div className="modal-backdrop-web" onClick={() => setDetailLaptop(null)}>
          <div className="modal-content-web" onClick={e => e.stopPropagation()} style={{ maxWidth: '620px' }}>
            <button type="button" className="modal-close-btn" onClick={() => setDetailLaptop(null)} aria-label={tr('Fermer', 'إغلاق', 'Close')}>
              <X size={18} />
            </button>

            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <span className="nh-spec-badge" style={{ marginBottom: '8px' }}>{conditionLabel(detailLaptop.condition)}</span>
              <h2 style={{ fontSize: '1.35rem', marginBottom: '4px' }}>{getLaptopName(detailLaptop)}</h2>
              {detailLaptop.brand && <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{detailLaptop.brand}</div>}
            </div>

            <div style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-tertiary)', marginBottom: '16px', border: '1px solid var(--border-color)' }}>
              <img
                src={formatImageUrl(detailLaptop.image) || PRODUCT_PLACEHOLDER}
                alt={getLaptopName(detailLaptop)}
                onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderRadius: '12px', background: 'var(--primary-soft)', border: '1px solid var(--border-strong)', marginBottom: '16px' }}>
              <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{tr('Prix officiel :', 'السعر الرسمي:', 'Official price:')}</span>
              <span className="product-price" style={{ fontSize: '1.35rem' }}>{detailLaptop.price?.toLocaleString()} DZD</span>
            </div>

            <div className="spec-chips" style={{ marginBottom: '18px' }}>
              {detailLaptop.specs?.cpu && <span className="nh-spec-badge"><Cpu size={14} /> {detailLaptop.specs.cpu}</span>}
              {detailLaptop.specs?.gpu && <span className="nh-spec-badge"><Monitor size={14} /> {detailLaptop.specs.gpu}</span>}
              {detailLaptop.specs?.ram && <span className="nh-spec-badge"><HardDrive size={14} /> {detailLaptop.specs.ram}</span>}
              {detailLaptop.specs?.ssd && <span className="nh-spec-badge"><HardDrive size={14} /> {detailLaptop.specs.ssd}</span>}
              {detailLaptop.specs?.screen && <span className="nh-spec-badge"><Monitor size={14} /> {detailLaptop.specs.screen}</span>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={(e) => addToCart({
                  id: detailLaptop.id,
                  name: getLaptopName(detailLaptop),
                  price: detailLaptop.price,
                  image: formatImageUrl(detailLaptop.image) || PRODUCT_PLACEHOLDER,
                  maxStock: detailLaptop.stock,
                  specs: [detailLaptop.specs?.cpu, detailLaptop.specs?.ram].filter(Boolean).join(' | '),
                  type: 'laptop'
                }, e)}
              >
                <ShoppingCart size={16} /> {tr('Ajouter au panier', 'إضافة للسلة', 'Add to cart')}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setOrderLaptop(detailLaptop);
                  setDetailLaptop(null);
                }}
              >
                {tr('Commander', 'طلب الآن', 'Order now')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER MODAL (protected against accidental backdrop click close) */}
      {orderLaptop && (
        <div className="modal-backdrop-web">
          <div className="modal-content-web" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <button type="button" className="modal-close-btn" onClick={closeOrderModal} aria-label={tr('Fermer', 'إغلاق', 'Close')}><X size={18} /></button>

            {orderSuccess ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <CheckCircle size={52} color="#22C55E" style={{ margin: '0 auto 14px' }} />
                <h3 style={{ fontSize: '1.3rem', marginBottom: '8px' }}>{tr('Commande envoyée !', 'تم إرسال طلبك!', 'Order submitted!')}</h3>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 8px' }}>{tr('N° de commande :', 'رقم الطلب:', 'Order ID:')} <strong>{orderSuccess}</strong></p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '0 0 20px' }}>{tr('Nous vous contacterons très bientôt.', 'سيتم الاتصال بك قريباً.', 'We will contact you shortly.')}</p>
                <button type="button" className="btn btn-primary" onClick={closeOrderModal}>{tr('Fermer', 'إغلاق', 'Close')}</button>
              </div>
            ) : (
              <>
                <h3 style={{ marginBottom: '6px' }}>{tr('Commander', 'طلب شراء', 'Place Order')}</h3>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 20px', fontSize: '0.9rem' }}>
                  {getLaptopName(orderLaptop)} — <strong style={{ color: 'var(--accent-text)' }}>{orderLaptop.price?.toLocaleString()} DZD</strong>
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="modal-field">
                    <label><User size={14} /> {tr('Nom complet *', 'الاسم الكامل *', 'Full name *')}</label>
                    <input type="text" value={orderForm.name} onChange={e => setOrderForm(p => ({ ...p, name: e.target.value }))} placeholder={tr('Votre nom et prénom', 'الاسم واللقب', 'Your full name')} />
                  </div>
                  <div className="modal-field">
                    <label><Phone size={14} /> {tr('Téléphone *', 'رقم الهاتف *', 'Phone number *')}</label>
                    <input type="tel" value={orderForm.phone} onChange={e => setOrderForm(p => ({ ...p, phone: e.target.value }))} placeholder="05XX XX XX XX" />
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
                    <textarea value={orderForm.notes} onChange={e => setOrderForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder={tr('Instructions pour la livraison...', 'ملاحظات إضافية...', 'Delivery instructions...')} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={closeOrderModal}>{tr('Annuler', 'إلغاء', 'Cancel')}</button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={handleOrder}
                    disabled={orderSubmitting || !orderForm.name.trim() || !orderForm.phone.trim()}
                  >
                    {orderSubmitting ? <Loader2 size={16} className="spin-icon" /> : <ShoppingCart size={16} />}
                    {tr('Confirmer', 'تأكيد الطلب', 'Confirm')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
