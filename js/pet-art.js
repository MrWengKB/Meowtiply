/* Meowtiply — the pet kitten, drawn as inline SVG so it can change colour, mood, size and outfits */
(function () {
  'use strict';
  const S = '#4A342E';

  /* eye and tabby are optional: coloured irises, extra stripes and a pale muzzle */
  const COATS = {
    ginger: { name: 'Ginger', base: '#FFB26B', patch: '#FFA557', stripe: '#D97B35', belly: '#FFE8CC', eye: '#5DBB63', tabby: true },
    peach: { name: 'Peach', base: '#FFF7EB', patch: '#FFB997', stripe: '#F29B74', belly: '#FFEBD6' },
    grey: { name: 'Grey', base: '#D8DCE3', patch: '#AEB6C4', stripe: '#8C95A6', belly: '#F4F5F7' },
    snow: { name: 'Snow', base: '#FFFFFF', patch: '#FFF0DA', stripe: '#EFD9B8', belly: '#FFF9F0' }
  };

  const heart = (x, y, k, fill) =>
    `<path transform="translate(${x} ${y}) scale(${k})" d="M0 9 C-14 0 -9 -10 0 -4 C9 -10 14 0 0 9 Z" fill="${fill}" stroke="${S}" stroke-width="2.4" stroke-linejoin="round"/>`;

  function eyes(mood, iris) {
    const arc = (d) => `<path d="${d}" fill="none" stroke="${S}" stroke-width="4.2" stroke-linecap="round"/>`;
    if (mood === 'love' || mood === 'eat') return arc('M67 92 Q76 82 85 92') + arc('M115 92 Q124 82 133 92');
    if (mood === 'sleepy') return arc('M67 90 Q76 97 85 90') + arc('M115 90 Q124 97 133 90');
    const eye = (x) => `<ellipse cx="${x}" cy="90" rx="9.5" ry="10.5" fill="${S}"/>
      ${iris ? `<ellipse cx="${x}" cy="90.5" rx="7.6" ry="8.6" fill="${iris}"/><ellipse cx="${x}" cy="90.5" rx="4" ry="6.6" fill="${S}"/>` : ''}
      <circle cx="${x - 3}" cy="86" r="3.6" fill="#fff"/><circle cx="${x + 3.5}" cy="94" r="1.6" fill="#fff"/>`;
    let brows = '';
    if (mood === 'sad' || mood === 'sick') brows = arc('M66 77 L82 72') + arc('M134 77 L118 72');
    return eye(76) + eye(124) + brows;
  }

  /* cheek stripes and a pale muzzle */
  const tabbyFace = (c) => `<path d="M44 80 L55 83 M156 80 L145 83 M75 47 L79 57 M125 47 L121 57" stroke="${c.stripe}" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <ellipse cx="100" cy="109" rx="24" ry="15" fill="${c.belly}"/>`;
  const tabbyBody = (c) => `<path d="M64 143 L74 146 M63 156 L73 157 M136 143 L126 146 M137 156 L127 157" stroke="${c.stripe}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`;

  const tabbyTail = (c) => `<path d="M171 138 L163 141 M173 152 L164 151" stroke="${c.stripe}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`;

  function mouth(mood) {
    const line = (d) => `<path d="${d}" fill="none" stroke="${S}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (mood === 'eat' || mood === 'play') return `<path d="M91 104 Q100 122 109 104 Z" fill="#FF9E96" stroke="${S}" stroke-width="3.5" stroke-linejoin="round"/>`;
    if (mood === 'sad' || mood === 'sick') return line('M91 110 Q100 102 109 110');
    return line('M90 105 Q95 111 100 105 Q105 111 110 105');
  }

  /* extras: what the mood adds around the kitten */
  function extras(mood) {
    if (mood === 'love') return heart(166, 52, 1.1, '#FF847C') + heart(34, 66, 0.8, '#FFB5B0') + heart(176, 92, 0.6, '#FFE07D');
    if (mood === 'sick') return `<g transform="rotate(32 128 112)"><rect x="124" y="104" width="7" height="30" rx="3.5" fill="#fff" stroke="${S}" stroke-width="2.5"/><circle cx="127.5" cy="134" r="5.5" fill="#FF847C" stroke="${S}" stroke-width="2.5"/></g>
      <path d="M164 58 Q156 72 164 76 Q172 72 164 58 Z" fill="#8FD3F4" stroke="${S}" stroke-width="2.5"/>`;
    if (mood === 'sleepy') return `<g font-family="Fredoka, sans-serif" font-weight="700" fill="${S}"><text x="158" y="62" font-size="24">z</text><text x="174" y="42" font-size="18">z</text></g>`;
    return '';
  }

  /* Outfits, drawn on the kitten's own 200×200 canvas. `layer` is where it sits:
     back (behind the kitten), body (under the head and paws) or front. `box` is the crop for its shop icon. */
  const g = (body, w) => `<g stroke="${S}" stroke-width="${w || 4}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
  const star = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -8 L2.4 -2.6 8 -2 3.8 2 5 8 0 5 -5 8 -3.8 2 -8 -2 -2.4 -2.6 Z" fill="#FFE07D" stroke="none"/>`;
  const OUTFITS = {
    cape: { layer: 'back', box: '24 108 152 92', svg: g(`<path d="M70 118 Q40 146 32 184 Q66 194 100 188 Q134 194 168 184 Q160 146 130 118 Z" fill="#FF847C"/><path d="M58 146 Q50 164 47 184 M142 146 Q150 164 153 184" fill="none" stroke="#D95F58"/>`, 5) },
    sweater: { layer: 'body', box: '54 114 92 66', svg: g(`<path d="M64 166 A40 31 0 1 1 136 166 Q100 178 64 166 Z" fill="#8FD3F4"/><path d="M63 143 Q100 153 137 143 M62 157 Q100 167 138 157" fill="none" stroke="#FFF7EB" stroke-width="6"/><path d="M64 166 A40 31 0 1 1 136 166 Q100 178 64 166 Z" fill="none"/>`, 5) },
    collar: { layer: 'front', box: '54 104 92 50', svg: `<path d="M62 122 Q100 138 138 122" fill="none" stroke="${S}" stroke-width="12" stroke-linecap="round"/>
      <path d="M62 122 Q100 138 138 122" fill="none" stroke="#8EE0BE" stroke-width="7" stroke-linecap="round"/>
      <circle cx="100" cy="135" r="9" fill="#FFE07D" stroke="${S}" stroke-width="3.5"/><circle cx="100" cy="137" r="2" fill="${S}"/>` },
    bowtie: { layer: 'front', box: '66 104 68 60', svg: g(`<path d="M100 134 L76 121 Q71 134 76 148 Z" fill="#8EE0BE"/><path d="M100 134 L124 121 Q129 134 124 148 Z" fill="#8EE0BE"/><circle cx="100" cy="134" r="7" fill="#FFE07D"/>`) },
    scarf: { layer: 'front', box: '50 104 100 70', svg: g(`<path d="M114 128 L132 126 L136 164 L118 166 Z" fill="#FFE07D"/><path d="M118 154 L135 152" fill="none" stroke="#FF847C" stroke-width="5"/>`)
      + `<path d="M62 121 Q100 141 138 121" fill="none" stroke="${S}" stroke-width="20" stroke-linecap="round"/><path d="M62 121 Q100 141 138 121" fill="none" stroke="#FFE07D" stroke-width="13" stroke-linecap="round"/>
      <path d="M78 122 L75 133 M100 125 L100 137 M122 122 L125 133" stroke="#FF847C" stroke-width="5" stroke-linecap="round"/>` },
    glasses: { layer: 'front', box: '46 58 108 64', svg: g(`<circle cx="76" cy="90" r="17" fill="#8FD3F4" fill-opacity="0.25"/><circle cx="124" cy="90" r="17" fill="#8FD3F4" fill-opacity="0.25"/><path d="M93 88 Q100 82 107 88 M59 87 L45 82 M141 87 L155 82" fill="none"/>`) },
    partyhat: { layer: 'front', box: '66 -4 68 60', svg: g(`<path d="M100 8 L76 46 Q100 54 124 46 Z" fill="#8FD3F4"/><path d="M91 23 L110 25 M84 35 L117 37" fill="none" stroke="#FFE07D" stroke-width="5"/><path d="M100 8 L76 46 Q100 54 124 46 Z" fill="none"/><circle cx="100" cy="9" r="7" fill="#FF847C"/>`) },
    santahat: { layer: 'front', box: '58 -2 96 68', svg: g(`<path d="M70 46 Q76 8 108 8 Q138 10 144 44 Q130 30 124 48 Z" fill="#FF6F66"/><rect x="64" y="38" width="68" height="15" rx="7.5" fill="#fff"/><circle cx="144" cy="47" r="8" fill="#fff"/>`) },
    strawhat: { layer: 'front', box: '44 0 112 64', svg: g(`<ellipse cx="100" cy="44" rx="50" ry="11" fill="#FFE07D"/><path d="M73 41 Q74 9 100 9 Q126 9 127 41 Q100 50 73 41 Z" fill="#FFE07D"/><path d="M73 36 Q100 45 127 36" fill="none" stroke="#FF847C" stroke-width="8"/>`) },
    wizardhat: { layer: 'front', box: '50 -4 100 62', svg: g(`<ellipse cx="100" cy="45" rx="43" ry="9" fill="#A99AE0"/><path d="M73 43 Q88 20 112 3 Q114 24 127 43 Q100 51 73 43 Z" fill="#A99AE0"/>`) + star(100, 32, 0.9) + star(107, 16, 0.5) + star(87, 38, 0.45) },
    crown: { layer: 'front', box: '64 0 72 56', svg: g(`<path d="M78 46 L74 16 L89 30 L100 9 L111 30 L126 16 L122 46 Q100 38 78 46 Z" fill="#FFE07D"/><circle cx="100" cy="30" r="4" fill="#8FD3F4" stroke-width="2"/>`) },
    bow: { layer: 'front', box: '112 18 60 56', svg: `<g transform="translate(142 46) rotate(22)" stroke="${S}" stroke-width="3.5" stroke-linejoin="round" fill="#FF847C">
      <path d="M0 0 L-19 -11 Q-23 0 -19 11 Z"/><path d="M0 0 L19 -11 Q23 0 19 11 Z"/><circle r="6"/></g>` },
    flower: { layer: 'front', box: '34 22 52 52', svg: `<g transform="translate(60 48)" stroke="${S}" stroke-width="2.5">
      <g fill="#FF9E96"><circle cy="-9" r="7"/><circle cx="9" cy="-2" r="7"/><circle cx="5" cy="8" r="7"/><circle cx="-5" cy="8" r="7"/><circle cx="-9" cy="-2" r="7"/></g><circle r="5.5" fill="#FFE07D"/></g>` }
  };
  const ORDER = Object.keys(OUTFITS);
  const layer = (worn, name) => ORDER.filter((id) => worn.includes(id) && OUTFITS[id].layer === name).map((id) => OUTFITS[id].svg).join('');
  const outfitIcon = (id) => 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${OUTFITS[id].box}" width="64" height="64">${OUTFITS[id].svg}</svg>`);

  /* moods: happy | love | eat | play | sleepy | sad | sick */
  function kitten(opts) {
    const o = Object.assign({ coat: 'ginger', mood: 'happy', worn: [] }, opts || {});
    const c = COATS[o.coat] || COATS.peach;
    const line = `stroke="${S}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
    const thin = `stroke="${S}" stroke-width="4.5"`;
    const whisker = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${S}" stroke-width="3" stroke-linecap="round"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true">
      <ellipse cx="100" cy="184" rx="56" ry="10" fill="#4A342E" opacity="0.1"/>
      ${layer(o.worn, 'back')}
      <g class="k-tail"><path d="M136 172 C172 176 184 146 170 130 C162 122 150 128 155 138 C160 150 152 160 134 156" fill="${c.patch}" ${line}/>${c.tabby ? tabbyTail(c) : ''}</g>
      <ellipse cx="100" cy="152" rx="40" ry="31" fill="${c.base}" ${line}/>
      <ellipse cx="100" cy="158" rx="23" ry="20" fill="${c.belly}"/>
      ${c.tabby ? tabbyBody(c) : ''}
      ${layer(o.worn, 'body')}
      <ellipse cx="80" cy="178" rx="15" ry="10" fill="${c.base}" ${thin}/>
      <ellipse cx="120" cy="178" rx="15" ry="10" fill="${c.base}" ${thin}/>
      <g class="k-head">
        <path d="M48 74 L40 28 Q40 19 49 23 L86 46 Z" fill="${c.patch}" ${line}/>
        <path d="M152 74 L160 28 Q160 19 151 23 L114 46 Z" fill="${c.base}" ${line}/>
        <path d="M53 61 L48 34 L72 49 Z M147 61 L152 34 L128 49 Z" fill="#FFD1C7"/>
        <ellipse cx="100" cy="86" rx="60" ry="47" fill="${c.base}" ${line}/>
        <path d="M45 67 C52 49 72 40 92 41 C84 58 68 70 45 67 Z" fill="${c.patch}"/>
        <path d="M100 42 L100 55 M88 44 L90 54 M112 44 L110 54" stroke="${c.stripe}" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        ${c.tabby ? tabbyFace(c) : ''}
        ${eyes(o.mood, c.eye)}
        <ellipse cx="62" cy="105" rx="10" ry="6" fill="#FF9E96" opacity="0.75"/>
        <ellipse cx="138" cy="105" rx="10" ry="6" fill="#FF9E96" opacity="0.75"/>
        <path d="M95 98 L105 98 L100 104 Z" fill="#FF847C"/>
        ${mouth(o.mood)}
        ${whisker(24, 92, 48, 96)}${whisker(24, 108, 48, 105)}${whisker(176, 92, 152, 96)}${whisker(176, 108, 152, 105)}
      </g>
      ${layer(o.worn, 'front')}
      ${extras(o.mood)}
    </svg>`;
  }

  window.MPetArt = { kitten, outfitIcon, COATS };
})();
