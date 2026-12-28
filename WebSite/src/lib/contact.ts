export const CONTACT_INFO = {
  commercial: {
    phone: '07 70 54 72 25',
    rawPhone: '0770547225',
    intlPhone: '+213 770 54 72 25',
    whatsapp: 'https://wa.me/213770547225',
    label: {
      fr: 'Commercial & Ventes',
      ar: 'المصلحة التجارية والمبيعات',
      en: 'Sales & Orders'
    },
    desc: {
      fr: 'Commandes PC, pièces détachées, devis & disponibilité',
      ar: 'طلبيات الحواسيب، قطع الغيار، ومبيعات المتجر',
      en: 'PC orders, hardware parts, quotes & availability'
    }
  },
  technique: {
    phone: '07 70 54 72 57',
    rawPhone: '0770547257',
    intlPhone: '+213 770 54 72 57',
    whatsapp: 'https://wa.me/213770547257',
    label: {
      fr: 'Service Technique & SAV',
      ar: 'المصلحة التقنية والصيانة (SAV)',
      en: 'Technical Support & Repair'
    },
    desc: {
      fr: 'Suivi de réparation, diagnostics atelier & assistance technique',
      ar: 'متابعة الصيانة، تشخيص الأعطال، والدعم الفني',
      en: 'Repair tracking, hardware diagnostics & technical help'
    }
  },
  manager: {
    phone: '07 70 54 72 30',
    rawPhone: '0770547230',
    intlPhone: '+213 770 54 72 30',
    whatsapp: 'https://wa.me/213770547230',
    label: {
      fr: 'Direction / Manager',
      ar: 'الإدارة العامة (Manager)',
      en: 'Management / Direction'
    },
    desc: {
      fr: 'Administration, partenariats, réclamations et gestion générale',
      ar: 'الإدارة، الشراكات، والملاحظات والمقترحات',
      en: 'Administration, partnerships & general management'
    }
  },
  address: {
    fr: 'Cité Bousehaki, Bab Ezzouar, Alger',
    ar: 'حي بوسحاقي، باب الزوار، الجزائر العاصمة',
    en: 'Cité Bousehaki, Bab Ezzouar, Algiers, Algeria'
  },
  mapUrl: 'https://maps.app.goo.gl/5Upq1s8WoDmGqS9p9',
  mapEmbedUrl: 'https://maps.google.com/maps?q=36.7232739,3.1843907&t=&z=16&ie=UTF8&iwloc=&output=embed',
  email: 'contact@nhtech.dz',
  socials: {
    instagram: 'https://www.instagram.com/nh.tech_technologie/',
    facebook: 'https://www.facebook.com/profile.php?id=100089065947300',
    tiktok: 'https://www.tiktok.com/@nhtech1',
  },
  hours: {
    fr: 'Samedi – Jeudi : 9h00 – 19h00 (Vendredi : Fermé)',
    ar: 'السبت – الخميس : 9:00 – 19:00 (الجمعة : مغلق)',
    en: 'Saturday – Thursday: 9:00 AM – 7:00 PM (Friday: Closed)'
  }
};

/**
 * Checks whether the NH TECH workshop is currently open (Sat–Thu, 09:00–19:00 Africa/Algiers).
 */
export function isWorkshopOpenNow(): boolean {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Algiers',
      weekday: 'short',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const weekday = parts.find(p => p.type === 'weekday')?.value || '';
    const hour = Number(parts.find(p => p.type === 'hour')?.value ?? -1);
    if (weekday === 'Fri') return false;
    return hour >= 9 && hour < 19;
  } catch {
    const now = new Date();
    const day = now.getDay();
    const hour = now.getHours();
    return day !== 5 && hour >= 9 && hour < 19;
  }
}
