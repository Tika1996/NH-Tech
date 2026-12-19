import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import { ShieldCheck, Phone, Wrench, Briefcase, MapPin } from 'lucide-react';
import { CONTACT_INFO } from '../lib/contact';

export default function Footer() {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer" style={{ background: '#05070B', borderTop: '1px solid rgba(255,255,255,0.08)', padding: '60px 0 28px' }}>
      <div className="container">
        <div className="footer-grid">

          {/* Brand Column */}
          <div className="footer-brand">
            <div className="footer-logo" style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <img
                src="./assets/logo/logo-dark.webp"
                alt="NH TECH"
                style={{ height: '42px', width: 'auto', objectFit: 'contain' }}
              />
            </div>
            <p style={{ color: '#94A3B8', fontSize: '0.88rem', lineHeight: 1.6, maxWidth: '280px' }}>
              {tr(
                'Votre partenaire technologique de confiance : laptops, composants d\'origine et atelier SAV.',
                'شريكك التكنولوجي الموثوق لتجميع الحواسيب، اللابتوبات والصيانة.',
                'Your trusted tech partner for laptops, genuine parts, and professional repairs.'
              )}
            </p>

            {/* Real Social Links */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <a
                href={CONTACT_INFO.socials.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook NH TECH"
                title="Facebook"
                style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF', transition: 'background 0.2s ease' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
              </a>
              <a
                href={CONTACT_INFO.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram NH TECH"
                title="Instagram"
                style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF', transition: 'background 0.2s ease' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="5"/><circle cx="17.5" cy="6.5" r="1.5"/></svg>
              </a>
            </div>
          </div>

          {/* Col 1: Boutique */}
          <div className="footer-col">
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: '16px', color: '#FFFFFF' }}>
              {tr('Boutique', 'المتجر', 'Shop')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: '#94A3B8' }}>
              <li><Link to="/vente-laptops" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Laptops', 'لابتوبات', 'Laptops')}</Link></li>
              <li><Link to="/vente-pieces" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Pièces détachées', 'قطع غيار', 'Spare Parts')}</Link></li>
            </ul>
          </div>

          {/* Col 2: Services */}
          <div className="footer-col">
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: '16px', color: '#FFFFFF' }}>
              {tr('Services', 'الخدمات', 'Services')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: '#94A3B8' }}>
              <li><Link to="/vente-laptops" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Laptops & PCs', 'الحواسيب', 'Laptops & PCs')}</Link></li>
              <li><Link to="/vente-pieces" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Composants PC', 'قطع العتاد', 'PC Components')}</Link></li>
              <li><Link to="/about" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Garantie & Support', 'الضمان والدعم', 'Warranty & Support')}</Link></li>
            </ul>
          </div>

          {/* Col 3: Entreprise */}
          <div className="footer-col">
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: '16px', color: '#FFFFFF' }}>
              {tr('Entreprise', 'المؤسسة', 'Company')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: '#94A3B8' }}>
              <li><Link to="/about" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('À propos', 'عن المحل', 'About Us')}</Link></li>
              <li><Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Contact', 'اتصل بنا', 'Contact')}</Link></li>
              <li><Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Suivi SAV', 'تتبع الصيانة', 'Repair Support')}</Link></li>
            </ul>
          </div>

          {/* Col 4: Contact & Support */}
          <div className="footer-col">
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: '16px', color: '#FFFFFF' }}>
              {tr('Contact & Lignes Directes', 'الاتصال والمساعدة', 'Contact & Direct Lines')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: '#94A3B8' }}>
              <li>
                <a href={`tel:${CONTACT_INFO.commercial.rawPhone}`} style={{ color: '#00F0FF', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                  <Phone size={14} color="#00F0FF" />
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span>{tr('Commercial:', 'المبيعات:', 'Sales:')}</span>
                    <bdi dir="ltr" className="phone-number" style={{ direction: 'ltr', unicodeBidi: 'isolate', fontWeight: 800 }}>{CONTACT_INFO.commercial.phone}</bdi>
                  </span>
                </a>
              </li>
              <li>
                <a href={`tel:${CONTACT_INFO.technique.rawPhone}`} style={{ color: '#10B981', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                  <Wrench size={14} color="#10B981" />
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span>{tr('SAV / Tech:', 'الصيانة:', 'Repair / Tech:')}</span>
                    <bdi dir="ltr" className="phone-number" style={{ direction: 'ltr', unicodeBidi: 'isolate', fontWeight: 800 }}>{CONTACT_INFO.technique.phone}</bdi>
                  </span>
                </a>
              </li>
              <li>
                <a href={`tel:${CONTACT_INFO.manager.rawPhone}`} style={{ color: '#F59E0B', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                  <Briefcase size={14} color="#F59E0B" />
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span>{tr('Direction:', 'الإدارة:', 'Management:')}</span>
                    <bdi dir="ltr" className="phone-number" style={{ direction: 'ltr', unicodeBidi: 'isolate', fontWeight: 800 }}>{CONTACT_INFO.manager.phone}</bdi>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={CONTACT_INFO.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94A3B8', fontSize: '0.8rem', marginTop: '4px', textDecoration: 'none' }}
                >
                  <MapPin size={14} color="#0055FF" />
                  <span>{CONTACT_INFO.address[lang] || CONTACT_INFO.address.fr}</span>
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom copyright + Payment Badges */}
        <div style={{ paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', fontSize: '0.8rem', color: '#94A3B8' }}>
          <p>© {currentYear} NH TECH. {tr('Tous droits réservés.', 'جميع الحقوق محفوظة.', 'All rights reserved.')}</p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.45)' }}>
              {tr('CIB • EDAHABIA • PAIEMENT À LA LIVRAISON', 'CIB • الذهبية • الدفع عند الاستلام', 'CIB • EDAHABIA • CASH ON DELIVERY')}
            </span>
            <ShieldCheck size={18} color="#00F0FF" />
          </div>
        </div>
      </div>
    </footer>
  );
}
