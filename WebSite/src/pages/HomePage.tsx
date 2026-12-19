import { useEffect, useState, useMemo, useRef, type CSSProperties, type PointerEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { useToast } from '../lib/ToastContext';
import { getPublishedLaptops, getPublishedPieces, subscribeNewsletter, type WebsiteLaptop, type WebsitePiece } from '../lib/firebase';
import { formatImageUrl } from '../lib/imageUtils';
import { useCart } from '../lib/CartContext';
import { ClientSpaceModal } from '../components/ClientSpaceModal';
import ScrollShowcase from '../components/ScrollShowcase';
import { CONTACT_INFO, isWorkshopOpenNow } from '../lib/contact';
import { useScrollReveal, handleSpotlightMove, useCountUp, prefersReducedMotion } from '../lib/useScrollEffects';
import {
  Laptop, Cpu, Wrench, ShieldCheck, ShoppingCart, ArrowRight,
  Truck, Search, Award, Mail, Send, Plus, Minus, MessageCircle, MapPin,
  Clock, Navigation, Phone
} from 'lucide-react';

const PRODUCT_PLACEHOLDER = './assets/placeholder-product.svg';

type CatalogTab = 'all' | 'laptop' | 'piece';

export default function HomePage() {
  const { lang } = useLanguage();
  const location = useLocation();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);
  const { showToast } = useToast();
  const { addToCart } = useCart();
  const openNow = isWorkshopOpenNow();

  const [laptops, setLaptops] = useState<WebsiteLaptop[]>([]);
  const [pieces, setPieces] = useState<WebsitePiece[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogTab, setCatalogTab] = useState<CatalogTab>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);

  // Quick inline tracking bar state
  const [quickCode, setQuickCode] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [prefilledTrackingCode, setPrefilledTrackingCode] = useState('');
  const [prefilledTrackingPhone, setPrefilledTrackingPhone] = useState('');

  // Stats strip count-up trigger
  const statsRef = useRef<HTMLDivElement>(null);
  const [statsVisible, setStatsVisible] = useState(false);
  const pcsCount = useCountUp(1500, statsVisible, 1000);
  const wilayasCount = useCountUp(58, statsVisible, 850);
  const satisfactionCount = useCountUp(98, statsVisible, 950);

  // Hero interactive refs (zero React re-renders on pointer move)
  const heroRef = useRef<HTMLElement>(null);
  const heroStageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      setStatsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleHeroPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const heroEl = heroRef.current;
    if (heroEl) {
      const rect = heroEl.getBoundingClientRect();
      heroEl.style.setProperty('--hero-mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      heroEl.style.setProperty('--hero-my', `${(e.clientY - rect.top).toFixed(1)}px`);
    }
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const frame = heroStageRef.current?.querySelector<HTMLElement>('.hero-visual-frame');
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    frame.style.setProperty('--tilt-y', `${(px * 7).toFixed(2)}deg`);
    frame.style.setProperty('--tilt-x', `${(-py * 7).toFixed(2)}deg`);
  };

  const handleStagePointerLeave = () => {
    const frame = heroStageRef.current?.querySelector<HTMLElement>('.hero-visual-frame');
    if (!frame) return;
    frame.style.setProperty('--tilt-y', '0deg');
    frame.style.setProperty('--tilt-x', '0deg');
  };

  useEffect(() => {
    const detectTrackingFromUrl = () => {
      const searchParams = new URLSearchParams(window.location.search || '');
      const rawHash = window.location.hash || '';
      const hashQueryIdx = rawHash.indexOf('?');
      const hashParams = new URLSearchParams(hashQueryIdx !== -1 ? rawHash.slice(hashQueryIdx + 1) : '');

      const pickParam = (key: string) =>
        (hashParams.get(key) || searchParams.get(key) || '').split('#')[0].trim();

      const code = pickParam('track') || pickParam('code');
      const phone = pickParam('phone');

      if (code) {
        setPrefilledTrackingCode(code);
        if (phone) setPrefilledTrackingPhone(phone);
        setTrackingOpen(true);
      }
    };

    detectTrackingFromUrl();
    window.addEventListener('hashchange', detectTrackingFromUrl);
    return () => window.removeEventListener('hashchange', detectTrackingFromUrl);
  }, [location.search, location.hash]);

  useEffect(() => {
    let active = true;
    Promise.all([getPublishedLaptops(), getPublishedPieces()])
      .then(([laptopsData, piecesData]) => {
        if (!active) return;
        setLaptops(laptopsData);
        setPieces(piecesData);
      })
      .catch((err) => console.warn('HomePage load warning:', err))
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => { active = false; };
  }, []);

  const catalogItems = useMemo(() => {
    const laptopCards = laptops.map((l) => ({
      id: l.id,
      name: (lang === 'ar' ? l.name?.ar : l.name?.fr) || l.name?.fr || l.name?.ar || 'Laptop',
      brand: l.brand || '',
      chips: [l.specs?.cpu, l.specs?.ram, l.specs?.gpu].filter(Boolean).slice(0, 3) as string[],
      price: l.price || 0,
      badge: l.condition === 'Neuf' ? (lang === 'ar' ? 'جديد' : lang === 'en' ? 'New' : 'Neuf') : l.condition || null,
      image: formatImageUrl(l.image) || PRODUCT_PLACEHOLDER,
      type: 'laptop' as const,
      stock: l.stock ?? 0,
    }));

    const pieceCards = pieces.map((p) => ({
      id: p.id,
      name: p.name || (lang === 'ar' ? 'قطعة' : lang === 'en' ? 'Part' : 'Pièce'),
      brand: p.brand || p.categoryLabel || '',
      chips: [p.categoryLabel, p.ref ? `Réf ${p.ref}` : ''].filter(Boolean).slice(0, 2) as string[],
      price: p.price || 0,
      badge: null,
      image: formatImageUrl(p.image) || PRODUCT_PLACEHOLDER,
      type: 'piece' as const,
      stock: p.stock ?? 0,
    }));

    if (catalogTab === 'laptop') return laptopCards.slice(0, 8);
    if (catalogTab === 'piece') return pieceCards.slice(0, 8);
    return [...laptopCards, ...pieceCards].slice(0, 8);
  }, [laptops, pieces, catalogTab, lang]);

  const handleQuickTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPrefilledTrackingCode(quickCode.trim());
    setPrefilledTrackingPhone(quickPhone.trim());
    setTrackingOpen(true);
  };

  useScrollReveal([catalogTab, catalogItems.length]);

  const kineticRowA = [
    tr('BUILD', 'تجميع', 'BUILD'),
    tr('REPAIR', 'تصليح', 'REPAIR'),
    tr('UPGRADE', 'تطوير', 'UPGRADE'),
    'NH TECH',
    tr('BAB EZZOUAR', 'باب الزوار', 'BAB EZZOUAR'),
    tr('58 WILAYAS', '58 ولاية', '58 WILAYAS'),
    tr('GARANTIE ATELIER', 'ضمان الورشة', 'WORKSHOP WARRANTY'),
  ];

  const kineticRowB = [
    tr('STRESS-TEST 24H', 'اختبار استقرار 24 ساعة', '24H STRESS-TEST'),
    tr('SUIVI QR EN DIRECT', 'تتبع QR مباشر', 'LIVE QR TRACKING'),
    tr("PIÈCES D'ORIGINE", 'قطع أصلية', 'GENUINE PARTS'),
    'RTX / CORE ULTRA',
    tr('NVMe GEN4', 'NVMe GEN4', 'NVMe GEN4'),
    tr('SAV EXPRESS', 'صيانة سريعة', 'EXPRESS REPAIR'),
  ];

  const steps = [
    { num: '01', title: tr('Choisissez', 'اختر', 'Select'), desc: tr('Parcourez le stock réel disponible.', 'تصفح المنتجات المتوفرة فعلياً.', 'Browse real available stock.') },
    { num: '02', title: tr('Commandez', 'اطلب', 'Order'), desc: tr('Validation simple sans créer de compte.', 'تأكيد سريع بدون إنشاء حساب.', 'Fast checkout with no account required.') },
    { num: '03', title: tr('Confirmation', 'تأكيد هاتفي', 'Confirmation'), desc: tr('Notre équipe vérifie et prépare votre colis.', 'فريقنا يؤكد ويجهز طردك بعناية.', 'Our team verifies and packs your order.') },
    { num: '04', title: tr('Livraison', 'استلام ودفع', 'Delivery'), desc: tr('58 wilayas, paiement à la réception.', '58 ولاية مع الدفع عند الاستلام.', '58 wilayas, cash on delivery.') },
  ];

  const faqs = [
    {
      q: tr('Quels sont les délais de livraison ?', 'ما هي مواعيد التسليم؟', 'What are the delivery times?'),
      a: tr(
        'La livraison est effectuée sous 24h à 48h dans les 58 wilayas avec paiement à la livraison.',
        'يتم التوصيل في غضون 24 إلى 48 ساعة في جميع الولايات الـ 58 مع الدفع عند الاستلام.',
        'Delivery takes 24 to 48 hours across all 58 wilayas with cash on delivery.'
      )
    },
    {
      q: tr('Comment suivre ma réparation ou ma commande ?', 'كيف أتابع صيانة جهازي أو طلبيتي؟', 'How do I track my repair or order?'),
      a: tr(
        'Utilisez la barre de suivi ci-dessus ou scannez le QR code imprimé sur votre bon de réception SAV.',
        'استخدم شريط التتبع أعلاه أو امسح رمز QR المطبوع على وصل الصيانة.',
        'Use the tracking bar above or scan the QR code printed on your repair receipt.'
      )
    },
    {
      q: tr('Où se situe la boutique NH TECH ?', 'أين يقع محل NH TECH؟', 'Where is NH TECH located?'),
      a: tr(
        'Cité Bousehaki, Bab Ezzouar, Alger. Ouvert du samedi au jeudi de 9h00 à 19h00.',
        'حي بوسحاقي، باب الزوار، الجزائر العاصمة. مفتوح من السبت إلى الخميس من 9:00 إلى 19:00.',
        'Cité Bousehaki, Bab Ezzouar, Algiers. Open Saturday to Thursday, 9:00 AM to 7:00 PM.'
      )
    },
    {
      q: tr('Les produits sont-ils garantis ?', 'هل المنتجات مضمونة؟', 'Do products include a warranty?'),
      a: tr(
        'Oui, chaque laptop et pièce affiche sa garantie officielle vérifiée en atelier avant remise ou expédition.',
        'نعم، كل حاسوب وقطعة غيار مرفق بضمان رسمي ومفحوص في الورشة قبل التسليم أو الشحن.',
        'Yes, every laptop and part includes official warranty verified in our workshop before pickup or shipping.'
      )
    },
  ];

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || newsletterSubmitting) return;
    setNewsletterSubmitting(true);
    try {
      await subscribeNewsletter(newsletterEmail, lang);
      showToast(
        tr('Inscription confirmée !', 'تم الاشتراك في النشرة الإخبارية بنجاح!', 'Subscription confirmed!'),
        'success'
      );
      setNewsletterEmail('');
    } catch {
      showToast(
        tr('Impossible de valider votre inscription. Vérifiez votre email.', 'تعذر تسجيل الاشتراك. تحقق من البريد الإلكتروني.', 'Could not subscribe. Please check your email.'),
        'error'
      );
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  return (
    <div className="page-enter">
      {/* ===== ASYMMETRIC 60/40 HARDWARE HERO WITH INTERACTIVE SPOTLIGHT & PARALLAX ===== */}
      <section
        ref={heroRef}
        className="hero nh-cyber-pattern"
        onPointerMove={handleHeroPointerMove}
      >
        <div className="hero-spotlight-layer" aria-hidden="true" />
        <div className="container">
          <div className="hero-grid">
            <div>
              <div className="hero-pillars-rail">
                {tr('BUILD • REPAIR • UPGRADE', 'تجميع • تصليح • تطوير', 'BUILD • REPAIR • UPGRADE')}
              </div>

              <h1>
                {tr('La technologie en toute confiance.', 'تكنولوجيا تثق بها.', 'Technology you can trust.')}
                <br />
                <span className="gradient-text">
                  {tr('La performance sans limites.', 'أداء بلا حدود.', 'Performance without limits.')}
                </span>
              </h1>

              <p className="hero-subtitle">
                {tr(
                  'Laptops sélectionnés, composants d\'origine et atelier SAV à Cité Bousehaki, Bab Ezzouar.',
                  'لابتوبات مختارة، قطع غيار أصلية وورشة صيانة احترافية في حي بوسحاقي، باب الزوار.',
                  'Curated laptops, genuine hardware parts, and workshop repair at Cité Bousehaki, Bab Ezzouar.'
                )}
              </p>

              <div className="hero-cta-row">
                <Link to="/vente-laptops" className="btn btn-primary btn-lg">
                  <Laptop size={17} />
                  <span>{tr('Nos Laptops', 'تصفح اللابتوبات', 'Explore Laptops')}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => { setPrefilledTrackingCode(''); setPrefilledTrackingPhone(''); setTrackingOpen(true); }}
                  className="btn btn-secondary btn-lg"
                >
                  <Search size={17} />
                  <span>{tr('Suivre ma réparation / commande', 'متابعة الصيانة / الطلبية', 'Track Repair / Order')}</span>
                </button>
              </div>

              <div className="hero-trust-row">
                <span className="hero-trust-item"><ShieldCheck size={16} color="var(--accent-text)" /> {tr('Produits certifiés', 'منتجات معتمدة', 'Certified products')}</span>
                <span className="hero-trust-item"><Award size={16} color="var(--accent-text)" /> {tr('Garantie atelier', 'ضمان الورشة', 'Workshop warranty')}</span>
                <span className="hero-trust-item"><Truck size={16} color="var(--accent-text)" /> {tr('Livraison 58 wilayas', 'توصيل لـ 58 ولاية', '58-wilaya delivery')}</span>
              </div>
            </div>

            <div>
              <div
                ref={heroStageRef}
                className="hero-stage"
                onPointerMove={handleStagePointerMove}
                onPointerLeave={handleStagePointerLeave}
              >
                <div className="hero-float-chip hero-float-chip--top" aria-hidden="true">
                  <span className="status-dot" style={{ background: '#00F0FF', boxShadow: '0 0 8px #00F0FF' }} />
                  <span>{tr('BUILD • REPAIR • UPGRADE', 'تجميع • تصليح • تطوير', 'BUILD • REPAIR • UPGRADE')}</span>
                </div>

                <div className="hero-visual-frame">
                  <img
                    src="https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=900&q=82"
                    alt="NH TECH Atelier Hardware"
                    width={800}
                    height={500}
                    fetchPriority="high"
                    decoding="async"
                    onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                  />
                  <div className="hero-hud-corners" aria-hidden="true" />
                  <div className="hero-visual-overlay">
                    <div className="hero-status-pill">
                      <span className="status-dot" style={{ background: openNow ? '#22C55E' : '#EF4444' }} />
                      <span>
                        {openNow
                          ? tr('Atelier ouvert · 9h–19h', 'الورشة مفتوحة · 9:00–19:00', 'Workshop open · 9AM–7PM')
                          : tr('Atelier fermé · Sam–Jeu 9h–19h', 'الورشة مغلقة · السبت–الخميس 9:00–19:00', 'Workshop closed · Sat–Thu 9AM–7PM')}
                      </span>
                    </div>
                    <div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#00F0FF', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>
                        <MapPin size={14} />
                        <span>{CONTACT_INFO.address[lang] || CONTACT_INFO.address.fr}</span>
                      </div>
                      <h2 style={{ fontSize: '1.15rem', color: '#FFFFFF', fontWeight: 700 }}>
                        {tr('Assemblage & SAV High-End', 'تجميع وصيانة احترافية', 'High-End Builds & Repair')}
                      </h2>
                    </div>
                  </div>
                </div>

                <div className="hero-float-chip hero-float-chip--bottom" aria-hidden="true">
                  <Truck size={13} color="#00F0FF" />
                  <span>{tr('58 WILAYAS · 24H–48H', '58 ولاية · 24–48 ساعة', '58 WILAYAS · 24H–48H')}</span>
                </div>
              </div>

              <div className="hero-dock">
                <button
                  type="button"
                  className="hero-dock-btn"
                  onClick={() => { setPrefilledTrackingCode(''); setPrefilledTrackingPhone(''); setTrackingOpen(true); }}
                >
                  <div className="hero-dock-icon"><Wrench size={18} /></div>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{tr('Suivi SAV', 'متابعة الصيانة', 'Repair Tracking')}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{tr('Via code REP / QR', 'برمز REP أو QR', 'By REP code / QR')}</div>
                  </div>
                </button>

                <Link to="/vente-pieces" className="hero-dock-btn">
                  <div className="hero-dock-icon"><Cpu size={18} /></div>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{tr('Pièces PC', 'قطع الغيار', 'PC Parts')}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{tr('Stock en direct', 'المتوفر حالياً', 'Live stock')}</div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== SCROLL-LINKED KINETIC BRAND RIBBON ===== */}
      <div className="nh-kinetic-band" aria-hidden="true">
        <div className="nh-kinetic-track">
          <div className="nh-kinetic-row nh-kinetic-row--left">
            {[...kineticRowA, ...kineticRowA].map((word, idx) => (
              <span key={`a-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '28px' }}>
                <span>{word}</span>
                <span className="nh-kinetic-sep" />
              </span>
            ))}
          </div>
          <div className="nh-kinetic-row nh-kinetic-row--right nh-kinetic-row--outline">
            {[...kineticRowB, ...kineticRowB].map((word, idx) => (
              <span key={`b-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '28px' }}>
                <span>{word}</span>
                <span className="nh-kinetic-sep" />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ===== LIVE PUBLISHED CATALOG (ABOVE THE FOLD PRIORITY) ===== */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>{tr('Stock disponible en ligne', 'المنتجات المتوفرة حالياً', 'Available Online Stock')}</h2>
              <p>{tr('Synchronisé directement avec notre boutique de Bab Ezzouar.', 'محدّث مباشرة مع مخزون محلنا في باب الزوار.', 'Synced directly with our Bab Ezzouar shop inventory.')}</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`filter-pill ${catalogTab === 'all' ? 'active' : ''}`}
                onClick={() => setCatalogTab('all')}
              >
                {tr('Tous', 'الكل', 'All')}
              </button>
              <button
                type="button"
                className={`filter-pill ${catalogTab === 'laptop' ? 'active' : ''}`}
                onClick={() => setCatalogTab('laptop')}
              >
                {tr('Laptops', 'لابتوبات', 'Laptops')} ({laptops.length})
              </button>
              <button
                type="button"
                className={`filter-pill ${catalogTab === 'piece' ? 'active' : ''}`}
                onClick={() => setCatalogTab('piece')}
              >
                {tr('Pièces', 'قطع غيار', 'Parts')} ({pieces.length})
              </button>
            </div>
          </div>

          {loadingCatalog ? (
            <div className="product-grid">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="product-card" style={{ padding: '14px', gap: '12px' }}>
                  <div className="nh-skeleton" style={{ aspectRatio: '16 / 10', width: '100%' }} />
                  <div className="nh-skeleton" style={{ height: '18px', width: '72%' }} />
                  <div className="nh-skeleton" style={{ height: '14px', width: '50%' }} />
                  <div className="nh-skeleton" style={{ height: '38px', width: '100%' }} />
                </div>
              ))}
            </div>
          ) : catalogItems.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '44px 20px' }}>
              <p style={{ color: 'var(--text-secondary)', margin: '0 0 18px' }}>
                {tr(
                  'Aucun produit publié dans cette catégorie pour le moment.',
                  'لا توجد منتجات منشورة في هذا القسم حالياً.',
                  'No published products in this category right now.'
                )}
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/contact" className="btn btn-primary btn-sm">{tr('Demander un devis', 'اطلب تسعيرة', 'Request a Quote')}</Link>
                <a href={CONTACT_INFO.commercial.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  <MessageCircle size={15} /> WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {catalogItems.map((item, idx) => {
                  const detailUrl = item.type === 'laptop' ? `/laptop/${item.id}` : `/piece/${item.id}`;
                  return (
                    <article
                      key={`${item.type}-${item.id}`}
                      className="product-card nh-spotlight nh-reveal-card"
                      data-reveal
                      style={{ '--stagger-i': idx % 4 } as CSSProperties}
                      onPointerMove={handleSpotlightMove}
                    >
                      <Link to={detailUrl} className="product-card-media">
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                        />
                        {item.badge && <span className="product-badge">{item.badge}</span>}
                      </Link>
                      <div className="product-card-body">
                        {item.brand && <div className="product-meta"><span>{item.brand}</span></div>}
                        <Link to={detailUrl} style={{ textDecoration: 'none' }}>
                          <h3 className="product-card-title">{item.name}</h3>
                        </Link>
                        {item.chips.length > 0 && (
                          <div className="spec-chips">
                            {item.chips.map((chip, i) => (
                              <span key={i} className="spec-chip">{chip}</span>
                            ))}
                          </div>
                        )}
                        <div className="product-card-footer">
                          <div className="product-price-row">
                            <span className="product-price">{item.price.toLocaleString()} DZD</span>
                            <span className={item.stock > 3 ? 'product-stock-ok' : 'product-stock-low'}>
                              {item.stock > 3
                                ? tr('En stock', 'متوفر', 'In stock')
                                : tr(`${item.stock} restant(s)`, `${item.stock} فقط`, `${item.stock} left`)}
                            </span>
                          </div>
                          <div className="product-actions">
                            <Link to={detailUrl} className="btn btn-secondary btn-sm">
                              {tr('Détails', 'التفاصيل', 'Details')}
                            </Link>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={(e) => addToCart({
                                id: item.id,
                                name: item.name,
                                price: item.price,
                                image: item.image,
                                maxStock: item.stock,
                                specs: item.chips.join(' • '),
                                type: item.type,
                              }, e)}
                            >
                              <ShoppingCart size={14} /> {tr('Panier', 'للسلة', 'Add')}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '28px', flexWrap: 'wrap' }}>
                <Link to="/vente-laptops" className="btn btn-secondary">
                  {tr('Tout voir — Laptops', 'عرض كل اللابتوبات', 'View All Laptops')} <ArrowRight size={15} />
                </Link>
                <Link to="/vente-pieces" className="btn btn-secondary">
                  {tr('Tout voir — Pièces', 'عرض كل القطع', 'View All Parts')} <ArrowRight size={15} />
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ===== STICKY SCROLL-TELLING HARDWARE LAB: BUILD • REPAIR • UPGRADE ===== */}
      <ScrollShowcase
        onOpenTracking={() => {
          setPrefilledTrackingCode('');
          setPrefilledTrackingPhone('');
          setTrackingOpen(true);
        }}
      />

      {/* ===== INLINE QUICK TRACKING BAR ===== */}
      <section className="section">
        <div className="container">
          <div className="nh-track-strip nh-spotlight nh-reveal" data-reveal onPointerMove={handleSpotlightMove}>
            <div>
              <h2 style={{ fontSize: 'clamp(1.35rem, 2.4vw, 1.85rem)', marginBottom: '8px' }}>
                {tr('Suivi instantané SAV & Livraison', 'تتبع فوري للصيانة والطلبيات', 'Instant Repair & Order Tracking')}
              </h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                {tr(
                  'Entrez votre numéro de dossier (REP-...) ou de commande (CMD-...) et votre téléphone.',
                  'أدخل رقم الملف (REP-...) أو الطلبية (CMD-...) ورقم الهاتف.',
                  'Enter your dossier (REP-...) or order (CMD-...) code and phone number.'
                )}
              </p>
            </div>

            <form className="nh-track-form" onSubmit={handleQuickTrackSubmit}>
              <input
                type="text"
                className="nh-input"
                placeholder={tr('REP-... ou CMD-...', 'REP-... أو CMD-...', 'REP-... or CMD-...')}
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value)}
                required
              />
              <input
                type="tel"
                className="nh-input"
                placeholder={tr('Téléphone (4+ chiffres)', 'الهاتف (4 أرقام على الأقل)', 'Phone (4+ digits)')}
                value={quickPhone}
                onChange={(e) => setQuickPhone(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary">
                <Search size={16} />
                <span>{tr('Vérifier', 'تحقق', 'Track')}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* ===== PROCESS + PROOF METRICS ===== */}
      <section className="section section-alt">
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
          <div>
            <div className="section-head nh-reveal" data-reveal>
              <h2>{tr('Commander en 4 étapes simples', 'الطلب في 4 خطوات بسيطة', 'Order in 4 Simple Steps')}</h2>
            </div>
            <div className="nh-steps-timeline">
              <div className="nh-steps-rail" aria-hidden="true" />
              <div className="nh-steps-grid">
                {steps.map((s, idx) => (
                  <div
                    key={s.num}
                    className="nh-step-card nh-spotlight nh-reveal-card"
                    data-reveal
                    style={{ '--stagger-i': idx } as CSSProperties}
                    onPointerMove={handleSpotlightMove}
                  >
                    <div className="nh-step-num">{s.num}</div>
                    <h3 style={{ fontSize: '1.02rem', marginBottom: '6px' }}>{s.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div ref={statsRef} className="stats-strip nh-reveal" data-reveal>
            <div>
              <div className="stat-value" dir="ltr">+{pcsCount.toLocaleString('fr-FR')}</div>
              <div className="stat-label">{tr('PC assemblés & réparés', 'حاسوب مجمع ومصلّح', 'PCs built & repaired')}</div>
            </div>
            <div>
              <div className="stat-value" dir="ltr">{wilayasCount}</div>
              <div className="stat-label">{tr('Wilayas livrées', 'ولاية مشمولة بالتوصيل', 'Wilayas delivered')}</div>
            </div>
            <div>
              <div className="stat-value" dir="ltr">{satisfactionCount}%</div>
              <div className="stat-label">{tr('Satisfaction client', 'رضا الزبائن', 'Client satisfaction')}</div>
            </div>
            <div>
              <div className="stat-value">{tr('9h–19h', '9–19', '9AM–7PM')}</div>
              <div className="stat-label">{tr('Samedi – Jeudi', 'السبت – الخميس', 'Sat – Thu')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== WORKSHOP & STORE MAP ===== */}
      <section className="section" id="nh-map">
        <div className="container">
          <div className="section-head nh-reveal" data-reveal>
            <div>
              <div className="hero-pillars-rail" style={{ marginBottom: '10px' }}>
                {tr('BAB EZZOUAR // ALGER', 'باب الزوار // الجزائر', 'BAB EZZOUAR // ALGIERS')}
              </div>
              <h2>{tr("Visiter la boutique & l'atelier", 'زيارة المحل والورشة', 'Visit Our Store & Workshop')}</h2>
              <p>
                {tr(
                  'Retrouvez notre équipe pour l’achat, le conseil matériel ou le dépôt de votre appareil en SAV.',
                  'تفضل بزيارة فريقنا للشراء، الاستشارة التقنية أو إيداع جهازك للصيانة.',
                  'Meet our team for hardware purchases, technical advice, or workshop repair drop-off.'
                )}
              </p>
            </div>
          </div>

          <div className="nh-map-grid">
            <div
              className="card nh-spotlight nh-reveal"
              data-reveal
              onPointerMove={handleSpotlightMove}
              style={{ display: 'flex', flexDirection: 'column', gap: '18px', justifyContent: 'space-between', borderColor: 'var(--border-strong)' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="hero-status-pill" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                  <span className="status-dot" style={{ background: openNow ? '#22C55E' : '#EF4444' }} />
                  <span>
                    {openNow
                      ? tr('Atelier ouvert actuellement · 9h–19h', 'الورشة مفتوحة الآن · 9:00–19:00', 'Workshop open now · 9AM–7PM')
                      : tr('Atelier fermé · Sam–Jeu 9h–19h', 'الورشة مغلقة · السبت–الخميس 9:00–19:00', 'Workshop closed · Sat–Thu 9AM–7PM')}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div className="hero-dock-icon"><MapPin size={18} /></div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: '2px' }}>
                      {tr('Adresse', 'العنوان', 'Address')}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                      {CONTACT_INFO.address[lang] || CONTACT_INFO.address.fr}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div className="hero-dock-icon"><Clock size={18} /></div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: '2px' }}>
                      {tr('Horaires d’ouverture', 'أوقات العمل', 'Opening Hours')}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {CONTACT_INFO.hours[lang] || CONTACT_INFO.hours.fr}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', paddingTop: '6px', borderTop: '1px solid var(--border-color)' }}>
                  <a
                    href={`tel:${CONTACT_INFO.commercial.rawPhone}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', textDecoration: 'none' }}
                  >
                    <Phone size={15} color="var(--accent-text)" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>
                        {tr('Commercial', 'المبيعات', 'Sales')}
                      </div>
                      <div className="font-title" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        <bdi dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{CONTACT_INFO.commercial.phone}</bdi>
                      </div>
                    </div>
                  </a>

                  <a
                    href={`tel:${CONTACT_INFO.technique.rawPhone}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', textDecoration: 'none' }}
                  >
                    <Wrench size={15} color="#22C55E" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>
                        {tr('SAV & Réparation', 'الصيانة SAV', 'Repair & SAV')}
                      </div>
                      <div className="font-title" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        <bdi dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{CONTACT_INFO.technique.phone}</bdi>
                      </div>
                    </div>
                  </a>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <a
                  href={CONTACT_INFO.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ flex: 1, minWidth: '180px' }}
                >
                  <Navigation size={15} />
                  <span>{tr('Ouvrir dans Google Maps', 'افتح في Google Maps', 'Open in Google Maps')}</span>
                </a>
                <a
                  href={CONTACT_INFO.commercial.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{ background: 'rgba(37,211,102,0.14)', border: '1px solid rgba(37,211,102,0.35)', color: '#22C55E' }}
                >
                  <MessageCircle size={15} />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="nh-map-frame nh-reveal" data-reveal>
              <iframe
                title="NH TECH Location Map"
                src={CONTACT_INFO.mapEmbedUrl}
                width="100%"
                height="100%"
                style={{ border: 0, minHeight: '360px', display: 'block' }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===== FAQ + NEWSLETTER ===== */}
      <section className="section section-alt">
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '56px' }}>
          <div className="grid-2 nh-reveal" data-reveal style={{ alignItems: 'start', gap: '36px' }}>
            <div>
              <h2 style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2rem)', marginBottom: '12px' }}>
                {tr('Questions fréquentes', 'الأسئلة الشائعة', 'Frequently Asked Questions')}
              </h2>
              <p style={{ color: 'var(--text-secondary)', margin: '0 0 22px', maxWidth: '46ch' }}>
                {tr(
                  'Besoin d\'un conseil sur une compatibilité ou un devis sur-mesure ? Notre équipe répond directement.',
                  'هل تحتاج نصيحة حول التوافق أو تسعيرة خاصة؟ فريقنا يجيبك مباشرة.',
                  'Need advice on compatibility or a custom quote? Our team responds directly.'
                )}
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <Link to="/contact" className="btn btn-primary btn-sm">{tr('Page Contact', 'صفحة الاتصال', 'Contact Page')}</Link>
                <a href={CONTACT_INFO.technique.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  <MessageCircle size={15} /> {tr('WhatsApp SAV', 'واتساب الصيانة', 'Repair WhatsApp')}
                </a>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className={`nh-faq-item ${isOpen ? 'open' : ''}`}>
                    <button
                      type="button"
                      className="nh-faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                    >
                      <span>{faq.q}</span>
                      {isOpen ? <Minus size={16} color="var(--accent-text)" /> : <Plus size={16} color="var(--text-secondary)" />}
                    </button>
                    {isOpen && <p className="nh-faq-answer">{faq.a}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="nh-newsletter-box nh-spotlight nh-reveal" data-reveal onPointerMove={handleSpotlightMove}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Mail size={24} color="#FFFFFF" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem', color: '#FFFFFF', marginBottom: '4px' }}>
                  {tr('Alertes arrivages & nouveautés', 'تنبيهات الوصول الجديد والعروض', 'New Arrivals & Stock Alerts')}
                </h3>
                <p style={{ margin: 0, color: 'rgba(255,255,255,0.82)', fontSize: '0.88rem' }}>
                  {tr('Recevez nos nouveaux laptops et composants en avant-première.', 'كن أول من يعرف عن اللابتوبات والقطع الجديدة.', 'Be first to hear about new laptops and components.')}
                </p>
              </div>
            </div>

            <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '260px', flexWrap: 'wrap' }}>
              <input
                type="email"
                required
                placeholder={tr('votre@email.com', 'بريدك الإلكتروني', 'you@email.com')}
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: '180px',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: '#FFFFFF',
                  color: '#0B0C10',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={newsletterSubmitting}
                className="btn"
                style={{ background: '#0B0C10', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.2)', padding: '12px 20px' }}
              >
                <Send size={15} /> {tr("S'inscrire", 'اشتراك', 'Subscribe')}
              </button>
            </form>
          </div>
        </div>
      </section>

      <ClientSpaceModal
        isOpen={trackingOpen}
        onClose={() => setTrackingOpen(false)}
        initialCode={prefilledTrackingCode}
        initialPhone={prefilledTrackingPhone}
        initialTab="repair"
      />
    </div>
  );
}
