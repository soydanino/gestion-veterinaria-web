/** SVG propios del sistema (portados del prototipo). */
import type { Especie } from '@/lib/types';

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** Cara de la mascota (perro, gato u otro) con el color registrado. */
export function PetFace({ especie, color }: { especie: Especie | string; color?: string }) {
  const col = color || '#C79A6B', dark = shade(col, -45), light = shade(col, 40);
  if (especie === 'Gato') return (
    <>
      <path d="M15 30 L18 9 L31 21 Z" fill={col} /><path d="M49 30 L46 9 L33 21 Z" fill={col} />
      <path d="M18.5 25 L20 14 L27 21 Z" fill="#F4B9A8" /><path d="M45.5 25 L44 14 L37 21 Z" fill="#F4B9A8" />
      <circle cx="32" cy="36" r="18" fill={col} />
      <ellipse cx="25" cy="34" rx="2.6" ry="3.4" fill="#1F2A2A" /><ellipse cx="39" cy="34" rx="2.6" ry="3.4" fill="#1F2A2A" />
      <path d="M30 41 h4 l-2 2.4 Z" fill="#D9776A" />
      <path d="M32 43.4 v2 M32 45.4 q-2.5 2 -5 0 M32 45.4 q2.5 2 5 0" stroke="#1F2A2A" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M14 39 h8 M14 43 l8 -1.5 M50 39 h-8 M50 43 l-8 -1.5" stroke={dark} strokeWidth="1.1" strokeLinecap="round" />
    </>
  );
  if (especie === 'Perro') return (
    <>
      <ellipse cx="15" cy="30" rx="7" ry="14" transform="rotate(18 15 30)" fill={dark} />
      <ellipse cx="49" cy="30" rx="7" ry="14" transform="rotate(-18 49 30)" fill={dark} />
      <ellipse cx="32" cy="35" rx="17" ry="18" fill={col} />
      <ellipse cx="32" cy="44" rx="9.5" ry="7.5" fill={light} />
      <circle cx="25" cy="32" r="2.6" fill="#1F2A2A" /><circle cx="39" cy="32" r="2.6" fill="#1F2A2A" />
      <circle cx="25.8" cy="31.2" r=".8" fill="#fff" /><circle cx="39.8" cy="31.2" r=".8" fill="#fff" />
      <ellipse cx="32" cy="41" rx="3.6" ry="2.6" fill="#1F2A2A" />
      <path d="M32 43.6 v2.2 M32 45.8 q-3 2.4 -5.5 .4 M32 45.8 q3 2.4 5.5 .4" stroke="#1F2A2A" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </>
  );
  return (
    <>
      <ellipse cx="25" cy="16" rx="4.5" ry="13" fill={col} /><ellipse cx="39" cy="16" rx="4.5" ry="13" fill={col} />
      <ellipse cx="25" cy="17" rx="2" ry="9" fill="#F4B9A8" /><ellipse cx="39" cy="17" rx="2" ry="9" fill="#F4B9A8" />
      <circle cx="32" cy="38" r="16" fill={col} />
      <circle cx="26" cy="36" r="2.4" fill="#1F2A2A" /><circle cx="38" cy="36" r="2.4" fill="#1F2A2A" />
      <path d="M30.4 42 h3.2 l-1.6 1.8 Z" fill="#D9776A" />
      <path d="M32 43.8 v1.6 M32 45.4 q-2 1.6 -4 0 M32 45.4 q2 1.6 4 0" stroke="#1F2A2A" strokeWidth="1.1" fill="none" strokeLinecap="round" />
    </>
  );
}

/** Avatar circular de la mascota. */
export function PetAvatar({ pet, size = 56 }: { pet: { especie: Especie | string; color?: string }; size?: number }) {
  const bg = pet.especie === 'Gato' ? '#DCEDEA' : pet.especie === 'Perro' ? '#FBE3D6' : '#EDE7F6';
  return (
    <svg className="pet-svg" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill={bg} />
      <PetFace especie={pet.especie} color={pet.color} />
    </svg>
  );
}

export function Logo() {
  return (
    <svg viewBox="0 0 48 48" className="logo-svg" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="14" fill="#E9895A" />
      <g fill="#133A38">
        <ellipse cx="15.5" cy="19" rx="3.6" ry="4.6" /><ellipse cx="24" cy="14.6" rx="3.6" ry="4.6" />
        <ellipse cx="32.5" cy="19" rx="3.6" ry="4.6" />
        <path d="M24 23.5c-6 0-10.5 6-10.5 9.7 0 3 2.4 4.3 5 4.3 2.2 0 3.4-1.1 5.5-1.1s3.3 1.1 5.5 1.1c2.6 0 5-1.3 5-4.3 0-3.7-4.5-9.7-10.5-9.7z" />
      </g>
      <path d="M22.4 27.6h3.2v2.6h2.6v3.2h-2.6V36h-3.2v-2.6h-2.6v-3.2h2.6z" fill="#FFFDF8" />
    </svg>
  );
}

/** Ilustración del login (perro, gato y tarjetas flotantes). Las clases h-* se animan con GSAP. */
export function Hero() {
  return (
    <svg viewBox="0 0 520 440" className="hero-svg" aria-hidden="true">
      <defs>
        <linearGradient id="hg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2E8B7E" /><stop offset="1" stopColor="#1D5E56" /></linearGradient>
      </defs>
      <circle className="h-blob" cx="270" cy="230" r="180" fill="url(#hg1)" opacity=".35" />
      <circle className="h-dot" cx="90" cy="90" r="10" fill="#F0A77E" />
      <circle className="h-dot" cx="460" cy="120" r="7" fill="#B9D3CE" />
      <circle className="h-dot" cx="440" cy="370" r="12" fill="#F0A77E" opacity=".7" />
      <g className="h-card" transform="translate(300 60)">
        <rect width="190" height="96" rx="20" fill="#FFFDF8" />
        <rect x="18" y="20" width="36" height="36" rx="10" fill="#DCEDEA" />
        <path d="M28 38h16M36 30v16" stroke="#2E8B7E" strokeWidth="4" strokeLinecap="round" />
        <rect x="66" y="24" width="100" height="10" rx="5" fill="#133A38" />
        <rect x="66" y="42" width="70" height="8" rx="4" fill="#E4DDD0" />
        <rect x="18" y="70" width="154" height="8" rx="4" fill="#FBE3D6" />
        <rect x="18" y="70" width="98" height="8" rx="4" fill="#E9895A" />
      </g>
      <g className="h-card" transform="translate(28 300)">
        <rect width="176" height="84" rx="20" fill="#FFFDF8" />
        <circle cx="40" cy="42" r="20" fill="#FBE3D6" />
        <path d="M33 42l5 5 10-10" stroke="#B4552A" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="72" y="30" width="84" height="10" rx="5" fill="#133A38" />
        <rect x="72" y="48" width="58" height="8" rx="4" fill="#E4DDD0" />
      </g>
      <g className="h-dog" transform="translate(150 120)">
        <ellipse cx="120" cy="270" rx="120" ry="14" fill="#0c2423" opacity=".25" />
        <path d="M40 260 C30 190 60 150 120 150 C180 150 210 190 200 260 Z" fill="#E9B872" />
        <ellipse cx="120" cy="250" rx="46" ry="30" fill="#F6D6A4" />
        <ellipse cx="62" cy="88" rx="26" ry="50" transform="rotate(18 62 88)" fill="#B9874E" />
        <ellipse cx="178" cy="88" rx="26" ry="50" transform="rotate(-18 178 88)" fill="#B9874E" />
        <ellipse cx="120" cy="96" rx="64" ry="66" fill="#E9B872" />
        <ellipse cx="120" cy="128" rx="34" ry="27" fill="#F6D6A4" />
        <g className="h-eyes"><circle cx="96" cy="88" r="8" fill="#1F2A2A" /><circle cx="144" cy="88" r="8" fill="#1F2A2A" />
          <circle cx="98.5" cy="85.5" r="2.4" fill="#fff" /><circle cx="146.5" cy="85.5" r="2.4" fill="#fff" /></g>
        <ellipse cx="120" cy="116" rx="12" ry="8.5" fill="#1F2A2A" />
        <path d="M120 124v8 M120 132q-10 9-19 2 M120 132q10 9 19 2" stroke="#1F2A2A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path className="h-tongue" d="M113 137 q7 14 14 0 Z" fill="#E77B6B" />
        <rect x="84" y="152" width="72" height="14" rx="7" fill="#E9895A" />
        <circle cx="120" cy="172" r="9" fill="#F0A77E" stroke="#B4552A" strokeWidth="2" />
      </g>
      <g className="h-cat" transform="translate(70 170)">
        <path d="M30 150 C22 110 40 86 72 86 C104 86 122 110 114 150 Z" fill="#7C8A92" />
        <path className="h-tail" d="M110 140 C150 140 150 90 130 80" stroke="#7C8A92" strokeWidth="12" fill="none" strokeLinecap="round" />
        <path d="M38 52 L44 14 L66 36 Z" fill="#7C8A92" /><path d="M106 52 L100 14 L78 36 Z" fill="#7C8A92" />
        <path d="M44 44 L47 24 L58 36 Z" fill="#F4B9A8" /><path d="M100 44 L97 24 L86 36 Z" fill="#F4B9A8" />
        <circle cx="72" cy="62" r="36" fill="#7C8A92" />
        <ellipse cx="58" cy="58" rx="5" ry="6.5" fill="#1F2A2A" /><ellipse cx="86" cy="58" rx="5" ry="6.5" fill="#1F2A2A" />
        <path d="M68 70h8l-4 4.5Z" fill="#D9776A" />
        <path d="M40 70h16M40 77l16-2.5M104 70H88M104 77l-16-2.5" stroke="#4B565C" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Arte de la tarjeta de bienvenida del inicio. */
export function WelcomeArt() {
  return (
    <svg viewBox="0 0 170 120" aria-hidden="true">
      <circle cx="110" cy="62" r="52" fill="#1D5E56" /><circle cx="34" cy="30" r="6" fill="#F0A77E" /><circle cx="158" cy="18" r="4" fill="#B9D3CE" />
      <g transform="translate(58 18) scale(1.3)"><PetFace especie="Perro" color="#E9B872" /></g>
      <g transform="translate(12 52) scale(.95)"><PetFace especie="Gato" color="#9AA6AD" /></g>
    </svg>
  );
}

export function EmptyArt() {
  return (
    <svg viewBox="0 0 160 120" width="160" height="120" className="empty-svg" aria-hidden="true">
      <ellipse cx="80" cy="108" rx="56" ry="7" fill="#E4DDD0" />
      <rect x="38" y="22" width="84" height="78" rx="14" fill="#FFFDF8" stroke="#E4DDD0" strokeWidth="2" />
      <rect x="52" y="40" width="44" height="8" rx="4" fill="#DCEDEA" />
      <rect x="52" y="56" width="56" height="8" rx="4" fill="#F1ECE4" />
      <rect x="52" y="72" width="34" height="8" rx="4" fill="#F1ECE4" />
      <g fill="#E9895A" opacity=".85"><ellipse cx="118" cy="26" rx="4" ry="5" /><ellipse cx="128" cy="20" rx="4" ry="5" /><ellipse cx="138" cy="26" rx="4" ry="5" /><path d="M128 30c-6 0-9 5-9 8 0 2.5 2 3.4 4 3.4 2 0 3-1 5-1s3 1 5 1c2 0 4-.9 4-3.4 0-3-3-8-9-8z" /></g>
    </svg>
  );
}
