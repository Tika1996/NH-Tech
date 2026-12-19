import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage, type Lang } from '../lib/i18n';
import { Menu, X, Globe, Sun, Moon, ChevronDown, Check, ShoppingBag } from 'lucide-react';
import { ClientSpaceModal } from './ClientSpaceModal';
import { useCart } from '../lib/CartContext';
import { supportsNativeScrollTimeline, prefersReducedMotion } from '../lib/useScrollEffects';

interface HeaderProps {
  scrolled: boolean;
}

function WebLanguageDropdown({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const options: Array<{ code: Lang; short: string; label: string }> = [
    { code: 'fr', short: 'FR', label: 'Français' },
    { code: 'ar', short: 'AR', label: 'العربية' },
    { code: 'en', short: 'EN', label: 'English' },
  ];

  const currentOption = options.find((o) => o.code === lang) || options[0];

  return (
    <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        className="lang-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <Globe size={15} color="var(--accent-text)" />
        <span>{currentOption.short}</span>
        <span className="lang-label-text" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
          {currentOption.label}
        </span>
        <ChevronDown
          size={13}
          style={{
            color: 'var(--text-secondary)',
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 150ms ease',
          }}
        />
      </button>

      {isOpen && (
        <div className="lang-menu" role="listbox">
          {options.map((opt) => {
            const isSelected = opt.code === lang;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`lang-option ${isSelected ? 'active' : ''}`}
                onClick={() => {
                  setLang(opt.code);
                  setIsOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={15} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Header({ scrolled }: HeaderProps) {
  const { lang, setLang } = useLanguage();
  const tr = (fr: string, ar: string, en: string) => (lang === 'ar' ? ar : lang === 'en' ? en : fr);
  const { totalItemsCount, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clientSpaceOpen, setClientSpaceOpen] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('nhtech_theme') as 'light' | 'dark') || 'dark'
  );
  const location = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('nhtech_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (supportsNativeScrollTimeline() || prefersReducedMotion()) return;
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const el = progressRef.current;
      if (!el) return;
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = totalHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / totalHeight)) : 0;
      el.style.setProperty('--scroll-progress', ratio.toFixed(4));
    };
    const handleScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const toggleTheme = () => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  };

  const [trackingTab, setTrackingTab] = useState<'repair' | 'delivery'>('repair');

  const links = [
    { to: '/', label: tr('Accueil', 'الرئيسية', 'Home') },
    { to: '/vente-laptops', label: tr('Laptops', 'لابتوبات', 'Laptops') },
    { to: '/vente-pieces', label: tr('Pièces', 'قطع غيار', 'Parts') },
    { to: '#', label: tr('Suivi SAV / Colis', 'تتبع الصيانة / الطلب', 'Track Order / SAV'), onClick: () => { setTrackingTab('repair'); setClientSpaceOpen(true); } },
    { to: '/about', label: tr('À propos', 'عن المحل', 'About') },
    { to: '/contact', label: tr('Contact', 'اتصل بنا', 'Contact') },
  ];

  return (
    <>
      <header className={`header ${scrolled ? 'scrolled' : ''}`}>
        {/* Precision Scroll Progress Rail (native CSS scroll-timeline with rAF fallback) */}
        <div ref={progressRef} className="scroll-progress-rail" aria-hidden="true" />

        <div className="header-inner">
          <Link to="/" className="header-logo" aria-label="NH TECH">
            <img
              src={theme === 'dark' ? './assets/logo/logo-dark.webp' : './assets/logo/logo-light.webp'}
              alt="NH TECH — BUILD • REPAIR • UPGRADE"
              width={140}
              height={42}
              style={{
                height: scrolled ? '36px' : '42px',
                width: 'auto',
                objectFit: 'contain',
                transition: 'height 220ms ease',
              }}
            />
          </Link>

          <nav className={`header-nav ${mobileOpen ? 'open' : ''}`} aria-label={tr('Navigation principale', 'التنقل الرئيسي', 'Main navigation')}>
            {links.map((link, idx) =>
              link.onClick ? (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    link.onClick();
                    setMobileOpen(false);
                  }}
                >
                  {link.label}
                </button>
              ) : (
                <Link
                  key={link.to}
                  to={link.to}
                  className={location.pathname === link.to ? 'active' : ''}
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>

          <div className="header-actions">
            <button
              id="header-cart-icon"
              type="button"
              className="icon-btn"
              onClick={openCart}
              aria-label={tr('Panier', 'السلة', 'Cart')}
            >
              <ShoppingBag size={17} />
              {totalItemsCount > 0 && (
                <span className="cart-badge">{totalItemsCount}</span>
              )}
            </button>

            <WebLanguageDropdown lang={lang} setLang={setLang} />

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={tr('Changer le thème', 'تبديل المظهر', 'Toggle theme')}
            >
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} color="#00F0FF" />}
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={tr('Menu navigation', 'قائمة التنقل', 'Navigation menu')}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <ClientSpaceModal
        isOpen={clientSpaceOpen}
        onClose={() => setClientSpaceOpen(false)}
        initialTab={trackingTab}
      />
    </>
  );
}
