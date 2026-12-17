import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { useAppStore } from '../../store/appStore';
import { Printer, X, QrCode } from 'lucide-react';
import { BRAND } from '../../lib/brand';
import type { RepairDossier } from '../../lib/firebase';
import { getRepairTrackingWebUrl } from '../../lib/config';

type PaperSize = 'A5' | 'A4';

const PAPER_STORAGE_KEY = 'nhtech_deposit_slip_paper';

interface DepositSlipProps {
  repair: RepairDossier;
  onClose: () => void;
}

function getInitialPaperSize(): PaperSize {
  try {
    const saved = localStorage.getItem(PAPER_STORAGE_KEY);
    return saved === 'A4' ? 'A4' : 'A5';
  } catch {
    return 'A5';
  }
}

function getSlipPrintCss(paperSize: PaperSize): string {
  const isA5 = paperSize === 'A5';
  const marginMm = isA5 ? '7mm' : '10mm';

  return `
    @page {
      size: ${paperSize} portrait;
      margin: ${marginMm};
    }
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    html, body {
      width: 100%;
      background: #ffffff;
      color: #0f172a;
      font-family: 'Segoe UI', 'Cairo', Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .slip-print-wrapper {
      width: 100%;
      margin: 0 auto;
    }
    .slip-sheet {
      width: 100%;
      background: #ffffff;
      color: #0f172a;
      page-break-inside: avoid;
      break-inside: avoid;
      page-break-after: avoid;
      break-after: avoid;
    }
    .slip-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: ${isA5 ? '10px' : '16px'};
      border-bottom: 2px solid #0f172a;
      padding-bottom: ${isA5 ? '7px' : '10px'};
      margin-bottom: ${isA5 ? '8px' : '12px'};
    }
    .slip-brand h1 {
      font-size: ${isA5 ? '15px' : '20px'};
      font-weight: 900;
      color: #0057FF;
      line-height: 1.1;
      margin: 0;
    }
    .slip-brand p {
      font-size: ${isA5 ? '9.5px' : '11.5px'};
      color: #475569;
      font-weight: 600;
      margin-top: 3px;
      line-height: 1.35;
    }
    .slip-doc-meta {
      text-align: end;
      flex-shrink: 0;
    }
    .slip-badge {
      display: inline-block;
      background: #0057FF;
      color: #ffffff;
      font-size: ${isA5 ? '9.5px' : '11.5px'};
      font-weight: 800;
      padding: ${isA5 ? '3px 9px' : '5px 12px'};
      border-radius: 5px;
      letter-spacing: 0.03em;
    }
    .slip-id {
      font-size: ${isA5 ? '14px' : '18px'};
      font-weight: 900;
      color: #0057FF;
      margin-top: 3px;
      letter-spacing: 0.04em;
    }
    .slip-date {
      font-size: ${isA5 ? '9px' : '11px'};
      color: #475569;
      font-weight: 600;
      margin-top: 2px;
    }
    .slip-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: ${isA5 ? '8px' : '12px'};
      margin-bottom: ${isA5 ? '8px' : '12px'};
    }
    .slip-card {
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      padding: ${isA5 ? '6px 9px' : '9px 12px'};
      background: #f8fafc;
    }
    .slip-card-title {
      font-size: ${isA5 ? '8.5px' : '10px'};
      font-weight: 800;
      text-transform: uppercase;
      color: #475569;
      border-bottom: 1px dashed #cbd5e1;
      padding-bottom: 3px;
      margin-bottom: ${isA5 ? '4px' : '6px'};
      letter-spacing: 0.04em;
    }
    .slip-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 6px;
      font-size: ${isA5 ? '10px' : '12px'};
      line-height: 1.35;
      padding: ${isA5 ? '1.5px 0' : '2.5px 0'};
    }
    .slip-row .label {
      color: #64748b;
      font-weight: 600;
      white-space: nowrap;
    }
    .slip-row .value {
      font-weight: 700;
      color: #0f172a;
      text-align: end;
      word-break: break-word;
    }
    .slip-issue-qr-row {
      display: grid;
      grid-template-columns: 1fr ${isA5 ? '122px' : '150px'};
      gap: ${isA5 ? '8px' : '12px'};
      align-items: stretch;
      margin-bottom: ${isA5 ? '8px' : '12px'};
    }
    .slip-issue-col {
      display: flex;
      flex-direction: column;
      gap: ${isA5 ? '6px' : '8px'};
      min-width: 0;
    }
    .slip-issue-box {
      border: 1px solid #cbd5e1;
      border-left: 3.5px solid #0057FF;
      border-radius: 6px;
      padding: ${isA5 ? '6px 9px' : '9px 12px'};
      background: #f8fafc;
      flex: 1;
    }
    [dir="rtl"] .slip-issue-box {
      border-left: 1px solid #cbd5e1;
      border-right: 3.5px solid #0057FF;
    }
    .slip-issue-text {
      font-size: ${isA5 ? '10px' : '12px'};
      font-weight: 600;
      color: #0f172a;
      line-height: 1.38;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .slip-accessories {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .slip-acc-chip {
      background: #e2e8f0;
      color: #0f172a;
      padding: ${isA5 ? '2px 6px' : '3px 8px'};
      border-radius: 4px;
      font-size: ${isA5 ? '9px' : '10.5px'};
      font-weight: 600;
    }
    .slip-qr-card {
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      padding: ${isA5 ? '6px' : '8px'};
      background: #ffffff;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }
    .slip-qr-img {
      width: ${isA5 ? '94px' : '118px'};
      height: ${isA5 ? '94px' : '118px'};
      display: block;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 2px;
      background: #ffffff;
    }
    .slip-qr-label {
      font-size: ${isA5 ? '8.5px' : '10px'};
      font-weight: 700;
      color: #0057FF;
      margin-top: 4px;
      line-height: 1.2;
    }
    .slip-qr-code {
      font-size: ${isA5 ? '7.5px' : '9px'};
      color: #64748b;
      margin-top: 2px;
      word-break: break-all;
      line-height: 1.15;
    }
    .slip-diag-note {
      margin-bottom: ${isA5 ? '7px' : '10px'};
      padding: ${isA5 ? '6px 10px' : '9px 14px'};
      background: #fffbeb;
      border: 1.5px solid #f59e0b;
      border-radius: 7px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .slip-diag-title {
      font-size: ${isA5 ? '10px' : '12px'};
      font-weight: 800;
      color: #b45309;
      line-height: 1.25;
    }
    .slip-diag-sub {
      font-size: ${isA5 ? '8.5px' : '10px'};
      font-weight: 600;
      color: #92400e;
    }
    .slip-diag-price {
      font-size: ${isA5 ? '11.5px' : '14px'};
      font-weight: 900;
      color: #b45309;
      white-space: nowrap;
    }
    .slip-legal {
      padding: ${isA5 ? '5px 8px' : '8px 12px'};
      border: 1px dashed #94a3b8;
      border-radius: 6px;
      font-size: ${isA5 ? '8.5px' : '10px'};
      color: #475569;
      text-align: center;
      line-height: 1.35;
      margin-bottom: ${isA5 ? '8px' : '14px'};
    }
    .slip-signatures {
      display: flex;
      justify-content: space-between;
      gap: 20px;
      padding-top: 2px;
    }
    .slip-sig-box {
      flex: 1;
      text-align: center;
      font-size: ${isA5 ? '9.5px' : '11.5px'};
      font-weight: 700;
      color: #475569;
    }
    .slip-sig-line {
      border-bottom: 1px solid #94a3b8;
      height: ${isA5 ? '28px' : '42px'};
      margin-bottom: 4px;
    }
    @media print {
      html, body {
        height: 100%;
        overflow: hidden;
      }
      .slip-print-wrapper,
      .slip-sheet {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-after: avoid !important;
        break-after: avoid !important;
      }
    }
  `;
}

export function DepositSlip({ repair, onClose }: DepositSlipProps) {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const isEn = language === 'en';
  const printRef = useRef<HTMLDivElement>(null);

  const brand = BRAND;
  const trackingUrl = getRepairTrackingWebUrl(repair.trackingCode || repair.id, repair.customerPhone);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [paperSize, setPaperSize] = useState<PaperSize>(getInitialPaperSize);

  const handlePaperSizeChange = (size: PaperSize) => {
    setPaperSize(size);
    try {
      localStorage.setItem(PAPER_STORAGE_KEY, size);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(trackingUrl, { width: 220, margin: 1 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.warn('[DEPOSIT_SLIP] Local QR generation error:', err);
      });
    return () => {
      active = false;
    };
  }, [trackingUrl]);

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const popupWidth = paperSize === 'A5' ? 620 : 820;
    const popupHeight = paperSize === 'A5' ? 840 : 980;
    const printWindow = window.open('', '_blank', `width=${popupWidth},height=${popupHeight}`);
    if (!printWindow) return;

    const safeTitleId = String(repair.id || '').replace(/[<>&"']/g, '');
    // Safe buffer below exact printable height: A5 = 210mm - 14mm margin = 196mm; A4 = 297mm - 20mm margin = 277mm
    const maxPrintHeightMm = paperSize === 'A5' ? '193mm' : '274mm';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="${isAr ? 'rtl' : 'ltr'}">
      <head>
        <meta charset="utf-8" />
        <title>Bon de Dépôt — ${safeTitleId}</title>
        <style>${getSlipPrintCss(paperSize)}</style>
      </head>
      <body>
        <div class="slip-print-wrapper" id="slipPrintWrapper">
          ${printContent.innerHTML}
        </div>
        <div id="slipHeightRuler" style="position:fixed;visibility:hidden;pointer-events:none;width:1px;height:${maxPrintHeightMm};"></div>
        <script>
          (function () {
            function waitForImages(cb) {
              var imgs = Array.prototype.slice.call(document.images || []);
              var pending = imgs.filter(function (img) { return !img.complete; });
              if (pending.length === 0) { cb(); return; }
              var left = pending.length;
              pending.forEach(function (img) {
                var done = function () { left -= 1; if (left <= 0) cb(); };
                img.addEventListener('load', done, { once: true });
                img.addEventListener('error', done, { once: true });
              });
              setTimeout(cb, 800);
            }

            function fitToSinglePage() {
              var wrapper = document.getElementById('slipPrintWrapper');
              var sheet = wrapper ? wrapper.querySelector('.slip-sheet') : null;
              var ruler = document.getElementById('slipHeightRuler');
              if (!wrapper || !sheet || !ruler) return;

              var maxH = ruler.getBoundingClientRect().height;
              var contentH = sheet.scrollHeight;
              if (maxH > 0 && contentH > maxH) {
                var scale = maxH / contentH;
                sheet.style.transformOrigin = 'top center';
                sheet.style.transform = 'scale(' + scale.toFixed(4) + ')';
                wrapper.style.height = Math.floor(maxH) + 'px';
                wrapper.style.overflow = 'hidden';
              }
            }

            window.onload = function () {
              waitForImages(function () {
                fitToSinglePage();
                window.onafterprint = function () { window.close(); };
                setTimeout(function () {
                  window.focus();
                  window.print();
                }, 60);
              });
            };
          })();
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const formattedTime = new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const deviceCategoryLabel =
    repair.deviceType === 'laptop'
      ? 'Laptop'
      : repair.deviceType === 'desktop'
      ? 'Desktop'
      : isAr
      ? 'جهاز آخر'
      : 'Autre Appareil';

  return (
    <div className="nh-modal-backdrop" onClick={onClose}>
      <div
        className="nh-modern-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: paperSize === 'A5' ? 600 : 720 }}
      >
        <style>{`.deposit-preview-scope { ${getSlipPrintCss(paperSize)} }`}</style>

        {/* Header */}
        <div className="nh-modal-header">
          <div className="nh-header-icon-box">
            <QrCode size={22} color="#0057FF" />
          </div>
          <div>
            <h3 className="nh-modal-title">{isAr ? 'بون الإيداع' : 'Bon de Réception SAV'}</h3>
            <p className="nh-modal-subtitle">
              {repair.id} • {repair.customerName}
            </p>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              role="group"
              aria-label="Format d'impression"
              style={{
                display: 'inline-flex',
                padding: 3,
                borderRadius: 10,
                background: 'var(--bg-tertiary, rgba(148, 163, 184, 0.14))',
                border: '1px solid var(--border-secondary, #cbd5e1)',
              }}
            >
              {(['A5', 'A4'] as const).map((size) => {
                const active = paperSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handlePaperSizeChange(size)}
                    style={{
                      padding: '6px 11px',
                      borderRadius: 8,
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      background: active ? '#0057FF' : 'transparent',
                      color: active ? '#ffffff' : 'var(--text-secondary, #64748b)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <button type="button" className="nh-btn-primary" onClick={handlePrint}>
              <Printer size={16} />
              <span>
                {isAr ? `طباعة (${paperSize})` : `Imprimer (${paperSize})`}
              </span>
            </button>
            <button type="button" className="nh-modal-close-btn" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable content preview */}
        <div
          className="nh-modal-body deposit-preview-scope"
          style={{ background: '#FFFFFF', color: '#0f172a', padding: '18px 22px' }}
        >
          <div ref={printRef}>
            <div className="slip-sheet" dir={isAr ? 'rtl' : 'ltr'}>
              {/* Header */}
              <div className="slip-header">
                <div className="slip-brand">
                  <h1>{brand.name.fr}</h1>
                  <p>
                    {brand.subtitle.fr}
                    <br />
                    {isAr ? 'هاتف الصيانة / SAV :' : isEn ? 'Repair / SAV :' : 'Tél SAV / Réparation :'}{' '}
                    <strong style={{ color: '#0057FF' }}>
                      <bdi dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
                        0770 54 72 57
                      </bdi>
                    </strong>
                  </p>
                </div>

                <div className="slip-doc-meta">
                  <div className="slip-badge">
                    {isAr
                      ? 'بون استلام — صيانة'
                      : isEn
                      ? 'REPAIR RECEIPT'
                      : 'BON DE RÉCEPTION — SAV'}
                  </div>
                  <div className="slip-id">{repair.id}</div>
                  <div className="slip-date">
                    {repair.depositDate} — {formattedTime}
                  </div>
                </div>
              </div>

              {/* 2-Column Client & Device Grid */}
              <div className="slip-grid-2">
                <div className="slip-card">
                  <div className="slip-card-title">
                    {isAr ? 'معلومات العميل' : isEn ? 'CLIENT' : 'CLIENT'}
                  </div>
                  <div className="slip-row">
                    <span className="label">{isAr ? 'الاسم' : isEn ? 'Name' : 'Nom'}:</span>
                    <span className="value">{repair.customerName}</span>
                  </div>
                  <div className="slip-row">
                    <span className="label">{isAr ? 'الهاتف' : isEn ? 'Phone' : 'Tél'}:</span>
                    <span className="value">
                      <bdi dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
                        {repair.customerPhone}
                      </bdi>
                    </span>
                  </div>
                </div>

                <div className="slip-card">
                  <div className="slip-card-title">
                    {isAr ? 'الجهاز المستلم' : isEn ? 'DEVICE' : 'APPAREIL DÉPOSÉ'}
                  </div>
                  <div className="slip-row">
                    <span className="label">{isAr ? 'النوع' : isEn ? 'Type' : 'Type'}:</span>
                    <span className="value">{deviceCategoryLabel}</span>
                  </div>
                  <div className="slip-row">
                    <span className="label">{isAr ? 'الموديل' : isEn ? 'Model' : 'Modèle'}:</span>
                    <span className="value">
                      {repair.deviceBrand} {repair.deviceModel}
                    </span>
                  </div>
                  {repair.deviceSerialNumber && (
                    <div className="slip-row">
                      <span className="label">S/N:</span>
                      <span className="value">{repair.deviceSerialNumber}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Declared Problem + Accessories + QR Code Side-by-Side */}
              <div className="slip-issue-qr-row">
                <div className="slip-issue-col">
                  <div className="slip-issue-box">
                    <div className="slip-card-title">
                      {isAr
                        ? 'المشكلة المعلنة'
                        : isEn
                        ? 'DECLARED PROBLEM'
                        : 'PANNE & PROBLÈME DÉCLARÉ'}
                    </div>
                    <div className="slip-issue-text">{repair.issueDescription}</div>
                  </div>

                  {repair.deviceAccessories && repair.deviceAccessories.length > 0 && (
                    <div className="slip-card">
                      <div className="slip-card-title">
                        {isAr
                          ? 'الملحقات المتروكة'
                          : isEn
                          ? 'ACCESSORIES'
                          : 'ACCESSOIRES LAISSÉS'}
                      </div>
                      <div className="slip-accessories">
                        {repair.deviceAccessories.map((a, i) => (
                          <span key={i} className="slip-acc-chip">
                            ✓ {a}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="slip-qr-card">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Code ${repair.trackingCode || repair.id}`}
                      className="slip-qr-img"
                    />
                  ) : (
                    <div
                      className="slip-qr-img"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.7rem',
                        color: '#64748b',
                      }}
                    >
                      QR...
                    </div>
                  )}
                  <div className="slip-qr-label">
                    {isAr ? 'امسح لتتبع الصيانة' : isEn ? 'Scan to track online' : 'Suivi en ligne'}
                  </div>
                  <div className="slip-qr-code">{repair.trackingCode || repair.id}</div>
                </div>
              </div>

              {/* Diagnostic Fee Note */}
              <div className="slip-diag-note">
                <div>
                  <div className="slip-diag-title">
                    ⚠️{' '}
                    {isAr
                      ? 'ملاحظة هامة: تكلفة التشخيص هي 1000 دج'
                      : isEn
                      ? 'Important: Diagnostic fee is 1,000 DZD'
                      : 'Note : Le diagnostic est de 1 000 DZD'}
                  </div>
                  <div className="slip-diag-sub">
                    {isAr ? "Le diagnostic c'est 1000 DZD" : 'التشخيص: 1000 دج'}
                  </div>
                </div>
                <div className="slip-diag-price">1 000 DZD</div>
              </div>

              {/* Legal */}
              <div className="slip-legal">
                {isAr
                  ? 'تنبيه: يرجى الاحتفاظ بهذا البون لاستلام الجهاز. المحل غير مسؤول عن الأجهزة التي تتجاوز مدة 60 يوماً من عدم الاستلام.'
                  : isEn
                  ? 'Please keep this receipt to collect your device. The workshop is not responsible for unclaimed devices after 60 days.'
                  : "Veuillez conserver ce bon pour retirer votre appareil. L'atelier décline toute responsabilité pour les matériels non réclamés après 60 jours."}
              </div>

              {/* Signatures */}
              <div className="slip-signatures">
                <div className="slip-sig-box">
                  <div className="slip-sig-line" />
                  <span>{isAr ? 'توقيع العميل' : isEn ? 'Client Signature' : 'Signature Client'}</span>
                </div>
                <div className="slip-sig-box">
                  <div className="slip-sig-line" />
                  <span>{isAr ? 'عن المحل NH TECH' : 'Pour NH TECH'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
