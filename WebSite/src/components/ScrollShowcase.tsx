import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Laptop, Wrench, Cpu, ArrowRight, Search } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { handleSpotlightMove, prefersReducedMotion } from '../lib/useScrollEffects';

interface ScrollShowcaseProps {
  onOpenTracking: () => void;
}

type ChapterIndex = 0 | 1 | 2;

export default function ScrollShowcase({ onOpenTracking }: ScrollShowcaseProps) {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const tr = (fr: string, ar: string, en: string) => (isAr ? ar : isEn ? en : fr);

  const [activeChapter, setActiveChapter] = useState<ChapterIndex>(0);
  const chapterRefs = useRef<Array<HTMLElement | null>>([null, null, null]);

  useEffect(() => {
    const elements = chapterRefs.current.filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx: ChapterIndex | null = null;
        let bestRatio = 0;

        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idx = Number((entry.target as HTMLElement).dataset.chapterIndex) as ChapterIndex;
          if (entry.intersectionRatio >= bestRatio) {
            bestRatio = entry.intersectionRatio;
            bestIdx = idx;
          }
        }

        if (bestIdx !== null) {
          setActiveChapter(bestIdx);
        }
      },
      {
        rootMargin: '-32% 0px -48% 0px',
        threshold: [0.1, 0.25, 0.4, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const selectChapter = (idx: ChapterIndex, shouldScroll = false) => {
    setActiveChapter(idx);
    if (shouldScroll && chapterRefs.current[idx]) {
      chapterRefs.current[idx]?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'center',
      });
    }
  };

  const chapters = [
    {
      idx: 0 as ChapterIndex,
      num: '01',
      code: 'BUILD',
      label: tr('BUILD', 'تجميع', 'BUILD'),
      title: tr('Laptops & PC Sur-Mesure', 'لابتوبات وحواسيب حسب الطلب', 'Laptops & Custom PCs'),
      desc: tr(
        'Chaque machine professionnelle, gaming ou workstation est sélectionnée, assemblée et validée sous stress-test en atelier avant remise.',
        'كل حاسوب احترافي أو للألعاب يتم اختياره وتجميعه واختباره تحت الضغط في الورشة قبل التسليم.',
        'Every business, gaming, and workstation machine is curated, assembled, and stress-tested in our workshop before handover.'
      ),
      specs: [
        tr('Stress-Test 24h', 'اختبار استقرار 24 ساعة', '24h Stress-Test'),
        tr('RTX / Core Ultra', 'RTX / Core Ultra', 'RTX / Core Ultra'),
        tr('Garantie Atelier', 'ضمان الورشة', 'Workshop Warranty'),
      ],
      cta: tr('Voir les Laptops', 'تصفح اللابتوبات', 'Explore Laptops'),
      to: '/vente-laptops',
      icon: Laptop,
    },
    {
      idx: 1 as ChapterIndex,
      num: '02',
      code: 'REPAIR',
      label: tr('REPAIR', 'تصليح', 'REPAIR'),
      title: tr('Atelier SAV & Diagnostic QR', 'ورشة الصيانة والتتبع برمز QR', 'Workshop Repair & QR Tracking'),
      desc: tr(
        'Prise en charge de précision à Cité Bousehaki : diagnostic transparent, micro-soudure et suivi en temps réel depuis le QR code de votre bon.',
        'تكفل دقيق في حي بوسحاقي: تشخيص شفاف، لحام دقيق ومتابعة فورية عبر رمز QR المطبوع على وصل الاستلام.',
        'Precision check-in at Cité Bousehaki: transparent diagnostics, board repair, and real-time tracking from your receipt QR code.'
      ),
      specs: [
        tr('Cité Bousehaki', 'حي بوسحاقي', 'Cité Bousehaki'),
        tr('Diagnostic Précis', 'تشخيص دقيق', 'Precision Diagnostics'),
        tr('Suivi QR En Direct', 'تتبع QR مباشر', 'Live QR Status'),
      ],
      cta: tr("Contacter l'Atelier", 'تواصل مع الورشة', 'Contact Workshop'),
      to: '/contact',
      icon: Wrench,
      secondaryAction: true,
    },
    {
      idx: 2 as ChapterIndex,
      num: '03',
      code: 'UPGRADE',
      label: tr('UPGRADE', 'تطوير', 'UPGRADE'),
      title: tr("Pièces & Composants d'Origine", 'قطع غيار ومكونات أصلية', 'Genuine Parts & Components'),
      desc: tr(
        'Boostez la vitesse et la longévité de votre configuration : SSD NVMe Gen4, RAM DDR5, cartes graphiques et refroidissement optimisé.',
        'ضاعف سرعة جهازك وعمره الافتراضي: أقراص SSD NVMe، ذاكرة RAM DDR5، كروت شاشة وتبريد محسّن.',
        'Maximize speed and longevity with NVMe Gen4 SSDs, DDR5 RAM kits, GPUs, and tuned thermal upgrades.'
      ),
      specs: [
        tr('NVMe Gen4', 'NVMe Gen4', 'NVMe Gen4'),
        tr('DDR5 Dual Channel', 'DDR5 ثنائي القناة', 'DDR5 Dual Channel'),
        tr('Compatibilité Vérifiée', 'توافق مضمون', 'Verified Compatibility'),
      ],
      cta: tr('Voir les Pièces', 'تصفح القطع', 'Explore Parts'),
      to: '/vente-pieces',
      icon: Cpu,
    },
  ];

  const activeMeta = chapters[activeChapter];

  return (
    <section className="section section-alt nh-lab-section" id="nh-lab">
      <div className="container">
        <div className="section-head nh-reveal" data-reveal>
          <div>
            <div className="hero-pillars-rail" style={{ marginBottom: '10px' }}>
              {tr('NH TECH // HARDWARE LAB', 'NH TECH // مختبر العتاد', 'NH TECH // HARDWARE LAB')}
            </div>
            <h2>{tr('Trois piliers. Une exigence.', 'ثلاث ركائز. معيار واحد.', 'Three Pillars. One Standard.')}</h2>
            <p>
              {tr(
                'Faites défiler pour explorer notre méthode — de la sélection matérielle au suivi atelier en direct.',
                'مرر للاستكشاف: من اختيار العتاد إلى متابعة الصيانة في الورشة لحظة بلحظة.',
                'Scroll to explore our craft — from hardware curation to live workshop tracking.'
              )}
            </p>
          </div>
        </div>

        <div className="nh-lab-grid">
          {/* LEFT: Sticky Obsidian Hardware Monitor */}
          <div className="nh-lab-visual-col">
            <div className="nh-lab-console">
              <div className="nh-lab-console-head">
                <div className="nh-lab-console-brand">
                  <span className="nh-lab-led" />
                  <span>NH TECH // LAB OS</span>
                </div>
                <span className="nh-lab-counter" dir="ltr">
                  {activeMeta.num} / 03
                </span>
              </div>

              <div className="nh-lab-progress-bars" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`nh-lab-progress-seg ${i === activeChapter ? 'active' : i < activeChapter ? 'done' : ''}`}
                  />
                ))}
              </div>

              {/* Morphing SVG Blueprint Stage */}
              <div className="nh-lab-stage" aria-hidden="true">
                <svg
                  className="nh-lab-svg"
                  viewBox="0 0 460 320"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="nhBlueCyan" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#0057FF" />
                      <stop offset="100%" stopColor="#00F0FF" />
                    </linearGradient>
                    <linearGradient id="nhCardGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(0, 87, 255, 0.24)" />
                      <stop offset="100%" stopColor="rgba(0, 240, 255, 0.03)" />
                    </linearGradient>
                    <pattern id="nhGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                      <path d="M 24 0 L 0 0 0 24" stroke="rgba(192,198,204,0.08)" strokeWidth="1" />
                    </pattern>
                  </defs>

                  <rect width="460" height="320" fill="url(#nhGrid)" />
                  <circle
                    cx="230"
                    cy="160"
                    r="118"
                    stroke="rgba(0, 240, 255, 0.14)"
                    strokeWidth="1"
                    strokeDasharray="6 6"
                    className="nh-svg-orbit"
                  />

                  {/* SCENE 0: BUILD — Modular PC / Laptop Hardware Schematic */}
                  <g className={`nh-lab-scene ${activeChapter === 0 ? 'is-active' : ''}`}>
                    <rect x="64" y="48" width="332" height="206" rx="14" fill="#10141D" stroke="url(#nhBlueCyan)" strokeWidth="1.6" />
                    <rect x="78" y="64" width="304" height="174" rx="8" fill="#0B0C10" stroke="rgba(192,198,204,0.16)" strokeWidth="1" />

                    {/* CPU Die */}
                    <rect x="106" y="90" width="96" height="96" rx="10" fill="url(#nhCardGlow)" stroke="#00F0FF" strokeWidth="1.5" />
                    <rect x="128" y="112" width="52" height="52" rx="6" fill="#0057FF" fillOpacity="0.28" stroke="#00F0FF" strokeWidth="1.2" />
                    <text x="154" y="143" textAnchor="middle" fill="#FFFFFF" fontFamily="Orbitron, sans-serif" fontSize="12" fontWeight="700">CPU</text>

                    {/* Dual RAM Sticks */}
                    <rect x="228" y="90" width="18" height="96" rx="4" fill="#14161C" stroke="#0057FF" strokeWidth="1.3" />
                    <rect x="254" y="90" width="18" height="96" rx="4" fill="#14161C" stroke="#00F0FF" strokeWidth="1.3" />

                    {/* GPU Module */}
                    <rect x="292" y="90" width="72" height="96" rx="8" fill="url(#nhCardGlow)" stroke="#0057FF" strokeWidth="1.4" />
                    <circle cx="328" cy="126" r="18" stroke="#00F0FF" strokeWidth="1.4" strokeDasharray="8 5" className="nh-svg-spin" />
                    <text x="328" y="168" textAnchor="middle" fill="#00F0FF" fontFamily="Orbitron, sans-serif" fontSize="10" fontWeight="700">GPU</text>

                    {/* Bus Traces */}
                    <path d="M202 120 H228 M202 152 H228 M272 138 H292" stroke="#00F0FF" strokeWidth="1.6" strokeLinecap="round" className="nh-svg-pulse" />
                    <path d="M154 186 V210 H328 V186" stroke="url(#nhBlueCyan)" strokeWidth="1.4" strokeDasharray="6 4" />

                    {/* Telemetry pills */}
                    <rect x="64" y="268" width="108" height="28" rx="6" fill="#14161C" stroke="rgba(0,240,255,0.3)" />
                    <text x="118" y="286" textAnchor="middle" fill="#00F0FF" fontFamily="Manrope, sans-serif" fontSize="10" fontWeight="700">STRESS 100%</text>

                    <rect x="180" y="268" width="108" height="28" rx="6" fill="#14161C" stroke="rgba(0,87,255,0.45)" />
                    <text x="234" y="286" textAnchor="middle" fill="#FFFFFF" fontFamily="Manrope, sans-serif" fontSize="10" fontWeight="700">RTX / ULTRA</text>

                    <rect x="296" y="268" width="100" height="28" rx="6" fill="#14161C" stroke="rgba(34,197,94,0.45)" />
                    <text x="346" y="286" textAnchor="middle" fill="#22C55E" fontFamily="Manrope, sans-serif" fontSize="10" fontWeight="700">GARANTIE</text>
                  </g>

                  {/* SCENE 1: REPAIR — Diagnostic Reticle & QR Workflow */}
                  <g className={`nh-lab-scene ${activeChapter === 1 ? 'is-active' : ''}`}>
                    <rect x="56" y="54" width="348" height="196" rx="14" fill="#10141D" stroke="url(#nhBlueCyan)" strokeWidth="1.6" />

                    {/* Diagnostic PCB Waveform */}
                    <path
                      d="M78 130 H120 L134 94 L152 164 L168 112 L182 130 H226"
                      stroke="#00F0FF"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="nh-svg-pulse"
                    />
                    <rect x="78" y="76" width="148" height="106" rx="8" fill="rgba(0, 87, 255, 0.08)" stroke="rgba(0,240,255,0.28)" strokeWidth="1" />
                    <text x="90" y="96" fill="#8E9AAF" fontFamily="Orbitron, sans-serif" fontSize="9" fontWeight="700">SIGNAL OK</text>

                    {/* Precision Reticle + QR Node */}
                    <circle cx="314" cy="129" r="46" stroke="#0057FF" strokeWidth="1.4" strokeDasharray="7 5" className="nh-svg-spin" />
                    <rect x="288" y="103" width="52" height="52" rx="8" fill="#0B0C10" stroke="#00F0FF" strokeWidth="1.5" />
                    <rect x="296" y="111" width="13" height="13" fill="#00F0FF" rx="2" />
                    <rect x="319" y="111" width="13" height="13" fill="#0057FF" rx="2" />
                    <rect x="296" y="134" width="13" height="13" fill="#0057FF" rx="2" />
                    <rect x="319" y="134" width="6" height="6" fill="#FFFFFF" rx="1" />
                    <rect x="326" y="141" width="6" height="6" fill="#00F0FF" rx="1" />

                    {/* Status Stepper */}
                    <line x1="106" y1="214" x2="354" y2="214" stroke="rgba(192,198,204,0.22)" strokeWidth="2" />
                    <line x1="106" y1="214" x2="290" y2="214" stroke="url(#nhBlueCyan)" strokeWidth="2.4" />
                    <circle cx="106" cy="214" r="6" fill="#00F0FF" />
                    <circle cx="230" cy="214" r="6" fill="#0057FF" />
                    <circle cx="354" cy="214" r="6" fill="#22C55E" />
                    <text x="106" y="236" textAnchor="middle" fill="#8E9AAF" fontFamily="Manrope, sans-serif" fontSize="9.5" fontWeight="700">DIAGNOSTIC</text>
                    <text x="230" y="236" textAnchor="middle" fill="#FFFFFF" fontFamily="Manrope, sans-serif" fontSize="9.5" fontWeight="700">ATELIER</text>
                    <text x="354" y="236" textAnchor="middle" fill="#22C55E" fontFamily="Manrope, sans-serif" fontSize="9.5" fontWeight="700">PRÊT · QR</text>

                    <rect x="96" y="268" width="268" height="28" rx="6" fill="#14161C" stroke="rgba(0,240,255,0.3)" />
                    <text x="230" y="286" textAnchor="middle" fill="#00F0FF" fontFamily="Orbitron, sans-serif" fontSize="10" fontWeight="700">SAV LIVE TRACKING // REP-XXXX</text>
                  </g>

                  {/* SCENE 2: UPGRADE — NVMe Gen4, DDR5 & Thermal Flow */}
                  <g className={`nh-lab-scene ${activeChapter === 2 ? 'is-active' : ''}`}>
                    {/* NVMe M.2 Drive */}
                    <rect x="64" y="66" width="212" height="58" rx="8" fill="#10141D" stroke="url(#nhBlueCyan)" strokeWidth="1.6" />
                    <rect x="78" y="80" width="38" height="30" rx="4" fill="#0057FF" fillOpacity="0.35" stroke="#00F0FF" strokeWidth="1" />
                    <rect x="128" y="80" width="52" height="30" rx="4" fill="#14161C" stroke="rgba(192,198,204,0.3)" />
                    <rect x="192" y="80" width="52" height="30" rx="4" fill="#14161C" stroke="rgba(192,198,204,0.3)" />
                    <text x="170" y="142" textAnchor="middle" fill="#00F0FF" fontFamily="Orbitron, sans-serif" fontSize="10.5" fontWeight="700">NVMe M.2 GEN4</text>

                    {/* Speed Bars */}
                    <rect x="64" y="166" width="332" height="82" rx="10" fill="#10141D" stroke="rgba(192,198,204,0.2)" strokeWidth="1.2" />
                    <text x="82" y="189" fill="#8E9AAF" fontFamily="Manrope, sans-serif" fontSize="10" fontWeight="700">DÉBIT LECTURE</text>
                    <rect x="82" y="198" width="296" height="10" rx="5" fill="#1F2833" />
                    <rect x="82" y="198" width="268" height="10" rx="5" fill="url(#nhBlueCyan)" className="nh-svg-pulse" />

                    <text x="82" y="226" fill="#8E9AAF" fontFamily="Manrope, sans-serif" fontSize="10" fontWeight="700">BANDE PASSANTE RAM DDR5</text>
                    <rect x="82" y="233" width="296" height="8" rx="4" fill="#1F2833" />
                    <rect x="82" y="233" width="242" height="8" rx="4" fill="#0057FF" />

                    {/* Thermal Fan Module */}
                    <rect x="298" y="66" width="98" height="82" rx="10" fill="#10141D" stroke="#00F0FF" strokeWidth="1.5" />
                    <circle cx="347" cy="107" r="24" stroke="#00F0FF" strokeWidth="1.6" strokeDasharray="10 6" className="nh-svg-spin" />
                    <circle cx="347" cy="107" r="6" fill="#0057FF" />

                    <rect x="64" y="268" width="108" height="28" rx="6" fill="#14161C" stroke="rgba(0,240,255,0.3)" />
                    <text x="118" y="286" textAnchor="middle" fill="#00F0FF" fontFamily="Manrope, sans-serif" fontSize="10" fontWeight="700">7 000 MB/s</text>

                    <rect x="180" y="268" width="108" height="28" rx="6" fill="#14161C" stroke="rgba(0,87,255,0.45)" />
                    <text x="234" y="286" textAnchor="middle" fill="#FFFFFF" fontFamily="Manrope, sans-serif" fontSize="10" fontWeight="700">DDR5 DUAL</text>

                    <rect x="296" y="268" width="100" height="28" rx="6" fill="#14161C" stroke="rgba(34,197,94,0.45)" />
                    <text x="346" y="286" textAnchor="middle" fill="#22C55E" fontFamily="Manrope, sans-serif" fontSize="10" fontWeight="700">-18°C</text>
                  </g>
                </svg>
              </div>

              {/* Interactive Chapter Tabs (works on desktop & mobile) */}
              <div className="nh-lab-tabs" role="tablist" aria-label={tr('Piliers NH TECH', 'ركائز NH TECH', 'NH TECH Pillars')}>
                {chapters.map((c) => {
                  const isActive = activeChapter === c.idx;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`nh-lab-tab ${isActive ? 'active' : ''}`}
                      onClick={() => selectChapter(c.idx, true)}
                    >
                      <span className="nh-lab-tab-num">{c.num}</span>
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Scrollable Narrative Chapters */}
          <div className="nh-lab-chapters">
            {chapters.map((c) => {
              const Icon = c.icon;
              const isActive = activeChapter === c.idx;
              return (
                <article
                  key={c.code}
                  ref={(el) => { chapterRefs.current[c.idx] = el; }}
                  data-chapter-index={c.idx}
                  className={`nh-lab-chapter nh-spotlight ${isActive ? 'is-active' : ''}`}
                  onPointerMove={handleSpotlightMove}
                  onClick={() => setActiveChapter(c.idx)}
                >
                  <div className="nh-lab-chapter-top">
                    <span className="nh-pillar-num">{c.num} / {c.label}</span>
                    <div className="hero-dock-icon"><Icon size={18} /></div>
                  </div>

                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>

                  <div className="spec-chips">
                    {c.specs.map((spec, sIdx) => (
                      <span key={sIdx} className="spec-chip">{spec}</span>
                    ))}
                  </div>

                  <div className="nh-lab-chapter-actions">
                    <Link to={c.to} className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}>
                      <span>{c.cta}</span>
                      <ArrowRight size={14} />
                    </Link>
                    {c.secondaryAction && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenTracking();
                        }}
                      >
                        <Search size={14} />
                        <span>{tr('Suivre mon SAV', 'متابعة الصيانة', 'Track Repair')}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
