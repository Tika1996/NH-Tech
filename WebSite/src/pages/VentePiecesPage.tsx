import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { getPublishedPieces, submitWebOrder, type WebsitePiece } from '../lib/firebase';
import { formatImageUrl } from '../lib/imageUtils';
import { ALGERIA_WILAYAS } from '../lib/wilayas';
import { useCart } from '../lib/CartContext';
import { useToast } from '../lib/ToastContext';
import {
  Cpu, Search, Loader2, Package, Tag, Shield,
  ShoppingCart, X, CheckCircle, Phone, User, MapPin, MessageSquare, ArrowUpDown
} from 'lucide-react';

const PRODUCT_PLACEHOLDER = './assets/placeholder-product.svg';

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'stock_desc';

export default function VentePiecesPage() {
  const { lang } = useLanguage();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);

  const [pieces, setPieces] = useState<WebsitePiece[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  // Order & Detail modal
  const [detailPiece, setDetailPiece] = useState<WebsitePiece | null>(null);
  const [orderPiece, setOrderPiece] = useState<WebsitePiece | null>(null);
  const [orderQty, setOrderQty] = useState(1);
  const [orderForm, setOrderForm] = useState({ name: '', phone: '', email: '', wilaya: '16 - Alger', address: '', notes: '' });
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  useEffect(() => {
    getPublishedPieces()
      .then(data => {
        setPieces(data);
        const params = new URLSearchParams(window.location.hash.split('?')[1] || window.location.search);
        const qId = params.get('id');
        const qSearch = params.get('search');
        if (qId) {
          const match = data.find(p => p.id === qId);
          if (match) setDetailPiece(match);
        } else if (qSearch) {
          const match = data.find(p => (p.name || '').toLowerCase().includes(qSearch.toLowerCase()));
          if (match) setDetailPiece(match);
          else setSearchQuery(qSearch);
        }
      })
      .catch(err => console.error('[WEBSITE] Failed to load pieces:', err))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const catMap = new Map<string, string>();
    catMap.set('all', lang === 'ar' ? 'الكل' : lang === 'en' ? 'All' : 'Tous');
    pieces.forEach(p => {
      if (p.category && !catMap.has(p.category)) {
        catMap.set(p.category, p.categoryLabel || p.category);
      }
    });
    return Array.from(catMap.entries()).map(([key, label]) => ({ key, label }));
  }, [pieces, lang]);

  const filteredPieces = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const filtered = pieces.filter(p => {
      const matchSearch = !searchQuery ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.ref || '').toLowerCase().includes(q);
      const matchCat = activeCategory === 'all' || p.category === activeCategory;
      return matchSearch && matchCat;
    });

    if (sortBy === 'price_asc') return [...filtered].sort((a, b) => (a.price || 0) - (b.price || 0));
    if (sortBy === 'price_desc') return [...filtered].sort((a, b) => (b.price || 0) - (a.price || 0));
    if (sortBy === 'stock_desc') return [...filtered].sort((a, b) => (b.stock || 0) - (a.stock || 0));
    return filtered;
  }, [pieces, searchQuery, activeCategory, sortBy]);

  const handleOrder = async () => {
    if (!orderPiece || !orderForm.name.trim() || !orderForm.phone.trim()) return;
    setOrderSubmitting(true);
    try {
      const fullAddress = orderForm.address.trim()
        ? `${orderForm.wilaya} - ${orderForm.address.trim()}`
        : orderForm.wilaya;
      const orderId = await submitWebOrder({
        productId: orderPiece.id,
        productName: orderPiece.name,
        productType: 'piece',
        quantity: orderQty,
        unitPrice: orderPiece.price,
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
    setOrderPiece(null);
    setOrderQty(1);
    setOrderForm({ name: '', phone: '', email: '', wilaya: '16 - Alger', address: '', notes: '' });
    setOrderSuccess(null);
  };

  return (
    <div className="page-enter">
      {/* HERO */}
      <div className="page-header">
        <div className="container">
          <h1><span className="gradient-text">{tr('Pièces Détachées', 'قطع غيار للبيع', 'Spare Parts')}</span></h1>
          <p>{tr('Composants PC & accessoires disponibles en stock', 'اكتشف مجموعتنا من القطع المتوفرة', 'PC components & accessories available in stock')}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '24px', flexWrap: 'wrap' }}>
            <div className="hero-tagline" style={{ margin: 0 }}>
              <Package size={16} /> {pieces.length} {tr('pièces disponibles', 'قطعة متوفرة', 'parts available')}
            </div>
            <div className="hero-tagline" style={{ margin: 0, background: 'var(--bleu-clair)', color: 'var(--bleu)', borderColor: 'rgba(37, 99, 235, 0.2)' }}>
              <Shield size={16} /> {tr('Produits authentiques', 'منتجات أصلية', 'Genuine parts')}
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
                  placeholder={tr('Rechercher une pièce...', 'بحث عن قطعة...', 'Search parts...')}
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
                <button key={cat.key} className={`filter-pill ${activeCategory === cat.key ? 'active' : ''}`} onClick={() => setActiveCategory(cat.key)}>
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* COUNT */}
          <div style={{ marginBottom: '24px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {filteredPieces.length} {tr('pièce(s) disponible(s)', 'قطعة متوفرة', 'part(s) available')}
          </div>

          {/* GRID */}
          {loading ? (
            <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Loader2 size={36} style={{ animation: 'spin 1s linear infinite' }} />
              <p style={{ marginTop: '12px' }}>{tr('Chargement...', 'جاري التحميل...', 'Loading...')}</p>
            </div>
          ) : filteredPieces.length === 0 ? (
            <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Cpu size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
              <p>{tr('Aucune pièce disponible pour le moment', 'لا توجد قطع متوفرة حالياً', 'No parts available right now')}</p>
            </div>
          ) : (
            <div className="formations-grid">
              {filteredPieces.map(piece => {
                const imgSrc = formatImageUrl(piece.image) || PRODUCT_PLACEHOLDER;
                return (
                  <div className="formation-card" key={piece.id}>
                    <Link to={`/piece/${piece.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                      <div className="formation-card-image">
                        <img
                          src={imgSrc}
                          alt={piece.name}
                          onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                        />
                        {piece.brand && <span className="formation-badge-populaire">{piece.brand}</span>}
                      </div>
                    </Link>

                    <div className="formation-card-body">
                      <Link to={`/piece/${piece.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <div className="formation-meta">
                          <span><Tag size={13} /> {piece.categoryLabel || piece.category}</span>
                          {piece.ref && (
                            <>
                              <span>•</span>
                              <span>{tr('Réf:', 'المرجع:', 'Ref:')} {piece.ref}</span>
                            </>
                          )}
                        </div>

                        <h3>{piece.name}</h3>

                        {piece.specsShort && (
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '16px' }}>
                            {piece.specsShort}
                          </p>
                        )}
                      </Link>

                      <div className="formation-footer">
                        <div className="formation-footer-price-row">
                          <span className="formation-price-label">{tr('Prix :', 'السعر:', 'Price:')}</span>
                          <span className="formation-price">{piece.price?.toLocaleString()} DZD</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: piece.stock > 3 ? '#10b981' : '#f59e0b', marginBottom: '10px' }}>
                          <CheckCircle size={13} />
                          {piece.stock > 3
                            ? tr('En stock', 'متوفر في المخزون', 'In stock')
                            : tr(`Plus que ${piece.stock} en stock`, `${piece.stock} فقط متبقي`, `Only ${piece.stock} left`)}
                        </div>

                        <div className="formation-actions-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ width: '100%', justifyContent: 'center' }}
                            onClick={(e) => addToCart({
                              id: piece.id,
                              name: piece.name,
                              price: piece.price,
                              image: imgSrc,
                              maxStock: piece.stock,
                              specs: [piece.brand, piece.ref].filter(Boolean).join(' • '),
                              type: 'piece'
                            }, e)}
                          >
                            <ShoppingCart size={14} /> {tr('+ Panier', 'السلة', '+ Cart')}
                          </button>

                          <button
                            className="btn btn-primary btn-sm"
                            style={{ width: '100%', justifyContent: 'center' }}
                            onClick={() => setOrderPiece(piece)}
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
      {detailPiece && (
        <div className="modal-backdrop-web" onClick={() => setDetailPiece(null)} style={{ zIndex: 9999 }}>
          <div className="modal-content-web" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', padding: '24px' }}>
            <button className="modal-close-btn" onClick={() => setDetailPiece(null)} aria-label={tr('Fermer', 'إغلاق', 'Close')} style={{ background: 'var(--bg-tertiary)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
              <X size={18} />
            </button>

            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '0.78rem', background: 'var(--bg-accent-dynamic)', color: 'var(--color-accent-dynamic)', padding: '4px 12px', borderRadius: '12px', fontWeight: 800 }}>
                {detailPiece.categoryLabel || detailPiece.category}
              </span>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 900, margin: '8px 0 4px' }}>
                {detailPiece.name}
              </h2>
              {detailPiece.brand && <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{tr('Marque :', 'الماركة:', 'Brand:')} {detailPiece.brand}</div>}
            </div>

            <div style={{ width: '100%', height: '220px', borderRadius: '16px', overflow: 'hidden', background: 'var(--bg-tertiary)', marginBottom: '18px', border: '1px solid var(--border-color)' }}>
              <img
                src={formatImageUrl(detailPiece.image) || PRODUCT_PLACEHOLDER}
                alt={detailPiece.name}
                onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ padding: '14px 20px', borderRadius: '14px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.25)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{tr('Disponibilité :', 'حالة المخزون:', 'Availability:')}</div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#10B981', marginTop: '2px' }}>
                  {tr(`En Stock (${detailPiece.stock} unités)`, `متوفر (${detailPiece.stock} قطعة)`, `In Stock (${detailPiece.stock} units)`)}
                </div>
              </div>
              <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#10B981' }}>{detailPiece.price?.toLocaleString()} DZD</span>
            </div>

            <div style={{ background: 'var(--bg-tertiary)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border-color)', marginBottom: '20px' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Cpu size={16} color="var(--color-accent-dynamic)" />
                <span>{tr('Détails & Spécifications :', 'المواصفات والتفاصيل:', 'Details & Specifications:')}</span>
              </div>
              {detailPiece.ref && <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>{tr('Référence officielle :', 'المرجع الرسمي:', 'Official reference:')} <strong>{detailPiece.ref}</strong></div>}
              {detailPiece.specsShort && <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)', margin: 0, lineHeight: 1.6 }}>{detailPiece.specsShort}</p>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                className="btn btn-secondary"
                style={{ justifyContent: 'center', height: '44px', borderRadius: '12px', fontWeight: 800 }}
                onClick={(e) => {
                  addToCart({
                    id: detailPiece.id,
                    name: detailPiece.name,
                    price: detailPiece.price,
                    image: formatImageUrl(detailPiece.image) || PRODUCT_PLACEHOLDER,
                    maxStock: detailPiece.stock,
                    specs: [detailPiece.brand, detailPiece.ref].filter(Boolean).join(' • '),
                    type: 'piece'
                  }, e);
                }}
              >
                <ShoppingCart size={16} /> {tr('Ajouter au Panier', 'إضافة للسلة', 'Add to Cart')}
              </button>

              <button
                className="btn btn-primary"
                style={{ justifyContent: 'center', height: '44px', borderRadius: '12px', fontWeight: 800 }}
                onClick={() => {
                  setOrderPiece(detailPiece);
                  setDetailPiece(null);
                }}
              >
                {tr('Commander Maintenant', 'طلب الآن', 'Order Now')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER MODAL — protected against accidental backdrop click close */}
      {orderPiece && (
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
                  {orderPiece.name} — <strong>{orderPiece.price?.toLocaleString()} DZD</strong>
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="modal-field">
                    <label><Package size={14} /> {tr('Quantité', 'الكمية', 'Quantity')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setOrderQty(q => Math.max(1, q - 1))} style={{ width: '36px', justifyContent: 'center' }}>-</button>
                      <span style={{ fontWeight: 700, fontSize: '1.1rem', minWidth: '30px', textAlign: 'center' }}>{orderQty}</span>
                      <button className="btn btn-secondary btn-sm" onClick={() => setOrderQty(q => Math.min(orderPiece.stock, q + 1))} style={{ width: '36px', justifyContent: 'center' }}>+</button>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        = <strong>{(orderQty * orderPiece.price).toLocaleString()} DZD</strong>
                      </span>
                    </div>
                  </div>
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
                    <textarea value={orderForm.notes} onChange={e => setOrderForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder={tr('Remarques...', 'ملاحظات إضافية...', 'Additional notes...')} />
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
