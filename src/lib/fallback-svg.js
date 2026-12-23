// Vector fallback used before WebGL thumbnails finish, and whenever WebGL is unavailable.
export function renderHardwareSVG(type, extraClass = '') {
  const bg = 'var(--bg-page)';
  const surf = 'var(--surface)';
  const elev = 'var(--surface-elevated)';
  const bdr = 'var(--border-strong)';
  const acc = 'var(--accent)';
  const txt = 'var(--text-secondary)';

  const map = {
    cpu: `
      <svg viewBox="0 0 180 180" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="26" y="26" width="128" height="128" rx="22" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <rect x="38" y="38" width="104" height="104" rx="16" fill="${surf}" stroke="${bdr}" stroke-width="1"/>
        <rect x="52" y="52" width="76" height="76" rx="12" fill="${elev}" stroke="${bdr}" stroke-width="1"/>
        <line x1="66" y1="68" x2="114" y2="68" stroke="${bdr}" stroke-width="1"/>
        <line x1="66" y1="112" x2="114" y2="112" stroke="${bdr}" stroke-width="1"/>
        <circle cx="90" cy="90" r="11" stroke="${acc}" stroke-width="1.4"/>
        <circle cx="90" cy="90" r="3" fill="${acc}"/>
        <circle cx="42" cy="138" r="3.5" fill="${acc}"/>
      </svg>`,

    gpu: `
      <svg viewBox="0 0 240 130" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="14" y="26" width="212" height="78" rx="18" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <rect x="22" y="34" width="196" height="62" rx="13" fill="${surf}" stroke="${bdr}" stroke-width="0.8"/>
        <rect x="34" y="26" width="28" height="4" rx="2" fill="${acc}"/>
        <circle cx="62" cy="65" r="22" fill="${elev}" stroke="${bdr}" stroke-width="1"/>
        <circle cx="62" cy="65" r="14" stroke="${txt}" stroke-width="0.7" stroke-dasharray="3 4"/>
        <circle cx="62" cy="65" r="5" fill="${bg}" stroke="${acc}" stroke-width="1"/>
        <circle cx="120" cy="65" r="22" fill="${elev}" stroke="${bdr}" stroke-width="1"/>
        <circle cx="120" cy="65" r="14" stroke="${txt}" stroke-width="0.7" stroke-dasharray="3 4"/>
        <circle cx="120" cy="65" r="5" fill="${bg}" stroke="${acc}" stroke-width="1"/>
        <circle cx="178" cy="65" r="22" fill="${elev}" stroke="${bdr}" stroke-width="1"/>
        <circle cx="178" cy="65" r="14" stroke="${txt}" stroke-width="0.7" stroke-dasharray="3 4"/>
        <circle cx="178" cy="65" r="5" fill="${bg}" stroke="${acc}" stroke-width="1"/>
        <rect x="48" y="104" width="76" height="5" rx="2.5" fill="${acc}" opacity="0.75"/>
      </svg>`,

    mobo: `
      <svg viewBox="0 0 180 180" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="30" y="16" width="120" height="148" rx="18" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <rect x="42" y="28" width="20" height="56" rx="7" fill="${elev}" stroke="${bdr}" stroke-width="1"/>
        <rect x="70" y="34" width="38" height="38" rx="8" fill="${surf}" stroke="${bdr}" stroke-width="1"/>
        <rect x="79" y="43" width="20" height="20" rx="5" fill="${elev}" stroke="${acc}" stroke-width="1"/>
        <rect x="118" y="28" width="6" height="58" rx="3" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <rect x="130" y="28" width="6" height="58" rx="3" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <rect x="42" y="96" width="94" height="14" rx="7" fill="${elev}" stroke="${acc}" stroke-width="0.9"/>
        <rect x="42" y="122" width="52" height="26" rx="8" fill="${surf}" stroke="${bdr}" stroke-width="1"/>
        <rect x="104" y="122" width="32" height="26" rx="8" fill="${elev}" stroke="${bdr}" stroke-width="1"/>
      </svg>`,

    ram: `
      <svg viewBox="0 0 210 130" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="20" y="28" width="170" height="30" rx="10" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <rect x="28" y="34" width="154" height="6" rx="3" fill="${elev}"/>
        <rect x="158" y="44" width="18" height="4" rx="2" fill="${acc}"/>
        <rect x="40" y="58" width="130" height="4" rx="2" fill="${acc}" opacity="0.6"/>
        <rect x="20" y="74" width="170" height="30" rx="10" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <rect x="28" y="80" width="154" height="6" rx="3" fill="${elev}"/>
        <rect x="158" y="90" width="18" height="4" rx="2" fill="${acc}"/>
        <rect x="40" y="104" width="130" height="4" rx="2" fill="${acc}" opacity="0.6"/>
      </svg>`,

    ssd: `
      <svg viewBox="0 0 210 110" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="20" y="34" width="160" height="42" rx="11" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <rect x="34" y="42" width="118" height="26" rx="7" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <rect x="46" y="51" width="38" height="8" rx="4" fill="${acc}" opacity="0.85"/>
        <rect x="92" y="51" width="46" height="8" rx="4" fill="${surf}"/>
        <rect x="180" y="42" width="12" height="26" rx="4" fill="${acc}" opacity="0.75"/>
      </svg>`,

    psu: `
      <svg viewBox="0 0 180 150" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="22" y="24" width="136" height="102" rx="20" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <circle cx="72" cy="75" r="32" fill="${surf}" stroke="${bdr}" stroke-width="1"/>
        <circle cx="72" cy="75" r="22" stroke="${txt}" stroke-width="0.8" stroke-dasharray="3 4"/>
        <circle cx="72" cy="75" r="6" fill="${elev}" stroke="${acc}" stroke-width="1.2"/>
        <rect x="118" y="44" width="24" height="11" rx="5.5" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <rect x="118" y="64" width="24" height="11" rx="5.5" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <rect x="118" y="84" width="24" height="22" rx="6" fill="${elev}" stroke="${acc}" stroke-width="0.9"/>
      </svg>`,

    aio: `
      <svg viewBox="0 0 210 140" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="20" y="22" width="170" height="44" rx="14" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <circle cx="56" cy="44" r="14" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <circle cx="105" cy="44" r="14" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <circle cx="154" cy="44" r="14" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <path d="M168 66 C168 96, 138 102, 124 102" stroke="${bdr}" stroke-width="4" stroke-linecap="round"/>
        <path d="M158 66 C158 88, 136 94, 124 94" stroke="${txt}" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <circle cx="100" cy="98" r="24" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <circle cx="100" cy="98" r="15" stroke="${acc}" stroke-width="1.2"/>
        <circle cx="100" cy="98" r="4" fill="${acc}"/>
      </svg>`,

    air: `
      <svg viewBox="0 0 180 170" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="42" y="22" width="96" height="106" rx="18" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <line x1="54" y1="42" x2="126" y2="42" stroke="${bdr}" stroke-width="1.2"/>
        <line x1="54" y1="56" x2="126" y2="56" stroke="${bdr}" stroke-width="1.2"/>
        <line x1="54" y1="70" x2="126" y2="70" stroke="${bdr}" stroke-width="1.2"/>
        <line x1="54" y1="84" x2="126" y2="84" stroke="${bdr}" stroke-width="1.2"/>
        <line x1="54" y1="98" x2="126" y2="98" stroke="${bdr}" stroke-width="1.2"/>
        <line x1="54" y1="112" x2="126" y2="112" stroke="${bdr}" stroke-width="1.2"/>
        <circle cx="72" cy="31" r="2.8" fill="${acc}"/>
        <circle cx="90" cy="31" r="2.8" fill="${acc}"/>
        <circle cx="108" cy="31" r="2.8" fill="${acc}"/>
        <path d="M68 128 L68 140 C68 146, 112 146, 112 140 L112 128" stroke="${bdr}" stroke-width="3" stroke-linecap="round"/>
        <rect x="72" y="136" width="36" height="8" rx="4" fill="${elev}" stroke="${acc}" stroke-width="0.9"/>
      </svg>`,

    case: `
      <svg viewBox="0 0 180 180" class="w-full h-auto product-svg ${extraClass}" fill="none" aria-hidden="true">
        <rect x="54" y="150" width="18" height="8" rx="4" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <rect x="108" y="150" width="18" height="8" rx="4" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <rect x="44" y="18" width="92" height="134" rx="20" fill="${bg}" stroke="${bdr}" stroke-width="1.2"/>
        <rect x="56" y="34" width="68" height="92" rx="14" fill="${surf}" stroke="${bdr}" stroke-width="0.9"/>
        <circle cx="70" cy="138" r="3.5" fill="${acc}"/>
        <rect x="86" y="136" width="22" height="4" rx="2" fill="${elev}" stroke="${bdr}" stroke-width="0.8"/>
        <line x1="66" y1="54" x2="114" y2="54" stroke="${txt}" stroke-width="0.7" opacity="0.35"/>
        <line x1="66" y1="68" x2="114" y2="68" stroke="${txt}" stroke-width="0.7" opacity="0.35"/>
        <line x1="66" y1="82" x2="114" y2="82" stroke="${txt}" stroke-width="0.7" opacity="0.35"/>
        <line x1="66" y1="96" x2="114" y2="96" stroke="${txt}" stroke-width="0.7" opacity="0.35"/>
      </svg>`,
  };
  return map[type] || map.cpu;
}
