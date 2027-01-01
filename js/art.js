/* Box art: one picture per game, used on the main screen, each game's page and the
   open rooms list. Drawn on a 200 by 150 board, standing on the bottom edge. */
(() => {
  'use strict';
  const K = '#1B2340', W = '#FFFFFF', C = '#FFF1D6', CD = '#E3D0AC', Y = '#FFCC3E', YD = '#E5A51D', R = '#EA4F3B', RD = '#B9352A', O = '#FF8A3D', B = '#3E7BFA', BD = '#2650B8', G1 = '#C9D4E4', LIME = '#35C97C', S = '#A9D8F7', GR = '#3FA76A';
  const text = (x, y, size, fill, t, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" ${more}>${t}</text>`;
  const floor = (cx, rx, cy = 143) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${(rx * 0.12).toFixed(1)}" fill="#0B1030" opacity=".18"/>`;
  const star4 = (x, y, r, fill) => `<path d="M${x} ${y - r}c${r * 0.14} ${r * 0.7} ${r * 0.3} ${r * 0.86} ${r} ${r}c${-r * 0.7} ${r * 0.14} ${-r * 0.86} ${r * 0.3} ${-r} ${r}c${-r * 0.14} ${-r * 0.7} ${-r * 0.3} ${-r * 0.86} ${-r} ${-r}c${r * 0.7} ${-r * 0.14} ${r * 0.86} ${-r * 0.3} ${r} ${-r}Z" fill="${fill}"/>`;
  const burst = (x, y, r, n, inner, fill) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, q = i % 2 ? r * inner : r; d += `${i ? 'L' : 'M'}${(x + q * Math.sin(a)).toFixed(1)} ${(y - q * Math.cos(a)).toFixed(1)}`; } return `<path d="${d}Z" fill="${fill}"/>`; };
  const SUIT = {
    h: 'M0 10C-16-1-11-12-4-11-1.500-10.500 0-8 0-7 0-8 1.500-10.500 4-11 11-12 16-1 0 10Z',
    s: 'M0-11C15 0 9 9 2 5.500L4 11H-4L-2 5.500C-9 9-15 0 0-11Z',
    d: 'M0-11L8 0 0 11-8 0Z',
    c: 'M-1.800 3C-4 8-12 6-11 0-10.500-4-6-5-4-4-7-10-3-12 0-12s7 2 4 8c2-1 6.500 0 7 4 1 6-7 8-9.200 3L4 11H-4Z',
  };
  const suit = (k, x, y, s, fill) => `<path d="${SUIT[k]}" transform="translate(${x} ${y}) scale(${s})" fill="${fill}"/>`;
  const card = (x, y, r, w, h, inner, fill = W) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w / 2}" y="${-h / 2 + 5}" width="${w}" height="${h}" rx="10" fill="#0B1030" opacity=".22"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="10" fill="${fill}"/>${inner}</g>`;
  const tile = (x, y, fill, t, ink = K) => `<rect x="${x}" y="${y + 5}" width="43" height="43" rx="10" fill="#0B1030" opacity=".28"/><rect x="${x}" y="${y}" width="43" height="43" rx="10" fill="${fill}"/>${text(x + 21.5, y + 32, 30, ink, t)}`;
  const puck = (x, y, r, top, side, ring) => `<path d="M${x - r} ${y}v${r * 0.34}a${r} ${r * 0.34} 0 0 0 ${2 * r} 0v${-r * 0.34}Z" fill="${side}"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.34}" fill="${top}"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.66}" ry="${r * 0.21}" fill="none" stroke="${ring}" stroke-width="${r * 0.08}"/>`;
  const thing = (id, x, bottom, h) => { const a = (window.MEASURE_ART || {})[id]; return a ? `<g transform="translate(${x} ${bottom - h}) scale(${h / 100})">${a[1]}</g>` : ''; };

  const COVER = {
    fuse: () => `${floor(92, 56)}
      <path d="M126 46c8-26 40-28 43-6 1 9-4 14-10 17" fill="none" stroke="${C}" stroke-width="7" stroke-linecap="round"/>
      <rect x="106" y="34" width="32" height="22" rx="5" fill="#3B4672" transform="rotate(40 122 45)"/>
      <circle cx="92" cy="90" r="53" fill="${K}"/><path d="M54 74c5-14 15-23 28-26" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".35"/>
      ${burst(156, 62, 24, 9, 0.5, Y)}${burst(156, 62, 13, 8, 0.5, W)}
      ${text(92, 107, 48, W, 'TH')}`,
    lucky: () => `<g opacity=".16" fill="#fff">${Array.from({ length: 12 }, (_, i) => `<path d="M100 84L${88 + 0} -90h24Z" transform="rotate(${i * 30} 100 84)"/>`).join('')}</g>
      ${card(56, 98, -20, 58, 82, text(0, 17, 48, '#1E9E8A', '3'), C)}${card(145, 98, 20, 58, 82, text(0, 17, 48, O, '11'), C)}
      ${card(100, 82, 0, 74, 104, `<rect x="-30" y="-45" width="60" height="90" rx="7" fill="none" stroke="${Y}" stroke-width="5"/>${text(0, 27, 78, '#C92C78', '7')}`)}
      ${star4(34, 34, 13, Y)}${star4(170, 30, 10, Y)}${star4(152, 52, 6, W)}`,
    eights: () => `${card(62, 92, -17, 68, 96, `<rect x="-27" y="-41" width="54" height="82" rx="6" fill="${BD}"/><path d="M-27-27L27 27M-27 0L14 41M-14-41L27 0M27-27L-27 27M27 0L-14 41M14-41L-27 0" stroke="#5C8CFF" stroke-width="4"/>`)}
      ${card(116, 84, 9, 80, 112, `${text(0, 29, 82, K, '8')}${suit('h', -26, -40, 0.95, R)}${suit('s', 26, -40, 0.95, K)}${suit('d', -26, 41, 0.95, O)}${suit('c', 26, 41, 0.95, GR)}`)}`,
    loot: () => {
      const face = (c, x, y, r, w) => { const v = window.BLViews && window.BLViews.loot; return `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w / 2}" y="${-w * 0.7 + 5}" width="${w}" height="${w * 1.4}" rx="9" fill="#0B1030" opacity=".25"/>${v ? v.cardHtml(c).replace('<svg class="hfc"', `<svg class="hfc" x="${-w / 2}" y="${-w * 0.7}" width="${w}" height="${w * 1.4}"`) : ''}</g>`; };
      return `${face('H', 40, 98, -16, 62)}${face('C', 78, 90, -5, 68)}${face('R', 122, 84, 9, 74)}
      <path d="M178 32l17 32" stroke="${Y}" stroke-width="15" stroke-linecap="round"/>
      <path d="M184 44c-16-4-30 4-34 16-2 9 6 20 18 22 14 2 26-6 30-16Z" fill="${K}"/>
      <path d="M160 58L134 60M160 68L132 76M164 76L140 90M168 50L152 38" stroke="${K}" stroke-width="13" stroke-linecap="round"/><path d="M156 56q10-6 20-4" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".35" fill="none"/>`;
    },
    ships: () => `<circle cx="162" cy="34" r="17" fill="${Y}"/><path d="M96 30c-8-10-20-6-22-14 10-8 26-4 30 6Z" fill="#fff" opacity=".45"/>
      <path d="M52 78h92v26H52Z" fill="#7D8DAF"/><path d="M78 52h42v28H78Z" fill="${W}"/><path d="M78 72h42v8H78Z" fill="${G1}"/><path d="M84 58h9v7h-9ZM98 58h9v7h-9Z" fill="${K}"/><path d="M96 30h15v24H96Z" fill="${R}"/><path d="M96 30h15v7H96Z" fill="${K}"/><path d="M86 52V24" stroke="${K}" stroke-width="4"/><path d="M86 24l-20 6 20 7Z" fill="${Y}"/>
      <path d="M142 78a13 13 0 0 1 26 0Z" fill="#46547A"/><path d="M160 72L188 62" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M30 86a12 12 0 0 1 24 0Z" fill="#46547A"/><path d="M38 80L12 71" stroke="${K}" stroke-width="7" stroke-linecap="round"/>
      <path d="M6 86h190l-26 50H34Z" fill="#4A5980"/><path d="M6 86h190l-5 9H11Z" fill="${G1}"/><path d="M24 118h156l-10 18H34Z" fill="${RD}"/>${[56, 82, 108, 134].map(x => `<circle cx="${x}" cy="106" r="4.500" fill="${Y}"/>`).join('')}
      <path d="M-10 124q12-12 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0v40H-10Z" fill="${B}"/><path d="M-22 138q12-10 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0v30H-22Z" fill="${BD}"/>`,
    words: () => `<g transform="rotate(-5 100 84)">${[['B', '#4A25A8', 'rgba(255,255,255,.6)'], ['O', Y], ['L', '#4A25A8', 'rgba(255,255,255,.6)'], ['D', LIME]].map(([t, f, ink], i) => tile(8 + i * 47, 32, f, t, ink)).join('')}${['W', 'O', 'R', 'D'].map((t, i) => tile(8 + i * 47, 82, LIME, t)).join('')}</g>`,
    four: () => { const hole = (x, y, f) => `<circle cx="${x}" cy="${y}" r="16" fill="${f}"/>${f === '#1C3D9A' ? '' : `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="#0B1030" stroke-width="2.500" opacity=".2"/>`}`; return `
      <circle cx="59" cy="28" r="17" fill="${R}"/><circle cx="59" cy="28" r="10.500" fill="none" stroke="#0B1030" stroke-width="2.500" opacity=".2"/><path d="M44 2v10M59-4v8M74 2v10" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
      <path d="M8 66a12 12 0 0 1 12-12h160a12 12 0 0 1 12 12v90H8Z" fill="${B}"/><path d="M8 66a12 12 0 0 1 12-12h160a12 12 0 0 1 12 12v5a12 12 0 0 0-12-12H20A12 12 0 0 0 8 71Z" fill="#fff" opacity=".3"/>
      ${[['#1C3D9A', C, '#1C3D9A', R], [R, R, C, C]].map((row, r) => row.map((f, c) => hole(37 + c * 42, 82 + r * 41, f)).join('')).join('')}`; },
    chess: () => `<g>${Array.from({ length: 6 }, (_, i) => `<rect x="${-10 + i * 37}" y="122" width="37" height="30" fill="${i % 2 ? C : '#7C8FB8'}"/>`).join('')}</g><path d="M-10 122h230v4H-10Z" fill="#0B1030" opacity=".18"/>
      <g transform="translate(116 38) scale(2.250)"><g fill="${K}"><circle cx="22.500" cy="12.500" r="6"/><path d="M15.500 31c0-6 3.500-10.500 7-13 3.500 2.500 7 7 7 13z"/><rect x="11.500" y="31" width="22" height="6.600" rx="2.500"/></g></g>
      <g transform="translate(6 2) scale(3.250)"><path d="M13 37h19c.5-8 1.500-17-4-24l-1-5.500-2.500 3c-5.500 0-9.500 3.500-11.500 8.500l-2.500 5.500c-.5 2 1 3.500 3 3l4-2 3-3c1 3.500-2 7.500-7.500 14.500z" fill="${C}"/><path d="M28 13c5.500 7 4.500 16 4 24h-6c3-9 4-17 0-26l1-3.500Z" fill="${CD}"/><circle cx="21.500" cy="15" r="1.600" fill="${K}"/><rect x="10.500" y="33.500" width="24" height="4" rx="1.500" fill="${CD}"/></g>`,
    checkers: () => `<g>${Array.from({ length: 6 }, (_, i) => `<path d="M${-22 + i * 41} 150l${8 + 0} -34h41l${-8} 34Z" fill="${i % 2 ? '#F1DDB8' : '#6E2418'}"/>`).join('')}</g>
      ${puck(148, 116, 34, R, RD, '#8F2219')}
      ${puck(72, 114, 46, '#33251F', '#1D1512', '#59453B')}${puck(72, 96, 46, C, CD, '#C9B184')}${puck(72, 78, 46, '#33251F', '#1D1512', '#59453B')}${puck(72, 60, 46, C, CD, '#C9B184')}
      <path d="M44 54L38 20l18 13L72 8l16 25 18-13-6 34c-14 7-42 7-56 0Z" fill="${Y}"/><path d="M72 8l16 25 18-13-6 34c-7 3.500-17 5.300-28 5.300Z" fill="${YD}"/><circle cx="72" cy="44" r="5" fill="${R}"/>`,
    drop: () => `${floor(134, 42)}
      <g transform="translate(130 46) rotate(-62)"><path d="M-9-2V-20L-25-44V-108a9 9 0 0 1 9-9H16a9 9 0 0 1 9 9V-44L9-20V-2Z" fill="#fff" opacity=".92"/><path d="M-9-2V-20L-25-44V-96C-8-88 6-104 25-94V-44L9-20V-2Z" fill="${B}"/><path d="M-25-78H25v24H-25Z" fill="${Y}"/><path d="M12-117h4a9 9 0 0 1 9 9V-44L9-20V-2H3V-24L16-48Z" fill="#0B1030" opacity=".14"/></g>
      <path d="M128 48c6 0 9 5 9 12v66h-9V62c0-3-2-5-5-6Z" fill="${B}"/>
      <path d="M100 84h68l-7 58a5 5 0 0 1-5 4h-44a5 5 0 0 1-5-4Z" fill="#fff" opacity=".35"/><path d="M103 108c10-7 20 5 31 0s20-5 31 0l-4 34a5 5 0 0 1-5 4h-44a5 5 0 0 1-5-4Z" fill="${B}"/><path d="M108 92l4 40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <path d="M178 74c7 9 9 13 9 17a9 9 0 0 1-18 0c0-4 2-8 9-17Z" fill="${B}"/><path d="M88 66c4 6 6 8 6 11a6 6 0 0 1-12 0c0-3 2-5 6-11Z" fill="${B}"/>`,
    moreless: () => `<g transform="translate(0 5)" opacity=".2"><path d="M62 14L108 64H84V132H40V64H16Z" fill="#0B1030"/><path d="M140 138L94 88H118V20H162V88H186Z" fill="#0B1030"/></g>
      <path d="M62 14L108 64H84V132H40V64H16Z" fill="${C}"/><path d="M62 14L108 64H84V132H62Z" fill="${CD}"/><path d="M140 138L94 88H118V20H162V88H186Z" fill="${K}"/><path d="M140 138V20H162V88H186Z" fill="#0F1530"/>`,
    measure: () => `<path d="M-10 96c30-20 70-20 110-6s80 6 120-6v76H-10Z" fill="#7CC873"/><path d="M-10 124c50-10 140-8 230 0v40H-10Z" fill="#5FB05B"/><circle cx="166" cy="30" r="15" fill="${Y}"/><path d="M96 34c2-9 15-10 18-2 9-2 13 9 5 13H94c-8-1-6-12 2-11Z" fill="#fff"/>
      ${floor(56, 34, 137)}${floor(144, 16, 137)}${thing('giraffe', 14, 138, 128)}${thing('penguin', 130, 138, 46)}
      <path d="M120 88V56M120 56l-6 8M120 56l6 8M170 88V56M170 56l-6 8M170 56l6 8" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="120" y="88" width="50" height="52" rx="6" fill="none" stroke="#fff" stroke-width="3.500" stroke-dasharray="7 6"/>`,
    press: () => `<path d="M-20 0h240v150H-20Z" fill="#F1E8D5"/>${burst(100, 74, 150, 22, 0.55, '#E7D9BA')}
      <g transform="rotate(9 118 80)"><rect x="52" y="22" width="126" height="140" fill="#B9AC92"/></g><g transform="rotate(3 108 82)"><rect x="46" y="20" width="126" height="140" fill="#D8CCB3"/></g>
      <g transform="rotate(-5 98 84)"><rect x="34" y="20" width="130" height="146" fill="#0B1030" opacity=".2"/><rect x="34" y="14" width="130" height="146" fill="#FFFDF6"/><path d="M42 21h114M42 42h114" stroke="#1D1A17" stroke-width="2.500"/><text x="99" y="38" font-size="15.500" text-anchor="middle" fill="#1D1A17" style="font-family:Georgia,serif;font-weight:700">The Daily Fib</text>
      <text x="99" y="68" font-size="27" text-anchor="middle" fill="#1D1A17" textLength="112" lengthAdjust="spacingAndGlyphs">PENGUIN</text><text x="68" y="93" font-size="27" text-anchor="middle" fill="#1D1A17" textLength="50" lengthAdjust="spacingAndGlyphs">ATE</text><path d="M99 93h57" stroke="${R}" stroke-width="5"/>
      <rect x="43" y="102" width="54" height="50" fill="#C9BFAB"/><path d="M53 152c-2-22 3-42 17-42s19 20 17 42Z" fill="#1D1A17"/><path d="M60 152c-1-14 3-24 10-24s11 10 10 24Z" fill="#fff"/><circle cx="65" cy="119" r="5" fill="#fff"/><circle cx="75" cy="119" r="5" fill="#fff"/><circle cx="66" cy="119" r="2.300" fill="#1D1A17"/><circle cx="76" cy="119" r="2.300" fill="#1D1A17"/><path d="M66 124h9l-4.500 7Z" fill="${R}"/>
      <path d="M104 105h51M104 113h51M104 121h40M104 129h51M104 137h46M104 145h51" stroke="#A79D8B" stroke-width="3.500"/></g>
      <g transform="translate(132 104) rotate(-14)"><rect x="-46" y="-23" width="92" height="46" rx="8" fill="#FFFDF6" stroke="${R}" stroke-width="6"/><text x="0" y="13" font-size="36" text-anchor="middle" fill="${R}" textLength="74" lengthAdjust="spacingAndGlyphs">FAKE</text></g>`,
    imposter: () => {
      const eyes = (x, y, r, dx, dy) => `<circle cx="${x - r * 1.25}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * 1.25}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x - r * 1.25 + dx}" cy="${y + dy}" r="${r * 0.55}" fill="${K}"/><circle cx="${x + r * 1.25 + dx}" cy="${y + dy}" r="${r * 0.55}" fill="${K}"/>`;
      return `<path d="M-20 18h240M-20 50h240M-20 82h240M-20 114h240" stroke="#fff" stroke-width="3" opacity=".13"/>
      <circle cx="100" cy="76" r="67" fill="#FFE3A1"/><path d="M41 44.500h118M33.5 76h133M41 107.500h118" stroke="#EDC878" stroke-width="3"/>
      ${floor(34, 26)}${floor(100, 38)}${floor(166, 26)}
      <circle cx="34" cy="115" r="28" fill="#5B8CFF"/>${eyes(37, 109, 6.5, 2.8, -1)}<path d="M31 125q6-5 12 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>
      <path d="M160 90.500a12 12 0 0 1 12 0l13 7.500a12 12 0 0 1 6 10.400v15a12 12 0 0 1-6 10.400l-13 7.500a12 12 0 0 1-12 0l-13-7.500a12 12 0 0 1-6-10.400v-15a12 12 0 0 1 6-10.400Z" fill="#35C97C"/>${eyes(163, 109, 6.5, -2.8, -1)}<path d="M157 125q6-5 12 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>
      <rect x="62" y="62" width="76" height="82" rx="20" fill="#FF7553"/><path d="M62 118v6a20 20 0 0 0 20 20h36a20 20 0 0 0 20-20v-6Z" fill="#D9512F" opacity=".5"/>
      <path d="M74 73q9-8 20-2M106 71q11-6 20 2" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="84" cy="90" r="13" fill="#fff"/><circle cx="116" cy="90" r="13" fill="#fff"/><circle cx="80" cy="90" r="5.5" fill="${K}"/><circle cx="112" cy="90" r="5.5" fill="${K}"/>
      <circle cx="84" cy="90" r="14.5" fill="none" stroke="${K}" stroke-width="5"/><circle cx="116" cy="90" r="14.5" fill="none" stroke="${K}" stroke-width="5"/><path d="M97 88q3-3 6 0" fill="none" stroke="${K}" stroke-width="5"/>
      <path d="M100 92c-3 5-10 10-9 16 1 7 17 7 18 0 1-6-6-11-9-16Z" fill="#F7B79C"/>
      <path d="M100 114c-7-5-18-4-24 5 8 1 9 6 16 6 5 0 7-2 8-5 1 3 3 5 8 5 7 0 8-5 16-6-6-9-17-10-24-5Z" fill="${K}"/>
      <path d="M143 50c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15Z" fill="#6FC3FF"/>`;
    },
    sudoku: () => `<g transform="rotate(-8 100 80)"><rect x="38" y="22" width="126" height="126" rx="16" fill="#0B1030" opacity=".25"/><rect x="38" y="16" width="126" height="126" rx="16" fill="#fff"/><path d="M38 58h126v42H38ZM80 16h42v126H80Z" fill="#C4D6FF"/><path d="M80 58h42v42H80Z" fill="${Y}"/><path d="M80 16v126M122 16v126M38 58h126M38 100h126" stroke="${B}" stroke-width="5"/>${text(59, 49, 34, K, '5')}${text(143, 49, 34, K, '2')}${text(101, 91, 36, K, '7')}${text(59, 133, 34, K, '1')}${text(143, 91, 34, B, '3')}${text(101, 133, 34, B, '9')}</g>`,
  };

  const cover = (id, cls = '') => `<svg class="cover-art ${cls}" viewBox="0 0 200 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${COVER[id] ? COVER[id]() : ''}</svg>`;
  window.BLArt = { cover, suit, SUIT, star4, burst };
})();
