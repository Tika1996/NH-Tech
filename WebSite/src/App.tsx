import { Routes, Route, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useLanguage } from './lib/i18n';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import CartDrawer from './components/CartDrawer';
import { ArrowUp, MessageCircle } from 'lucide-react';
import { CONTACT_INFO } from './lib/contact';

const VentePiecesPage = lazy(() => import('./pages/VentePiecesPage'));
const VenteLaptopsPage = lazy(() => import('./pages/VenteLaptopsPage'));
const LaptopDetailPage = lazy(() => import('./pages/LaptopDetailPage'));
const PieceDetailPage = lazy(() => import('./pages/PieceDetailPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));

function ScrollToTopOnNavigate() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const { dir, lang } = useLanguage();
  const tr = (fr: string, ar: string, en: string) => (lang === 'ar' ? ar : lang === 'en' ? en : fr);
  const [scrolled, setScrolled] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
      setShowScrollTop(window.scrollY > 360);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const { pathname } = useLocation();

  useEffect(() => {
    const pick = (fr: string, ar: string, en: string) => (lang === 'ar' ? ar : lang === 'en' ? en : fr);
    let pageTitle = pick(
      'NH TECH — BUILD • REPAIR • UPGRADE | Hardware & Service Informatique',
      'NH TECH — تجميع • تصليح • تطوير | عتاد وخدمات إعلام آلي',
      'NH TECH — BUILD • REPAIR • UPGRADE | Hardware & IT Services'
    );
    if (pathname.startsWith('/vente-laptops')) {
      pageTitle = `${pick('Laptops en vente', 'لابتوبات للبيع', 'Laptops for Sale')} — NH TECH`;
    } else if (pathname.startsWith('/vente-pieces')) {
      pageTitle = `${pick('Pièces Détachées', 'قطع الغيار والعتاد', 'Spare Parts & Hardware')} — NH TECH`;
    } else if (pathname.startsWith('/about')) {
      pageTitle = `${pick('À propos', 'من نحن', 'About Us')} — NH TECH`;
    } else if (pathname.startsWith('/contact')) {
      pageTitle = `${pick('Contact & SAV', 'اتصل بنا والصيانة', 'Contact & Support')} — NH TECH`;
    }
    document.title = pageTitle;
  }, [pathname, lang]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div dir={dir} style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <ScrollToTopOnNavigate />
      <Header scrolled={scrolled} />

      <main style={{ flex: 1 }}>
        <Suspense
          fallback={
            <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontWeight: 600 }}>
              {tr('Chargement...', 'جاري التحميل...', 'Loading...')}
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/vente-pieces" element={<VentePiecesPage />} />
            <Route path="/vente-pieces/:id" element={<PieceDetailPage />} />
            <Route path="/piece/:id" element={<PieceDetailPage />} />
            <Route path="/vente-laptops" element={<VenteLaptopsPage />} />
            <Route path="/vente-laptops/:id" element={<LaptopDetailPage />} />
            <Route path="/laptop/:id" element={<LaptopDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
      <CartDrawer />

      <div className="floating-stack">
        <a
          href={CONTACT_INFO.commercial.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="fab-whatsapp"
          title={tr(`Discuter sur WhatsApp (${CONTACT_INFO.commercial.phone})`, `تحدث معنا عبر واتساب (\u202A${CONTACT_INFO.commercial.phone}\u202C)`, `Chat on WhatsApp (${CONTACT_INFO.commercial.phone})`)}
          aria-label={tr('Contacter sur WhatsApp', 'التواصل عبر واتساب', 'Contact on WhatsApp')}
        >
          <MessageCircle size={25} fill="white" />
        </a>

        {showScrollTop && (
          <button
            type="button"
            className="fab-top"
            onClick={scrollToTop}
            aria-label={tr('Remonter en haut', 'العودة إلى الأعلى', 'Scroll to top')}
          >
            <ArrowUp size={20} />
          </button>
        )}
      </div>
    </div>
  );
}
