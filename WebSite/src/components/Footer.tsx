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
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">

          {/* Brand Column */}
          <div>
            <div style={{ marginBottom: '14px' }}>
              <img
                src="./assets/logo/logo-dark.webp"
                alt="NH TECH"
                width={136}
                height={40}
                loading="lazy"
                style={{ height: '40px', width: 'auto', objectFit: 'contain' }}
              />
            </div>
            <div className="font-title" style={{ fontSize: '0.72rem', letterSpacing: isAr ? 0 : '0.16em', color: '#00F0FF', marginBottom: '10px', fontWeight: 700 }}>
              {tr('BUILD • REPAIR • UPGRADE', 'تجميع • تصليح • تطوير', 'BUILD • REPAIR • UPGRADE')}
            </div>
            <p style={{ color: '#8E9AAF', fontSize: '0.86rem', lineHeight: 1.6, maxWidth: '280px', margin: 0 }}>
              {tr(
                'La technologie en toute confiance. La performance sans limites.',
                'تكنولوجيا تثق بها. أداء بلا حدود.',
                'Technology you can trust. Performance without limits.'
              )}
            </p>

            {/* Real Social Links */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
              <a
                href={CONTACT_INFO.socials.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook NH TECH"
                title="Facebook"
                style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(192,198,204,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
              </a>
              <a
                href={CONTACT_INFO.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram NH TECH"
                title="Instagram"
                style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(192,198,204,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="5"/><circle cx="17.5" cy="6.5" r="1.5"/></svg>
              </a>
              <a
                href={CONTACT_INFO.socials.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok NH TECH"
                title="TikTok"
                style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(192,198,204,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
              </a>
            </div>
          </div>

          {/* Col 1: Boutique */}
          <div>
            <h4 style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: '14px', color: '#FFFFFF' }}>
              {tr('Boutique', 'المتجر', 'Shop')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem', color: '#8E9AAF' }}>
              <li><Link to="/vente-laptops" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Laptops', 'لابتوبات', 'Laptops')}</Link></li>
              <li><Link to="/vente-pieces" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Pièces détachées', 'قطع غيار', 'Spare Parts')}</Link></li>
            </ul>
          </div>

          {/* Col 2: Services */}
          <div>
            <h4 style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: '14px', color: '#FFFFFF' }}>
              {tr('Services', 'الخدمات', 'Services')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem', color: '#8E9AAF' }}>
              <li><Link to="/vente-laptops" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Laptops & PCs', 'الحواسيب', 'Laptops & PCs')}</Link></li>
              <li><Link to="/vente-pieces" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Composants PC', 'قطع العتاد', 'PC Components')}</Link></li>
              <li><Link to="/about" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Garantie & Support', 'الضمان والدعم', 'Warranty & Support')}</Link></li>
            </ul>
          </div>

          {/* Col 3: Entreprise */}
          <div>
            <h4 style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: '14px', color: '#FFFFFF' }}>
              {tr('Entreprise', 'المؤسسة', 'Company')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem', color: '#8E9AAF' }}>
              <li><Link to="/about" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('À propos', 'عن المحل', 'About Us')}</Link></li>
              <li><Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Contact & Devis', 'اتصل بنا والتسعيرة', 'Contact & Quote')}</Link></li>
              <li><Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>{tr('Atelier SAV', 'ورشة الصيانة', 'Repair Workshop')}</Link></li>
            </ul>
          </div>

          {/* Col 4: Contact & Direct Lines */}
          <div>
            <h4 style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: '14px', color: '#FFFFFF' }}>
              {tr('Lignes Directes', 'الأرقام المباشرة', 'Direct Lines')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: '#8E9AAF' }}>
              <li>
                <a href={`tel:${CONTACT_INFO.commercial.rawPhone}`} style={{ color: '#00F0FF', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700 }}>
                  <Phone size={14} color="#00F0FF" />
                  <span>{tr('Commercial:', 'المبيعات:', 'Sales:')}</span>
                  <bdi dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{CONTACT_INFO.commercial.phone}</bdi>
                </a>
              </li>
              <li>
                <a href={`tel:${CONTACT_INFO.technique.rawPhone}`} style={{ color: '#22C55E', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700 }}>
                  <Wrench size={14} color="#22C55E" />
                  <span>{tr('SAV / Tech:', 'الصيانة:', 'Repair:')}</span>
                  <bdi dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{CONTACT_INFO.technique.phone}</bdi>
                </a>
              </li>
              <li>
                <a href={`tel:${CONTACT_INFO.manager.rawPhone}`} style={{ color: '#F59E0B', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700 }}>
                  <Briefcase size={14} color="#F59E0B" />
                  <span>{tr('Direction:', 'الإدارة:', 'Manager:')}</span>
                  <bdi dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{CONTACT_INFO.manager.phone}</bdi>
                </a>
              </li>
              <li>
                <a
                  href={CONTACT_INFO.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'flex-start', gap: '7px', color: '#8E9AAF', fontSize: '0.82rem', marginTop: '4px', textDecoration: 'none' }}
                >
                  <MapPin size={14} color="#0057FF" style={{ flexShrink: 0, marginTop: '3px' }} />
                  <span>{CONTACT_INFO.address[lang] || CONTACT_INFO.address.fr}</span>
                </a>
              </li>
            </ul>
          </div>

        </div>

        <div style={{ paddingTop: '20px', borderTop: '1px solid rgba(192,198,204,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', fontSize: '0.8rem', color: '#8E9AAF' }}>
          <p style={{ margin: 0 }}>© {currentYear} NH TECH. {tr('Tous droits réservés.', 'جميع الحقوق محفوظة.', 'All rights reserved.')}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span>{tr('CIB • EDAHABIA • Paiement à la livraison', 'CIB • الذهبية • الدفع عند الاستلام', 'CIB • EDAHABIA • Cash on Delivery')}</span>
            <ShieldCheck size={16} color="#00F0FF" />
          </div>
        </div>
      </div>
    </footer>
  );
}
