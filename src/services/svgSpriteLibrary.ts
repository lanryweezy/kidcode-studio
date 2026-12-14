/**
 * KidCode Studio - Built-in Crisp SVG Sprite Library & Sanitizer
 * Provides scalable, cross-platform vector sprites for games, apps, and offline AI fallback.
 */

export interface SVGSpriteAsset {
  id: string;
  name: string;
  category: 'hero' | 'creature' | 'vehicle' | 'item' | 'tile';
  keywords: string[];
  svg: string;
  dataUri: string;
}

/**
 * Strip dangerous tags/attributes from SVG strings so user and AI-generated SVGs are safe.
 */
export function sanitizeSvg(rawSvg: string): string {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  let cleaned = rawSvg.trim();

  // Extract first <svg ...>...</svg> block if wrapped in prose or markdown
  const match = cleaned.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return '';
  cleaned = match[0];

  // Remove script, foreignObject, iframe, object, embed, link, style imports
  cleaned = cleaned
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(iframe|object|embed|meta|link|applet)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(iframe|object|embed|meta|link|applet)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|xlink:href)\s*=\s*["']\s*(javascript:|data:text\/html)[^"']*["']/gi, '');

  // Ensure xmlns is present for standalone data URI rendering
  if (!/xmlns\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  return cleaned;
}

export function svgToDataUri(svg: string): string {
  const safe = sanitizeSvg(svg) || svg;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(safe)}`;
}

function makeSprite(
  id: string,
  name: string,
  category: SVGSpriteAsset['category'],
  keywords: string[],
  svg: string
): SVGSpriteAsset {
  return {
    id,
    name,
    category,
    keywords,
    svg,
    dataUri: svgToDataUri(svg),
  };
}

export const SVG_SPRITE_LIBRARY: SVGSpriteAsset[] = [
  makeSprite(
    'rocket',
    'Star Rocket',
    'hero',
    ['rocket', 'ship', 'space', 'spaceship', 'fly', 'launch'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M32 6c9 8 13 19 13 31H19c0-12 4-23 13-31z" fill="#f8fafc" stroke="#334155" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M32 6c5 5 8 10 10 16H22c2-6 5-11 10-16z" fill="#ef4444"/>
      <circle cx="32" cy="28" r="6" fill="#38bdf8" stroke="#1e293b" stroke-width="2.5"/>
      <circle cx="30" cy="26" r="2" fill="#e0f2fe"/>
      <path d="M19 32L10 43h10z" fill="#ef4444" stroke="#334155" stroke-width="2" stroke-linejoin="round"/>
      <path d="M45 32l9 11H44z" fill="#ef4444" stroke="#334155" stroke-width="2" stroke-linejoin="round"/>
      <rect x="24" y="37" width="16" height="5" rx="2" fill="#475569"/>
      <path d="M26 42l6 15 6-15z" fill="#f97316"/>
      <path d="M29 42l3 9 3-9z" fill="#fde047"/>
    </svg>`
  ),
  makeSprite(
    'robot',
    'Pixel Bot',
    'hero',
    ['robot', 'bot', 'mech', 'ai', 'cyber', 'android'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <line x1="32" y1="8" x2="32" y2="16" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
      <circle cx="32" cy="7" r="4" fill="#fbbf24" stroke="#334155" stroke-width="2"/>
      <rect x="16" y="16" width="32" height="22" rx="6" fill="#6366f1" stroke="#1e1b4b" stroke-width="2.5"/>
      <rect x="21" y="21" width="22" height="10" rx="3" fill="#0f172a"/>
      <circle cx="27" cy="26" r="2.8" fill="#38bdf8"/>
      <circle cx="37" cy="26" r="2.8" fill="#38bdf8"/>
      <rect x="26" y="34" width="12" height="2.5" rx="1.2" fill="#a5b4fc"/>
      <rect x="20" y="40" width="24" height="15" rx="4" fill="#818cf8" stroke="#1e1b4b" stroke-width="2.5"/>
      <circle cx="32" cy="47" r="3.5" fill="#fde047"/>
      <rect x="10" y="42" width="8" height="4" rx="2" fill="#6366f1" stroke="#1e1b4b" stroke-width="2"/>
      <rect x="46" y="42" width="8" height="4" rx="2" fill="#6366f1" stroke="#1e1b4b" stroke-width="2"/>
      <rect x="23" y="55" width="6" height="6" rx="2" fill="#334155"/>
      <rect x="35" y="55" width="6" height="6" rx="2" fill="#334155"/>
    </svg>`
  ),
  makeSprite(
    'astronaut',
    'Space Explorer',
    'hero',
    ['astronaut', 'explorer', 'space', 'kid', 'hero'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <circle cx="32" cy="23" r="15" fill="#f8fafc" stroke="#334155" stroke-width="2.5"/>
      <rect x="21" y="16" width="22" height="14" rx="7" fill="#0284c7" stroke="#1e293b" stroke-width="2"/>
      <path d="M25 20c3-2 7-2 10 0" stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <rect x="20" y="38" width="24" height="16" rx="6" fill="#f1f5f9" stroke="#334155" stroke-width="2.5"/>
      <rect x="26" y="42" width="12" height="7" rx="2" fill="#7c3aed"/>
      <circle cx="29" cy="45.5" r="1.5" fill="#fde047"/>
      <circle cx="35" cy="45.5" r="1.5" fill="#34d399"/>
      <rect x="22" y="53" width="7" height="7" rx="3" fill="#475569"/>
      <rect x="35" y="53" width="7" height="7" rx="3" fill="#475569"/>
    </svg>`
  ),
  makeSprite(
    'cat-coder',
    'Coder Cat',
    'hero',
    ['cat', 'kitten', 'pet', 'animal', 'orange', 'cute'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M16 26L14 10l12 9z" fill="#fb923c" stroke="#7c2d12" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M48 26l2-16-12 9z" fill="#fb923c" stroke="#7c2d12" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="32" cy="34" r="18" fill="#fb923c" stroke="#7c2d12" stroke-width="2.5"/>
      <circle cx="25" cy="31" r="3" fill="#1e293b"/>
      <circle cx="39" cy="31" r="3" fill="#1e293b"/>
      <circle cx="26" cy="30" r="1" fill="#ffffff"/>
      <circle cx="40" cy="30" r="1" fill="#ffffff"/>
      <polygon points="32,35 29,39 35,39" fill="#f43f5e"/>
      <path d="M27 42q5 4 10 0" stroke="#7c2d12" stroke-width="2" fill="none" stroke-linecap="round"/>
      <line x1="12" y1="35" x2="21" y2="36" stroke="#7c2d12" stroke-width="2" stroke-linecap="round"/>
      <line x1="12" y1="40" x2="21" y2="39" stroke="#7c2d12" stroke-width="2" stroke-linecap="round"/>
      <line x1="52" y1="35" x2="43" y2="36" stroke="#7c2d12" stroke-width="2" stroke-linecap="round"/>
      <line x1="52" y1="40" x2="43" y2="39" stroke="#7c2d12" stroke-width="2" stroke-linecap="round"/>
    </svg>`
  ),
  makeSprite(
    'knight',
    'Pixel Knight',
    'hero',
    ['knight', 'hero', 'shield', 'castle', 'rpg', 'adventure'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M26 7h12l-3 8h-6z" fill="#ef4444"/>
      <rect x="19" y="14" width="26" height="22" rx="8" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/>
      <rect x="23" y="21" width="18" height="6" rx="2" fill="#1e293b"/>
      <circle cx="28" cy="24" r="1.8" fill="#38bdf8"/>
      <circle cx="36" cy="24" r="1.8" fill="#38bdf8"/>
      <rect x="20" y="37" width="24" height="17" rx="5" fill="#94a3b8" stroke="#334155" stroke-width="2.5"/>
      <path d="M44 34h10v13c0 5-5 8-5 8s-5-3-5-8V34z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="2"/>
      <path d="M49 38v11M45 43h8" stroke="#fde047" stroke-width="2"/>
      <rect x="22" y="54" width="7" height="6" rx="2" fill="#475569"/>
      <rect x="35" y="54" width="7" height="6" rx="2" fill="#475569"/>
    </svg>`
  ),
  makeSprite(
    'wizard',
    'Code Wizard',
    'hero',
    ['wizard', 'magic', 'mage', 'hat', 'wand', 'fantasy'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <polygon points="32,4 16,26 48,26" fill="#7c3aed" stroke="#2e1065" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="32" cy="26" rx="20" ry="5" fill="#6d28d9" stroke="#2e1065" stroke-width="2.5"/>
      <polygon points="32,12 34,17 39,17 35,20 36,24 32,21 28,24 29,20 25,17 30,17" fill="#fde047"/>
      <circle cx="32" cy="36" r="11" fill="#fde68a" stroke="#78350f" stroke-width="2"/>
      <circle cx="28" cy="35" r="2" fill="#1e293b"/>
      <circle cx="36" cy="35" r="2" fill="#1e293b"/>
      <path d="M22 46h20l4 13H18z" fill="#7c3aed" stroke="#2e1065" stroke-width="2.5" stroke-linejoin="round"/>
    </svg>`
  ),
  makeSprite(
    'ninja',
    'Swift Ninja',
    'hero',
    ['ninja', 'fast', 'runner', 'parkour', 'stealth'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <circle cx="32" cy="25" r="14" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="18" y="18" width="28" height="5" fill="#ef4444"/>
      <rect x="21" y="22" width="22" height="8" rx="3" fill="#fed7aa"/>
      <circle cx="27" cy="26" r="2.2" fill="#0f172a"/>
      <circle cx="37" cy="26" r="2.2" fill="#0f172a"/>
      <rect x="20" y="39" width="24" height="16" rx="6" fill="#334155" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="20" y="45" width="24" height="4" fill="#ef4444"/>
      <rect x="22" y="55" width="7" height="6" rx="2" fill="#0f172a"/>
      <rect x="35" y="55" width="7" height="6" rx="2" fill="#0f172a"/>
    </svg>`
  ),
  makeSprite(
    'slime',
    'Bouncy Slime',
    'creature',
    ['slime', 'monster', 'enemy', 'blob', 'green', 'creature'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M10 46c0-17 10-30 22-30s22 13 22 30c0 6-6 9-22 9s-22-3-22-9z" fill="#22c55e" stroke="#14532d" stroke-width="2.5"/>
      <ellipse cx="22" cy="28" rx="5" ry="3" fill="#86efac" opacity="0.7" transform="rotate(-25 22 28)"/>
      <circle cx="24" cy="38" r="3.5" fill="#0f172a"/>
      <circle cx="40" cy="38" r="3.5" fill="#0f172a"/>
      <circle cx="25" cy="37" r="1.2" fill="#ffffff"/>
      <circle cx="41" cy="37" r="1.2" fill="#ffffff"/>
      <path d="M27 45q5 4 10 0" stroke="#14532d" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </svg>`
  ),
  makeSprite(
    'ufo',
    'Alien Saucer',
    'creature',
    ['ufo', 'alien', 'enemy', 'space', 'saucer'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M20 30c0-9 5-15 12-15s12 6 12 15z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2.5"/>
      <ellipse cx="32" cy="34" rx="24" ry="9" fill="#94a3b8" stroke="#1e293b" stroke-width="2.5"/>
      <circle cx="18" cy="34" r="3" fill="#fde047"/>
      <circle cx="32" cy="37" r="3" fill="#f43f5e"/>
      <circle cx="46" cy="34" r="3" fill="#34d399"/>
      <path d="M22 43l-5 14h30l-5-14z" fill="#38bdf8" opacity="0.3"/>
    </svg>`
  ),
  makeSprite(
    'dragon',
    'Friendly Dragon',
    'creature',
    ['dragon', 'boss', 'dino', 'dinosaur', 'creature', 'fire'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M10 30L4 18l16 6z" fill="#f59e0b" stroke="#78350f" stroke-width="2" stroke-linejoin="round"/>
      <path d="M54 30l6-12-16 6z" fill="#f59e0b" stroke="#78350f" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="32" cy="38" rx="18" ry="16" fill="#10b981" stroke="#064e3b" stroke-width="2.5"/>
      <ellipse cx="32" cy="43" rx="10" ry="9" fill="#fde68a"/>
      <circle cx="24" cy="31" r="3.5" fill="#fef08a" stroke="#064e3b" stroke-width="1.5"/>
      <circle cx="40" cy="31" r="3.5" fill="#fef08a" stroke="#064e3b" stroke-width="1.5"/>
      <circle cx="24" cy="31" r="1.6" fill="#0f172a"/>
      <circle cx="40" cy="31" r="1.6" fill="#0f172a"/>
      <path d="M24 19l4-8 4 7 4-7 4 8" fill="#ef4444" stroke="#7f1d1d" stroke-width="2" stroke-linejoin="round"/>
    </svg>`
  ),
  makeSprite(
    'ghost',
    'Friendly Ghost',
    'creature',
    ['ghost', 'phantom', 'spooky', 'enemy', 'maze'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M14 34c0-12 8-22 18-22s18 10 18 22v20l-6-5-6 5-6-5-6 5-6-5-6 5z" fill="#e0e7ff" stroke="#4338ca" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="25" cy="30" r="4" fill="#1e1b4b"/>
      <circle cx="39" cy="30" r="4" fill="#1e1b4b"/>
      <circle cx="26" cy="29" r="1.4" fill="#ffffff"/>
      <circle cx="40" cy="29" r="1.4" fill="#ffffff"/>
      <ellipse cx="32" cy="39" rx="4" ry="3" fill="#6366f1"/>
    </svg>`
  ),
  makeSprite(
    'race-car',
    'Turbo Racer',
    'vehicle',
    ['car', 'racer', 'racing', 'vehicle', 'drive', 'speed'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M10 38l6-12h28l10 12v8H10z" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M20 26l5-8h14l5 8z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/>
      <rect x="8" y="34" width="6" height="4" rx="1" fill="#fde047"/>
      <rect x="50" y="36" width="5" height="4" rx="1" fill="#fb923c"/>
      <circle cx="20" cy="47" r="7" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
      <circle cx="20" cy="47" r="3" fill="#cbd5e1"/>
      <circle cx="46" cy="47" r="7" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
      <circle cx="46" cy="47" r="3" fill="#cbd5e1"/>
    </svg>`
  ),
  makeSprite(
    'submarine',
    'Ocean Sub',
    'vehicle',
    ['submarine', 'sub', 'ocean', 'underwater', 'boat', 'vehicle'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M30 14h8v10h-8z" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
      <rect x="33" y="10" width="8" height="4" rx="2" fill="#475569"/>
      <ellipse cx="34" cy="36" rx="22" ry="13" fill="#fbbf24" stroke="#78350f" stroke-width="2.5"/>
      <circle cx="26" cy="36" r="5" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/>
      <circle cx="40" cy="36" r="5" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/>
      <path d="M12 36L5 29v14z" fill="#f97316" stroke="#7c2d12" stroke-width="2" stroke-linejoin="round"/>
    </svg>`
  ),
  makeSprite(
    'coin',
    'Gold Coin',
    'item',
    ['coin', 'gold', 'money', 'collect', 'score', 'reward'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="22" fill="#fbbf24" stroke="#b45309" stroke-width="3"/>
      <circle cx="32" cy="32" r="16" fill="#fde047" stroke="#d97706" stroke-width="2"/>
      <polygon points="32,20 35,28 43,28 37,33 39,41 32,36 25,41 27,33 21,28 29,28" fill="#f59e0b"/>
    </svg>`
  ),
  makeSprite(
    'star',
    'Power Star',
    'item',
    ['star', 'powerup', 'bonus', 'win', 'shine'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <polygon points="32,6 39,23 58,24 43,36 48,55 32,44 16,55 21,36 6,24 25,23" fill="#fde047" stroke="#d97706" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="27" cy="30" r="2.2" fill="#78350f"/>
      <circle cx="37" cy="30" r="2.2" fill="#78350f"/>
    </svg>`
  ),
  makeSprite(
    'gem',
    'Crystal Gem',
    'item',
    ['gem', 'diamond', 'crystal', 'treasure', 'jewel'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <polygon points="20,12 44,12 56,26 32,54 8,26" fill="#38bdf8" stroke="#0369a1" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="20,12 44,12 38,26 26,26" fill="#bae6fd"/>
      <polygon points="26,26 38,26 32,54" fill="#0284c7"/>
    </svg>`
  ),
  makeSprite(
    'heart',
    'Health Heart',
    'item',
    ['heart', 'health', 'life', 'heal', 'hp'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M32 54C18 44 8 34 8 22c0-7 5-12 12-12 5 0 9 3 12 7 3-4 7-7 12-7 7 0 12 5 12 12 0 12-10 22-24 32z" fill="#f43f5e" stroke="#881337" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M18 20c0-3 2-5 5-5" stroke="#fecdd3" stroke-width="3" stroke-linecap="round" fill="none"/>
    </svg>`
  ),
  makeSprite(
    'trophy',
    'Victory Trophy',
    'item',
    ['trophy', 'win', 'victory', 'goal', 'cup'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <path d="M18 12h28v14c0 9-6 15-14 15s-14-6-14-15V12z" fill="#fbbf24" stroke="#92400e" stroke-width="2.5"/>
      <path d="M18 16H10c0 9 4 13 8 13" fill="none" stroke="#92400e" stroke-width="2.5"/>
      <path d="M46 16h8c0 9-4 13-8 13" fill="none" stroke="#92400e" stroke-width="2.5"/>
      <rect x="28" y="41" width="8" height="8" fill="#d97706" stroke="#92400e" stroke-width="2"/>
      <rect x="20" y="49" width="24" height="7" rx="2" fill="#78350f"/>
    </svg>`
  ),
  makeSprite(
    'grass-tile',
    'Grass Block',
    'tile',
    ['grass', 'ground', 'tile', 'platform', 'earth'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="2" y="2" width="60" height="60" rx="6" fill="#92400e" stroke="#451a03" stroke-width="3"/>
      <rect x="2" y="2" width="60" height="20" rx="6" fill="#22c55e" stroke="#14532d" stroke-width="3"/>
      <rect x="14" y="32" width="10" height="8" rx="2" fill="#78350f"/>
      <rect x="38" y="40" width="12" height="10" rx="2" fill="#78350f"/>
    </svg>`
  ),
  makeSprite(
    'brick-tile',
    'Brick Wall',
    'tile',
    ['brick', 'wall', 'block', 'tile', 'stone'],
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect x="2" y="2" width="60" height="60" rx="4" fill="#dc2626" stroke="#7f1d1d" stroke-width="3"/>
      <line x1="2" y1="22" x2="62" y2="22" stroke="#fecaca" stroke-width="3"/>
      <line x1="2" y1="42" x2="62" y2="42" stroke="#fecaca" stroke-width="3"/>
      <line x1="32" y1="2" x2="32" y2="22" stroke="#fecaca" stroke-width="3"/>
      <line x1="18" y1="22" x2="18" y2="42" stroke="#fecaca" stroke-width="3"/>
      <line x1="46" y1="22" x2="46" y2="42" stroke="#fecaca" stroke-width="3"/>
      <line x1="32" y1="42" x2="32" y2="62" stroke="#fecaca" stroke-width="3"/>
    </svg>`
  ),
];

export function getSpriteById(id: string): SVGSpriteAsset | undefined {
  return SVG_SPRITE_LIBRARY.find((s) => s.id === id);
}

/**
 * Match a kid's natural-language sprite description to a crisp built-in SVG sprite,
 * or generate a procedural themed geometric SVG badge if no keyword matches.
 */
export function generateFallbackSvgSprite(description: string): string {
  const lower = (description || '').toLowerCase();
  for (const sprite of SVG_SPRITE_LIBRARY) {
    if (sprite.keywords.some((kw) => lower.includes(kw)) || lower.includes(sprite.name.toLowerCase())) {
      return sprite.dataUri;
    }
  }

  // Deterministic colorful geometric character fallback based on description hash
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = ((hash << 5) - hash + lower.charCodeAt(i)) | 0;
  }
  const palette = ['#7c3aed', '#2563eb', '#059669', '#ea580c', '#db2777', '#0891b2'];
  const primary = palette[Math.abs(hash) % palette.length];
  const accent = palette[(Math.abs(hash) + 2) % palette.length];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect x="10" y="10" width="44" height="44" rx="14" fill="${primary}" stroke="#1e293b" stroke-width="3"/>
    <circle cx="24" cy="28" r="4.5" fill="#ffffff"/>
    <circle cx="40" cy="28" r="4.5" fill="#ffffff"/>
    <circle cx="25" cy="28" r="2.2" fill="#0f172a"/>
    <circle cx="41" cy="28" r="2.2" fill="#0f172a"/>
    <path d="M23 41q9 7 18 0" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="32" cy="10" r="5" fill="${accent}" stroke="#1e293b" stroke-width="2"/>
  </svg>`;

  return svgToDataUri(svg);
}
