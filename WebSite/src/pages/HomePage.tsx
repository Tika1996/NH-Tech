import { useEffect, useState, useRef, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { useToast } from '../lib/ToastContext';
import { getPublishedLaptops, getPublishedPieces, subscribeNewsletter, type WebsiteLaptop, type WebsitePiece } from '../lib/firebase';
import { formatImageUrl } from '../lib/imageUtils';
import { useCart } from '../lib/CartContext';
import { ClientSpaceModal } from '../components/ClientSpaceModal';
import {
  Laptop, Cpu, Wrench, ShieldCheck, ShoppingCart, ShoppingBag, ArrowRight,
  Star, Truck, Lock, Sparkles, HelpCircle, Mail, Send, Award, MessageCircle
} from 'lucide-react';
import { CONTACT_INFO } from '../lib/contact';

const PRODUCT_PLACEHOLDER = './assets/placeholder-product.svg';

function Counter({ end, prefix = '+', suffix = '' }: { end: number; prefix?: string; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        let start = 0;
        const step = Math.max(1, Math.floor(end / 40));
        const timer = setInterval(() => {
          start += step;
          if (start >= end) {
            setCount(end);
            clearInterval(timer);
          } else {
            setCount(start);
          }
        }, 30);
        observer.disconnect();
      }
    }, { threshold: 0.3 });

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end]);

  return <div className="stat-number" ref={ref} style={{ fontSize: '1.8rem', fontWeight: 800 }}>{prefix}{count.toLocaleString()}{suffix}</div>;
}

export default function HomePage() {
  const { lang } = useLanguage();
  const location = useLocation();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);
  const { showToast } = useToast();
  const { addToCart } = useCart();

  const [laptops, setLaptops] = useState<WebsiteLaptop[]>([]);
  const [pieces, setPieces] = useState<WebsitePiece[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);

  const [trackingOpen, setTrackingOpen] = useState(false);
  const [prefilledTrackingCode, setPrefilledTrackingCode] = useState('');
  const [prefilledTrackingPhone, setPrefilledTrackingPhone] = useState('');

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
        if (phone) {
          setPrefilledTrackingPhone(phone);
        }
        setTrackingOpen(true);
      }
    };

    detectTrackingFromUrl();
    window.addEventListener('hashchange', detectTrackingFromUrl);
    return () => {
      window.removeEventListener('hashchange', detectTrackingFromUrl);
    };
  }, [location.search, location.hash]);

  useEffect(() => {
    Promise.all([getPublishedLaptops(), getPublishedPieces()])
      .then(([laptopsData, piecesData]) => {
        setLaptops(laptopsData);
        setPieces(piecesData);
      })
      .catch((err) => console.warn('HomePage load warning:', err));
  }, []);

  const services = [
    {
      icon: Laptop,
      title: tr('Laptops Premium', 'لابتوبات فاخرة', 'Premium Laptops'),
      desc: tr('Les meilleures marques aux meilleurs prix.', 'أفضل الماركات بأفضل الأسعار.', 'Top brands at competitive prices.'),
      link: '/vente-laptops'
    },
    {
      icon: Cpu,
      title: tr('Pièces d\'origine', 'قطع غيار أصلية', 'Genuine Parts'),
      desc: tr('Composants certifiés compatibles.', 'مكونات معتمدة ومتوافقة 100%.', 'Certified 100% compatible components.'),
      link: '/vente-pieces'
    },
    {
      icon: Truck,
      title: tr('Livraison Rapide', 'توصيل سريع', 'Fast Delivery'),
      desc: tr('Livraison sécurisée partout en Algérie.', 'توصيل آمن إلى كل الولايات.', 'Secure delivery across all 58 wilayas.'),
      link: '/vente-laptops'
    },
    {
      icon: Lock,
      title: tr('Paiement Sécurisé', 'دفع آمن', 'Secure Payment'),
      desc: tr('Paiement à la livraison simple et flexible.', 'دفع 100% آمن ومرن عند الاستلام.', '100% secure cash on delivery.'),
      link: '/vente-pieces'
    }
  ];

  const steps = [
    { num: 1, title: tr('Choisissez', 'اختر', 'Choose'), desc: tr('Votre produit ou service', 'منتجك أو خدمتك', 'Your product or service') },
    { num: 2, title: tr('Commandez', 'اطلب', 'Order'), desc: tr('En ligne en toute sécurité', 'عبر الإنترنت بأمان', 'Safely online') },
    { num: 3, title: tr('Nous préparons', 'نجهز طلبك', 'We Prepare'), desc: tr('Votre commande avec soin', 'طلبك بكل عناية', 'Your order with care') },
    { num: 4, title: tr('Nous livrons', 'نوصل لك', 'We Deliver'), desc: tr('Rapide et sécurisé', 'سريع وآمن', 'Fast and secure') },
    { num: 5, title: tr('Vous profitez', 'استمتع بجهازك', 'Enjoy'), desc: tr('Garanti et vérifié', 'مضمون ومفحوص', 'Tested & guaranteed') },
  ];

  const testimonials = [
    {
      name: 'Yacine B.',
      text: tr(
        'Service rapide et professionnel ! Mon laptop fonctionne comme neuf. Merci NH TECH.',
        'خدمة سريعة واحترافية! لابتوبي عاد يعمل كالجديد تماماً. شكراً NH TECH.',
        'Fast and professional service! My laptop runs like brand new again. Thanks NH TECH.'
      ),
      rating: 5
    },
    {
      name: 'Safia M.',
      text: tr(
        'J\'ai reçu ma commande très rapidement et en parfait état. Je recommande à 100%.',
        'استلمت طلبي بسرعة كبيرة وفي حالة ممتازة. أنصح بهم 100%.',
        'Received my order very quickly and in perfect condition. 100% recommended.'
      ),
      rating: 5
    },
    {
      name: 'Amine K.',
      text: tr(
        'Très bon conseil pour le choix des pièces et montage impeccable avec stress-test.',
        'نصائح ممتازة لاختيار القطع وتجميع احترافي جداً مع اختبار الأداء.',
        'Great advice choosing the right parts and spotless assembly with full stress-testing.'
      ),
      rating: 5
    }
  ];

  const popularProducts = useMemo(() => {
    const combined: Array<{
      id: string;
      name: string;
      specs: string;
      price: string;
      badge: string | null;
      badgeClass?: string;
      image: string;
      type: 'laptop' | 'piece';
      rawPrice: number;
      stock: number;
    }> = [];

    laptops.forEach((l) => {
      combined.push({
        id: l.id,
        name: (isAr ? l.name?.ar : l.name?.fr) || l.name?.fr || l.name?.ar || 'Laptop',
        specs: [l.specs?.cpu, l.specs?.ram, l.specs?.gpu].filter(Boolean).join(' • ') || (l.brand || ''),
        price: `${(l.price || 0).toLocaleString()} DZD`,
        badge: l.condition === 'Neuf' ? (lang === 'ar' ? 'جديد' : lang === 'en' ? 'New' : 'Neuf') : null,
        badgeClass: 'nh-badge-new',
        image: formatImageUrl(l.image) || PRODUCT_PLACEHOLDER,
        type: 'laptop',
        rawPrice: l.price || 0,
        stock: l.stock ?? 0,
      });
    });

    pieces.forEach((p) => {
      combined.push({
        id: p.id,
        name: p.name || (lang === 'ar' ? 'قطعة' : lang === 'en' ? 'Part' : 'Pièce'),
        specs: [p.brand, p.ref].filter(Boolean).join(' • ') || (p.categoryLabel || ''),
        price: `${(p.price || 0).toLocaleString()} DZD`,
        badge: null,
        badgeClass: undefined,
        image: formatImageUrl(p.image) || PRODUCT_PLACEHOLDER,
        type: 'piece',
        rawPrice: p.price || 0,
        stock: p.stock ?? 0,
      });
    });

    return combined.slice(0, 8);
  }, [laptops, pieces, isAr, lang]);

  const faqs = [
    {
      q: tr('Quels sont les délais de livraison ?', 'ما هي مواعيد التسليم؟', 'What are the delivery times?'),
      a: tr(
        'La livraison est effectuée sous 24h à 48h dans toutes les wilayas avec paiement à la livraison.',
        'يتم التوصيل في غضون 24 إلى 48 ساعة في جميع الولايات مع الدفع عند الاستلام.',
        'Delivery takes 24 to 48 hours across all 58 wilayas with cash on delivery.'
      )
    },
    {
      q: tr('Comment suivre ma commande ou réparation ?', 'كيف يمكنني متابعة طلبي أو صيانة جهازي؟', 'How can I track my order or repair?'),
      a: tr(
        'Cliquez sur "Suivi Livraison" en haut de la page ou scannez le QR code sur votre bon de réception SAV.',
        'انقر على "تتبع الشحنة" أعلى الصفحة أو امسح رمز QR الموجود على وصل الصيانة.',
        'Click "Order Tracking" in the header or scan the QR code on your repair receipt.'
      )
    },
    {
      q: tr('Les produits sont-ils garantis ?', 'هل المنتجات مضمونة؟', 'Do products come with a warranty?'),
      a: tr(
        'Oui, chaque produit vendu affiche sa durée de garantie officielle vérifiée en boutique.',
        'نعم، كل منتج معروض يحمل مدة ضمان رسمية موثقة في المحل.',
        'Yes, every product displays its official warranty duration verified at our shop.'
      )
    },
    {
      q: tr('Puis-je retourner un produit ?', 'هل يمكنني إرجاع المنتج؟', 'Can I return a product?'),
      a: tr(
        'Oui, notre politique de retour vous permet d\'échanger ou retourner un produit sous 7 jours selon les conditions de garantie.',
        'نعم، تتيح سياسة الإرجاع إمكانية استبدال أو إرجاع المنتج خلال 7 أيام وفق شروط الضمان.',
        'Yes, our return policy allows exchanges or returns within 7 days under warranty terms.'
      )
    }
  ];

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || newsletterSubmitting) return;
    setNewsletterSubmitting(true);
    try {
      await subscribeNewsletter(newsletterEmail, lang);
      showToast(
        tr(
          'Merci ! Votre inscription à la newsletter est confirmée.',
          'تم الاشتراك في النشرة الإخبارية بنجاح!',
          'Thank you! Your newsletter subscription is confirmed.'
        ),
        'success'
      );
      setNewsletterEmail('');
    } catch (err) {
      console.warn('Newsletter subscribe error:', err);
      showToast(
        tr(
          'Impossible de valider votre inscription. Vérifiez votre email et réessayez.',
          'تعذر تسجيل الاشتراك. تحقق من البريد الإلكتروني وحاول مجدداً.',
          'Could not subscribe. Please check your email and try again.'
        ),
        'error'
      );
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  return (
    <div className="page-enter">
      {/* ===== HERO SECTION ===== */}
      <section className="hero" style={{ padding: '60px 0 80px', position: 'relative' }}>
        <div className="container">
          <div className="hero-grid">

            {/* Left Content */}
            <div className="hero-content">
              <div className="nh-hero-tagline">
                <Sparkles size={14} color="#00F0FF" />
                {tr('BIENVENUE CHEZ NH TECH', 'مرحباً بكم في NH TECH', 'WELCOME TO NH TECH')}
              </div>

              <h1 style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.8rem)', lineHeight: 1.12, fontWeight: 900, marginBottom: '18px' }}>
                {tr('Votre Tech.', 'تكنولوجيتك.', 'Your Tech.')}<br />
                <span className="gradient-text">{tr('Notre Expertise.', 'خبرتنا.', 'Our Expertise.')}</span>
              </h1>

              <p className="hero-subtitle" style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '28px', maxWidth: '520px' }}>
                {tr(
                  'Laptops haute performance, pièces d\'origine et service de réparation professionnel.',
                  'لابتوبات عالية الأداء، قطع غيار أصلية وخدمة صيانة احترافية.',
                  'High-performance laptops, genuine hardware parts, and professional repair service.'
                )}
              </p>

              <div className="hero-buttons" style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginBottom: '36px' }}>
                <Link to="/vente-laptops" className="btn btn-primary btn-lg" style={{ background: 'var(--gradient-principal)', border: 'none', color: '#FFFFFF', fontWeight: 800 }}>
                  {tr('Découvrir nos Laptops', 'تصفح اللابتوبات', 'Explore Laptops')} <ArrowRight size={18} />
                </Link>
                <button
                  type="button"
                  onClick={() => setTrackingOpen(true)}
                  className="btn btn-secondary btn-lg"
                  style={{ border: '1px solid var(--border-color)', cursor: 'pointer' }}
                >
                  <Truck size={18} color="var(--color-primary)" />
                  {tr('Suivre ma commande / Réparation', 'متابعة الطلبية / الصيانة', 'Track Order / Repair')}
                </button>
              </div>

              {/* Trust Bar */}
              <div className="nh-trust-bar">
                <div className="nh-trust-item"><ShieldCheck size={16} color="#00F0FF" /> {tr('Produits 100% Certifiés', 'منتجات 100% معتمدة', '100% Certified Products')}</div>
                <div className="nh-trust-item"><Award size={16} color="#00F0FF" /> {tr('Garantie officielle', 'ضمان رسمي', 'Official Warranty')}</div>
                <div className="nh-trust-item"><Truck size={16} color="#00F0FF" /> {tr('Livraison 58 wilayas', 'توصيل لـ 58 ولاية', '58-Wilaya Delivery')}</div>
              </div>
            </div>

            {/* Right Visual + Quick Access Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', position: 'relative' }}>

              {/* Top Quick Access Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '14px' }}>
                <button
                  type="button"
                  className="nh-quick-card"
                  onClick={() => setTrackingOpen(true)}
                  style={{ border: '1px solid var(--border-color)', textAlign: isAr ? 'right' : 'left', cursor: 'pointer' }}
                >
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--bg-accent-dynamic)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent-dynamic)', flexShrink: 0 }}>
                    <Wrench size={20} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>{tr('Suivi SAV Réparation', 'متابعة الصيانة', 'Repair Tracking')}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{tr('Suivez votre dossier →', 'حالة تصليح جهازك ←', 'Track your repair →')}</div>
                  </div>
                </button>

                <Link to="/vente-pieces" className="nh-quick-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--bg-accent-dynamic)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent-dynamic)', flexShrink: 0 }}>
                    <ShoppingBag size={20} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800 }}>{tr('Composants & Pièces', 'قطع الغيار والعتاد', 'Parts & Hardware')}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{tr('Découvrez notre catalogue →', 'تصفح العتاد المتوفر ←', 'Browse our catalog →')}</div>
                  </div>
                </Link>
              </div>

              {/* Central Glowing Tech Card */}
              <div style={{
                position: 'relative',
                borderRadius: '24px',
                overflow: 'hidden',
                border: '1.5px solid rgba(0, 240, 255, 0.25)',
                boxShadow: '0 20px 60px rgba(0, 87, 255, 0.25)',
                height: '320px',
                background: '#07090E'
              }}>
                <img
                  src="https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80"
                  alt="NH TECH High Performance Hardware"
                  onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(7, 9, 14, 0.2) 0%, rgba(7, 9, 14, 0.82) 100%)',
                  display: 'flex',
                  alignItems: 'flex-end',
                  padding: '24px'
                }}>
                  <div>
                    <span style={{ background: 'var(--bleu)', color: '#FFFFFF', padding: '4px 10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>
                      {tr('NH TECH ATELIER', 'ورشة NH TECH', 'NH TECH WORKSHOP')}
                    </span>
                    <h3 style={{ fontSize: '1.3rem', marginTop: '8px', color: '#FFFFFF' }}>
                      {tr('Assemblage & Réparation High-End', 'تجميع وتصليح احترافي', 'High-End PC Builds & Repair')}
                    </h3>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* ===== SECTION 1: SERVICES ===== */}
      <section className="section">
        <div className="container">
          <div className="section-title" style={{ textAlign: 'center', marginBottom: '44px' }}>
            <h2>{tr('Nos services, votre tranquillité', 'خدماتنا، راحة بالك', 'Our Services, Your Peace of Mind')}</h2>
            <p className="subtitle" style={{ color: 'var(--text-secondary)' }}>
              {tr('Tout ce dont vous avez besoin, au même endroit.', 'كل ما تحتاجه في مكان واحد.', 'Everything you need, all in one place.')}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
            {services.map((s, idx) => {
              const IconComp = s.icon;
              return (
                <Link to={s.link} key={idx} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className="formation-card" style={{ padding: '24px', borderRadius: '18px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', transition: 'all 0.25s ease', height: '100%' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--bg-accent-dynamic)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent-dynamic)', marginBottom: '16px' }}>
                      <IconComp size={24} />
                    </div>
                    <h3 style={{ fontSize: '1.15rem', marginBottom: '8px' }}>{s.title}</h3>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>{s.desc}</p>
                    <div style={{ color: 'var(--color-accent-dynamic)', fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {tr('Découvrir', 'اكتشف', 'Explore')} <ArrowRight size={14} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== SECTION 2: HOW IT WORKS ===== */}
      <section className="section" style={{ background: 'var(--bg-secondary)', padding: '70px 0' }}>
        <div className="container">
          <div className="section-title" style={{ textAlign: 'center', marginBottom: '44px' }}>
            <h2>{tr('Comment ça marche ?', 'كيف يعمل الموقع؟', 'How It Works')}</h2>
            <p className="subtitle" style={{ color: 'var(--text-secondary)' }}>
              {tr('Une expérience simple et rapide en 5 étapes.', 'تجربة بسيطة وسريعة في 5 خطوات.', 'A simple, fast 5-step experience.')}
            </p>
          </div>

          <div className="nh-steps-container">
            {steps.map((st) => (
              <div key={st.num} className="nh-step-item">
                <div className="nh-step-num">{st.num}</div>
                <h4 style={{ fontSize: '1rem', marginBottom: '4px' }}>{st.title}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== SECTION 3: TESTIMONIALS ===== */}
      <section className="section">
        <div className="container">
          <div className="section-title" style={{ textAlign: 'center', marginBottom: '44px' }}>
            <h2>{tr('Ce que disent nos clients', 'ماذا يقول زبائننا', 'What Our Customers Say')}</h2>
            <p className="subtitle" style={{ color: 'var(--text-secondary)' }}>
              {tr('Votre satisfaction, notre priorité.', 'رضاكم هو أولويتنا القصوى.', 'Your satisfaction is our top priority.')}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '24px', maxWidth: '1080px', margin: '0 auto' }}>
            {testimonials.map((item, idx) => (
              <div key={idx} className="formation-card" style={{ padding: '24px', borderRadius: '18px', background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, #0057FF 0%, #00F0FF 100%)', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                    {item.name[0]}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{item.name}</div>
                    <div style={{ display: 'flex', gap: '2px', marginTop: '2px' }}>
                      {[...Array(item.rating)].map((_, i) => (
                        <Star key={i} size={13} fill="#22C55E" color="#22C55E" />
                      ))}
                    </div>
                  </div>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>"{item.text}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== SECTION 4: POPULAR PRODUCTS ===== */}
      <section className="section" style={{ background: 'var(--bg-secondary)', padding: '70px 0' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '36px', gap: '12px', flexWrap: 'wrap' }}>
            <h2>{tr('Produits populaires', 'المنتجات الأكثر طلباً', 'Popular Products')}</h2>
            <Link to="/vente-laptops" style={{ color: 'var(--color-accent-dynamic)', fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {tr('Voir tout', 'عرض الكل', 'View all')} <ArrowRight size={16} />
            </Link>
          </div>

          {popularProducts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', background: 'var(--bg-card)', borderRadius: '18px', border: '1px solid var(--border-color)' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '16px' }}>
                {tr(
                  'Aucun produit publié pour le moment. Les laptops et pièces publiés depuis l\'application s\'afficheront ici automatiquement !',
                  'لا توجد منتجات منشورة حالياً. المنتجات التي تنشرها من التطبيق ستظهر هنا تلقائياً!',
                  'No published products yet. Laptops and parts published from the app will appear here automatically!'
                )}
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/vente-laptops" className="btn btn-secondary btn-sm">
                  {tr('Découvrir nos Laptops', 'تصفح اللابتوبات', 'Explore Laptops')}
                </Link>
                <Link to="/vente-pieces" className="btn btn-secondary btn-sm">
                  {tr('Découvrir nos Pièces', 'تصفح قطع الغيار', 'Explore Parts')}
                </Link>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
              {popularProducts.map((prod) => {
                const productUrl = prod.type === 'laptop' ? `/laptop/${prod.id}` : `/piece/${prod.id}`;
                return (
                  <div key={prod.id} className="formation-card" style={{ borderRadius: '18px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                    <Link to={productUrl} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                      <div style={{ position: 'relative', height: '180px', overflow: 'hidden', background: '#07090E' }}>
                        <img
                          src={prod.image}
                          alt={prod.name}
                          onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        {prod.badge && (
                          <span className={prod.badgeClass} style={{ position: 'absolute', top: '12px', right: '12px' }}>
                            {prod.badge}
                          </span>
                        )}
                      </div>
                    </Link>
                    <div style={{ padding: '20px' }}>
                      <Link to={productUrl} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <h3 style={{ fontSize: '1.05rem', marginBottom: '6px' }}>{prod.name}</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>{prod.specs}</p>
                      </Link>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--bleu)' }}>{prod.price}</span>
                        <button
                          type="button"
                          onClick={(e) => addToCart({
                            id: prod.id,
                            name: prod.name,
                            price: prod.rawPrice,
                            image: prod.image,
                            maxStock: prod.stock,
                            specs: prod.specs,
                            type: prod.type
                          }, e)}
                          className="btn btn-primary btn-sm"
                          style={{ padding: '8px 14px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                          <ShoppingCart size={16} />
                          <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                            {tr('Ajouter', 'إضافة للسلة', 'Add')}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ===== SECTION 5: FAQ SECTION ===== */}
      <section className="section">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '40px', alignItems: 'center' }}>

            {/* Left Support / FAQ Card */}
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '24px',
              padding: '32px',
              textAlign: 'center',
              boxShadow: 'var(--shadow-lg)'
            }}>
              <div style={{
                width: '72px',
                height: '72px',
                borderRadius: '20px',
                background: 'var(--gradient-principal)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 18px',
                boxShadow: '0 12px 28px rgba(0, 87, 255, 0.3)'
              }}>
                <HelpCircle size={36} color="#FFFFFF" />
              </div>
              <h3 style={{ fontSize: '1.45rem', marginBottom: '10px', color: 'var(--text-primary)' }}>
                {tr('Questions fréquentes', 'الأسئلة الشائعة', 'Frequently Asked Questions')}
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '20px' }}>
                {tr(
                  'Une question sur un laptop, une pièce ou votre réparation ? Notre équipe vous répond rapidement.',
                  'هل لديك سؤال حول لابتوب أو قطعة غيار أو صيانة جهازك؟ فريقنا يجيبك بسرعة.',
                  'Have a question about a laptop, part, or repair? Our team replies quickly.'
                )}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
                <Link to="/contact" className="btn btn-primary btn-sm" style={{ padding: '10px 20px', borderRadius: '12px' }}>
                  {tr('Nous contacter', 'تواصل معنا', 'Contact Us')} <ArrowRight size={14} />
                </Link>
                <a
                  href={CONTACT_INFO.technique.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#10B981', fontWeight: 700, fontSize: '0.86rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <MessageCircle size={15} /> {tr('WhatsApp SAV / Tech', 'واتساب الصيانة (SAV)', 'Repair WhatsApp')}
                </a>
              </div>
            </div>

            {/* Right Accordion List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    style={{
                      background: 'var(--bg-card)',
                      borderRadius: '14px',
                      border: '1px solid var(--border-color)',
                      padding: '18px 22px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, fontSize: '0.95rem' }}>
                      <span>{faq.q}</span>
                      <span style={{ fontSize: '1.2rem', color: 'var(--color-accent-dynamic)' }}>{isOpen ? '−' : '+'}</span>
                    </div>
                    {isOpen && (
                      <p style={{ marginTop: '12px', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

          </div>
        </div>
      </section>

      {/* ===== SECTION 6: STATS BAR ===== */}
      <section className="section" style={{ background: 'var(--bg-secondary)', padding: '50px 0' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '20px', textAlign: 'center' }}>
            <div>
              <Counter end={1500} prefix="+" />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '6px' }}>{tr('PC assemblés & réparés', 'حاسوب تم تجميعه وصيانته', 'PCs Built & Repaired')}</div>
            </div>
            <div>
              <Counter end={5000} prefix="+" />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '6px' }}>{tr('Clients servis', 'زبون تمت خدمته', 'Customers Served')}</div>
            </div>
            <div>
              <Counter end={58} prefix="" />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '6px' }}>{tr('Wilayas livrées', 'ولاية مشمولة بالتوصيل', 'Wilayas Delivered')}</div>
            </div>
            <div>
              <Counter end={98} prefix="" suffix="%" />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '6px' }}>{tr('Avis positifs', 'تقييم إيجابي', 'Positive Reviews')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== SECTION 7: NEWSLETTER BANNER ===== */}
      <section className="section" style={{ padding: '60px 0' }}>
        <div className="container">
          <div className="nh-newsletter-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(255, 255, 255, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Mail size={30} color="#FFFFFF" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFFFFF' }}>
                  {tr('Restez informé de nos offres et nouveautés', 'ابقَ على اطلاع بأحدث العروض والجديد', 'Stay Updated on Deals & New Arrivals')}
                </h3>
                <p style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.9rem', marginTop: '4px' }}>
                  {tr('Inscrivez-vous à notre newsletter.', 'اشترك الآن في نشرتنا البريدية.', 'Subscribe to our newsletter.')}
                </p>
              </div>
            </div>

            <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '10px', flex: 1, width: '100%', flexWrap: 'wrap' }}>
              <input
                type="email"
                required
                placeholder={tr('Votre adresse email', 'بريدك الإلكتروني', 'Your email address')}
                value={newsletterEmail}
                onChange={e => setNewsletterEmail(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: '200px',
                  padding: '12px 18px',
                  borderRadius: '12px',
                  border: 'none',
                  outline: 'none',
                  background: '#FFFFFF',
                  color: '#07090E',
                  fontSize: '0.9rem'
                }}
              />
              <button
                type="submit"
                disabled={newsletterSubmitting}
                style={{
                  background: '#07090E',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  padding: '12px 20px',
                  borderRadius: '12px',
                  border: 'none',
                  cursor: newsletterSubmitting ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {tr("S'inscrire", 'اشتراك', 'Subscribe')} <Send size={14} />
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
