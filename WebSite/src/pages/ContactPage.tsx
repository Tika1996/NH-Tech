import { useState } from 'react';
import { useLanguage } from '../lib/i18n';
import { useToast } from '../lib/ToastContext';
import { MapPin, Phone, Mail, Clock, ArrowRight, Loader2, CheckCircle2, MessageSquare, ShieldCheck, Send, Navigation, Sparkles, Wrench, Briefcase } from 'lucide-react';
import { submitContactMessage } from '../lib/firebase';
import { CONTACT_INFO, isWorkshopOpenNow } from '../lib/contact';

export default function ContactPage() {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);
  const { showToast } = useToast();
  const isOpenNow = isWorkshopOpenNow();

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
      showToast(tr('Votre message a été transmis avec succès à l\'équipe NH TECH !', 'تم إرسال رسالتك بنجاح إلى فريقنا!', 'Your message has been sent successfully to the NH TECH team!'), 'success');
    } catch (err) {
      console.error('Contact message submission failed:', err);
      showToast(
        tr(
          'Impossible d\'envoyer le message. Veuillez réessayer ou nous contacter directement via WhatsApp.',
          'تعذر إرسال الرسالة. يرجى المحاولة مرة أخرى أو مراسلتنا مباشرة عبر واتساب.',
          'Could not send message. Please try again or reach us directly on WhatsApp.'
        ),
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const contactCards = [
    {
      icon: Phone,
      title: CONTACT_INFO.commercial.label[lang] || CONTACT_INFO.commercial.label.fr,
      detail: CONTACT_INFO.commercial.phone,
      isPhone: true,
      sub: CONTACT_INFO.commercial.desc[lang] || CONTACT_INFO.commercial.desc.fr,
      color: '#0055FF',
      bg: 'rgba(0, 85, 255, 0.08)',
      action: {
        label: tr('Appeler Commercial', 'اتصال بالمبيعات', 'Call Sales'),
        url: `tel:${CONTACT_INFO.commercial.rawPhone}`,
      }
    },
    {
      icon: Wrench,
      title: CONTACT_INFO.technique.label[lang] || CONTACT_INFO.technique.label.fr,
      detail: CONTACT_INFO.technique.phone,
      isPhone: true,
      sub: CONTACT_INFO.technique.desc[lang] || CONTACT_INFO.technique.desc.fr,
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.08)',
      action: {
        label: tr('Appeler SAV', 'اتصال بالصيانة', 'Call Support'),
        url: `tel:${CONTACT_INFO.technique.rawPhone}`,
      }
    },
    {
      icon: Briefcase,
      title: CONTACT_INFO.manager.label[lang] || CONTACT_INFO.manager.label.fr,
      detail: CONTACT_INFO.manager.phone,
      isPhone: true,
      sub: CONTACT_INFO.manager.desc[lang] || CONTACT_INFO.manager.desc.fr,
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.08)',
      action: {
        label: tr('Appeler Direction', 'اتصال بالإدارة', 'Call Management'),
        url: `tel:${CONTACT_INFO.manager.rawPhone}`,
      }
    },
    {
      icon: MapPin,
      title: tr('Adresse Atelier & Boutique', 'عنوان الورشة والمحل', 'Workshop & Shop Address'),
      detail: CONTACT_INFO.address[lang] || CONTACT_INFO.address.fr,
      sub: tr('Accès facile avec stationnement disponible', 'موقع سهل الوصول مع موقف سيارات متوفر', 'Easy access with available parking'),
      color: '#8B5CF6',
      bg: 'rgba(139, 92, 246, 0.08)',
      action: {
        label: tr('Google Maps', 'الاتجاهات (Maps)', 'Google Maps'),
        url: CONTACT_INFO.mapUrl
      }
    },
    {
      icon: Mail,
      title: tr('Email Support & Devis', 'البريد الإلكتروني', 'Email Support & Quotes'),
      detail: CONTACT_INFO.email,
      sub: tr('Réponse sous 24h pour devis et questions', 'إجابة مفصلة واستشارات فنية خلال 24 سا', 'Reply within 24h for quotes & inquiries'),
      color: '#EC4899',
      bg: 'rgba(236, 72, 153, 0.08)',
      action: {
        label: tr('Envoyer Email', 'راسلنا', 'Send Email'),
        url: `mailto:${CONTACT_INFO.email}`
      }
    },
    {
      icon: Clock,
      title: tr('Horaires d\'Ouverture', 'أوقات العمل', 'Opening Hours'),
      detail: CONTACT_INFO.hours[lang] || CONTACT_INFO.hours.fr,
      sub: tr('Commandes en ligne disponibles 24/7', 'استقبال الطلبات أونلاين 24/7', 'Online orders accepted 24/7'),
      color: '#06B6D4',
      bg: 'rgba(6, 182, 212, 0.08)'
    }
  ];

  return (
    <div className="page-enter" style={{ paddingBottom: '60px' }}>
      {/* Page Header */}
      <div className="page-header" style={{
        background: 'radial-gradient(ellipse at top, rgba(0, 85, 255, 0.15) 0%, transparent 70%)',
        padding: '60px 20px 40px 20px',
        textAlign: 'center'
      }}>
        <div className="container" style={{ maxWidth: '850px', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 16px',
            borderRadius: '20px',
            background: 'rgba(0, 85, 255, 0.1)',
            border: '1px solid rgba(0, 85, 255, 0.25)',
            color: '#0055FF',
            fontWeight: 800,
            fontSize: '0.82rem',
            marginBottom: '16px'
          }}>
            <Sparkles size={16} />
            <span>{tr('Support Technique & Devis Sur-Mesure', 'دعم فني واستشارات متخصصة', 'Technical Support & Custom Quotes')}</span>
          </div>

          <h1 style={{ fontSize: '2.4rem', fontWeight: 900, margin: '0 0 14px 0', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            {tr('Contactez l\'équipe ', 'تواصل مع فريق ', 'Contact the ')}
            <span className="gradient-text">NH TECH</span>
          </h1>

          <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
            {tr(
              'Besoin d\'un conseil pour votre futur PC Gamer, d\'un devis sur-mesure ou d\'un suivi de réparation SAV ? Notre équipe est à votre disposition.',
              'هل لديك استفسار حول تجميعة حاسوب، قطعة غيار أو تتبع طلبية وصيانة؟ نحن هنا لمساعدتك والإجابة على كل أسئلتك.',
              'Need advice on your next gaming PC, a custom quote, or repair tracking? Our team is here to help.'
            )}
          </p>
        </div>
      </div>

      <section className="section" style={{ paddingTop: '20px' }}>
        <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '30px',
            alignItems: 'start'
          }}>
            {/* Left Column: Contact Cards + WhatsApp + Socials + Map */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '14px' }}>
                {contactCards.map((card, i) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={i}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '20px',
                        padding: '20px',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '16px',
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)'
                      }}
                    >
                      <div style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '14px',
                        background: card.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: card.color,
                        flexShrink: 0
                      }}>
                        <Icon size={22} />
                      </div>

                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {card.title}
                        </h4>
                        <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0055FF', marginBottom: '2px' }}>
                          {card.isPhone ? (
                            <bdi dir="ltr" className="phone-number" style={{ direction: 'ltr', unicodeBidi: 'isolate', display: 'inline-block' }}>
                              {card.detail}
                            </bdi>
                          ) : (
                            <span>{card.detail}</span>
                          )}
                        </div>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                          {card.sub}
                        </p>

                        {card.action && (
                          <a
                            href={card.action.url}
                            target={card.action.url.startsWith('http') ? '_blank' : undefined}
                            rel={card.action.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              marginTop: '10px',
                              fontSize: '0.82rem',
                              fontWeight: 800,
                              color: card.color,
                              textDecoration: 'none'
                            }}
                          >
                            <span>{card.action.label}</span>
                            <ArrowRight size={14} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* WhatsApp Live Support Widget Card */}
              <div style={{
                background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                color: '#FFFFFF',
                padding: '24px',
                borderRadius: '24px',
                boxShadow: '0 12px 30px rgba(37, 211, 102, 0.3)',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  flexShrink: 0
                }}>
                  <MessageSquare size={28} />
                </div>
                <div style={{ flex: 1, minWidth: '180px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#FFFFFF' }} className="pulse-dot" />
                    <h4 style={{ margin: 0, color: '#FFFFFF', fontSize: '1.1rem', fontWeight: 900 }}>
                      {tr('Discussion Rapide WhatsApp', 'واتساب المباشر — WhatsApp', 'Quick WhatsApp Chat')}
                    </h4>
                  </div>
                  <p style={{ margin: 0, color: 'rgba(255, 255, 255, 0.92)', fontSize: '0.86rem', lineHeight: 1.4 }}>
                    {tr(
                      'Réponse directe de nos techniciens pour vos devis & configs en moins de 15 minutes.',
                      'إجابة سريعة من الفنيين للتجميعات والاستفسارات في أقل من 15 دقيقة.',
                      'Direct replies from our technicians for quotes & builds in under 15 minutes.'
                    )}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <a
                    href={CONTACT_INFO.commercial.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: '#FFFFFF',
                      color: '#128C7E',
                      fontWeight: 800,
                      padding: '10px 18px',
                      borderRadius: '14px',
                      fontSize: '0.85rem',
                      textDecoration: 'none',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <span>{tr('WhatsApp Commercial', 'واتساب مبيعات', 'Sales WhatsApp')}</span>
                    <ArrowRight size={14} />
                  </a>

                  <a
                    href={CONTACT_INFO.technique.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: 'rgba(255, 255, 255, 0.18)',
                      color: '#FFFFFF',
                      border: '1.5px solid rgba(255, 255, 255, 0.6)',
                      fontWeight: 800,
                      padding: '10px 18px',
                      borderRadius: '14px',
                      fontSize: '0.85rem',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <span>{tr('WhatsApp SAV / Tech', 'واتساب صيانة (SAV)', 'Repair WhatsApp')}</span>
                    <ArrowRight size={14} />
                  </a>
                </div>
              </div>

              {/* Social Follow Card */}
              <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '20px',
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap'
              }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {tr('Suivez-nous sur les réseaux', 'تابعنا على شبكات التواصل', 'Follow us on social media')}
                </span>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <a
                    href={CONTACT_INFO.socials.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '12px', background: 'linear-gradient(135deg, #F58529 0%, #DD2A7B 55%, #8134AF 100%)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', textDecoration: 'none' }}
                  >
                    Instagram
                  </a>
                  <a
                    href={CONTACT_INFO.socials.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '12px', background: '#1877F2', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', textDecoration: 'none' }}
                  >
                    Facebook
                  </a>
                </div>
              </div>

              {/* Visual Map / Location Box */}
              <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '24px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Navigation size={20} color="#0055FF" />
                    <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {tr('Localisation Atelier NH TECH', 'موقع الورشة والمحل', 'NH TECH Workshop Location')}
                    </h4>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: isOpenNow ? '#10B981' : '#EF4444', fontWeight: 700 }}>
                    ● {isOpenNow
                      ? tr('Ouvert actuellement', 'مفتوح الآن', 'Open now')
                      : tr('Fermé actuellement', 'مغلق حالياً', 'Closed now')}
                  </span>
                </div>

                <div style={{
                  height: '180px',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  position: 'relative',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)'
                }}>
                  <iframe
                    title="NH TECH Location Map"
                    src={CONTACT_INFO.mapEmbedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0, filter: 'contrast(1.05)' }}
                    loading="lazy"
                  />
                </div>

                <a
                  href={CONTACT_INFO.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '12px',
                    borderRadius: '14px',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textDecoration: 'none'
                  }}
                >
                  <Navigation size={16} color="#0055FF" />
                  <span>{tr('Ouvrir dans Google Maps', 'افتح على الخريطة (Google Maps)', 'Open in Google Maps')}</span>
                </a>
              </div>
            </div>

            {/* Right Column: Contact & Devis Form */}
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '28px',
              padding: '32px',
              boxShadow: '0 20px 50px -10px rgba(0, 0, 0, 0.08)'
            }}>
              {success ? (
                <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <div style={{
                    width: '74px',
                    height: '74px',
                    borderRadius: '50%',
                    background: 'rgba(16, 185, 129, 0.12)',
                    color: '#10B981',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 20px auto'
                  }}>
                    <CheckCircle2 size={44} />
                  </div>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 10px 0' }}>
                    {tr('Votre message a été transmis !', 'تم إرسال رسالتك بنجاح!', 'Your message has been sent!')}
                  </h3>
                  <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 24px 0' }}>
                    {tr(
                      'Merci pour votre message. Un technicien NH TECH traitera votre demande et vous recontactera dans les plus brefs délais.',
                      'شكراً لتواصلك معنا. سيقوم أحد تقنيي إن إتش تيك بمراجعة طلبك والرد عليك في أقرب وقت.',
                      'Thank you for reaching out. An NH TECH technician will review your request and reply shortly.'
                    )}
                  </p>
                  <button
                    onClick={() => {
                      setSuccess(false);
                      setForm({ name: '', email: '', phone: '', subject: 'devis_pc', message: '' });
                    }}
                    style={{
                      padding: '12px 28px',
                      borderRadius: '14px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #0055FF 0%, #0044CC 100%)',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      cursor: 'pointer',
                      boxShadow: '0 6px 20px rgba(0, 85, 255, 0.3)'
                    }}
                  >
                    {tr('Envoyer un autre message', 'إرسال رسالة أخرى', 'Send another message')}
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '24px' }}>
                    <h3 style={{ margin: '0 0 6px 0', fontSize: '1.35rem', fontWeight: 900, color: 'var(--text-primary)' }}>
                      {tr('Envoyez-nous un Message ou Devis', 'أرسل لنا رسالة أو طلب تسعيرة', 'Send Us a Message or Quote Request')}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-tertiary)' }}>
                      {tr(
                        'Remplissez le formulaire ci-dessous et recevez une réponse de nos experts.',
                        'ملء النموذج يستغرق أقل من دقيقة وسنقوم بالرد عليك في أقرب وقت.',
                        'Fill out the form below and receive a reply from our experts.'
                      )}
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Nom Complet */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                        {tr('Nom complet *', 'الاسم الكامل *', 'Full Name *')}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={tr('Ex: Karim Benali', 'مثال: محمد الأمين', 'e.g. Karim Benali')}
                        value={form.name}
                        onChange={e => setForm({ ...form, name: e.target.value })}
                        style={{
                          width: '100%',
                          height: '46px',
                          padding: '0 16px',
                          borderRadius: '12px',
                          background: 'var(--bg-secondary)',
                          border: '1.5px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          fontSize: '0.9rem',
                          fontWeight: 500,
                          outline: 'none'
                        }}
                      />
                    </div>

                    {/* Email & Phone Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '14px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                          {tr('Téléphone *', 'رقم الهاتف *', 'Phone Number *')}
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="0550 12 34 56"
                          value={form.phone}
                          onChange={e => setForm({ ...form, phone: e.target.value })}
                          style={{
                            width: '100%',
                            height: '46px',
                            padding: '0 16px',
                            borderRadius: '12px',
                            background: 'var(--bg-secondary)',
                            border: '1.5px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.9rem',
                            fontWeight: 500,
                            outline: 'none'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                          {tr('Email (facultatif)', 'البريد الإلكتروني (اختياري)', 'Email (optional)')}
                        </label>
                        <input
                          type="email"
                          placeholder="exemple@nhtech.dz"
                          value={form.email}
                          onChange={e => setForm({ ...form, email: e.target.value })}
                          style={{
                            width: '100%',
                            height: '46px',
                            padding: '0 16px',
                            borderRadius: '12px',
                            background: 'var(--bg-secondary)',
                            border: '1.5px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.9rem',
                            fontWeight: 500,
                            outline: 'none'
                          }}
                        />
                      </div>
                    </div>

                    {/* Subject Select */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                        {tr('Sujet de la demande *', 'موضوع الرسالة *', 'Subject *')}
                      </label>
                      <select
                        value={form.subject}
                        onChange={e => setForm({ ...form, subject: e.target.value })}
                        style={{
                          width: '100%',
                          height: '46px',
                          padding: '0 16px',
                          borderRadius: '12px',
                          background: 'var(--bg-secondary)',
                          border: '1.5px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          fontSize: '0.9rem',
                          fontWeight: 600,
                          outline: 'none'
                        }}
                      >
                        <option value="devis_pc">{tr('Devis PC Gamer Sur-Mesure / Workstation', 'طلب تسعيرة وتجميع حاسوب PC Gamer', 'Custom Gaming PC / Workstation Quote')}</option>
                        <option value="repair_sav">{tr('Réparation SAV & Maintenance', 'طلب صيانة وتصليح جهاز (SAV)', 'Repair & Maintenance Request')}</option>
                        <option value="stock_info">{tr('Renseignement Stock & Pièces Détachées', 'استفسار عن توفر قطع الغيار', 'Stock & Spare Parts Inquiry')}</option>
                        <option value="other">{tr('Autre Demande', 'استفسار آخر', 'Other Inquiry')}</option>
                      </select>
                    </div>

                    {/* Message Textarea */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                        {tr('Votre message / Détails de votre projet *', 'نص الرسالة أو تفاصيل الطلب *', 'Message / Project Details *')}
                      </label>
                      <textarea
                        required
                        rows={4}
                        placeholder={
                          form.subject === 'devis_pc'
                            ? tr('Précisez votre budget, vos jeux préférés ou vos logiciels...', 'حدد ميزانيتك، نوع الألعاب أو البرامج التي تستخدمها...', 'Share your budget, favorite games, or software...')
                            : tr('Décrivez la panne, les symptômes ou le modèle de votre PC...', 'وصف المشكلة، أسباب الأعطال ومواصفات الجهاز...', 'Describe the issue, symptoms, or your PC model...')
                        }
                        value={form.message}
                        onChange={e => setForm({ ...form, message: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '14px 16px',
                          borderRadius: '14px',
                          background: 'var(--bg-secondary)',
                          border: '1.5px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          fontSize: '0.9rem',
                          fontWeight: 500,
                          outline: 'none',
                          resize: 'vertical',
                          minHeight: '120px'
                        }}
                      />
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        height: '50px',
                        borderRadius: '14px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #0055FF 0%, #0044CC 100%)',
                        color: '#FFFFFF',
                        fontWeight: 900,
                        fontSize: '0.96rem',
                        cursor: submitting ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                        boxShadow: '0 8px 25px rgba(0, 85, 255, 0.35)',
                        transition: 'all 0.2s ease',
                        marginTop: '6px'
                      }}
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={20} className="spin-icon" />
                          <span>{tr('Envoi en cours...', 'جاري الإرسال...', 'Sending...')}</span>
                        </>
                      ) : (
                        <>
                          <Send size={18} />
                          <span>{tr('Envoyer mon message', 'إرسال الرسالة إلى الفريق', 'Send Message')}</span>
                        </>
                      )}
                    </button>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      fontSize: '0.78rem',
                      color: 'var(--text-tertiary)',
                      marginTop: '4px'
                    }}>
                      <ShieldCheck size={14} color="#10B981" />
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
