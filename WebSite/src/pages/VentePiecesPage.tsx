import { useEffect, useState, useMemo, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { getPublishedPieces, submitWebOrder, type WebsitePiece } from '../lib/firebase';
import { formatImageUrl } from '../lib/imageUtils';
import { ALGERIA_WILAYAS } from '../lib/wilayas';
import { useCart } from '../lib/CartContext';
import { useToast } from '../lib/ToastContext';
import { useScrollReveal, handleSpotlightMove } from '../lib/useScrollEffects';
import {
  Cpu, Search, Loader2, Package, Tag, ShoppingCart,
  X, CheckCircle, Phone, User, MapPin, MessageSquare, ArrowUpDown, RotateCcw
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

  const hasFilters = searchQuery !== '' || activeCategory !== 'all' || sortBy !== 'default';

  useScrollReveal([filteredPieces.length, activeCategory, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
    setSortBy('default');
  };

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
      <div className="page-header nh-cyber-pattern">
        <div className="container">
          <h1><span className="gradient-text">{tr('Pièces détachées', 'قطع الغيار والعتاد', 'Spare Parts')}</span></h1>
          <p>{tr('Composants PC et pièces de rechange d\'origine disponibles en stock réel.', 'مكونات حاسوب وقطع غيار أصلية متوفرة فعلياً في المخزون.', 'Genuine PC components and spare parts available in live stock.')}</p>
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
                  placeholder={tr('Rechercher par nom, marque ou référence...', 'ابحث بالاسم، الماركة أو المرجع...', 'Search by name, brand, or ref...')}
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
                  <button key={cat.key} type="button" className={`filter-pill ${activeCategory === cat.key ? 'active' : ''}`} onClick={() => setActiveCategory(cat.key)}>
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {filteredPieces.length} {tr('pièce(s) disponible(s)', 'قطعة متوفرة', 'part(s) available')}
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
          ) : filteredPieces.length === 0 ? (
            <div className="card" style={{ padding: '56px 20px', textAlign: 'center' }}>
              <Cpu size={44} color="var(--text-tertiary)" style={{ margin: '0 auto 14px' }} />
              <p style={{ color: 'var(--text-secondary)', margin: '0 0 18px' }}>
                {hasFilters
                  ? tr('Aucune pièce ne correspond à vos filtres actuels.', 'لا توجد قطعة تطابق معايير البحث الحالية.', 'No parts match your current filters.')
                  : tr('Aucune pièce disponible pour le moment.', 'لا توجد قطع متوفرة حالياً.', 'No parts available right now.')}
              </p>
              {hasFilters && (
                <button type="button" className="btn btn-primary btn-sm" onClick={resetFilters}>
                  <RotateCcw size={14} /> {tr('Réinitialiser les filtres', 'إعادة ضبط الفلاتر', 'Reset filters')}
                </button>
              )}
            </div>
          ) : (
            <div className="product-grid">
              {filteredPieces.map((piece, idx) => {
                const imgSrc = formatImageUrl(piece.image) || PRODUCT_PLACEHOLDER;
                return (
                  <article
                    className="product-card nh-spotlight nh-reveal-card"
                    key={piece.id}
                    data-reveal
                    style={{ '--stagger-i': idx % 4 } as CSSProperties}
                    onPointerMove={handleSpotlightMove}
                  >
                    <Link to={`/piece/${piece.id}`} className="product-card-media">
                      <img
                        src={imgSrc}
                        alt={piece.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                      />
                      {piece.brand && <span className="product-badge">{piece.brand}</span>}
                    </Link>

                    <div className="product-card-body">
                      <div className="product-meta">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Tag size={12} /> {piece.categoryLabel || piece.category}
                        </span>
                        {piece.ref && <span>{tr('Réf:', 'المرجع:', 'Ref:')} {piece.ref}</span>}
                      </div>

                      <Link to={`/piece/${piece.id}`} style={{ textDecoration: 'none' }}>
                        <h3 className="product-card-title">{piece.name}</h3>
                      </Link>

                      {piece.specsShort && (
                        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {piece.specsShort}
                        </p>
                      )}

                      <div className="product-card-footer">
                        <div className="product-price-row">
                          <span className="product-price">{piece.price?.toLocaleString()} DZD</span>
                          <span className={piece.stock > 3 ? 'product-stock-ok' : 'product-stock-low'}>
                            {piece.stock > 3 ? tr('En stock', 'متوفر', 'In stock') : tr(`${piece.stock} restant`, `${piece.stock} فقط`, `${piece.stock} left`)}
                          </span>
                        </div>

                        <div className="product-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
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
                            <ShoppingCart size={14} /> {tr('Panier', 'السلة', 'Cart')}
                          </button>

                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setOrderPiece(piece)}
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
      {detailPiece && (
        <div className="modal-backdrop-web" onClick={() => setDetailPiece(null)}>
          <div className="modal-content-web" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <button type="button" className="modal-close-btn" onClick={() => setDetailPiece(null)} aria-label={tr('Fermer', 'إغلاق', 'Close')}>
              <X size={18} />
            </button>

            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <span className="nh-spec-badge" style={{ marginBottom: '8px' }}>{detailPiece.categoryLabel || detailPiece.category}</span>
              <h2 style={{ fontSize: '1.35rem', marginBottom: '4px' }}>{detailPiece.name}</h2>
              {detailPiece.brand && <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{detailPiece.brand}</div>}
            </div>

            <div style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-tertiary)', marginBottom: '16px', border: '1px solid var(--border-color)' }}>
              <img
                src={formatImageUrl(detailPiece.image) || PRODUCT_PLACEHOLDER}
                alt={detailPiece.name}
                onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderRadius: '12px', background: 'var(--primary-soft)', border: '1px solid var(--border-strong)', marginBottom: '16px' }}>
              <span style={{ fontSize: '0.86rem', color: 'var(--status-success)', fontWeight: 700 }}>
                {tr(`En stock (${detailPiece.stock})`, `متوفر (${detailPiece.stock})`, `In stock (${detailPiece.stock})`)}
              </span>
              <span className="product-price" style={{ fontSize: '1.35rem' }}>{detailPiece.price?.toLocaleString()} DZD</span>
            </div>

            {(detailPiece.ref || detailPiece.specsShort) && (
              <div style={{ background: 'var(--bg-tertiary)', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '18px' }}>
                {detailPiece.ref && <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>{tr('Référence :', 'المرجع:', 'Ref:')} <strong>{detailPiece.ref}</strong></div>}
                {detailPiece.specsShort && <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)', margin: 0, lineHeight: 1.6 }}>{detailPiece.specsShort}</p>}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={(e) => addToCart({
                  id: detailPiece.id,
                  name: detailPiece.name,
                  price: detailPiece.price,
                  image: formatImageUrl(detailPiece.image) || PRODUCT_PLACEHOLDER,
                  maxStock: detailPiece.stock,
                  specs: [detailPiece.brand, detailPiece.ref].filter(Boolean).join(' • '),
                  type: 'piece'
                }, e)}
              >
                <ShoppingCart size={16} /> {tr('Ajouter au panier', 'إضافة للسلة', 'Add to cart')}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setOrderPiece(detailPiece);
                  setDetailPiece(null);
                }}
              >
                {tr('Commander', 'طلب الآن', 'Order now')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER MODAL */}
      {orderPiece && (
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
                  {orderPiece.name} — <strong style={{ color: 'var(--accent-text)' }}>{orderPiece.price?.toLocaleString()} DZD</strong>
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="modal-field">
                    <label><Package size={14} /> {tr('Quantité', 'الكمية', 'Quantity')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOrderQty(q => Math.max(1, q - 1))}>-</button>
                      <span style={{ fontWeight: 800, fontSize: '1.05rem', minWidth: '28px', textAlign: 'center' }}>{orderQty}</span>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOrderQty(q => Math.min(orderPiece.stock, q + 1))}>+</button>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                        = <strong style={{ color: 'var(--accent-text)' }}>{(orderQty * orderPiece.price).toLocaleString()} DZD</strong>
                      </span>
                    </div>
                  </div>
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
