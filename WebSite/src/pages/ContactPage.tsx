import { useState, type CSSProperties } from 'react';
import { useLanguage } from '../lib/i18n';
import { useToast } from '../lib/ToastContext';
import { useScrollReveal, handleSpotlightMove } from '../lib/useScrollEffects';
import {
  MapPin, Phone, Mail, Clock, ArrowRight, Loader2,
  CheckCircle2, MessageSquare, ShieldCheck, Send, Navigation, Wrench, Briefcase
} from 'lucide-react';
import { submitContactMessage } from '../lib/firebase';
import { CONTACT_INFO, isWorkshopOpenNow } from '../lib/contact';

export default function ContactPage() {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);
  const { showToast } = useToast();
  const isOpenNow = isWorkshopOpenNow();
  useScrollReveal();

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'devis_pc',
    message: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) {
      showToast(tr('Veuillez remplir tous les champs obligatoires (*)', 'يرجى ملء جميع الحقول الإجبارية (*)', 'Please fill in all required fields (*)'), 'error');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage(form);
      setSuccess(true);
      showToast(tr('Message envoyé avec succès à l\'équipe NH TECH !', 'تم إرسال رسالتك بنجاح إلى فريقنا!', 'Message sent successfully to NH TECH!'), 'success');
    } catch (err) {
      console.error('Contact message submission failed:', err);
      showToast(
        tr(
          'Impossible d\'envoyer le message. Réessayez ou utilisez WhatsApp.',
          'تعذر إرسال الرسالة. حاول مجدداً أو تواصل عبر واتساب.',
          'Could not send message. Try again or reach us on WhatsApp.'
        ),
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const phoneLines = [
    {
      icon: Phone,
      title: CONTACT_INFO.commercial.label[lang] || CONTACT_INFO.commercial.label.fr,
      phone: CONTACT_INFO.commercial.phone,
      rawPhone: CONTACT_INFO.commercial.rawPhone,
      whatsapp: CONTACT_INFO.commercial.whatsapp,
      desc: CONTACT_INFO.commercial.desc[lang] || CONTACT_INFO.commercial.desc.fr,
      color: '#00F0FF',
    },
    {
      icon: Wrench,
      title: CONTACT_INFO.technique.label[lang] || CONTACT_INFO.technique.label.fr,
      phone: CONTACT_INFO.technique.phone,
      rawPhone: CONTACT_INFO.technique.rawPhone,
      whatsapp: CONTACT_INFO.technique.whatsapp,
      desc: CONTACT_INFO.technique.desc[lang] || CONTACT_INFO.technique.desc.fr,
      color: '#22C55E',
    },
    {
      icon: Briefcase,
      title: CONTACT_INFO.manager.label[lang] || CONTACT_INFO.manager.label.fr,
      phone: CONTACT_INFO.manager.phone,
      rawPhone: CONTACT_INFO.manager.rawPhone,
      whatsapp: CONTACT_INFO.manager.whatsapp,
      desc: CONTACT_INFO.manager.desc[lang] || CONTACT_INFO.manager.desc.fr,
      color: '#F59E0B',
    },
  ];

  return (
    <div className="page-enter">
      <div className="page-header nh-cyber-pattern">
        <div className="container">
          <h1>{tr('Contact & ', 'تواصل مع ', 'Contact & ')}<span className="gradient-text">NH TECH</span></h1>
          <p>{tr('Devis sur-mesure, disponibilité stock ou prise en charge SAV à Cité Bousehaki, Bab Ezzouar.', 'تسعيرة مخصصة، توفر المخزون أو صيانة جهازك في حي بوسحاقي، باب الزوار.', 'Custom quotes, live stock checks, or workshop repair at Cité Bousehaki, Bab Ezzouar.')}</p>
          <div style={{ marginTop: '18px', display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '7px 14px', borderRadius: '9999px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', fontSize: '0.82rem', fontWeight: 700 }}>
            <span className="status-dot" style={{ background: isOpenNow ? '#22C55E' : '#EF4444' }} />
            <span>
              {isOpenNow
                ? tr('Atelier ouvert actuellement · Sam–Jeu 9h–19h', 'الورشة مفتوحة الآن · السبت–الخميس 9:00–19:00', 'Workshop open now · Sat–Thu 9AM–7PM')
                : tr('Atelier fermé actuellement · Sam–Jeu 9h–19h', 'الورشة مغلقة حالياً · السبت–الخميس 9:00–19:00', 'Workshop closed now · Sat–Thu 9AM–7PM')}
            </span>
          </div>
        </div>
      </div>

      <section className="section" style={{ paddingTop: '40px' }}>
        <div className="container">
          <div className="detail-grid">
            {/* Left Column: Direct Lines, Address, Socials, Map */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {phoneLines.map((line, i) => {
                const Icon = line.icon;
                return (
                  <div
                    key={i}
                    className="card nh-spotlight nh-reveal-card"
                    data-reveal
                    onPointerMove={handleSpotlightMove}
                    style={{ '--stagger-i': i, display: 'flex', flexDirection: 'column', gap: '12px' } as CSSProperties}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                      <div className="hero-dock-icon" style={{ color: line.color }}>
                        <Icon size={18} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: '0.96rem', marginBottom: '4px' }}>{line.title}</h3>
                        <div className="font-title" style={{ fontSize: '1.08rem', fontWeight: 700, color: line.color }}>
                          <bdi dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{line.phone}</bdi>
                        </div>
                        <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{line.desc}</p>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <a href={`tel:${line.rawPhone}`} className="btn btn-secondary btn-sm">
                        <Phone size={14} /> {tr('Appeler', 'اتصال', 'Call')}
                      </a>
                      <a href={line.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-sm" style={{ background: 'rgba(37,211,102,0.14)', border: '1px solid rgba(37,211,102,0.35)', color: '#22C55E' }}>
                        <MessageSquare size={14} /> WhatsApp
                      </a>
                    </div>
                  </div>
                );
              })}

              {/* Info Row: Email & Hours */}
              <div className="grid-2" style={{ gap: '12px' }}>
                <div className="card nh-spotlight nh-reveal-card" data-reveal onPointerMove={handleSpotlightMove} style={{ padding: '18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', color: 'var(--accent-text)', fontWeight: 700, fontSize: '0.84rem' }}>
                    <Mail size={15} /> {tr('Email', 'البريد الإلكتروني', 'Email')}
                  </div>
                  <a href={`mailto:${CONTACT_INFO.email}`} style={{ fontSize: '0.9rem', fontWeight: 600, textDecoration: 'none' }}>
                    {CONTACT_INFO.email}
                  </a>
                </div>
                <div className="card nh-spotlight nh-reveal-card" data-reveal onPointerMove={handleSpotlightMove} style={{ '--stagger-i': 1, padding: '18px' } as CSSProperties}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', color: 'var(--accent-text)', fontWeight: 700, fontSize: '0.84rem' }}>
                    <Clock size={15} /> {tr('Horaires', 'الأوقات', 'Hours')}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {CONTACT_INFO.hours[lang] || CONTACT_INFO.hours.fr}
                  </div>
                </div>
              </div>

              {/* Social Follow Strip */}
              <div className="card nh-spotlight nh-reveal-card" data-reveal onPointerMove={handleSpotlightMove} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', padding: '18px 20px' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                  {tr('Suivez NH TECH', 'تابع NH TECH', 'Follow NH TECH')}
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <a href={CONTACT_INFO.socials.instagram} target="_blank" rel="noopener noreferrer" className="btn btn-sm" style={{ background: 'linear-gradient(135deg, #F58529 0%, #DD2A7B 55%, #8134AF 100%)', color: '#FFFFFF' }}>
                    Instagram
                  </a>
                  <a href={CONTACT_INFO.socials.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-sm" style={{ background: '#1877F2', color: '#FFFFFF' }}>
                    Facebook
                  </a>
                  <a href={CONTACT_INFO.socials.tiktok} target="_blank" rel="noopener noreferrer" className="btn btn-sm" style={{ background: '#0B0C10', color: '#FFFFFF', border: '1px solid rgba(0, 240, 255, 0.35)' }}>
                    TikTok
                  </a>
                </div>
              </div>

              {/* Map Card */}
              <div className="card nh-spotlight nh-reveal-card" data-reveal onPointerMove={handleSpotlightMove} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin size={18} color="var(--accent-text)" />
                  <span style={{ fontWeight: 700, fontSize: '0.94rem' }}>{CONTACT_INFO.address[lang] || CONTACT_INFO.address.fr}</span>
                </div>
                <div style={{ aspectRatio: '16 / 9', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)', background: 'var(--bg-tertiary)' }}>
                  <iframe
                    title="NH TECH Location Map"
                    src={CONTACT_INFO.mapEmbedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                  />
                </div>
                <a href={CONTACT_INFO.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  <Navigation size={15} />
                  <span>{tr('Ouvrir dans Google Maps', 'افتح في Google Maps', 'Open in Google Maps')}</span>
                  <ArrowRight size={14} />
                </a>
              </div>
            </div>

            {/* Right Column: Contact / Quote Form */}
            <div className="card detail-sticky nh-spotlight nh-reveal" data-reveal onPointerMove={handleSpotlightMove} style={{ padding: '28px', borderColor: 'var(--border-strong)' }}>
              {success ? (
                <div style={{ textAlign: 'center', padding: '44px 16px' }}>
                  <CheckCircle2 size={54} color="#22C55E" style={{ margin: '0 auto 16px' }} />
                  <h2 style={{ fontSize: '1.4rem', marginBottom: '10px' }}>
                    {tr('Message transmis !', 'تم إرسال رسالتك!', 'Message sent!')}
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: '0 0 24px', lineHeight: 1.6 }}>
                    {tr(
                      'Un technicien NH TECH traitera votre demande et vous recontactera rapidement.',
                      'سيقوم أحد تقنيي NH TECH بمراجعة طلبك والرد عليك في أقرب وقت.',
                      'An NH TECH technician will review your inquiry and reply shortly.'
                    )}
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setSuccess(false);
                      setForm({ name: '', email: '', phone: '', subject: 'devis_pc', message: '' });
                    }}
                  >
                    {tr('Envoyer un autre message', 'إرسال رسالة أخرى', 'Send another message')}
                  </button>
                </div>
              ) : (
                <>
                  <h2 style={{ fontSize: '1.35rem', marginBottom: '6px' }}>
                    {tr('Demande de Devis ou Contact', 'طلب تسعيرة أو مراسلة', 'Quote Request or Message')}
                  </h2>
                  <p style={{ margin: '0 0 22px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {tr('Décrivez votre besoin pour recevoir une réponse rapide.', 'اشرح طلبك للحصول على رد سريع من خبرائنا.', 'Describe your request for a prompt reply from our team.')}
                  </p>

                  <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="modal-field">
                      <label>{tr('Nom complet *', 'الاسم الكامل *', 'Full name *')}</label>
                      <input type="text" required placeholder={tr('Votre nom et prénom', 'الاسم واللقب', 'Your full name')} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                    </div>

                    <div className="grid-2" style={{ gap: '12px' }}>
                      <div className="modal-field">
                        <label>{tr('Téléphone *', 'رقم الهاتف *', 'Phone number *')}</label>
                        <input type="tel" required placeholder="05XX XX XX XX" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                      </div>
                      <div className="modal-field">
                        <label>{tr('Email (facultatif)', 'البريد الإلكتروني (اختياري)', 'Email (optional)')}</label>
                        <input type="email" placeholder="you@email.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                      </div>
                    </div>

                    <div className="modal-field">
                      <label>{tr('Sujet *', 'الموضوع *', 'Subject *')}</label>
                      <select value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>
                        <option value="devis_pc">{tr('Devis PC Gamer / Workstation', 'تسعيرة تجميع حاسوب PC Gamer', 'Custom Gaming PC / Workstation Quote')}</option>
                        <option value="repair_sav">{tr('Réparation SAV & Diagnostic', 'صيانة وتصليح جهاز (SAV)', 'Repair & Diagnostics Request')}</option>
                        <option value="stock_info">{tr('Disponibilité Stock & Pièces', 'استفسار عن توفر القطع', 'Stock & Parts Inquiry')}</option>
                        <option value="other">{tr('Autre demande', 'استفسار آخر', 'Other inquiry')}</option>
                      </select>
                    </div>

                    <div className="modal-field">
                      <label>{tr('Votre message *', 'رسالتك *', 'Message *')}</label>
                      <textarea
                        required
                        rows={5}
                        placeholder={
                          form.subject === 'devis_pc'
                            ? tr('Indiquez votre budget et votre utilisation (gaming, 3D, bureautique)...', 'حدد ميزانيتك ونوع الاستعمال...', 'Share your budget and intended use...')
                            : tr('Décrivez le modèle et la panne ou la pièce recherchée...', 'اشرح موديل الجهاز أو العطل...', 'Describe your device model, issue, or requested part...')
                        }
                        value={form.message}
                        onChange={e => setForm({ ...form, message: e.target.value })}
                      />
                    </div>

                    <button type="submit" disabled={submitting} className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '6px' }}>
                      {submitting ? <Loader2 size={17} className="spin-icon" /> : <Send size={17} />}
                      <span>{submitting ? tr('Envoi en cours...', 'جاري الإرسال...', 'Sending...') : tr('Envoyer le message', 'إرسال الرسالة', 'Send Message')}</span>
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                      <ShieldCheck size={14} color="#22C55E" />
                      <span>{tr('Vos données sont confidentielles et protégées.', 'بياناتك الشخصية محمية ولن تتم مشاركتها إطلاقاً.', 'Your personal data is private and never shared.')}</span>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
