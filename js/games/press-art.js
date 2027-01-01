/* The press photos in Stop the Press: one for each kind of story, drawn in ink and
   halftone dots with a touch of red. */
(() => {
  'use strict';
  const K = '#1D1A17', G = '#8C8376', L = '#C9BFAB', P = '#F6EFDF', R = '#D22B1F';
  const dots = (id, r, gap, c = K) => `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="${gap / 2}" cy="${gap / 2}" r="${r}" fill="${c}"/></pattern>`;
  const DEFS = `<defs>${dots('pr-a', 0.9, 5)}${dots('pr-b', 1.6, 5)}${dots('pr-c', 2.3, 5)}</defs>`;
  const eye = (x, y, r, dx = 0, dy = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${K}" stroke-width="3"/><circle cx="${x + dx}" cy="${y + dy}" r="${r * 0.45}" fill="${K}"/>`;
  const line = (d, w = 4, c = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Something solid, with dots down its shaded side.
  const solid = (d, fill, shade = 'pr-b', w = 4) => `<path d="${d}" fill="${fill}"/><path d="${d}" fill="url(#${shade})" opacity=".55"/><path d="${d}" fill="none" stroke="${K}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const plain = (d, fill, w = 4) => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const mic = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${plain('M-6 16h12l-3 74h-6Z', K, 2)}${solid('M-14 0a14 14 0 0 1 28 0v8a14 14 0 0 1-28 0Z', L, 'pr-c')}<path d="M-14 10h28v8h-28Z" fill="${R}" stroke="${K}" stroke-width="3"/></g>`;

  const DRAW = {
    // A penguin giving a press conference.
    animal: `${solid('M104 172c-8-30-4-66 4-88 6-20 20-32 38-32s32 12 38 32c8 22 12 58 4 88Z', '#4A443D', 'pr-c')}${plain('M120 172c-4-24-2-44 4-58 4-10 12-15 22-15s18 5 22 15c6 14 8 34 4 58Z', P, 3)}
      ${plain('M122 78c0-12 10-18 22-10 14-8 26-2 26 10 0 14-10 24-25 24s-23-10-23-24Z', P, 3)}${eye(134, 78, 9, 2, 1)}${eye(158, 78, 9, 2, 1)}${plain('M136 90l20 0-10 14Z', R, 3)}${solid('M106 104c-18 6-30 22-36 40 14 0 28-6 36-16Z', '#4A443D', 'pr-c')}${solid('M186 104c14-4 28-18 34-36-16-2-30 6-38 18Z', '#4A443D', 'pr-c')}
      ${mic(88, 128, 24)}${mic(204, 134, -24)}${mic(146, 146, 0)}`,
    // A bowl of something that's looking back.
    food: `${line('M112 46c-10-10 8-16-2-28M144 42c-10-10 8-16-2-28M176 46c-10-10 8-16-2-28', 5, G)}${solid('M62 92h166c0 40-26 64-56 68v10h-54v-10c-30-4-56-28-56-68Z', L, 'pr-b')}${plain('M54 80h182v15H54Z', P)}
      ${solid('M80 80c0-18 16-26 30-20 6-14 32-16 40-2 14-10 34-2 34 12 12-2 18 4 18 10Z', G, 'pr-b')}${eye(120, 66, 9, 1, -2)}${eye(146, 64, 9, 1, -2)}${line('M126 118q18 14 38 0', 5)}${plain('M212 26l8 4-32 54-10-4Z', L, 3)}${plain('M206 8c10-6 22 2 20 12s-14 16-20 10-8-16 0-22Z', L, 3)}<circle cx="96" cy="70" r="8" fill="${R}" stroke="${K}" stroke-width="3"/>`,
    // An astronaut planting a flag.
    space: `<circle cx="244" cy="40" r="25" fill="${L}"/><circle cx="244" cy="40" r="25" fill="url(#pr-b)" opacity=".5"/>${line('M212 52c20 6 52-8 66-24', 5, G)}<path d="M-10 150c50-22 110-26 160-18s100 4 160 14v60H-10Z" fill="${L}" stroke="${K}" stroke-width="4"/><ellipse cx="50" cy="164" rx="22" ry="6" fill="${G}"/><ellipse cx="244" cy="162" rx="28" ry="7" fill="${G}"/>
      ${solid('M102 100c0-10 8-16 18-16h36c10 0 18 6 18 16l4 34h-14v28h-22v-18h-8v18h-22v-28H98Z', P, 'pr-a')}<circle cx="138" cy="58" r="31" fill="${P}" stroke="${K}" stroke-width="4"/><rect x="114" y="42" width="48" height="33" rx="16" fill="${K}"/><path d="M122 54q6-7 15-7" stroke="${P}" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="122" y="98" width="32" height="18" rx="4" fill="${G}" stroke="${K}" stroke-width="3"/>
      ${line('M194 156V52', 5)}${plain('M194 54c16-8 24 8 44 0v32c-20 8-28-8-44 0Z', R)}${line('M172 106l22 4', 9, K)}`,
    // First place, by a nose.
    sport: `${solid('M108 28h84c0 46-10 74-32 80v18h20v14h-60v-14h20v-18c-22-6-32-34-32-80Z', L, 'pr-b')}${line('M108 40H82c0 30 12 44 34 46M192 40h26c0 30-12 44-34 46', 8)}${plain('M100 140h100v24H100Z', K)}<rect x="124" y="146" width="52" height="11" fill="${P}"/>
      <path d="M150 42l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z" fill="${R}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>${line('M60 26l14 12M48 62h18M240 26l-14 12M252 62h-18', 5, G)}`,
    // Lost, somewhere.
    place: `<path d="M-10 138c40-30 80-34 120-12s90 16 200-14v90H-10Z" fill="${G}"/><path d="M-10 138c40-30 80-34 120-12s90 16 200-14v90H-10Z" fill="url(#pr-b)" opacity=".5"/>${plain('M120 200c4-30 10-46 26-62h16c6 16 20 32 42 62Z', P, 3)}${plain('M143 24h12v136h-12Z', G)}
      ${plain('M86 34h104l18 15-18 15H86Z', P)}${plain('M214 74H110L92 89l18 15h104Z', R)}${plain('M90 112h84l14 12-14 12H90Z', L)}${line('M100 49h64M122 89h70M102 124h54', 5)}<path d="M40 40c4-14 24-14 28-2 14-2 18 16 4 18H34c-12-2-8-18 6-16Z" fill="${P}" stroke="${K}" stroke-width="3"/>`,
    // It works! Probably.
    invent: `${line('M146 12v-2M84 38l-10-8M212 38l10-8M66 88H52M242 88h-14', 6, R)}${solid('M148 24c34 0 56 24 56 54 0 22-14 32-20 46h-72c-6-14-20-24-20-46 0-30 22-54 56-54Z', P, 'pr-a')}${line('M130 122l-8-42 14 10 12-14 12 14 14-10-8 42', 4)}${solid('M116 126h64v12h-64ZM120 140h56v11h-56ZM130 153h36l-8 12h-20Z', L, 'pr-c')}${line('M110 72c2-16 12-26 26-30', 5, G)}`,
    // His Majesty was not told about the photographer.
    past: `${solid('M60 200c2-40 26-58 50-62h80c24 4 48 22 50 62Z', R, 'pr-b')}${plain('M96 144c16-16 36-6 54-4 18-2 38-12 54 4 4 16-10 26-24 22-10 10-20 6-30 0-10 6-20 10-30 0-14 4-28-6-24-22Z', P)}${solid('M108 74h84v36c0 26-18 40-42 40s-42-14-42-40Z', L, 'pr-a')}
      ${plain('M100 72l-8-46 26 20 32-32 32 32 26-20-8 46Z', G)}<path d="M100 60h100v13H100Z" fill="${R}" stroke="${K}" stroke-width="4"/><circle cx="150" cy="14" r="6" fill="${R}" stroke="${K}" stroke-width="3"/>${eye(132, 96, 9, 3, 2)}${eye(168, 96, 9, 3, 2)}${line('M120 82l20 3M180 82l-20 3', 5)}<path d="M150 120c-8-8-22-6-32 4 10 4 26 6 32 0 6 6 22 4 32 0-10-10-24-12-32-4Z" fill="${K}"/>`,
    // A star is caught on camera.
    fame: `<path d="M150 200L70-10h70ZM150 200L190-10h70Z" fill="${P}" opacity=".8"/><circle cx="150" cy="82" r="50" fill="${L}"/><circle cx="150" cy="82" r="50" fill="url(#pr-a)"/><circle cx="150" cy="82" r="50" fill="none" stroke="${K}" stroke-width="4"/>
      <path d="M96 74h108l-6 24c-4 12-34 14-40-2l-4-10h-8l-4 10c-6 16-36 14-40 2Z" fill="${K}"/>${line('M112 84l10-2M168 84l10-2', 5, P)}${line('M130 112q22 16 42-4', 5)}${solid('M92 200c2-38 24-58 58-58s56 20 58 58Z', '#4A443D', 'pr-c')}${plain('M150 148l-24-14v28ZM150 148l24-14v28Z', R)}
      ${[[40, 50], [262, 58], [36, 132], [266, 136]].map(([x, y]) => `<path d="M${x} ${y - 20}l5 15 15 5-15 5-5 15-5-15-15-5 15-5Z" fill="#fff" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`).join('')}`,
  };
  window.PRESS_ART = topic => `<svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${DEFS}<rect x="-300" y="-200" width="900" height="600" fill="#DDD3BE"/><circle cx="150" cy="86" r="104" fill="#EFE7D5"/><rect x="-300" y="-200" width="900" height="600" fill="url(#pr-a)" opacity=".5"/>${DRAW[topic] || DRAW.animal}</svg>`;
})();
