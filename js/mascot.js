export const BUDDIES = [
  { id: 'ribbon_kitty', name: 'Mimi the Ribbon Kitty', cost: 0, desc: 'Sweet pastel kitty with a signature pink bow!' },
  { id: 'koala', name: 'Kip the Koala', cost: 0, desc: 'Chill eucalyptus fan who loves steady practice!' },
  { id: 'quokka', name: 'Pip the Quokka', cost: 0, desc: 'Always smiling and cheering you on!' },
  { id: 'floppy_bunny', name: 'Mochi the Cloud Pup', cost: 30, desc: 'Fluffy sky-blue buddy with big floppy ears!' },
  { id: 'berry_bunny', name: 'Berry the Hooded Bunny', cost: 45, desc: 'Cozy strawberry hood and sweet daisy charm!' },
  { id: 'roo', name: 'Ruby the Roo', cost: 50, desc: 'Bounces through tricky times tables!' },
  { id: 'pudding_pup', name: 'Pudding the Beret Pup', cost: 60, desc: 'Golden buttercream pup in a caramel beret!' },
  { id: 'platypus', name: 'Perry the Platypus', cost: 80, desc: 'Clever Aussie puzzle solver!' },
  { id: 'starry_imp', name: 'Lulu the Starry Imp', cost: 90, desc: 'Cheeky lavender hood with a sparkling star!' },
  { id: 'wombat', name: 'Wally the Wombat', cost: 120, desc: 'Super strong and unstoppable!' }
];

export const HATS = [
  { id: 'none', name: 'No Hat', icon: '✨', cost: 0, desc: 'Natural cute look' },
  { id: 'sunnies', name: 'Cool Sunnies', icon: '🕶️', cost: 30, desc: 'Ready for the Aussie sun' },
  { id: 'bowtie', name: 'Dapper Bow Tie', icon: '🎀', cost: 35, desc: 'Fancy maths superstar' },
  { id: 'party', name: 'Party Hat', icon: '🥳', cost: 40, desc: 'Every drill is a celebration!' },
  { id: 'bucket', name: 'Aussie Bucket Hat', icon: '👒', cost: 50, desc: 'Green & gold champion' },
  { id: 'crown', name: 'Royal Crown', icon: '👑', cost: 80, desc: 'King or Queen of Tables' },
  { id: 'wizard', name: 'Maths Wizard Hat', icon: '🧙', cost: 100, desc: 'Magical multiplication power' }
];

export const BADGES = [
  { id: 'first_drill', name: 'First Steps', icon: '🌱', desc: 'Complete your very first drill' },
  { id: 'perfect_sheet', name: '100% Hero', icon: '💯', desc: 'Finish a drill with 100% first-try accuracy' },
  { id: 'streak_3', name: '3-Day Streak', icon: '🔥', desc: 'Practise 3 days in a row' },
  { id: 'streak_7', name: 'Week Warrior', icon: '⚡', desc: 'Practise 7 days in a row' },
  { id: 'drills_5', name: 'Kumon Kid', icon: '📝', desc: 'Complete 5 drills total' },
  { id: 'drills_15', name: 'Practice Pro', icon: '🏅', desc: 'Complete 15 drills total' },
  { id: 'speed_star', name: 'Speedy Mate', icon: '🚀', desc: 'Finish a 20-question drill in under 60 seconds' },
  { id: 'table_master', name: 'Table Master', icon: '🌟', desc: 'Earn 3 stars on any times table' }
];

export function renderMascotSVG(buddy = 'ribbon_kitty', hat = 'none', mood = 'happy') {
  const palettes = {
    koala: { fur: '#9aa7b0', inner: '#cfd8dc', belly: '#eceff1', nose: '#37474f', outline: '#263238' },
    quokka: { fur: '#c68b59', inner: '#e6be9a', belly: '#f5dfc8', nose: '#4e342e', outline: '#263238' },
    roo: { fur: '#d97b43', inner: '#f2b880', belly: '#fbe2c4', nose: '#4e342e', outline: '#263238' },
    platypus: { fur: '#5d8a8a', inner: '#8eb5b5', belly: '#c9e0e0', nose: '#f4a261', outline: '#263238' },
    wombat: { fur: '#8d6e63', inner: '#bcaaa4', belly: '#d7ccc8', nose: '#3e2723', outline: '#263238' },
    // Sanrio-inspired pastel kawaii buddies
    ribbon_kitty: { fur: '#ffffff', inner: '#ffd6e7', belly: '#fff5f9', nose: '#ffca28', outline: '#3b2f38' },
    floppy_bunny: { fur: '#ffffff', inner: '#d4f1ff', belly: '#f2fbff', nose: '#81d4fa', outline: '#37475a' },
    berry_bunny: { fur: '#ff9ebb', inner: '#ffe5ee', belly: '#ffffff', nose: '#ffca28', outline: '#4a2b36' },
    pudding_pup: { fur: '#ffe699', inner: '#fff5cc', belly: '#fff9e6', nose: '#6d4c41', outline: '#4e342e' },
    starry_imp: { fur: '#b39ddb', inner: '#ede7f6', belly: '#ffffff', nose: '#f48fb1', outline: '#362b47' }
  };
  const p = palettes[buddy] || palettes.koala;
  const isKawaii = ['ribbon_kitty', 'floppy_bunny', 'berry_bunny', 'pudding_pup', 'starry_imp'].includes(buddy);

  // Ears / Hood back layer
  let ears = '';
  let headOverlay = '';
  let extraFace = '';

  if (buddy === 'koala') {
    ears = `
      <circle cx="24" cy="42" r="18" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <circle cx="24" cy="42" r="10" fill="${p.inner}"/>
      <circle cx="96" cy="42" r="18" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <circle cx="96" cy="42" r="10" fill="${p.inner}"/>
    `;
  } else if (buddy === 'roo') {
    ears = `
      <ellipse cx="34" cy="24" rx="10" ry="22" transform="rotate(-18 34 24)" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <ellipse cx="34" cy="25" rx="5" ry="13" transform="rotate(-18 34 25)" fill="${p.inner}"/>
      <ellipse cx="86" cy="24" rx="10" ry="22" transform="rotate(18 86 24)" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <ellipse cx="86" cy="25" rx="5" ry="13" transform="rotate(18 86 25)" fill="${p.inner}"/>
    `;
  } else if (buddy === 'platypus') {
    ears = '';
  } else if (buddy === 'ribbon_kitty') {
    ears = `
      <path d="M27 52 L24 22 L50 38 Z" fill="${p.fur}" stroke="${p.outline}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M31 46 L29 29 L44 39 Z" fill="${p.inner}"/>
      <path d="M93 52 L96 22 L70 38 Z" fill="${p.fur}" stroke="${p.outline}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M89 46 L91 29 L76 39 Z" fill="${p.inner}"/>
    `;
    // Iconic side pink bow + cute whiskers
    headOverlay = `
      <g transform="translate(81, 34) rotate(18)">
        <ellipse cx="-9" cy="0" rx="9" ry="7" fill="#ff5c93" stroke="${p.outline}" stroke-width="2.5"/>
        <ellipse cx="9" cy="0" rx="9" ry="7" fill="#ff5c93" stroke="${p.outline}" stroke-width="2.5"/>
        <circle cx="0" cy="0" r="4.5" fill="#ff85b1" stroke="${p.outline}" stroke-width="2.5"/>
      </g>
    `;
    extraFace = `
      <line x1="16" y1="65" x2="29" y2="67" stroke="${p.outline}" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="15" y1="74" x2="29" y2="74" stroke="${p.outline}" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="18" y1="83" x2="30" y2="80" stroke="${p.outline}" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="104" y1="65" x2="91" y2="67" stroke="${p.outline}" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="105" y1="74" x2="91" y2="74" stroke="${p.outline}" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="102" y1="83" x2="90" y2="80" stroke="${p.outline}" stroke-width="2.6" stroke-linecap="round"/>
    `;
  } else if (buddy === 'floppy_bunny') {
    ears = `
      <ellipse cx="18" cy="70" rx="16" ry="11" transform="rotate(-18 18 70)" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <ellipse cx="18" cy="72" rx="9" ry="5" transform="rotate(-18 18 72)" fill="${p.inner}"/>
      <ellipse cx="102" cy="70" rx="16" ry="11" transform="rotate(18 102 70)" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <ellipse cx="102" cy="72" rx="9" ry="5" transform="rotate(18 102 72)" fill="${p.inner}"/>
    `;
    headOverlay = `
      <path d="M54 33 Q60 22 68 32" fill="none" stroke="${p.outline}" stroke-width="2.8" stroke-linecap="round"/>
    `;
  } else if (buddy === 'berry_bunny') {
    ears = `
      <ellipse cx="38" cy="24" rx="11" ry="21" transform="rotate(-12 38 24)" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <ellipse cx="82" cy="24" rx="11" ry="21" transform="rotate(12 82 24)" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
    `;
    // Inner white face oval inside the pink hood + cute daisy
    headOverlay = `
      <ellipse cx="60" cy="72" rx="28" ry="24" fill="#ffffff" stroke="${p.outline}" stroke-width="2.4"/>
      <g transform="translate(86, 40)">
        <circle cx="0" cy="-6" r="4.5" fill="#fff" stroke="${p.outline}" stroke-width="2"/>
        <circle cx="6" cy="0" r="4.5" fill="#fff" stroke="${p.outline}" stroke-width="2"/>
        <circle cx="0" cy="6" r="4.5" fill="#fff" stroke="${p.outline}" stroke-width="2"/>
        <circle cx="-6" cy="0" r="4.5" fill="#fff" stroke="${p.outline}" stroke-width="2"/>
        <circle cx="0" cy="0" r="3.5" fill="#ffd54f"/>
      </g>
    `;
  } else if (buddy === 'pudding_pup') {
    ears = `
      <ellipse cx="22" cy="68" rx="12" ry="19" transform="rotate(14 22 68)" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <ellipse cx="98" cy="68" rx="12" ry="19" transform="rotate(-14 98 68)" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
    `;
    // Signature caramel beret (shown if no other hat is equipped)
    if (hat === 'none') {
      headOverlay = `
        <ellipse cx="60" cy="34" rx="22" ry="9" fill="#6d4c41" stroke="${p.outline}" stroke-width="2.8"/>
        <path d="M58 25 L62 19" stroke="#6d4c41" stroke-width="4" stroke-linecap="round"/>
      `;
    }
  } else if (buddy === 'starry_imp') {
    ears = `
      <path d="M28 45 Q16 14 44 26 Z" fill="#4a3b5c" stroke="${p.outline}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M92 45 Q104 14 76 26 Z" fill="#4a3b5c" stroke="${p.outline}" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="24" cy="22" r="5" fill="#f48fb1" stroke="${p.outline}" stroke-width="2.2"/>
      <circle cx="96" cy="22" r="5" fill="#f48fb1" stroke="${p.outline}" stroke-width="2.2"/>
    `;
    headOverlay = `
      <ellipse cx="60" cy="73" rx="28" ry="23" fill="#ffffff" stroke="${p.outline}" stroke-width="2.4"/>
      <polygon points="60,39 62.5,45 69,45 64,49 66,55 60,51 54,55 56,49 51,45 57.5,45" fill="#f48fb1" stroke="${p.outline}" stroke-width="1.8"/>
    `;
  } else {
    ears = `
      <circle cx="30" cy="34" r="13" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <circle cx="30" cy="34" r="7" fill="${p.inner}"/>
      <circle cx="90" cy="34" r="13" fill="${p.fur}" stroke="${p.outline}" stroke-width="3"/>
      <circle cx="90" cy="34" r="7" fill="${p.inner}"/>
    `;
  }

  // Eye vertical placement (slightly lower for hooded kawaii characters)
  const eyeY = buddy === 'berry_bunny' || buddy === 'starry_imp' ? 70 : 62;
  const eyeLeft = isKawaii ? 42 : 44;
  const eyeRight = isKawaii ? 78 : 76;

  // Eyes based on mood
  let eyes = `
    <circle cx="${eyeLeft}" cy="${eyeY}" r="${isKawaii ? 4.8 : 5.5}" fill="${p.outline}"/>
    <circle cx="${eyeLeft + 1.6}" cy="${eyeY - 1.8}" r="1.8" fill="#fff"/>
    <circle cx="${eyeRight}" cy="${eyeY}" r="${isKawaii ? 4.8 : 5.5}" fill="${p.outline}"/>
    <circle cx="${eyeRight + 1.6}" cy="${eyeY - 1.8}" r="1.8" fill="#fff"/>
  `;
  if (mood === 'cheer') {
    eyes = `
      <path d="M${eyeLeft - 6} ${eyeY + 1} Q${eyeLeft} ${eyeY - 7} ${eyeLeft + 6} ${eyeY + 1}" fill="none" stroke="${p.outline}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M${eyeRight - 6} ${eyeY + 1} Q${eyeRight} ${eyeY - 7} ${eyeRight + 6} ${eyeY + 1}" fill="none" stroke="${p.outline}" stroke-width="3.2" stroke-linecap="round"/>
    `;
  } else if (mood === 'encourage') {
    eyes = `
      <circle cx="${eyeLeft}" cy="${eyeY}" r="${isKawaii ? 4.8 : 5.5}" fill="${p.outline}"/>
      <circle cx="${eyeLeft + 1.6}" cy="${eyeY - 1.8}" r="1.8" fill="#fff"/>
      <path d="M${eyeRight - 6} ${eyeY} Q${eyeRight} ${eyeY - 5} ${eyeRight + 6} ${eyeY}" fill="none" stroke="${p.outline}" stroke-width="3.2" stroke-linecap="round"/>
    `;
  }

  // Nose & Mouth
  let faceCenter = '';
  if (buddy === 'platypus') {
    faceCenter = `
      <ellipse cx="60" cy="74" rx="18" ry="11" fill="${p.nose}" stroke="${p.outline}" stroke-width="3"/>
      <circle cx="54" cy="70" r="1.8" fill="${p.outline}"/>
      <circle cx="66" cy="70" r="1.8" fill="${p.outline}"/>
      <path d="M51 77 Q60 83 69 77" fill="none" stroke="${p.outline}" stroke-width="2.6" stroke-linecap="round"/>
    `;
  } else if (buddy === 'koala') {
    faceCenter = `
      <ellipse cx="60" cy="68" rx="8.5" ry="11" fill="${p.nose}"/>
      <ellipse cx="57" cy="64" rx="2.5" ry="3.5" fill="rgba(255,255,255,0.28)"/>
      <path d="M51 82 Q60 90 69 82" fill="none" stroke="${p.outline}" stroke-width="3" stroke-linecap="round"/>
    `;
  } else if (isKawaii) {
    const ny = buddy === 'berry_bunny' || buddy === 'starry_imp' ? 76 : 69;
    const my = ny + 7;
    faceCenter = `
      <ellipse cx="60" cy="${ny}" rx="4.8" ry="3.4" fill="${p.nose}" stroke="${p.outline}" stroke-width="1.6"/>
      ${
        mood === 'cheer'
          ? `<path d="M53 ${my} Q60 ${my + 9} 67 ${my} Z" fill="#ff85a2" stroke="${p.outline}" stroke-width="2.2" stroke-linejoin="round"/>`
          : `<path d="M53 ${my} Q56.5 ${my + 4} 60 ${my} Q63.5 ${my + 4} 67 ${my}" fill="none" stroke="${p.outline}" stroke-width="2.5" stroke-linecap="round"/>`
      }
    `;
  } else {
    faceCenter = `
      <ellipse cx="60" cy="69" rx="7" ry="5" fill="${p.nose}"/>
      <path d="${mood === 'cheer' ? 'M48 79 Q60 92 72 79' : 'M50 79 Q60 88 70 79'}" fill="none" stroke="${p.outline}" stroke-width="3" stroke-linecap="round"/>
    `;
  }

  // Hat / Accessory overlay
  let accessory = '';
  if (hat === 'sunnies') {
    accessory = `
      <rect x="31" y="${eyeY - 8}" width="24" height="15" rx="6" fill="#263238" stroke="#ffc800" stroke-width="2.5"/>
      <rect x="65" y="${eyeY - 8}" width="24" height="15" rx="6" fill="#263238" stroke="#ffc800" stroke-width="2.5"/>
      <line x1="55" y1="${eyeY - 2}" x2="65" y2="${eyeY - 2}" stroke="#ffc800" stroke-width="3"/>
      <line x1="36" y1="${eyeY - 4}" x2="43" y2="${eyeY + 2}" stroke="rgba(255,255,255,0.45)" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="70" y1="${eyeY - 4}" x2="77" y2="${eyeY + 2}" stroke="rgba(255,255,255,0.45)" stroke-width="2.5" stroke-linecap="round"/>
    `;
  } else if (hat === 'party') {
    accessory = `
      <polygon points="60,4 42,35 78,35" fill="#ff7b54" stroke="#263238" stroke-width="3" stroke-linejoin="round"/>
      <line x1="49" y1="24" x2="71" y2="24" stroke="#ffc800" stroke-width="4"/>
      <circle cx="60" cy="6" r="6" fill="#ffc800" stroke="#263238" stroke-width="2.5"/>
    `;
  } else if (hat === 'bucket') {
    accessory = `
      <path d="M34 36 L40 16 Q60 12 80 16 L86 36 Z" fill="#2e7d32" stroke="#263238" stroke-width="3" stroke-linejoin="round"/>
      <rect x="37" y="27" width="46" height="6" fill="#ffc800"/>
      <ellipse cx="60" cy="36" rx="34" ry="7" fill="#388e3c" stroke="#263238" stroke-width="3"/>
    `;
  } else if (hat === 'crown') {
    accessory = `
      <polygon points="38,34 42,14 52,24 60,10 68,24 78,14 82,34" fill="#ffc800" stroke="#263238" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="60" cy="25" r="3" fill="#ff5252"/>
      <circle cx="48" cy="27" r="2.5" fill="#1cb0f6"/>
      <circle cx="72" cy="27" r="2.5" fill="#1cb0f6"/>
    `;
  } else if (hat === 'wizard') {
    accessory = `
      <polygon points="60,2 38,35 82,35" fill="#7e57c2" stroke="#263238" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="60" cy="35" rx="34" ry="7" fill="#5e35b1" stroke="#263238" stroke-width="3"/>
      <text x="54" y="28" font-size="14" fill="#ffc800">★</text>
    `;
  } else if (hat === 'bowtie') {
    accessory = `
      <polygon points="60,101 44,93 44,109" fill="#ff5252" stroke="#263238" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="60,101 76,93 76,109" fill="#ff5252" stroke="#263238" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="60" cy="101" r="4.5" fill="#ffc800" stroke="#263238" stroke-width="2.5"/>
    `;
  }

  const headFill = buddy === 'starry_imp' ? '#4a3b5c' : p.fur;
  const cheekY = buddy === 'berry_bunny' || buddy === 'starry_imp' ? 78 : 73;

  return `
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
      ${ears}
      <!-- Head -->
      <ellipse cx="60" cy="68" rx="38" ry="34" fill="${headFill}" stroke="${p.outline}" stroke-width="3"/>
      ${!isKawaii ? `<ellipse cx="60" cy="82" rx="22" ry="15" fill="${p.belly}" opacity="0.65"/>` : ''}
      ${headOverlay}
      <!-- Rosy cheeks -->
      <ellipse cx="35" cy="${cheekY}" rx="6.8" ry="4.2" fill="#ff8fab" opacity="${isKawaii ? '0.68' : '0.55'}"/>
      <ellipse cx="85" cy="${cheekY}" rx="6.8" ry="4.2" fill="#ff8fab" opacity="${isKawaii ? '0.68' : '0.55'}"/>
      ${eyes}
      ${faceCenter}
      ${extraFace}
      ${accessory}
    </svg>
  `;
}
