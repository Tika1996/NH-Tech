import type { CSSProperties } from 'react';
import { useLanguage } from '../lib/i18n';
import { CONTACT_INFO } from '../lib/contact';
import { useScrollReveal, handleSpotlightMove } from '../lib/useScrollEffects';
import { Cpu, ShieldCheck, Zap, Lightbulb, Wrench, Award, Eye, Target, MapPin, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);
  useScrollReveal();

  // Exact 6 official brand values from DESIGN.md
  const values = [
    {
      icon: Cpu,
      title: tr('Expertise', 'الخبرة', 'Expertise'),
      desc: tr(
        'Maîtrise technique et savoir-faire pointu au service des clients.',
        'إتقان تقني وخبرة دقيقة في خدمة الزبائن.',
        'Deep technical mastery and precision hardware craft.'
      ),
    },
    {
      icon: Zap,
      title: tr('Rapidité', 'السرعة', 'Speed'),
      desc: tr(
        'Interventions et livraisons rapides, efficaces et rigoureuses.',
        'تدخلات وتوصيل سريع وفعال بدقة عالية.',
        'Fast, effective, and reliable repairs and deliveries.'
      ),
    },
    {
      icon: ShieldCheck,
      title: tr('Fiabilité', 'الموثوقية', 'Reliability'),
      desc: tr(
        'Transparence totale sur les composants, honnêteté et garantie.',
        'شفافية تامة حول القطع، أمانة وضمان موثق.',
        'Complete transparency on components, honesty, and warranty.'
      ),
    },
    {
      icon: Lightbulb,
      title: tr('Innovation', 'الابتكار', 'Innovation'),
      desc: tr(
        'Intégration continue des dernières technologies matérielles.',
        'مواكبة مستمرة لأحدث تقنيات العتاد الحاسوبي.',
        'Continuous adoption of the latest hardware technologies.'
      ),
    },
    {
      icon: Wrench,
      title: tr('Passion', 'الشغف', 'Passion'),
      desc: tr(
        'L\'amour du travail bien fait et du matériel d\'exception.',
        'شغف العمل المتقن والعتاد الحاسوبي عالي الجودة.',
        'Dedication to fine workmanship and exceptional hardware.'
      ),
    },
    {
      icon: Award,
      title: tr('Intégrité', 'النزاهة', 'Integrity'),
      desc: tr(
        'Éthique irréprochable et conseils axés sur le besoin réel.',
        'أخلاق مهنية ونصائح صادقة حسب حاجة الزبون الحقيقية.',
        'Honest advice focused strictly on your real needs and budget.'
      ),
    },
  ];

  return (
    <div className="page-enter">
      <div className="page-header nh-cyber-pattern">
        <div className="container">
          <h1><span className="gradient-text">{tr('À propos de NH TECH', 'عن إن إتش تيك NH TECH', 'About NH TECH')}</span></h1>
          <p>{tr('BUILD • REPAIR • UPGRADE — La technologie en toute confiance. La performance sans limites.', 'تجميع • تصليح • تطوير — تكنولوجيا تثق بها. أداء بلا حدود.', 'BUILD • REPAIR • UPGRADE — Technology you can trust. Performance without limits.')}</p>
        </div>
      </div>

      {/* Main Presentation */}
      <section className="section">
        <div className="container">
          <div className="card nh-spotlight nh-reveal" data-reveal onPointerMove={handleSpotlightMove} style={{ padding: 'clamp(24px, 4vw, 40px)', borderColor: 'var(--border-strong)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '36px', alignItems: 'center' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '220px', height: '220px', borderRadius: '16px', background: '#0B0C10', border: '1px solid rgba(0, 240, 255, 0.3)', padding: '22px', boxShadow: 'var(--glow-blue)' }}>
                  <img
                    src="./assets/logo/logo-dark.webp"
                    alt="NH TECH"
                    width={176}
                    height={176}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>
              </div>

              <div>
                <div className="hero-pillars-rail" style={{ marginBottom: '10px' }}>
                  {tr('BOUTIQUE & ATELIER HIGH-END', 'محل وورشة صيانة وتجميع', 'STORE & HARDWARE WORKSHOP')}
                </div>
                <h2 style={{ fontSize: 'clamp(1.45rem, 2.6vw, 1.9rem)', marginBottom: '14px' }}>
                  {tr('NH TECH Hardware', 'إن إتش تيك للعتاد', 'NH TECH Hardware')}
                </h2>
                <p style={{ fontSize: '0.98rem', lineHeight: 1.7, color: 'var(--text-secondary)', margin: '0 0 22px' }}>
                  {tr(
                    'NH TECH accompagne les passionnés de technologie, les gamers, les créateurs et les professionnels exigeants avec des machines vérifiées, des composants d\'origine et un service de réparation transparent.',
                    'ترافق NH TECH عشاق التكنولوجيا، اللاعبين، صناع المحتوى والمحترفين بحواسيب مفحوصة، قطع غيار أصلية وخدمة صيانة شفافة ومضمونة.',
                    'NH TECH serves gamers, creators, and professionals with workshop-verified machines, genuine components, and transparent repair services.'
                  )}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', marginBottom: '22px' }}>
                  {[
                    tr('Montage & stress-test PC', 'تجميع واختبار استقرار الحواسيب', 'PC builds & stress-testing'),
                    tr('Composants vérifiés garantis', 'قطع مفحوصة ومضمونة', 'Verified parts with warranty'),
                    tr('Suivi SAV par QR code', 'متابعة الصيانة برمز QR', 'QR code repair tracking'),
                    tr('Livraison 58 wilayas', 'توصيل لـ 58 ولاية', '58-wilaya delivery'),
                  ].map((label, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: 600 }}>
                      <CheckCircle2 size={16} color="var(--accent-text)" style={{ flexShrink: 0 }} />
                      <span>{label}</span>
                    </div>
                  ))}
                </div>

                <a
                  href={CONTACT_INFO.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <MapPin size={15} color="var(--accent-text)" />
                  <span>{CONTACT_INFO.address[lang] || CONTACT_INFO.address.fr}</span>
                  <ArrowRight size={14} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="section section-alt">
        <div className="container">
          <div className="grid-2">
            <div className="card nh-spotlight nh-reveal-card" data-reveal onPointerMove={handleSpotlightMove} style={{ borderTop: '3px solid var(--color-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                <div className="hero-dock-icon"><Eye size={20} /></div>
                <h2 style={{ fontSize: '1.35rem' }}>{tr('Notre Vision', 'رؤيتنا', 'Our Vision')}</h2>
              </div>
              <p style={{ margin: 0, fontSize: '0.96rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                {tr(
                  'Être la référence incontournable en matière de technologie, de réparation et d\'innovation informatique, en offrant des solutions fiables, durables et performantes.',
                  'أن نكون المرجع الأول في مجال التكنولوجيا، الصيانة والابتكار المعلوماتي من خلال تقديم حلول موثوقة ومستدامة وعالية الأداء.',
                  'To be the benchmark for technology, repair, and computing innovation by delivering reliable, durable, high-performance solutions.'
                )}
              </p>
            </div>

            <div className="card nh-spotlight nh-reveal-card" data-reveal onPointerMove={handleSpotlightMove} style={{ '--stagger-i': 1, borderTop: '3px solid var(--color-accent-cyan)' } as CSSProperties}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                <div className="hero-dock-icon"><Target size={20} /></div>
                <h2 style={{ fontSize: '1.35rem' }}>{tr('Notre Mission', 'رسالتنا', 'Our Mission')}</h2>
              </div>
              <p style={{ margin: 0, fontSize: '0.96rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                {tr(
                  'Fournir des services et produits informatiques de haute qualité, avec expertise, rapidité, transparence et un support client personnalisé.',
                  'تقديم منتجات وخدمات حاسوبية عالية الجودة بخبرة وسرعة وشفافية مع دعم مخصص لكل زبون.',
                  'To provide high-quality IT products and services with expertise, speed, transparency, and personalized support.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Official Values (3x2 grid) */}
      <section className="section">
        <div className="container">
          <div className="section-head nh-reveal" data-reveal>
            <div>
              <h2>{tr('Nos 6 valeurs', 'قيمنا الأساسية', 'Our 6 Values')}</h2>
              <p>{tr('Les principes qui guident chaque réparation et chaque configuration.', 'المبادئ التي تحكم كل صيانة وكل تجميعة.', 'The principles behind every repair and custom build.')}</p>
            </div>
          </div>

          <div className="nh-pillars-grid">
            {values.map((v, i) => {
              const Icon = v.icon;
              return (
                <div
                  className="card nh-spotlight nh-reveal-card"
                  key={i}
                  data-reveal
                  onPointerMove={handleSpotlightMove}
                  style={{ '--stagger-i': i % 3, display: 'flex', flexDirection: 'column', gap: '12px' } as CSSProperties}
                >
                  <div className="hero-dock-icon"><Icon size={19} /></div>
                  <h3 style={{ fontSize: '1.1rem' }}>{v.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Brand Promise Banner */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="nh-newsletter-box nh-spotlight nh-reveal" data-reveal onPointerMove={handleSpotlightMove} style={{ justifyContent: 'space-between' }}>
            <div>
              <div className="font-title" style={{ fontSize: '0.76rem', color: '#00F0FF', letterSpacing: isAr ? 0 : '0.18em', marginBottom: '8px', fontWeight: 700 }}>
                {tr('BUILD • REPAIR • UPGRADE', 'تجميع • تصليح • تطوير', 'BUILD • REPAIR • UPGRADE')}
              </div>
              <h2 style={{ fontSize: 'clamp(1.3rem, 2.5vw, 1.85rem)', color: '#FFFFFF' }}>
                {tr('La performance sans limites.', 'أداء بلا حدود.', 'Performance without limits.')}
              </h2>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <Link to="/vente-laptops" className="btn" style={{ background: '#0B0C10', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.22)' }}>
                {tr('Découvrir nos Laptops', 'تصفح اللابتوبات', 'Explore Laptops')}
              </Link>
              <Link to="/contact" className="btn" style={{ background: 'rgba(255,255,255,0.14)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.3)' }}>
                {tr('Contacter l\'atelier', 'تواصل مع الورشة', 'Contact Workshop')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
