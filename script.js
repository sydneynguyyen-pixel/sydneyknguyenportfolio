// Old links (/#archive, /#resume) go to the renamed sections. Swapping the hash this early lets the
// browser make its own jump, which it keeps in place while the page above finishes loading.
(function () {
  var renamed = { '#archive': '#playground', '#resume': '#experience' }[location.hash];
  if (renamed) location.replace(renamed);
})();

// A box outline drawn by hand, in the style of the nav's hover clouds: an even 2px ink line with a little wobble,
// round corners, and an end that runs slightly past its start. Returns the closed fill path and the open ink
// path for a w × h box with corner radius r. The same seed always draws the same line.
function wobblyBox(w, h, r, seed) {
  let t = (seed * 2654435761) >>> 0;
  const rnd = () => { t ^= t << 13; t >>>= 0; t ^= t >>> 17; t ^= t << 5; t >>>= 0; return t / 4294967296; };
  r = Math.min(r, w / 2, h / 2);
  const pts = [];
  const edge = (x0, y0, x1, y1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 34));
    for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
  };
  const arc = (cx, cy, a0) => { for (let i = 0; i < 3; i++) { const a = a0 + (i / 3) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  edge(r, 0, w - r, 0); arc(w - r, r, -Math.PI / 2);
  edge(w, r, w, h - r); arc(w - r, h - r, 0);
  edge(w - r, h, r, h); arc(r, h - r, Math.PI / 2);
  edge(0, h - r, 0, r); arc(r, r, Math.PI);
  const j = pts.map(([x, y]) => [x + (rnd() - 0.5) * 1.8, y + (rnd() - 0.5) * 1.8]);
  const f = (n) => n.toFixed(1);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const N = j.length;
  let fill = 'M' + f(mid(j[N - 1], j[0])[0]) + ' ' + f(mid(j[N - 1], j[0])[1]);
  for (let i = 0; i < N; i++) { const m = mid(j[i], j[(i + 1) % N]); fill += ' Q' + f(j[i][0]) + ' ' + f(j[i][1]) + ' ' + f(m[0]) + ' ' + f(m[1]); }
  // the ink line starts a little into the top edge and runs on past where it began
  let ink = 'M' + f(j[0][0] + 4) + ' ' + f(j[0][1] + 1.5);
  for (let i = 1; i <= N; i++) { const m = mid(j[i % N], j[(i + 1) % N]); ink += ' Q' + f(j[i % N][0]) + ' ' + f(j[i % N][1]) + ' ' + f(m[0]) + ' ' + f(m[1]); }
  ink += ' L' + f(j[1][0] + 8) + ' ' + f(j[1][1] - 1.2);
  return { fill, ink };
}
// Draws (or redraws) that outline into an <svg> inside `host`, sized to the host. Returns the svg.
function drawWobbly(host, cls, r, seed, arrow) {
  const w = Math.round(host.offsetWidth), h = Math.round(host.offsetHeight);
  let svg = host.querySelector(':scope > .' + cls);
  if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', cls); svg.setAttribute('aria-hidden', 'true'); host.prepend(svg); }
  if (!w || !h || (+svg.dataset.w === w && +svg.dataset.h === h && svg.dataset.seed === String(seed))) return svg;
  const p = wobblyBox(w, h, r, seed);
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svg.style.width = w + 'px'; svg.style.height = h + 'px';
  svg.dataset.w = w; svg.dataset.h = h; svg.dataset.seed = seed;
  svg.innerHTML = '<path d="' + p.fill + '" fill="#fff"/><path d="' + p.ink + '" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    (arrow ? '<path d="' + arrow + '" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' : '');
  return svg;
}

/* ══════════════════════════════════════════════════════════
   sydney's desktop — faithful Figma implementation
   ══════════════════════════════════════════════════════════ */

// ── Canvas Scaling ──────────────────────────────────────────
// The page now scrolls vertically, so the old viewport `zoom` is
// disabled — zooming a scrolling page breaks 100vh sizing and the
// sticky nav. Kept as a no-op (and clears any stale zoom) so any
// existing callers/listeners stay valid.
function scaleCanvas() {
  const canvas = document.getElementById('desktop-canvas');
  if (canvas) canvas.style.zoom = '';
}
window.addEventListener('resize', scaleCanvas);
scaleCanvas();


// ── Live Clock ──────────────────────────────────────────────
function updateClock() {
  const now    = new Date();
  const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const day    = days[now.getDay()];
  const month  = months[now.getMonth()];
  const date   = now.getDate();
  let hours    = now.getHours();
  const mins   = String(now.getMinutes()).padStart(2, '0');
  const ampm   = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const el = document.getElementById('clock');
  if (el) el.textContent = `${day} ${month} ${date}   ${hours}:${mins} ${ampm}`;
}
updateClock();
setInterval(updateClock, 1000);


// ── Overlay Management ──────────────────────────────────────
const openOverlays = new Set();

function openOverlay(name) {
  const el = document.getElementById(`overlay-${name}`);
  if (!el) return;

  // Init on first open
  if (name === 'casestudies' && !el.dataset.initialized) {
    selectCase('voqa');
    el.dataset.initialized = '1';
  }
  if (name === 'creative' && !el.dataset.initialized) {
    initCreativeOverlay();
    el.dataset.initialized = '1';
  }

  el.classList.add('open');
  openOverlays.add(name);
  document.getElementById('backdrop').classList.add('active');

  // Slight random offset for natural stacking
  const ox = (Math.random() - 0.5) * 30;
  const oy = (Math.random() - 0.5) * 20;
  el.style.marginLeft = `${ox}px`;
  el.style.marginTop  = `${oy}px`;
}

function closeOverlay(name) {
  const el = document.getElementById(`overlay-${name}`);
  if (!el) return;
  el.classList.remove('open');
  openOverlays.delete(name);
  if (openOverlays.size === 0) {
    document.getElementById('backdrop').classList.remove('active');
  }
}

function closeAllOverlays() {
  document.querySelectorAll('.overlay-window').forEach(el => el.classList.remove('open'));
  openOverlays.clear();
  document.getElementById('backdrop').classList.remove('active');
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeAllOverlays();
});


// ── Case Study Data ─────────────────────────────────────────
const CS_ASSETS = {
  'iterait':   'assets/case studies/iterait/iterait-thumb.webp',
  'room2talk': 'assets/case studies/room2talk/r2t-hero.webp',
  'voqa':      'assets/case studies/voqa/voqa-thumb.webp',
  'sunright':  'assets/icons/sunright-thumb.webp',
  'moove':     'assets/icons/moove-thumb.webp',
  'soundbite': 'assets/case studies/soundbite/soundbite-thumb.webp',
};

const caseStudies = {
  'iterait': {
    label: 'CASE STUDY',
    labelClass: '',
    title: 'iterait',
    fileInfo: 'Figma File · 14.8 MB',
    meta: {
      'Role': 'UX/UI Designer, Brand Designer',
      'Timeline': 'SJHacks 2026 · 24 Hours',
      'Category': 'Top 3 Finalist — Digital Content Creation',
    },
    tags: ['Figma', 'Claude', 'Lovable'],
    link: 'iterait',
    linkLabel: 'View case study →',
    description: 'A visual workflow system that turns AI design chaos into clear, controllable progress. Designed and prototyped a structured layer between raw AI output and organized design work — built as a Top 3 finalist at SJHacks 2026.'
  },
  'room2talk': {
    label: 'CASE STUDY',
    labelClass: '',
    title: 'room2talk',
    fileInfo: 'Figma File · 25.4 MB',
    meta: {
      'Role': 'UX/UI Designer, UX Researcher',
      'Timeline': 'March 2026  ·  4 Weeks',
      'Category': 'Solo Project, Thesis Research',
    },
    tags: ['Figma', 'Claude', 'Netlify'],
    link: 'room2talk',
    linkLabel: 'View case study →',
    description: 'A reflection-based card experience designed for Vietnamese American intergenerational emotional communication. Explored how low-stakes parallel activities can open dialogue between generations who struggle to talk about mental health directly. Built as part of my thesis research on how UX design can support emotional wellbeing across cultural barriers.'
  },
  'voqa': {
    label: 'CASE STUDY',
    labelClass: 'green',
    title: 'VOQA',
    fileInfo: 'Figma File · 18.2 MB',
    meta: {
      'Role': 'Team UX Designer, UX Researcher',
      'Timeline': 'Oct–Dec 2025  ·  10 Weeks',
      'Category': 'Team Project, Graduate Research',
    },
    tags: ['Figma', 'Google Docs'],
    link: 'voqa',
    linkLabel: 'View case study →',
    description: 'A mobile app designed to make museum experiences more inclusive, accessible, and community-driven for diverse visitors. Focused on accessibility-first design thinking and participatory research methods to surface the needs of underrepresented museum audiences.'
  },
  'sunright': {
    comingSoon: true,
    title: 'sunright-tea',
    description: 'Case study in progress…'
  },
  'moove': {
    comingSoon: true,
    title: 'moove',
    description: 'Case study in progress…'
  },
  'soundbite': {
    label: 'CASE STUDY',
    labelClass: '',
    title: 'soundbite',
    fileInfo: 'Concept Project',
    meta: {
      'Role': 'UX/UI Designer, Packaging & Brand Designer',
      'Context': 'Solo Concept Project',
      'Tools': 'Figma, Procreate, Canva, CapCut',
    },
    tags: ['Concept', 'Sensory Design'],
    link: 'soundbite',
    linkLabel: 'View case study →',
    description: 'A sensory-enhanced snack concept pairing mood-based flavors with QR-triggered 3D spatial audio. Scan the wrapper, put on headphones, and a soundscape matched to that flavor\'s mood plays while you eat.'
  },
};

function selectCase(key) {
  // Update sidebar highlights
  document.querySelectorAll('.cs-file').forEach(el => el.classList.remove('active-file'));
  const fileEl = document.querySelector(`.cs-file[onclick="selectCase('${key}')"]`);
  if (fileEl) fileEl.classList.add('active-file');

  const preview = document.getElementById('cs-preview');
  if (!preview) return;


  const cs = caseStudies[key];
  if (!cs) return;

  if (cs.comingSoon) {
    preview.innerHTML = `
      <div class="cs-coming-soon">
        <strong>${cs.title}</strong>
        ${cs.description}
      </div>`;
    return;
  }

  const heroSrc = CS_ASSETS[key] || '';
  const linkDisabled = cs.link === '#' ? ' style="opacity:0.5;pointer-events:none;"' : '';

  const metaBlocksHTML = Object.entries(cs.meta).map(([k, v]) => `
    <div class="cs-meta-block">
      <div class="cs-meta-key">${k}</div>
      <div class="cs-meta-val">${v}</div>
    </div>
  `).join('');

  const tagsHTML = cs.tags.map(t => `<div class="cs-tag">${t}</div>`).join('');

  preview.innerHTML = `
    <div class="cs-view">
      ${heroSrc ? `<div class="cs-view-hero"><img src="${heroSrc}" alt="${cs.title}" /></div>` : ''}
      <div class="cs-view-body">
        <div class="cs-view-header">
          <div class="cs-view-header-left">
            <div class="cs-label ${cs.labelClass || ''}">${cs.label}</div>
            <div class="cs-view-title">${cs.title}</div>
            <div class="cs-file-info">${cs.fileInfo || 'Figma File'}</div>
          </div>
          <a href="${cs.link}" target="_blank" class="cs-link-btn"${linkDisabled}>${cs.linkLabel}</a>
        </div>
        <div class="cs-view-cols">
          <div class="cs-view-meta-col">
            ${metaBlocksHTML}
            <div class="cs-tags">${tagsHTML}</div>
          </div>
          <div class="cs-view-desc-col">
            <p class="cs-desc-text">${cs.description}</p>
          </div>
        </div>
      </div>
    </div>
  `;
}


// ── Creative Overlay ────────────────────────────────────────
const CREATIVE_ASSETS = {
  graphic: {
    title: 'Graphic Design',
    subtitle: 'Visual systems, branding, and playful explorations across digital and print.',
    files: [
      { name: 'Concept Map.png',      thumb: 'assets/graphic design/gd-concept-map.webp' },
      { name: 'APO Fall Rush.png',    thumb: 'assets/stacks/art/gd-fall-rush.webp' },
      { name: 'Product Brochure.png', thumb: 'assets/stacks/art/gd-brochure.webp' },
      { name: 'APO Spring Rush.png',  thumb: 'assets/stacks/art/gd-spring-rush.webp' },
      { name: 'UCR ASPB Flyer.png',   thumb: 'assets/stacks/art/gd-aspb.webp' },
      { name: 'Concert Flyer.png',    thumb: 'assets/stacks/art/gd-concert.webp' },
      { name: 'Adobe Ambassador Flyer.png', thumb: 'assets/stacks/art/adobe ambassador flyer.webp' },
      { name: 'Fruit Plate Illustration.png', thumb: 'assets/stacks/art/fruit plate illustration.webp' },
    ],
    rows: [
      [
        { img: 'assets/stacks/art/gd-fall-rush.webp', title: 'UCR Alpha Phi Omega Rush Flyer', medium: 'Canva, Procreate, Photoshop', year: '2023' },
        { img: 'assets/stacks/art/gd-brochure.webp', title: 'Designer Drains Product Brochure', medium: 'Canva, Photoshop', year: '2025' },
      ],
      [
        { img: 'assets/stacks/art/gd-spring-rush.webp', title: 'UCR Alpha Phi Omega Rush Flyer', medium: 'Canva, Medibang Paint Pro', year: '2022' },
        { img: 'assets/stacks/art/gd-aspb.webp', title: 'UCR ASPB Spring Quarter Campaign', medium: 'Photoshop', year: '2022' },
        { img: 'assets/stacks/art/gd-concert.webp', title: 'UCR ASPB Mock Concert Flyer', medium: 'Illustrator', year: '2022' },
      ],
      [
        { img: 'assets/stacks/art/adobe ambassador flyer.webp', title: 'Adobe Ambassador Flyer', medium: 'Illustrator, Canva', year: '2025' },
        { img: 'assets/stacks/art/fruit plate illustration.webp', title: 'Fruit Plate Illustration', medium: 'Procreate', year: '2026' },
      ],
    ]
  },
  artwork: {
    title: 'Artwork',
    subtitle: 'Personal, expressive work where I explore mood, color, and storytelling.',
    files: [
      { name: 'Music Album.png',   thumb: 'assets/stacks/art/art-music-album.webp' },
      { name: 'HALIENE Jersey.png',thumb: 'assets/stacks/art/art-haliene.webp' },
      { name: 'Tree Illust.png',   thumb: 'assets/stacks/art/art-tree.webp' },
      { name: '3D Lofi Room.mov',  thumb: null },
    ],
    rows: [
      [
        { img: 'assets/stacks/art/art-music-album.webp', title: 'Music Album Illustration', medium: 'Medibang Paint Pro', year: '2022', tall: true },
        { img: 'assets/stacks/art/art-haliene.webp', title: 'Official Jersey for HALIENE Water EP', medium: 'Procreate, Photoshop', year: '2025', tall: true },
      ],
      [
        { img: 'assets/stacks/art/art-tree.webp', title: 'Tree Illustration', medium: 'Procreate', year: '2025' },
        { img: null, title: 'Cozy Lofi Room — 3D Model Animation', medium: 'Blender, Capcut', year: '2023', empty: true },
      ],
    ]
  },
  photo: {
    title: 'Photography',
    subtitle: 'Capturing people, places, and moments that inspire my design perspective.',
    files: [
      { name: 'Sunset Beach.png',   thumb: 'assets/stacks/photo-video/ph-sunset.webp' },
      { name: 'Concert.png',        thumb: 'assets/stacks/photo-video/ph-confetti.webp' },
      { name: 'Koi Fish.png',       thumb: 'assets/stacks/photo-video/ph-koi.webp' },
      { name: 'Bryant Barnes.png',  thumb: 'assets/stacks/photo-video/ph-bryant.webp' },
      { name: 'Joshua Tree.png',    thumb: 'assets/stacks/photo-video/ph-joshua.webp' },
      { name: 'Temple.png',         thumb: 'assets/stacks/photo-video/ph-temple.webp' },
    ],
    rows1: [
      { src: 'assets/stacks/photo-video/ph-sunset.webp',       year: '2022' },
      { src: 'assets/stacks/photo-video/ph-confetti.webp',     year: '2023', medium: 'iPhone, Lightroom' },
      { src: 'assets/stacks/photo-video/ph-koi.webp',          year: '2025' },
      { src: 'assets/stacks/photo-video/ph-bryant.webp',       year: '2025', medium: 'iPhone, Lightroom' },
      { src: 'assets/stacks/photo-video/ph-joshua.webp',       year: '2021' },
      { src: 'assets/stacks/photo-video/ph-temple.webp',       year: '2025' },
      { src: 'assets/stacks/photo-video/ph-space-needle.webp', year: '2024' },
      { src: 'assets/stacks/photo-video/ph-vendor.webp',       year: '2025' },
    ],
    rows2: [
      { src: 'assets/stacks/photo-video/ph-couple.webp',    year: '2025' },
      { src: 'assets/stacks/photo-video/ph-friends.webp',   year: '2025' },
      { src: 'assets/stacks/photo-video/ph-glitter.webp',   year: '2023' },
      { src: 'assets/stacks/photo-video/ph-flowers.webp',   year: '2024' },
      { src: 'assets/stacks/photo-video/ph-champagne.webp', year: '2022' },
      { src: 'assets/stacks/photo-video/ph-grad-conf.webp', year: '2022' },
      { src: 'assets/stacks/photo-video/ph-bffs.webp',      year: '2023' },
      { src: 'assets/stacks/photo-video/ph-hugs.webp',      year: '2021' },
    ]
  }
};

// ── Creative overlay data ────────────────────────────────────
const CR_DATA = {
  graphic: {
    title: 'Graphic Design',
    section: 'Recents',
    files: [
      { name: 'Concept Map.png',     fullname: 'MDes Thesis Concept Map',                  size: 'PNG image · 11.4 MB', img: 'assets/graphic design/gd-concept-map.webp' },
      { name: 'APO Fall Rush.png',   fullname: 'Alpha Phi Omega Fall Rush Flyer',           size: 'PNG image · 495 KB',  img: 'assets/stacks/art/gd-fall-rush.webp' },
      { name: 'Product Brochure.png',fullname: 'Designer Drains Product Brochure',          size: 'PNG image · 239 KB',  img: 'assets/stacks/art/gd-brochure.webp' },
      { name: 'APO Spring Rush.png', fullname: 'Alpha Phi Omega Spring Rush Flyer',         size: 'PNG image · 439 KB',  img: 'assets/stacks/art/gd-spring-rush.webp' },
      { name: 'UCR ASPB Flyer.png',  fullname: 'UCR ASPB Spring Quarter Initiative Flyer', size: 'PNG image · 683 KB',  img: 'assets/stacks/art/gd-aspb.webp' },
      { name: 'Concert Flyer.png',   fullname: 'UCR ASPB Mock Concert Flyer',              size: 'PNG image · 899 KB',  img: 'assets/stacks/art/gd-concert.webp' },
      { name: 'Adobe Ambassador Flyer.png', fullname: 'Adobe Ambassador Flyer', size: 'PNG image · 512 KB', img: 'assets/stacks/art/adobe ambassador flyer.webp' },
      { name: 'Fruit Plate Illustration.png', fullname: 'Fruit Plate Illustration', size: 'PNG image · 478 KB', img: 'assets/stacks/art/fruit plate illustration.webp' },
    ]
  },
  artwork: {
    title: 'Artwork',
    section: 'Recents',
    files: [
      { name: 'Music Album.png',       fullname: 'Music Album Cover Art for LiiO',              size: 'PNG image · 899 KB', img: 'assets/stacks/art/art-music-album.webp', medium: 'Medibang Paint Pro · 2022' },
      { name: 'HALIENE Jersey.png',    fullname: 'Official Jersey Design for HALIENE Water EP', size: 'PNG image · 3.2 MB', img: 'assets/stacks/art/art-haliene.webp', medium: 'Procreate, Photoshop · 2025' },
      { name: 'Tree Illustration.png', fullname: 'Tree Illustration',                           size: 'PNG image · 510 KB', img: 'assets/stacks/art/art-tree.webp' },
      { name: '3D Lofi Room.mov',      fullname: '3D Cozy Lofi Room Animation',                 size: 'Movie · 2.3 MB',    img: null, video: 'assets/playground/lofi-room.mp4' },
    ]
  },
  photo: {
    title: 'Photography',
    sections: [
      {
        label: 'Outside',
        files: [
          { name: 'Sunset Beach.png',     fullname: 'Sunset Beach',     size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-sunset.webp' },
          { name: 'Concert Confetti.png', fullname: 'Concert Confetti', size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-confetti.webp' },
          { name: 'Koi Fish.png',         fullname: 'Koi Fish',         size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-koi.webp' },
          { name: 'Bryant Barnes.png',    fullname: 'Bryant Barnes',    size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-bryant.webp' },
          { name: 'Joshua Tree.png',      fullname: 'Joshua Tree',      size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-joshua.webp' },
          { name: 'Temple.png',           fullname: 'Temple',           size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-temple.webp' },
          { name: 'Space Needle.png',     fullname: 'Space Needle',     size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-space-needle.webp' },
          { name: 'Street Vendor.png',    fullname: 'Street Vendor',    size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-vendor.webp' },
        ]
      },
      {
        label: 'Graduation',
        files: [
          { name: 'Couple.png',        fullname: 'Couple',        size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-couple.webp' },
          { name: 'Friend Group.png',  fullname: 'Friend Group',  size: 'PNG image · 899 KB', img: 'assets/stacks/photo-video/ph-friends.webp' },
          { name: 'Glitter.png',       fullname: 'Glitter',       size: 'PNG image · 553 KB', img: 'assets/stacks/photo-video/ph-glitter.webp' },
          { name: 'Spring Flowers.png',fullname: 'Spring Flowers',size: 'PNG image · 489 KB', img: 'assets/stacks/photo-video/ph-flowers.webp' },
          { name: 'Champagne.png',     fullname: 'Champagne',     size: 'PNG image · 435 KB', img: 'assets/stacks/photo-video/ph-champagne.webp' },
          { name: 'Confetti.png',      fullname: 'Confetti',      size: 'PNG image · 497 KB', img: 'assets/stacks/photo-video/ph-grad-conf.webp' },
          { name: 'BFFs.png',          fullname: 'BFFs',          size: 'PNG image · 392 KB', img: 'assets/stacks/photo-video/ph-bffs.webp' },
          { name: 'Hugs.png',          fullname: 'Hugs',          size: 'PNG image · 497 KB', img: 'assets/stacks/photo-video/ph-hugs.webp' },
        ]
      }
    ]
  }
};

function switchCreativeTab(tab) {
  // Update sidebar active tab
  ['graphic', 'artwork', 'photo'].forEach(t => {
    const el = document.getElementById(`tab-${t}`);
    if (el) {
      el.classList.toggle('cr-tab-active', t === tab);
      el.classList.toggle('cr-tab', true);
    }
  });

  const data = CR_DATA[tab];
  if (!data) return;

  // Update chrome title
  const titleEl = document.getElementById('creative-title');
  if (titleEl) titleEl.textContent = data.title;

  // Build file list
  const filesEl = document.getElementById('creative-files');
  if (!filesEl) return;

  let html = '';

  if (tab === 'photo') {
    data.sections.forEach(sec => {
      html += `<div class="cr-section-label">${sec.label}</div>`;
      sec.files.forEach(f => {
        html += fileItemHtml(f);
      });
    });
  } else {
    html += `<div class="cr-section-label">${data.section}</div>`;
    data.files.forEach(f => { html += fileItemHtml(f); });
  }

  filesEl.innerHTML = html;

  // Clear preview
  const preview = document.getElementById('creative-preview');
  if (preview) preview.innerHTML = `<div class="cr-preview-empty">Select a file to preview</div>`;
}

function fileItemHtml(f) {
  const encodedF = encodeURIComponent(JSON.stringify(f));
  const thumb = f.img
    ? `<img src="${f.img}" class="cr-thumb" alt="" />`
    : `<div class="cr-thumb cr-thumb-video"></div>`;
  return `
    <div class="cr-file-item" onclick="selectCreativeFile(this, '${encodedF}')">
      ${thumb}
      <span class="cr-file-name">${f.name}</span>
    </div>`;
}

function selectCreativeFile(el, encodedF) {
  document.querySelectorAll('#creative-files .cr-file-item').forEach(f => f.classList.remove('cr-active'));
  el.classList.add('cr-active');

  const f = JSON.parse(decodeURIComponent(encodedF));
  const preview = document.getElementById('creative-preview');
  if (!preview) return;

  let mediaHtml;
  if (f.video) {
    mediaHtml = `<video src="${f.video}" muted loop autoplay playsinline style="width:100%;height:auto;display:block;"></video>`;
  } else if (f.youtube) {
    mediaHtml = `<iframe src="${f.youtube}" class="cr-youtube" frameborder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowfullscreen></iframe>`;
  } else if (f.img) {
    mediaHtml = `<img src="${f.img}" alt="${f.fullname}" />`;
  } else {
    mediaHtml = `<div class="cr-preview-empty">Preview not available</div>`;
  }

  preview.innerHTML = `
    <div class="cr-preview-content">
      <div class="cr-img-area">${mediaHtml}</div>
      <div class="cr-info-panel">
        <div class="cr-info-filename">${f.fullname}</div>
        <div class="cr-info-filesize">${f.size}</div>
        <div class="cr-info-header">Information</div>
        <div class="cr-info-row"><span>Created</span><span>2025–2026</span></div>
        <div class="cr-info-row"><span>Modified</span><span>Recently</span></div>
        <div style="margin-top:16px" class="cr-info-header">Tags</div>
        <div class="cr-tags" style="margin-top:8px">
          <div class="cr-tag">Design</div>
          <div class="cr-tag">Sydney</div>
        </div>
      </div>
    </div>`;
}

// Initialise on open
function initCreativeOverlay() {
  switchCreativeTab('graphic');
}


// ── Portfolio Content Builder ────────────────────────────────
(function buildPortfolio() {
  // The pen: traces one wobbly stroke, clockwise from the top-left, around a
  // w×h rounded rect and returns the path `d`. Shared so the hero-arc photo
  // frames and the case-study hover marks are literally the same hand — callers
  // pass the box, corner radius, inset (negative = draw just outside the edge)
  // and the point/corner/edge-bow wobble amplitudes. Seeded per element so no
  // two strokes are identical but they read as one set.
  function handFramePath(seed, w, h, r, ins, PJ, CJ, BOW) {
    let t = (seed * 1013904223 + 1) >>> 0;        // seeded RNG (deterministic per element)
    const rnd = () => {
      t = (Math.imul(t ^ (t >>> 15), t | 1)) >>> 0;
      t ^= t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const j = (amp) => (rnd() * 2 - 1) * amp;
    const x0 = ins, y0 = ins, x1 = w - ins, y1 = h - ins;
    const p = (x, y) => [ +(x + j(PJ)).toFixed(2), +(y + j(PJ)).toFixed(2) ];
    const c = (x, y) => [ +(x + j(CJ)).toFixed(2), +(y + j(CJ)).toFixed(2) ];   // corner control pts
    // Eight edge-tangent points, clockwise from the top-left of the top edge.
    const tTopL = p(x0 + r, y0), tTopR = p(x1 - r, y0),
          tRT   = p(x1, y0 + r), tRB   = p(x1, y1 - r),
          tBR   = p(x1 - r, y1), tBL   = p(x0 + r, y1),
          tLB   = p(x0, y1 - r), tLT   = p(x0, y0 + r);
    const cTR = c(x1, y0), cBR = c(x1, y1), cBL = c(x0, y1), cTL = c(x0, y0);
    const eMid = (a, b) => [ +((a[0]+b[0])/2 + j(BOW)).toFixed(2), +((a[1]+b[1])/2 + j(BOW)).toFixed(2) ]; // bowed edge midpoint
    const over = [ +(tTopL[0] + 1.6 + j(0.4)).toFixed(2), +(tTopL[1] - 0.3 + j(0.4)).toFixed(2) ];        // overshoot the start (open, hand-drawn corner)
    return `M${tTopL} Q${eMid(tTopL,tTopR)} ${tTopR} Q${cTR} ${tRT}` +
      ` Q${eMid(tRT,tRB)} ${tRB} Q${cBR} ${tBR}` +
      ` Q${eMid(tBR,tBL)} ${tBL} Q${cBL} ${tLB}` +
      ` Q${eMid(tLB,tLT)} ${tLT} Q${cTL} ${over}`;
  }

  // ── The pen (v2) ─────────────────────────────────────────────────────────
  // One hand shared by every hand-drawn frame — the case-study card outlines,
  // the Archive stack covers, and the hero arc photo frames. Tuned to match the
  // mascot avatar's line: a brush stroke whose WIDTH swells and tapers (thin at
  // the jaw, heavy on the hair), with confident LOW-frequency wobble, ends that
  // taper to a point, and corners that OVERSHOOT — the lines cross past each
  // other instead of meeting cleanly.
  //
  // Rendered as a filled ribbon (not a constant stroke-width) so the width can
  // actually vary along the length — a constant width is the biggest tell.
  //
  // Tune here; every frame updates together and the CHARACTER stays identical
  // (only the per-element seed differs). Amplitudes are in px, i.e. one physical
  // hand: a small frame overshoots proportionally more, like a real pen. Small
  // frames may pass scaled overrides (see handStroke's `over` arg).
  const PEN = {
    AMPLITUDE:        2.4,  // px — how far the line strays from the ideal edge (moderate)
    FREQUENCY:        2.2,  // deviation cycles around the whole perimeter (LOW = confident, not shaky)
    WEIGHT:           1.7,  // px — base line weight (matches the avatar contour, ~1.5–1.8)
    WEIGHT_VARIATION: 1.0,  // px — how much the width swells/thins along the stroke (±)
    WEIGHT_FREQUENCY: 2.6,  // width-change cycles around the perimeter (LOW)
    CORNER_OVERSHOOT: 4.5,  // px each corner bulges past the ideal corner (the cross)
    END_OVERSHOOT:    16,   // px the finishing tail runs past the start — crossing, non-closed
    END_TAPER:        0.2,  // the two ends narrow to this fraction of WEIGHT (fine points)
    SAMPLES:          140,  // centreline resolution (higher = smoother ribbon)
  };

  const _dist  = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const _lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const _quad  = (q, t) => {                       // quadratic Bézier point at t
    const mt = 1 - t;
    return [ mt*mt*q[0][0] + 2*mt*t*q[1][0] + t*t*q[2][0],
             mt*mt*q[0][1] + 2*mt*t*q[1][1] + t*t*q[2][1] ];
  };
  const _fmt = (n) => Math.round(n * 100) / 100;

  // Ideal (un-wobbled) centreline of a rounded rect whose corners bulge OUTWARD
  // past the true corner by `cornerOver`, so adjacent edges cross. Returns an
  // arc-length sampler at(u), u∈[0,1) clockwise from the top edge, wrapping.
  function roundedRectCentreline(x0, y0, x1, y1, r, cornerOver) {
    const rr = Math.max(0, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2));
    const k = 0.7071;                              // 1/√2 → outward diagonal
    const o = cornerOver * k;
    const segs = [
      { line: [[x0 + rr, y0], [x1 - rr, y0]] },                                 // top
      { quad: [[x1 - rr, y0], [x1 + o, y0 - o], [x1, y0 + rr]] },               // TR (bulge out)
      { line: [[x1, y0 + rr], [x1, y1 - rr]] },                                 // right
      { quad: [[x1, y1 - rr], [x1 + o, y1 + o], [x1 - rr, y1]] },               // BR
      { line: [[x1 - rr, y1], [x0 + rr, y1]] },                                 // bottom
      { quad: [[x0 + rr, y1], [x0 - o, y1 + o], [x0, y1 - rr]] },               // BL
      { line: [[x0, y1 - rr], [x0, y0 + rr]] },                                 // left
      { quad: [[x0, y0 + rr], [x0 - o, y0 - o], [x0 + rr, y0]] },               // TL (closes to top)
    ];
    const lens = segs.map(s => {
      if (s.line) return _dist(s.line[0], s.line[1]);
      let L = 0, prev = s.quad[0];
      for (let t = 0.25; t <= 1.0001; t += 0.25) { const p = _quad(s.quad, t); L += _dist(prev, p); prev = p; }
      return L;
    });
    const total = lens.reduce((a, b) => a + b, 0);
    const cum = []; let acc = 0;
    for (const l of lens) { cum.push(acc); acc += l; }
    function at(u) {
      u = ((u % 1) + 1) % 1;
      const target = u * total;
      let i = segs.length - 1;
      for (let j = 0; j < segs.length; j++) { if (target < cum[j] + lens[j]) { i = j; break; } }
      const lt = lens[i] ? (target - cum[i]) / lens[i] : 0;
      const s = segs[i];
      return s.line ? _lerp2(s.line[0], s.line[1], lt) : _quad(s.quad, lt);
    }
    return { at, total };
  }

  // Build the filled-ribbon path `d` for one hand-drawn frame.
  function handStroke(seed, w, h, r, ins, over) {
    const P = over ? Object.assign({}, PEN, over) : PEN;
    let t = (seed * 1013904223 + 1) >>> 0;
    const rnd = () => {
      t = (Math.imul(t ^ (t >>> 15), t | 1)) >>> 0;
      t ^= t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const ph1 = rnd() * 6.283, ph2 = rnd() * 6.283, ph3 = rnd() * 6.283, ph4 = rnd() * 6.283;
    const x0 = ins, y0 = ins, x1 = w - ins, y1 = h - ins;
    const cl = roundedRectCentreline(x0, y0, x1, y1, r, P.CORNER_OVERSHOOT);
    const TAU = 6.283185;
    // Two summed sines → organic low-frequency deviation, never an obvious cycle.
    const wobble = (u) => Math.sin(u * TAU * P.FREQUENCY + ph1) * 0.62
                        + Math.sin(u * TAU * P.FREQUENCY * 1.9 + ph2) * 0.38;
    const widthN = (u) => Math.sin(u * TAU * P.WEIGHT_FREQUENCY + ph3) * 0.6
                        + Math.sin(u * TAU * P.WEIGHT_FREQUENCY * 1.7 + ph4) * 0.4;

    const overU = P.END_OVERSHOOT / cl.total;      // overshoot as a fraction of the perimeter
    const N = P.SAMPLES;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const f = i / N;
      const u = -overU + f * (1 + 2 * overU);      // start just before the seam, end just past it
      const c = cl.at(u);
      const a = cl.at(u - 0.004), b = cl.at(u + 0.004);
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;                     // unit normal
      const off = P.AMPLITUDE * wobble(u);
      const cx = c[0] + nx * off, cy = c[1] + ny * off;
      // Taper the two overshoot tails to fine points; full weight everywhere else.
      const edge = Math.min(f, 1 - f) / (overU + 0.05);
      const taper = P.END_TAPER + (1 - P.END_TAPER) * Math.min(1, edge);
      const wd = Math.max(0.15, (P.WEIGHT + P.WEIGHT_VARIATION * widthN(u)) * taper);
      pts.push([cx, cy, nx, ny, wd]);
    }
    // Filled ribbon: down the left offset, back up the right offset.
    let d = 'M';
    for (let i = 0; i < pts.length; i++) { const p = pts[i]; d += (i ? 'L' : '') + _fmt(p[0] + p[2] * p[4] / 2) + ' ' + _fmt(p[1] + p[3] * p[4] / 2) + ' '; }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; d += 'L' + _fmt(p[0] - p[2] * p[4] / 2) + ' ' + _fmt(p[1] - p[3] * p[4] / 2) + ' '; }
    return d + 'Z';
  }

  // Expose the pen so the Archive stacks (a separate IIFE) draw with the exact
  // same hand. The stacks pass a per-call scale override (built from PEN, attached
  // here) so the much smaller covers read with the same PROPORTIONAL restraint as
  // the cards — same character, not re-authored; see buildStackOutline.
  handStroke.PEN = PEN;
  window.__handStroke = handStroke;

  // Case study inline cards
  const csGrid = document.getElementById('cs-inline-grid');
  if (csGrid) {
    const csAll = [
      { key:'shoal',     page:'shoal', title:'Shoal', logo:'assets/case studies/shoal/cover/app-icon.png', meta:'Team · Fall 2026', done:'Fall 2026', tags:['Healthcare','Hardware + App','Research'], tagColor:{bg:'#e6eefb',text:'#1d3f7a'}, thumbs:['assets/case studies/shoal/shoal-thumb.jpg', null, null], desc:'A kit and app that helps a family share the work of end-of-life care.', tint:'52, 118, 240', accent:'74, 125, 214',
        // The cover is four tiles that fit together with even gaps: the kit, the "Refill Dad's prescription" task, the
        // family jars, and the app on a navy tile playing the "hand it off" recording. When the card lands, the tiles
        // rearrange inside the cover: the kit slides right and the task grows up into its place to show "Who should take
        // it?" (the step after tapping it). Then two pieces that aren't part of the four come out past the top edge:
        // the notification from the recording ("Mom said yes…") rises out of the app tile, and Pebble peeks over the
        // task tile. They go back in first when the card leaves, then the tiles return.
        layered: true, panelBg: 'radial-gradient(120% 90% at 100% 0%, #c9dcfb 0%, rgba(201,220,251,0) 60%), radial-gradient(90% 80% at 0% 100%, #f5e6c6 0%, rgba(245,230,198,0) 60%), #e4eaf3',
        pop: `<img class="sb sb-pebble" src="assets/case studies/shoal/motion/proto/assets/pebble/pebble_peer_down.png" alt="">
          <div class="sb sb-note"><i class="sb-icon"></i><span><b>Shoal <small>now</small></b>Mom said yes to “Ask hospice about a bed”</span></div>
          <div class="st st-kit"><img src="assets/case studies/shoal/cover/kit-jars.jpg" alt=""></div>
          <div class="st st-task">
            <i class="st-gem"></i>
            <p class="st-title">Refill Dad's prescription</p>
            <p class="st-sub">Due tomorrow · urgent</p>
            <div class="st-more">
              <p class="st-q">Who should take it?</p>
              <div class="st-row on"><img src="assets/case studies/shoal/motion/proto/assets/avatar-bill.png" alt=""><span><b>Bill</b><small>Free tonight · 4 tasks</small></span><u></u></div>
              <div class="st-row"><img src="assets/case studies/shoal/motion/proto/assets/avatar-nora.png" alt=""><span><b>Nora</b><small>Busy until Fri · remote</small></span><u></u></div>
              <div class="st-row"><img src="assets/case studies/shoal/motion/proto/assets/avatar-sam.png" alt=""><span><b>Sam</b><small>Not on the app · gets a text</small></span><u></u></div>
              <span class="st-btn">Ask Bill</span>
            </div>
          </div>
          <div class="st st-jars"><p class="st-h">Family jars <small>People ›</small></p><img src="assets/case studies/shoal/cover/jars.jpg" alt=""></div>
          <div class="st st-app">
            <div class="sp-phone"><div class="sp-scr"><video src="assets/case studies/shoal/app-myjar.mp4" poster="assets/case studies/shoal/app-myjar.jpg" muted playsinline loop preload="none"></video></div><img class="sp-frame" src="assets/case studies/shoal/motion/proto/assets/phone-frame.png" alt=""></div></div>` },
      { key:'tour-finder', page:'tour-finder', title:'Tour Finder', logo:'assets/case studies/tour-finder/logo-icon.png', logoTile:true, meta:'Solo · July 2026 · 2 Days', done:'July 2026', tags:['Music','Data','Dashboard'], thumbs:['assets/case studies/tour-finder/hero.webp', null, null], desc:'Surfacing artists likely to tour, before anyone else notices.', tint:'58, 58, 62', accent:'224, 122, 95',
        // Rest: the dashboard scan plays at its full width, the top lead (Jvke) sits in a row under it, and a concert
        // photo and a newly detected tour fill the right column. When the card lands the new tour opens up (its genre,
        // roster status and first show) and the photo gets shorter to make room. Then a tour bus drives along the top
        // edge and a "New tour detected" alert rises out of the right column.
        layered: true, panelBg: 'radial-gradient(110% 90% at 0% 0%, #ffffff 0%, rgba(255,255,255,0) 55%), radial-gradient(90% 80% at 100% 100%, #f4ddd3 0%, rgba(244,221,211,0) 60%), #ececef',
        pop: `<div class="pb tf-bus"><svg viewBox="0 0 120 56" aria-hidden="true"><path class="ln" d="M-13 15.5C-9 15.3-5.5 15.6-2.5 15.2M-17 23.5C-12 23.2-7 23.6-3 23.3"/><path class="bk" d="M10 4.6C40 3.6 80 4.4 110 3.8C114.5 3.9 117.2 6.6 117 11C117.4 20 116.6 30 117.2 38.5C117 41 115 42.3 112 42C80 42.8 40 41.6 9 42.4C5.4 42.3 3.2 40.4 3.4 37C2.8 28 3.6 18 3.1 10.5C3.3 6.6 6 4.4 10 4.6Z"/><path class="wn" d="M96.5 10.2L107.6 9.8C110.6 10 111.8 11.6 111.6 14.4L111.9 25.8L96.2 26.3Z"/><path class="ln thin" d="M99.5 22.5L104 13.5M103.5 24L108.5 14"/><path class="wn" d="M10.4 10.6L22.6 10.2L22.9 21.8L10.2 22.2Z"/><path class="wn" d="M27.3 10.3L39.6 10.5L39.4 22L27.1 21.7Z"/><path class="wn" d="M44.2 10.6L56.8 10.2L57.1 21.9L44.4 22.1Z"/><path class="wn" d="M61.4 10.2L73.6 10.6L73.3 21.8L61.2 22Z"/><path class="wn" d="M80.3 10.4L90.6 10.1L90.9 37.9L80.1 38.2Z"/><path class="ln" d="M85.5 11L85.6 37.4M4 28.8C30 27.9 55 29.3 79.6 28.5"/><path class="ln" d="M110.6 33.6C112.4 32.9 114.4 33.2 114.6 34.8C114.7 36.2 112.6 36.7 111 36.3"/><path class="wh" d="M26.3 35.6C31.4 35.8 34.6 39.6 34.4 44.3C34.2 49 30.4 52.7 25.6 52.5C21 52.3 17.4 48.6 17.6 43.8C17.8 39.1 21.6 35.4 26.3 35.6Z"/><circle class="hb" cx="26" cy="44" r="3"/><path class="wh" d="M96.3 35.5C101.3 35.7 104.6 39.5 104.4 44.2C104.2 49 100.3 52.6 95.6 52.5C90.9 52.4 87.4 48.6 87.6 43.9C87.8 39.2 91.5 35.3 96.3 35.5Z"/><circle class="hb" cx="96" cy="44" r="3"/></svg></div>
          <div class="pb pb-note tf-alert"><img src="assets/case studies/tour-finder/logo-icon.png" alt=""><span><b>New tour detected <small>now</small></b>Billy Strings · 20 dates in 11 cities</span></div>
          <div class="pt tf-vid"><video src="assets/case studies/tour-finder/cover/scan.mp4" poster="assets/case studies/tour-finder/cover/scan.jpg" muted playsinline loop preload="none"></video></div>
          <div class="pt tf-lead"><img src="assets/case studies/tour-finder/cover/jvke.jpg" alt=""><span class="tf-ln"><small>Top lead</small><b>Jvke</b><em>Strong Match</em></span><p class="tf-stats"><span><b>8/27/25</b><small>Last tour</small></span><span><b>6,226</b><small>Avg. venue cap</small></span><span><b>1.7M</b><small>Monthly listeners</small></span></p><i>100</i></div>
          <div class="pt tf-photo"><img src="assets/case studies/tour-finder/concert.webp" alt=""></div>
          <div class="pt tf-new"><b>Brit Floyd</b><small>Rock artist</small><p class="tf-dc"><span><b>22</b><small>Dates</small></span><span><b>21</b><small>Cities</small></span></p><div class="pm tf-more"><p class="tf-tags"><span class="g">Rock</span><span>Not in your roster</span></p><p class="tf-first"><b>First Show:</b> Jul 21, 2026 · VBC Mark C Smith Concert Hall · Huntsville</p></div></div>` },
      { key:'iterait',   page:'iterait', title:'iterait', logo:'assets/case studies/iterait/logo-icon.png', meta:'Team · 2026', done:'2026', tags:['AI','Software','Design'], tagColor:{bg:'#D9FCFF',text:'#006070'}, thumbs:['assets/case studies/iterait/iterait cover image.webp', 'assets/case studies/iterait/iterait case study photo 1.webp', 'assets/case studies/iterait/iterait case study photo 2.webp'], desc:'Track, compare, and reuse iterations in AI-driven design workflows.', tint:'18, 160, 165', accent:'155, 175, 230', hackathon:{ place:'top 3 track finalist', name:'SJHacks 2026' },
        // Rest: the recording plays at its full width with the four detected changes in a row under it, and the
        // "Before" landing page fills the right column. When the card lands the page turns into the "After" version
        // (hero centered, gradient, white headline, new footer) while numbered pins land on it and the matching changes
        // tick off. Then a design-tool cursor hovers over the page and "Prompt copied to clipboard" rises out of the
        // recording.
        layered: true, panelBg: 'radial-gradient(100% 90% at 100% 0%, #c6eff0 0%, rgba(198,239,240,0) 60%), radial-gradient(90% 80% at 0% 100%, #e1e3fa 0%, rgba(225,227,250,0) 60%), #eef6f7',
        pop: `<div class="pb it-cursor"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2.5 20.5 10l-7.4 2.3L10 20z"/></svg><span>Sydney</span></div>
          <div class="pb it-toast"><i></i>Prompt copied to clipboard</div>
          <div class="pt it-vid"><video src="assets/case studies/iterait/cover/actions.mp4" poster="assets/case studies/iterait/cover/actions.jpg" muted playsinline loop preload="none"></video></div>
          <div class="pt it-changes"><p class="it-h"><b>Changes</b><small>4 detected</small></p><ul><li class="c1"><i>1</i><span><small>Layout</small><b>Hero layout centered</b></span><u></u></li><li class="c2"><i>2</i><span><small>Visual</small><b>Gradient hero background</b></span><u></u></li><li class="c3"><i>3</i><span><small>Typography</small><b>Headline color inverted</b></span><u></u></li><li class="c4"><i>4</i><span><small>Visual</small><b>Footer background updated</b></span><u></u></li></ul></div>
          <div class="pt it-frame"><p class="it-lbl"><span class="it-b4">Before — Marketing Landing Page</span><span class="it-af">After — Marketing Landing Page</span></p><div class="it-page"><p class="it-nav"><b>nov<i>a</i></b><span>Features</span><span>Pricing</span></p><div class="it-hero"><div class="it-v1"><i class="it-eye"></i><p>Write better, faster, together.</p><i class="it-line"></i><i class="it-line s"></i><i class="it-cta"></i></div><div class="it-v2"><i class="it-eye"></i><p>Write better, faster, together.</p><i class="it-line"></i><i class="it-line s"></i><i class="it-cta"></i></div></div><div class="it-body"><i></i><i></i><i></i><i></i></div><p class="it-foot"><i></i><i></i></p><u class="it-pin p1">1</u><u class="it-pin p2">2</u><u class="it-pin p3">3</u><u class="it-pin p4">4</u></div></div>` },
      { key:'voqa',      page:'voqa',      title:'VOQA', logo:'assets/case studies/voqa/logo-icon.png',        meta:'Team · Oct–Dec 2025 · 10 Wks', done:'December 2025', tags:['Mobile','Museum','Accessibility'],        thumbs:['assets/case studies/voqa/voqa-thumb.webp', null, null], desc:'Making museum experiences more inclusive and accessible.',              tint:'148, 188, 52', accent:'90,  185, 140',
        // Rest: the phone (Camera Scan recording) on the left, a gallery photo across the top and the museum in a row
        // under it. When the card lands the cover settles into three columns: the museum opens up to full height (a
        // photo, crowd level, who has visited) and the gallery photo stands up tall on the right while scan brackets
        // close on it. Then the audio description rises out of the phone and a folded museum map peeks over the photo.
        layered: true, panelBg: 'radial-gradient(100% 80% at 0% 0%, #e3f2d3 0%, rgba(227,242,211,0) 60%), radial-gradient(90% 90% at 100% 100%, #cfe8da 0%, rgba(207,232,218,0) 60%), #eef3ec',
        pop: `<div class="pb pb-peek vq-map"><svg viewBox="0 0 120 84" aria-hidden="true"><path class="p1" d="M4 10 40 4v72L4 82z"/><path class="p2" d="M40 4l40 6v72l-40-6z"/><path class="p3" d="M80 10l36-6v72l-36 6z"/><rect class="rm" x="12" y="18" width="20" height="14" rx="2"/><rect class="rm" x="50" y="44" width="22" height="16" rx="2"/><rect class="rm" x="88" y="16" width="20" height="20" rx="2"/><path class="path" d="M20 66c10-10 18-2 30-8s14-16 26-14 16-16 22-26"/><circle class="dot" cx="20" cy="66" r="3"/><path class="pin" d="M98 6c-5 0-8.5 3.6-8.5 8.2 0 6 8.5 13.8 8.5 13.8s8.5-7.8 8.5-13.8C106.5 9.6 103 6 98 6z"/><circle cx="98" cy="14.2" r="3" fill="#fff"/></svg></div>
          <div class="pb pb-note vq-audio"><i></i><span><b>Soda Lake</b><small>Listen to audio description</small></span><u class="vq-wave"><i></i><i></i><i></i><i></i><i></i><i></i></u></div>
          <div class="pt vq-app"><video src="assets/case studies/voqa/cover/scan.mp4" poster="assets/case studies/voqa/cover/scan.jpg" muted playsinline loop preload="none"></video></div>
          <div class="pt vq-photo"><img src="assets/case studies/voqa/san jose museum of art - exhibit.webp" alt=""><i class="vq-br"></i></div>
          <div class="pt vq-museum"><p class="vq-head"><img src="assets/case studies/voqa/childrens discovery musuem - exhibit.webp" alt=""><span><b>Children's Discovery Museum</b><small>3.5 mi away</small><em>Crowd Level: Low</em></span></p><p class="vq-seen vq-seen-row"><span class="vq-faces"><i></i><i></i><i></i></span>Amy Long and 33 others have visited here</p><div class="pm vq-more"><img src="assets/case studies/voqa/childrens discovery musuem - children running outside.webp" alt=""><p class="vq-seen"><span class="vq-faces"><i></i><i></i><i></i></span>Amy Long and 33 others have visited here</p></div></div>` },
      { key:'room2talk', page:'room2talk', title:'room2talk', logo:'assets/case studies/room2talk/logo-rings.svg', logoTile:true,   meta:'Solo · March 2026 · 4 Wks', done:'March 2026',   tags:['Thesis','Web-Game','Mental Health'], thumbs:['assets/case studies/room2talk/r2t-hero.webp',   null, null], desc:'Reflection-based card experience for intergenerational communication.', tint:'239, 155, 184', accent:'239, 155, 184',
        // Rest: Sydney's Individual card flipping (recording) on the left, Sydney's chosen image cards across the top,
        // and Mom's Supporter card along the bottom with her picks still face down. When the card lands Sydney's cards
        // fan out over the top edge, the Supporter card grows taller, and Mom's picks flip face up, like the reveal in
        // the game. Then the app's "you chose Kitchen" question rises as a chat bubble with Mom typing.
        layered: true, panelBg: 'radial-gradient(100% 90% at 0% 0%, #fbe0e8 0%, rgba(251,224,232,0) 60%), radial-gradient(90% 90% at 100% 100%, #d3efea 0%, rgba(211,239,234,0) 60%), #faf5f0',
        pop: `<div class="pb r2-chat"><p>Mom, you chose <b>Kitchen</b> — what was going through your mind when you picked it?</p><p class="r2-typing"><i></i><i></i><i></i></p></div>
          <div class="pt r2-ind"><video src="assets/case studies/room2talk/cover/card.mp4" poster="assets/case studies/room2talk/cover/card.jpg" muted playsinline loop preload="none"></video></div>
          <div class="pt r2-spread"><div class="r2-row"><span class="r2-card"><img src="assets/case studies/room2talk/cover/parent.jpg" alt=""><b>Parent</b><small>Cha/Mẹ</small></span><span class="r2-card"><img src="assets/case studies/room2talk/cover/dining-table.jpg" alt=""><b>Dining Table</b><small>Bàn ăn</small></span><span class="r2-card"><img src="assets/case studies/room2talk/cover/quiet-presence.jpg" alt=""><b>Quiet Presence</b><small>Hiện diện im lặng</small></span></div><p class="r2-who"><em class="r2-s">Sydney</em>Individual · 4 cards</p></div>
          <div class="pt r2-sup"><p class="r2-head">Supporter</p><div class="r2-body"><div class="r2-l"><p class="r2-q">When someone comes to me with something difficult, what I do first — before offering advice — is...</p><p class="pm r2-vi">Khi ai đó tìm đến tôi với điều gì đó khó khăn, điều đầu tiên tôi làm — trước khi đưa ra lời khuyên — là...</p></div><div class="r2-r"><p class="r2-who"><em>Mom</em>Supporter · 5 cards</p><div class="r2-picks"><span class="r2-flip"><span class="r2-back"><img src="assets/case studies/room2talk/logo-rings.svg" alt=""></span><span class="r2-card"><img src="assets/case studies/room2talk/cover/kitchen.jpg" alt=""><b>Kitchen</b><small>Nhà bếp</small></span></span><span class="r2-flip"><span class="r2-back"><img src="assets/case studies/room2talk/logo-rings.svg" alt=""></span><span class="r2-card"><img src="assets/case studies/room2talk/cover/grocery-store.jpg" alt=""><b>Grocery Store</b><small>Cửa hàng tạp hóa</small></span></span><span class="r2-flip"><span class="r2-back"><img src="assets/case studies/room2talk/logo-rings.svg" alt=""></span><span class="r2-card"><img src="assets/case studies/room2talk/cover/sharing-food.jpg" alt=""><b>Sharing Food</b><small>Chia sẻ đồ ăn</small></span></span></div></div></div></div>` },
    ];
    // hem, the thesis in progress. Its case study isn't written up yet, so the card says so and doesn't open anything.
    csAll.push({ key:'hem', title:'hem', meta:'Thesis · 2026–2027', done:'In progress', soon:true,
      tags:['Thesis','iOS + Web','Mental Health'], thumbs:['assets/case studies/hem/cover/cover.jpg'],
      panelBg:'#eef1f8', tint:'0, 72, 255', accent:'0, 72, 255',
      desc:'An anonymous space where Vietnamese American young adults reflect on family, through journaling and small games.' });
    // The deck holds only the full case studies. Tour Finder and iterait are under "Other work" (initMoreWork).
    // Placeholders for case studies still to come: same card, empty cover, nothing to open.
    [['ph-1', 'Case study 04'], ['ph-2', 'Case study 05']].forEach(([key, title]) => csAll.push({ key, title, placeholder: true, soon: true,
      meta: 'Coming soon', done: 'Coming soon', tags: ['Placeholder'], thumbs: [], panelBg: '#f4f3f1', accent: '120, 120, 120',
      desc: 'Placeholder for a new case study. Title, cover and one-line summary go here.' }));
    // The rest of the product work sits in the same row, with its own pill (App / Project) instead of "Case study".
    // Trellis opens its live site; Tour Finder and iterait open their write-ups; freeweek and DewPath don't open yet.
    {
      const PG = 'assets/playground/', CS = 'assets/case studies/';
      const grey = '120, 120, 120';
      csAll.push(
        { key:'trellis', kind:'Project', title:'Trellis', meta:'Team', url:'https://trellisapp.vercel.app/welcome', accent:grey, panelBg:'#f1efec',
          thumbs:[PG + 'trellis.jpg'], hoverVideo: PG + 'trellis.mp4', tags:['Figma','Lovable','Claude Code'],
          hackathon:{ place:'Top 5', name:'Fig AI Design Makeathon' },
          desc:'A planning app for transfer students. Its agent, Sprout, prepares the work; the student decides.' },
        { key:'iterait', kind:'Project', title:'iterait', meta:'Team', page:'iterait', accent:grey, panelBg:'#eef6f7',
          thumbs:[CS + 'iterait/cover/actions.jpg'], hoverVideo: CS + 'iterait/cover/actions.mp4', tags:['AI','Hackathon'],
          hackathon:{ place:'Top 3 track finalist', name:'SJHacks 2026' },
          desc:'Track, compare and reuse iterations in AI design workflows.' },
        { key:'tour-finder', kind:'Project', title:'Tour Finder', meta:'Solo', page:'tour-finder', accent:grey, panelBg:'#f1efec',
          thumbs:[CS + 'tour-finder/cover/scan.jpg'], hoverVideo: CS + 'tour-finder/cover/scan.mp4', tags:['Data','Dashboard'],
          desc:'A dashboard that spots artists likely to tour, before anyone else notices.' },
        { key:'freeweek', kind:'App', soon:true, title:'freeweek', meta:'Solo', accent:grey, brand:{ bg:'#3B4EFF', ink:'#ffffff' },
          tags:['SwiftUI','iOS 17'], desc:'An iOS app that takes plans with friends from “we should” to “it’s on.”' },
        { key:'dewpath', kind:'App', soon:true, title:'DewPath', meta:'Solo', accent:grey, brand:{ bg:'#eaf4ef', ink:'#1a1a1a', mark:'assets/dewpath/mark.svg' },
          tags:['SwiftUI','WidgetKit'], desc:'My job-search tracker for iPhone. It reads a live Google Sheet and keeps a home screen widget current.' },
        { key:'bedside', page:'bedside', title:'Bedside', meta:'Team · Hackathon', accent:grey, panelBg:'#f1efec',
          thumbs:[CS + 'bedside/cover.png'], tags:['Healthcare','Voice','Hackathon'],
          hackathon:{ place:'2nd place overall', name:'AI for Social Good' },
          desc:'A voice-first, privacy-first way to hand off hospice care between shifts.' },
        { key:'soundbite', page:'soundbite', title:'soundbite', meta:'Solo · Concept', accent:grey, panelBg:'#f1efec',
          thumbs:[CS + 'soundbite/soundbite-thumb.webp'], hoverVideo: CS + 'soundbite/soundbite screens - scanning qr code.mp4', tags:['Concept','Packaging','Audio'],
          desc:'Snacks that come with a soundscape: scan the wrapper and a mood-matched 3D audio track plays.' }
      );
    }
    // Only work that's built shows. freeweek, DewPath, hem and the placeholders are hidden until their pages exist.
    const DECK = ['shoal', 'voqa', 'room2talk', 'iterait', 'tour-finder', 'bedside', 'soundbite', 'trellis'];
    const cards = DECK.map(k => csAll.find(c => c.key === k));
    // Hackathon indicator — a hand-drawn crown badge (bottom-right of the card
    // image) that flags a hackathon project. On card hover, a speech bubble
    // (same hand-drawn style as the avatar's) pops up with the placement + event.
    // In the scrolling deck the covers are busy, so the award moves to the project's
    // item in the side list instead (see .csi-award) and the badge is hidden.
    const crownSVG = `<svg class="csc-crown-icon" width="54" height="54" viewBox="0 0 96 96" fill="none" aria-hidden="true"><circle cx="48" cy="48" r="44.5" fill="#fff"/><path d="M48 5 Q90 6 91 47 Q93 90 49 91 Q6 92 5 49 Q3 6 48 5 Z" fill="none" stroke="#1a1a1a" stroke-width="2.4" stroke-linejoin="round"/><path d="M28 62 L25 40 L34 29 L43.5 45 L48 25 L52.5 45 L62 29 L71 40 L68 62 Z" fill="none" stroke="#1a1a1a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M30.5 57 Q48 60 65.5 57" fill="none" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round"/></svg>`;
    const bubbleSVG = `<svg class="csc-bubble-shape" viewBox="0 0 260 96" fill="none" aria-hidden="true"><path d="M16 4 Q130 2 244 4 Q256 5 256 18 Q257 37 256 56 Q256 70 243 71 Q232 71.5 221 71.4 Q214 84 208 90 Q203 85 197 71.6 Q106 72 16.5 71 Q4 70.5 4 56 Q3 37 4 18 Q4 5 16 4 Z" fill="#fff" stroke="#1a1a1a" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const crownHTML = h => `<div class="csc-crown" aria-label="${esc(h.place)} — ${esc(h.name)}">${crownSVG}<div class="csc-crown-bubble">${bubbleSVG}<div class="csc-bubble-text"><span class="csc-bubble-place">${esc(h.place)}</span><span class="csc-bubble-name">${esc(h.name)}</span></div></div></div>`;

    // The deck: on desktop, with motion allowed, the cards stack and are dealt in as you scroll (see the end of this block).
    const csZone = csGrid.closest('.cs-zone');
    // The exhibit (wide screens, motion allowed): the case studies sit on one sideways track that the page's scroll
    // moves along. Phones and reduced motion get the plain list. The old stacked deck (stackMode) is kept below but off.
    const exhibitMode = !!csZone && !window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 768px)').matches;
    const stackMode = false;
    if (csZone) csZone.classList.add(exhibitMode ? 'is-exhibit' : 'is-list');

    csGrid.innerHTML = cards.map((c, i) => {
      const [r, g, b] = c.accent.split(',').map(s => s.trim());
      const colBack  = `rgba(${r},${g},${b},0.22)`;
      const colMid   = `rgba(${r},${g},${b},0.45)`;
      const colFront = `rgba(${r},${g},${b},0.70)`;
      const t0 = (c.thumbs || [])[0];
      const nav = c.page ? `data-page="${c.page}"` : c.url ? `data-url="${c.url}"` : '';
      const hoverMediaAttr = c.hoverVideo ? `data-hover-video="${c.hoverVideo}"` : '';
      const reveal = (stackMode || exhibitMode) ? '' : `data-reveal data-reveal-delay="${(i * 0.08).toFixed(2)}"`;
      const linkAttrs = c.soon ? `role="article"` : `role="link" tabindex="0"`;
      return `<div class="cs-card${c.soon ? ' is-soon' : ''}${c.placeholder ? ' is-placeholder' : ''}" data-idx="${i}" style="left:0px;top:0px" ${reveal} ${nav} ${linkAttrs} aria-label="${esc(c.title)}${c.soon && !c.kind ? ' (case study coming soon)' : ''}: ${esc(c.desc)}">
        <div class="csc-top">
          <div class="csc-header-row">
            <div class="csc-tags"><span class="kind-pill${c.soon ? ' is-soon' : ''}${c.kind ? ' is-other' : ''}">${c.kind || (c.placeholder ? 'Coming soon' : c.soon ? 'In progress' : 'Case study')}</span>${(c.tags||[]).map(t=>`<span class="csc-badge" style="background:#f0ede8;color:#666">${t}</span>`).join('')}</div>
            <span class="csc-meta">${c.meta.split('·')[0].trim()}</span>
          </div>
          <div class="csc-title">${c.title}</div>
          <div class="csc-desc">${c.desc}</div>
          ${c.hackathon ? `<div class="csc-award-line">${esc(c.hackathon.place)} · ${esc(c.hackathon.name)}</div>` : ''}
        </div>
        <div class="csc-media${c.pop ? ' has-pop' : ''}">
        <div class="csc-img-panel" style="background:${c.panelBg || `rgba(${r},${g},${b},0.18)`}" ${hoverMediaAttr}>
          ${t0 && !c.layered ? `<img class="csc-static" src="${t0}" alt="${c.title}" loading="lazy" />` : ''}
          ${c.brand ? `<div class="ow-brand" style="background:${c.brand.bg};color:${c.brand.ink}">${c.brand.mark ? `<img class="ow-brand-mark" src="${c.brand.mark}" alt="">` : ''}<span>${esc(c.title)}</span></div>` : ''}
          ${c.hoverVideo ? (c.videoFit === 'contain'
            ? `<video class="csc-vid csc-vid-contain" src="${c.hoverVideo}" muted playsinline loop preload="none"></video>`
            : `<video class="csc-vid" src="${c.hoverVideo}" muted playsinline loop preload="none" style="object-fit:${c.videoFit || 'cover'};${c.videoScale ? `transform:scale(${c.videoScale});` : ''}"></video>`) : ''}
        </div>
        ${c.pop ? `<div class="csc-pop csc-pop--${c.key}" aria-hidden="true">${c.pop}</div>` : ''}
        </div>
        ${c.hackathon ? crownHTML(c.hackathon) : ''}
      </div>`;
    }).join('');

    // Layout is handled by CSS (2×2 grid — see .cs-zone .cs-inline-grid).

    // Click (or Enter) to open the case study.
    csGrid.querySelectorAll('.cs-card').forEach((card) => {
      const open = () => {
        // The cover is handed to the next page, where it grows into the case study's first image (nav.js).
        const panel = card.querySelector('.csc-media') || card.querySelector('.csc-img-panel');
        if (panel && card.dataset.page) panel.style.viewTransitionName = 'cs-cover';
        if (card.dataset.page) window.location = card.dataset.page;
        else if (card.dataset.url) window.open(card.dataset.url, '_blank');
      };
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    });

    // Hand-drawn outline around the WHOLE card — the shared pen (handStroke), a
    // filled variable-width ribbon, not a CSS border. Wraps the tags, title,
    // description and thumbnail together as one unit. Shown on HOVER only (CSS
    // fades .csc-outline in), so it's built up-front for correct sizing but hidden
    // at rest.
    //
    // Fitting varying-height cards: each card's ribbon is authored at that card's
    // OWN live pixel size (offsetWidth × offsetHeight) with a 1:1 viewBox, so the
    // weight, wobble and overshoot are identical in absolute pixels on every card
    // regardless of height — never a single path stretched to fit (which would
    // squash the wobble on shorter cards and stretch it on taller ones, e.g.
    // room2talk whose description wraps to two lines). A ResizeObserver re-derives
    // the path whenever a card's box actually changes — image load, text reflow,
    // or responsive resize. The seed varies per card so the four read as one hand
    // without looking stamped.
    const SVGNS = 'http://www.w3.org/2000/svg';
    function buildCardOutline(card) {
      const i = +card.dataset.idx || 0;
      const w = Math.round(card.offsetWidth), h = Math.round(card.offsetHeight);
      if (!w || !h) return;
      let svg = card.querySelector('.csc-outline');
      if (svg && +svg.dataset.w === w && +svg.dataset.h === h) return; // box unchanged
      // r 16 ≈ the card's own corner radius; ins -1 traces just outside the edge
      // so the white hover fill never peeks past the ink (card is overflow:visible).
      const d = handStroke(i * 7 + 3, w, h, 16, -1);
      if (!svg) {
        svg = document.createElementNS(SVGNS, 'svg');
        svg.setAttribute('class', 'csc-outline');
        svg.setAttribute('aria-hidden', 'true');
        card.appendChild(svg);
      }
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.style.width = w + 'px';
      svg.style.height = h + 'px';
      svg.dataset.w = w; svg.dataset.h = h;
      svg.innerHTML = `<path d="${d}" fill="#1a1a1a"/>`;
    }
    const csCards = csGrid.querySelectorAll('.cs-card');
    const buildAll = () => csCards.forEach(buildCardOutline);
    // Initial build now — reading offsetWidth/Height forces layout, so the boxes
    // measure correctly even this early. Also re-run on `load` (fonts/images may
    // reflow a card) rather than leaning on ResizeObserver's first callback,
    // which isn't reliably delivered everywhere. buildCardOutline no-ops when a
    // card's box is unchanged, so the repeats are cheap.
    buildAll();
    window.addEventListener('load', buildAll);
    // Refit on genuine box changes afterwards — image load, text reflow, resize.
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(entries => entries.forEach(e => buildCardOutline(e.target)));
      csCards.forEach(card => ro.observe(card));
    }
    window.addEventListener('resize', buildAll);

    // Video: in the deck, the top card's cover turns into its video once it has sat there for a second (see draw()).
    // In the plain list, it plays on hover.
    const playVid = (card, on) => {
      const panel = card && card.querySelector('.csc-img-panel[data-hover-video]');
      if (!panel) return;
      const vid = panel.querySelector('.csc-vid');
      if (on) { vid.currentTime = 0; vid.play().catch(() => {}); }
      else { vid.pause(); vid.currentTime = 0; }
      panel.classList.toggle('csc-vid-active', on);
    };
    // A video inside the cover's pieces (Shoal's phone screen) plays while the pieces are out.
    const popVid = (card, on) => card && card.querySelectorAll('.csc-pop video').forEach(v => {
      if (on) v.play().catch(() => {}); else v.pause();
    });
    // In the plain list the pieces come out on hover.
    if (!stackMode && !exhibitMode) csCards.forEach(card => {
      card.addEventListener('mouseenter', () => { card.classList.add('is-popped'); popVid(card, true); });
      card.addEventListener('mouseleave', () => { card.classList.remove('is-popped'); popVid(card, false); });
    });
    if (!stackMode && !exhibitMode) csGrid.querySelectorAll('.csc-img-panel[data-hover-video]').forEach(panel => {
      const vid = panel.querySelector('.csc-vid');
      panel.closest('.cs-card').addEventListener('mouseenter', () => {
        vid.currentTime = 0;
        vid.play();
        panel.classList.add('csc-vid-active');
      });
      panel.closest('.cs-card').addEventListener('mouseleave', () => {
        vid.pause();
        vid.currentTime = 0;
        panel.classList.remove('csc-vid-active');
      });
    });

    // ── The deck ──────────────────────────────────────────────
    // The stage pins while the zone scrolls past. The first card sits on the table; each scroll step deals the next
    // one up from below, turning as it lands on the pile at its own slight tilt. Cards underneath settle a little
    // lower and smaller. The list on the left shows which case study is on top, and jumps to any of them.
    const csIndex = document.getElementById('cs-index');
    if (csIndex) {
      // Each item opens when its case study is on top: the project's logo (if it has one), when it was finished, its tags,
      // what it is, and a button to the case study.
      csIndex.innerHTML = cards.map((c, i) => `<li><button type="button" data-i="${i}" style="--acc:${(c.tint || c.accent).replace(/\s+/g, '')}">
        <span class="csi-n">${String(i + 1).padStart(2, '0')}</span><span class="csi-t">${c.logo ? `<img class="csi-logo${c.logoTile ? ' csi-logo--tile' : ''}" src="${c.logo}" alt="">` : ''}${esc(c.title)}</span><span class="csi-m">${esc(c.meta.split('·')[0].trim())}</span>
        <span class="csi-more"><span class="csi-more-in">
          <span class="csi-date">${esc(c.done || '')}</span>
          ${c.hackathon ? `<span class="csi-award">${crownSVG}<span><b>${esc(c.hackathon.place.charAt(0).toUpperCase() + c.hackathon.place.slice(1))}</b> ${esc(c.hackathon.name)}</span></span>` : ''}
          <span class="csi-tags">${(c.tags || []).map(t => `<span class="csi-tag">${esc(t)}</span>`).join('')}</span>
          <span class="csi-d">${esc(c.desc)}</span>
          <span class="csi-go${c.soon ? ' is-soon' : ''}">${c.soon ? 'Case study coming soon' : 'View case study'} <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.6 9.6C4.4 7.9 6.6 5.4 9.3 2.7M4.7 2.5C6.3 2.9 7.9 2.6 9.4 2.5C9.2 4.1 9.4 5.7 9.7 7.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </span></span>
      </button></li>`).join('');
      // The open item's button is drawn by hand: an uneven, slightly tilted solid shape (no pill underneath) and a
      // hand-drawn arrow. Each tag gets a white fill with a thin pen line around it.
      // Redrawn whenever the item changes size (it grows open and shrinks shut).
      const pen = window.__handStroke;
      if (pen && 'ResizeObserver' in window) {
        const SVGNS = 'http://www.w3.org/2000/svg';
        const layer = (host, cls, w, h) => {
          let s = host.querySelector(':scope > .' + cls);
          if (!s) { s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); host.prepend(s); }
          s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.style.width = w + 'px'; s.style.height = h + 'px';
          return s;
        };
        // a hand-drawn button: corners of different roundness, edges that bow a little, the whole thing a touch skewed
        const handButton = (w, h, seed) => {
          let t = (seed * 2654435761) >>> 0;
          const rnd = () => { t ^= t << 13; t >>>= 0; t ^= t >>> 17; t ^= t << 5; t >>>= 0; return t / 4294967296; };
          const J = (a) => (rnd() - .5) * 2 * a;
          const i = 1.5, x0 = i, y0 = i + 1.2, x1 = w - i, y1 = h - i;           // the top edge sits a little lower on the left
          const R = [9 + J(4), 13 + J(4), 8 + J(3), 15 + J(4)];                  // corner radii: tl, tr, br, bl
          const c = [[x0, y0 + J(1)], [x1, i + J(.8)], [x1 - J(.8), y1], [x0 + 1 + J(.8), y1 - J(.8)]];
          const f = (n) => n.toFixed(1);
          const bow = (a, b, amt) => [(a[0] + b[0]) / 2 + J(amt), (a[1] + b[1]) / 2 + J(amt)];
          const along = (a, b, d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]; };
          let d = '';
          for (let k = 0; k < 4; k++) {
            const p = c[k], n = c[(k + 1) % 4], q = c[(k + 3) % 4];
            const s0 = along(p, q, R[k]), s1 = along(p, n, R[k]);
            const e1 = along(n, p, R[(k + 1) % 4]);
            d += (k ? ' L' : 'M') + f(s0[0]) + ' ' + f(s0[1]) + ' Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + f(s1[0]) + ' ' + f(s1[1]);
            const m = bow(s1, e1, 1.6);
            d += ' Q' + f(m[0]) + ' ' + f(m[1]) + ' ' + f(e1[0]) + ' ' + f(e1[1]);
          }
          return { d: d + ' Z' };
        };
        const inkItem = (b, i) => {
          if (!b.classList.contains('is-on')) { b.querySelectorAll('.csi-go-ink, .csi-tag-ink').forEach(s => s.remove()); return; }
          const go = b.querySelector('.csi-go'), gw = Math.round(go.offsetWidth), gh = Math.round(go.offsetHeight);
          if (gw && gh) {
            const hb = handButton(gw, gh, 51 + i);
            layer(go, 'csi-go-ink', gw, gh).innerHTML = '<path class="csi-go-fill" d="' + hb.d + '"/>';
          }
          b.querySelectorAll('.csi-tag').forEach((t, k) => {
            const tw = Math.round(t.offsetWidth), th = Math.round(t.offsetHeight);
            if (tw && th) layer(t, 'csi-tag-ink', tw, th).innerHTML =
              '<path class="csi-tag-fill" d="' + wobblyBox(tw, th, th / 2, 71 + i * 5 + k).fill + '"/>' +
              '<path d="' + pen(71 + i * 5 + k, tw, th, th / 2, .5, { AMPLITUDE: .7, WEIGHT: 1, WEIGHT_VARIATION: .4, SAMPLES: 60, END_OVERSHOOT: 7, CORNER_OVERSHOOT: 1.5 }) + '"/>';
          });
        };
        const btns = [...csIndex.querySelectorAll('button')];
        const ro = new ResizeObserver(es => es.forEach(e => inkItem(e.target, btns.indexOf(e.target))));
        btns.forEach(b => ro.observe(b));
      }
    }
    if (stackMode) {
      const deck = [...csCards], N = deck.length;
      const stage = csZone.querySelector('.cs-stage');
      const items = csIndex ? [...csIndex.querySelectorAll('button')] : [];
      const REST = [-2.5, 2, -1.5, 2.5, -1, 1.5, -2];          // each card's tilt on the pile
      const SPIN = [0, 14, -12, 16, -14, 12, -16];             // extra turn while it's being dealt
      csZone.style.setProperty('--n', N);
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const smooth = t => t * t * (3 - 2 * t);
      let topNow = -1, ticking = false, settled = -1, playing = -1, vidTimer = 0, popTimer = 0;
      // How far through the deck the page is, from 0 (first card) to N-1 (last card dealt).
      const progress = () => {
        const r = csZone.getBoundingClientRect(), run = csZone.offsetHeight - stage.offsetHeight;
        return run > 0 ? clamp(-r.top / run, 0, 1) * (N - 1) : 0;
      };
      const draw = () => {
        ticking = false;
        const p = progress(), H = stage.offsetHeight;
        let top = 0, topT = 1;
        deck.forEach((card, i) => {
          const t = i === 0 ? 1 : smooth(clamp(p - (i - 1), 0, 1));   // 0 = still below, 1 = on the pile
          const under = clamp(p - i, 0, 3);                            // how many cards have landed on top of it
          if (t > 0.5) { top = i; topT = t; }
          const y = (1 - t) * H * 0.95 + under * 14;
          const rot = REST[i % REST.length] + (1 - t) * SPIN[i % SPIN.length];
          const sc = 1 - under * 0.04;
          card.style.transform = `translate(-50%, -50%) translateY(${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
          card.style.visibility = t > 0.001 ? 'visible' : 'hidden';
          card.style.zIndex = String(i + 1);
        });
        if (top !== topNow) {
          topNow = top;
          deck.forEach((card, i) => {
            card.classList.toggle('is-top', i === top);
            card.tabIndex = i === top ? 0 : -1;
            card.setAttribute('aria-hidden', i === top ? 'false' : 'true');
          });
          items.forEach((b, i) => { b.classList.toggle('is-on', i === top); b.setAttribute('aria-current', i === top ? 'true' : 'false'); });
          // the side menu takes on the open project's color (see .rail-wash in style.css)
          if (items[top]) document.documentElement.style.setProperty('--page-acc', items[top].style.getPropertyValue('--acc'));
        }
        // The video starts once the top card has landed and stayed for a second, and stops when it leaves the top
        // or the section leaves the screen.
        const zr = csZone.getBoundingClientRect();
        document.documentElement.classList.toggle('deck-on', zr.top < innerHeight * 0.5 && zr.bottom > innerHeight * 0.5);
        const landed = topT > 0.97 && zr.bottom > 120 && zr.top < innerHeight - 120 ? top : -1;
        if (landed !== settled) {
          settled = landed;
          clearTimeout(vidTimer); clearTimeout(popTimer);
          // The cover's pieces come out a moment after it lands, and tuck back in as soon as it stops being on top.
          deck.forEach((card, i) => { if (i !== landed) { card.classList.remove('is-popped'); popVid(card, false); } });
          if (landed !== -1) popTimer = setTimeout(() => { deck[landed].classList.add('is-popped'); popVid(deck[landed], true); }, 250);
          if (playing !== -1 && playing !== landed) { playVid(deck[playing], false); playing = -1; }
          if (landed !== -1 && playing !== landed) vidTimer = setTimeout(() => { playing = landed; playVid(deck[landed], true); }, 1000);
        }
      };
      const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(draw); } };
      window.addEventListener('scroll', ask, { passive: true });
      window.addEventListener('resize', ask);
      draw();
      // A firm stop on each card: inside the deck, one wheel or trackpad gesture moves exactly one card, however hard
      // the flick. The page glides to that card's landing point and ignores the rest of the gesture (the trackpad's
      // momentum keeps sending events), so every cover gets to land and open. Coming from above or below, the deck
      // pulls you onto its first or last card. Scrollbar drags and keys scroll as normal.
      const stops = () => {
        const run = csZone.offsetHeight - stage.offsetHeight, top = csZone.getBoundingClientRect().top + window.scrollY;
        return deck.map((_, i) => Math.round(top + (N > 1 ? i / (N - 1) : 0) * run + 2));
      };
      // A new swipe is told apart from the old one's momentum by its speed: momentum only ever slows down, so a pause
      // or a jump in speed means the person scrolled again, even while the old momentum is still arriving.
      let wheelAt = 0, wheelAbs = 0, wheelDir = 0, glideEnd = 0;
      window.addEventListener('wheel', (e) => {
        if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;   // pinch zoom, sideways scroll
        const s = stops(), y = window.scrollY, dir = Math.sign(e.deltaY), reach = innerHeight * 0.6;
        if (!dir) return;
        const inside = dir > 0 ? (y >= s[0] - reach && y < s[N - 1] - 3) : (y > s[0] + 3 && y <= s[N - 1] + reach);
        if (!inside) return;
        e.preventDefault();
        const now = performance.now(), abs = Math.abs(e.deltaY);
        const fresh = now - wheelAt > 120 || dir !== wheelDir || (abs > wheelAbs * 1.4 + 2 && abs > 8);
        wheelAt = now; wheelAbs = abs; wheelDir = dir;
        if (now < glideEnd || !fresh) return;     // still gliding, or the same swipe's momentum
        const to = dir > 0 ? s.find(v => v > y + 3) : [...s].reverse().find(v => v < y - 3);
        if (to == null) return;
        glideEnd = now + 420;
        window.scrollTo({ top: to, behavior: 'smooth' });
      }, { passive: false });
      // The list: scroll to the point where that case study lands on top.
      items.forEach((b) => b.addEventListener('click', () => {
        // the project that's already open goes to its case study; any other one is brought to the top of the deck
        if (b.classList.contains('is-on') && deck[+b.dataset.i]) { deck[+b.dataset.i].click(); return; }
        const i = +b.dataset.i, run = csZone.offsetHeight - stage.offsetHeight;
        const zoneTop = csZone.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: zoneTop + (N > 1 ? i / (N - 1) : 0) * run + 2, behavior: 'smooth' });
      }));
      // On wide screens the list lives in the side menu, under "Work".
      if (csIndex && window.siteRail) window.siteRail.dock(csIndex);
    } else if (csIndex && !exhibitMode) {
      csIndex.hidden = true;   // the plain list doesn't use the side list
    }

    // ── The exhibit ──────────────────────────────────────────
    // The stage pins while the zone scrolls past, and the scroll moves the track sideways, one piece at a time, like
    // walking along a gallery wall. The piece in the middle is lit: full size, its caption shows, its cover's pieces
    // come out and its recording plays. The others wait at the sides, a little smaller and faded. The track eases
    // after the scroll (it never takes over the wheel), so it glides instead of jumping.
    if (exhibitMode) {
      // The row: the cards sit on one line in the normal page flow and drift slowly to the left on their own,
      // looping. Hovering pauses it. The arrow buttons, the left/right keys or a sideways swipe move it;
      // the up/down wheel always scrolls the page.
      const stage = csZone.querySelector('.cs-stage');
      // The stage spans from the side menu's right edge (or the window's left edge, without the menu) to the
      // window's right edge, so cards slide out of sight at the menu instead of passing behind it.
      const fitStage = () => {
        const nav = document.getElementById('site-nav');
        const railR = document.documentElement.classList.contains('has-rail') && nav ? nav.getBoundingClientRect().right : 0;
        stage.style.marginLeft = '0px';
        const left = stage.parentElement.getBoundingClientRect().left;
        stage.style.marginLeft = (railR - left) + 'px';
        stage.style.width = (document.documentElement.clientWidth - railR) + 'px';
        if (stage._arrows) { stage._arrows.style.left = stage.style.marginLeft; stage._arrows.style.width = stage.style.width; }
      };
      fitStage();
      addEventListener('resize', fitStage);
      addEventListener('load', fitStage);
      if ('ResizeObserver' in window) { const navEl = document.getElementById('site-nav'); if (navEl) new ResizeObserver(() => requestAnimationFrame(fitStage)).observe(navEl); }
      if (window.siteRail) window.siteRail.onChange(() => requestAnimationFrame(fitStage));
      // Arriving from another page, the menu and page padding settle a beat after this runs, which left the
      // row sitting under the menu. Refit when the row's own box changes, when the page is shown again
      // (back button), once fonts load, and on a couple of short timers as a backstop.
      if ('ResizeObserver' in window) { new ResizeObserver(() => requestAnimationFrame(fitStage)).observe(stage.parentElement); new ResizeObserver(() => requestAnimationFrame(fitStage)).observe(document.body); }
      addEventListener('pageshow', () => requestAnimationFrame(fitStage));
      if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(fitStage));
      [120, 400, 1000].forEach((ms) => setTimeout(fitStage, ms));
      const head = document.createElement('h2');
      head.className = 'sr-only'; head.textContent = 'Selected work';
      stage.prepend(head);
      if (csIndex) csIndex.hidden = true;

      // one copy of every card after the originals, so the loop never shows a gap
      const originals = [...csGrid.children];
      originals.forEach(el => {
        const c = el.cloneNode(true);
        c.classList.add('is-clone'); c.setAttribute('aria-hidden', 'true'); c.setAttribute('tabindex', '-1');
        c.querySelectorAll('a, [tabindex]').forEach(x => x.setAttribute('tabindex', '-1'));
        csGrid.appendChild(c);
      });
      // a copy opens what its original opens
      csGrid.addEventListener('click', e => {
        const c = e.target.closest('.cs-card.is-clone'); if (!c) return;
        const o = originals[+c.dataset.idx]; if (o) o.click();
      });
      // hover: the cover's pieces come out and its recording plays
      csGrid.querySelectorAll('.cs-card').forEach(card => {
        let t = 0;
        card.addEventListener('mouseenter', () => { card.classList.add('is-on', 'is-popped'); popVid(card, true); t = setTimeout(() => playVid(card, true), 500); });
        card.addEventListener('mouseleave', () => { clearTimeout(t); card.classList.remove('is-on', 'is-popped'); popVid(card, false); playVid(card, false); });
      });
      document.documentElement.classList.remove('exhibit-on', 'deck-on');

      const loopW = () => csGrid.children[originals.length].offsetLeft - csGrid.children[0].offsetLeft;
      const SPEED = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 24;   // px per second
      let x = 0, pending = 0, last = 0, raf = 0, visible = false, hover = false;
      const frame = t => {
        raf = 0;
        const dt = Math.min(.05, last ? (t - last) / 1000 : 0); last = t;
        if (!hover) x += SPEED * dt;
        const m = pending * Math.min(1, dt * 12); x += m; pending -= m;
        const w = loopW(); if (w > 0) x = ((x % w) + w) % w;
        csGrid.style.transform = `translate3d(${(-x).toFixed(2)}px, 0, 0)`;
        if (visible) raf = requestAnimationFrame(frame);
      };
      const go = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; go(); }).observe(stage);
      document.addEventListener('visibilitychange', () => { visible = !document.hidden && stage.getBoundingClientRect().bottom > 0; go(); });

      // a real pointer move counts as hovering (the row sliding under a still pointer doesn't)
      stage.addEventListener('pointermove', e => { if (!hover && (e.movementX || e.movementY)) hover = true; });
      stage.addEventListener('pointerleave', () => { hover = false; });
      // a sideways swipe moves the row; the normal up/down wheel always scrolls the page
      stage.addEventListener('wheel', e => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        pending += e.deltaX;
      }, { passive: false });
      // arrows: the buttons under the row, and the left/right keys while the row is on screen
      const step = () => (csGrid.children[1] ? csGrid.children[1].offsetLeft - csGrid.children[0].offsetLeft : 360);
      const nudge = dir => { pending += dir * step(); go(); };
      const arrows = document.createElement('div');
      arrows.className = 'cs-arrows';
      arrows.innerHTML = '<button type="button" class="cs-arrow" data-dir="-1" aria-label="Previous case studies">\u2190</button>' +
                         '<button type="button" class="cs-arrow" data-dir="1" aria-label="Next case studies">\u2192</button>';
      stage.after(arrows);
      stage._arrows = arrows; fitStage();
      arrows.addEventListener('click', e => { const b = e.target.closest('.cs-arrow'); if (b) nudge(+b.dataset.dir); });
      document.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        if (e.altKey || e.metaKey || e.ctrlKey || !visible) return;
        if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
        e.preventDefault();
        nudge(e.key === 'ArrowRight' ? 1 : -1);
      });
      // tabbing to a card brings it into view
      originals.forEach(el => el.addEventListener('focus', () => { x = Math.max(0, el.offsetLeft - 40); pending = 0; go(); }));
    }
  }

  // Art Ring — continuously rotating orbit of art cards
  const ringStage = document.getElementById('ring-stage');
  if (ringStage) {
    // Personal photos for the hero arc — kept separate from CREATIVE_ASSETS (which
    // feeds the Archive) so the two change independently. Order is intentional; the
    // arc holds exactly these 15, evenly spaced. Optimized copies live in
    // assets/hero-arc/ (milk-tea, salt-bread, and the four .webp were converted
    // from .HEIC); the full-res originals stay in assets/other pictures/ for re-cropping.
    const ARC_PHOTOS = window.ARC_PHOTOS = [
      { img: 'assets/hero-arc/adobe-symposium.webp',       caption: 'adobe ai symposium, 2025' },
      { img: 'assets/hero-arc/desolation-wilderness.webp', caption: 'desolation wilderness, no signal' },
      { img: 'assets/hero-arc/mdes-cohort.webp',           caption: 'mdes cohort all together' },
      { img: 'assets/hero-arc/elastic-mind.webp',          caption: 'design and the elastic mind' },
      { img: 'assets/hero-arc/materials-library.webp',     caption: 'the materials library @ sjsu' },
      { img: 'assets/hero-arc/mdes-at-adobe.webp',         caption: 'mdes cohort @ adobe' },
      { img: 'assets/hero-arc/mdes-bffs.webp',             caption: 'found my people' },
      { img: 'assets/hero-arc/milk-tea.jpg',              caption: 'the most peak tea ever' },
      { img: 'assets/hero-arc/salt-bread.webp',            caption: 'homemade salt bread!!' },
      { img: 'assets/hero-arc/sjhacks.webp',               caption: 'sjhacks 2026' },
      { img: 'assets/hero-arc/torii-gates.webp',           caption: 'torii gates, japan' },
      { img: 'assets/hero-arc/hotpot.jpg',               caption: 'i love hotpot' },
      { img: 'assets/hero-arc/if-ykyk.jpg',              caption: 'if ykyk' },
      { img: 'assets/hero-arc/baby-suna.webp',            caption: 'my baby suna' },
      { img: 'assets/hero-arc/pokemon-card.jpg',         caption: 'my prized piplup' },
    ];
    const ringItems = ARC_PHOTOS;

    const tooltip   = document.getElementById('ring-tooltip');
    const ttTitle   = document.getElementById('ring-tt-title');
    const ttMeta    = document.getElementById('ring-tt-meta');
    if (ttMeta) ttMeta.style.display = 'none';  // arc shows the caption only — no medium/year line

    // ── Hand-drawn photo frame ────────────────────────────────────────────
    // One wobbly SVG stroke traced around each arc photo, in place of a crisp
    // geometric border — same pen as the hand-drawn avatar (see handFramePath
    // at the top of buildPortfolio). The line weight (1.5) matches the avatar's
    // main contour: ~12–16px in its 2000px source, ×0.1 render scale ≈ 1.5px on
    // screen. Each card seeds its own jitter from its index, so no two frames
    // are identical but they read as one set. The viewBox matches the 64px card
    // 1:1 (stroke-width in units = px on screen); it scales with the card on
    // hover, like a drawn frame growing with the photo.
    function handFrameSVG(seed) {
      // 64px square, inset 2.4, r 11 — sits right at the photo edge.
      const d = handFramePath(seed, 64, 64, 11, 2.4, 0.9, 1.2, 1.1);
      return `<svg class="ring-card-frame" viewBox="0 0 64 64" fill="none" aria-hidden="true">` +
             `<path d="${d}" stroke="#1a1a1a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }

    ringItems.forEach((item, i) => {
      const card = document.createElement('div');
      card.className = 'ring-card';
      // Eager, not lazy: all sit above the fold in the hero, so lazy-loading
      // gives no benefit and would risk blank cards before the arc paints.
      // Photo lives in an inner clip (keeps the square crop + rounded corners);
      // the hand-drawn frame overlays it and is free to wobble past the edge.
      card.innerHTML =
        `<div class="ring-card-photo"><img src="${item.img}" alt="${item.caption}" /></div>` +
        handFrameSVG(i + 1);

      card.addEventListener('mouseenter', () => {
        ringPaused = true;
        ttTitle.textContent = item.caption || '';
        tooltip.classList.add('visible');
      });
      card.addEventListener('mousemove', (e) => {
        tooltip.style.left = e.clientX + 'px';
        tooltip.style.top  = (e.clientY - 6) + 'px';
      });
      card.addEventListener('mouseleave', () => {
        ringPaused = false;
        tooltip.classList.remove('visible');
      });
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        openRingLightbox(item.img, item.caption, '');
      });

      ringStage.appendChild(card);
    });

    const cards = Array.from(ringStage.querySelectorAll('.ring-card'));
    const n = cards.length;
    let theta = 0;
    let ringPaused = false;

    function getRadius() {
      const section = document.getElementById('ring-section');
      if (!section) return 280;
      return Math.max(220, Math.min(section.offsetWidth * 0.49, section.offsetHeight * 0.42, 420));
    }

    // ── Drag to spin ──────────────────────────────────────────
    // Listens on #ring-drag-zone (not #ring-section) — that zone is scoped to
    // start below the case-study cards so dragging never blocks their hover/click.
    const ringDragZone = document.getElementById('ring-drag-zone');
    let dragging = false;
    let coasting = false; // true after release, while momentum is still decaying
    let dragLastX = 0;
    let dragVelocity = 0; // radians/frame, decays after release for a momentum feel

    if (ringDragZone) {
      ringDragZone.style.cursor = 'grab';
      ringDragZone.addEventListener('pointerdown', (e) => {
        dragging = true;
        coasting = false;
        dragLastX = e.clientX;
        dragVelocity = 0;
        ringDragZone.style.cursor = 'grabbing';
        ringDragZone.setPointerCapture?.(e.pointerId);
      });
      ringDragZone.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - dragLastX;
        dragLastX = e.clientX;
        const delta = dx * 0.004;
        theta += delta;
        // Smooth the velocity estimate so a flick's speed isn't lost to one noisy last-frame delta
        dragVelocity = dragVelocity * 0.7 + delta * 0.3;
      });
      function endDrag() {
        if (!dragging) return;
        dragging = false;
        coasting = true;
        ringDragZone.style.cursor = 'grab';
      }
      ringDragZone.addEventListener('pointerup', endDrag);
      ringDragZone.addEventListener('pointerleave', endDrag);
      ringDragZone.addEventListener('pointercancel', endDrag);
    }

    // ── Center icon: flip through expressions on its own ──────
    // The ring of images is always visible/rotating; the center drawing cycles
    // its expression variants autonomously (no hover) — a hard cut every 1s.
    const ringIconImg = document.querySelector('.ring-photo.ring-icon img');
    if (ringIconImg) {
      const ICONS = [
        'assets/icons/center-icon.webp',           // default / first frame
        'assets/icons/center-icon-wink.webp',
        'assets/icons/center-icon-sleep.webp',
        'assets/icons/center-icon-confused.webp',
      ];
      // Preload the whole set up front so the first swap has no blank frame.
      ICONS.forEach(src => { new Image().src = src; });

      const HOLD_MS = 1000; // instant swap, one second per expression

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Expression cycle, pausable so the hover bubble can take the stage.
      let idx = 0, cycleTimer = null;
      function startCycle() {
        if (reduceMotion || cycleTimer) return;
        cycleTimer = setInterval(() => {
          idx = (idx + 1) % ICONS.length;
          ringIconImg.src = ICONS[idx]; // preloaded, so this is a clean cut
        }, HOLD_MS);
      }
      function stopCycle() { clearInterval(cycleTimer); cycleTimer = null; }
      // The boot loader (see index.html) sets __introBootActive while it plays
      // its munch beat. Hold the expression cycle until it hands off ('intro:done')
      // so this starts clean at the first frame — no visible seam. If there's no
      // boot (returning session / reduced motion), start immediately.
      if (window.__introBootActive) {
        document.addEventListener('intro:done', startCycle, { once: true });
      } else {
        startCycle();
      }
      window.addEventListener('pagehide', stopCycle, { once: true });

      // ── Hover speech bubble ──────────────────────────────────
      // Shows a random line on hover (never the same one twice in a row) and
      // pauses the expression cycle so only one thing moves at a time.
      const avatar = ringIconImg.closest('.ring-photo.ring-icon');
      const bubble = avatar && avatar.querySelector('.avatar-bubble');
      const bubbleText = bubble && bubble.querySelector('.avatar-bubble-text');
      const BUBBLE_LINES = [
        'hi, i’m sydney 👋',
        'watching youtube 📺',
        'running a 5k 🏃‍♀️',
        'baking focaccia bread 🍞',
        'trying new cafes ☕',
        'joining hackathons 💻',
      ];
      if (bubble && bubbleText) {
        let lastLine = -1;
        const pickLine = () => {
          if (BUBBLE_LINES.length < 2) return 0;
          let n;
          do { n = Math.floor(Math.random() * BUBBLE_LINES.length); } while (n === lastLine);
          return (lastLine = n);
        };
        avatar.addEventListener('mouseenter', () => {
          bubbleText.textContent = BUBBLE_LINES[pickLine()];
          bubble.classList.add('is-visible');
          stopCycle(); // one thing at a time
        });
        avatar.addEventListener('mouseleave', () => {
          bubble.classList.remove('is-visible');
          startCycle();
        });
      }
    }

    function tick() {
      if (dragging) {
        // momentum applied live while dragging is just the direct delta above
      } else if (ringPaused) {
        // hovering a card — fully frozen so the tooltip stays put
      } else if (coasting) {
        if (Math.abs(dragVelocity) > 0.00005) {
          theta += dragVelocity;
          dragVelocity *= 0.975;
        } else {
          coasting = false;
          dragVelocity = 0;
        }
      } else {
        theta += 0.0008;
      }
      const R = getRadius();
      cards.forEach((card, i) => {
        const a = theta + (2 * Math.PI / n) * i;
        const x = Math.cos(a) * R;
        const y = Math.sin(a) * R;

        card.style.left = x + 'px';
        card.style.top  = y + 'px';

        const rotDeg = (a * 180 / Math.PI + 90).toFixed(2);
        card.style.setProperty('--card-rot', rotDeg + 'deg');

        const raw = -Math.sin(a);
        const opacity = Math.max(0, Math.min(1, raw * 2 + 0.15));
        card.style.opacity = String(opacity.toFixed(3));
        card.style.pointerEvents = opacity > 0.25 ? 'all' : 'none';
        card.style.zIndex = opacity > 0.1 ? String(Math.round(raw * 5 + 50)) : '1';
      });
      requestAnimationFrame(tick);
    }
    tick();
  }
})();

// ── Hero scroll nudge ────────────────────────────────────────
// Fade the ↓ in ~1s AFTER load (it's for someone who's stopped, not a
// greeting). It then tracks scroll position: it holds visible until you've
// scrolled past HIDE_AT, fades out, and fades back in once you return near the
// top. The gap between SHOW_AT and HIDE_AT is a hysteresis band so it doesn't
// flicker while you hover around the threshold.
(function () {
  const el = document.getElementById('scroll-indicator');
  if (!el) return;

  const HIDE_AT = 160; // px scrolled before it fades out — the "hold"
  const SHOW_AT = 40;  // back within this of the top → fade it back in

  let introReady = false; // don't show until the ~1s landing delay has passed
  let shown = false;

  function show() {
    if (shown) return;
    shown = true;
    el.classList.add('is-in');
    el.classList.remove('is-out');
  }
  function hide() {
    if (!shown) return;
    shown = false;
    el.classList.remove('is-in');
    el.classList.add('is-out');
  }

  // Initial landing: reveal ~1s in, but only if they're actually at the top.
  setTimeout(() => {
    introReady = true;
    if (window.scrollY <= SHOW_AT) show();
  }, 1000);

  window.addEventListener('scroll', () => {
    if (!introReady) return;
    const y = window.scrollY;
    if (y > HIDE_AT) hide();
    else if (y <= SHOW_AT) show();
  }, { passive: true });
})();

// ── Ring lightbox ────────────────────────────────────────────
function openRingLightbox(src, title, meta) {
  document.getElementById('ring-lb-img').src   = src;
  document.getElementById('ring-lb-title').textContent = title || '';
  document.getElementById('ring-lb-meta').textContent  = meta  || '';
  document.getElementById('ring-lightbox').classList.add('open');
}

function closeRingLightbox(e) {
  if (!e || e.target !== document.getElementById('ring-lb-img')) {
    document.getElementById('ring-lightbox').classList.remove('open');
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.getElementById('ring-lightbox')?.classList.remove('open');
  }
});

// ── Experience accordion toggle ──────────────────────────────
function toggleExp(el) {
  el.classList.toggle('exp-open');
}


// ── Minecraft Lightbox ──────────────────────────────────────
function openMcLightbox(src) {
  const lb = document.getElementById('mc-lightbox');
  const img = document.getElementById('mc-lightbox-img');
  if (!lb || !img) return;
  img.src = src;
  lb.classList.add('open');
}

function closeMcLightbox() {
  const lb = document.getElementById('mc-lightbox');
  if (lb) lb.classList.remove('open');
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMcLightbox();
});


// ── Live Calendar ───────────────────────────────────────────
function buildCalendar() {
  const now    = new Date();
  const year   = now.getFullYear();
  const month  = now.getMonth();    // 0-indexed
  const today  = now.getDate();
  const todayDow = now.getDay();    // 0=Sun…6=Sat

  const MONTH_NAMES = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const DAY_LETTERS = ['S','M','T','W','T','F','S'];

  const firstDow    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let html = `<div class="cal-month">${MONTH_NAMES[month]}</div>`;

  // Header row — bold today's column
  html += '<div class="cal-row cal-header">';
  DAY_LETTERS.forEach((d, i) => {
    html += `<span class="${i === todayDow ? 'cal-bold' : 'cal-dim'}">${d}</span>`;
  });
  html += '</div>';

  // Build flat cell array
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  // Render rows
  for (let r = 0; r < cells.length; r += 7) {
    html += '<div class="cal-row">';
    for (let c = 0; c < 7; c++) {
      const d = cells[r + c];
      if (d === null) {
        html += '<span class="cal-dim"></span>';
      } else if (d === today) {
        html += `<span class="cal-today">${d}</span>`;
      } else {
        html += `<span class="cal-dim">${d}</span>`;
      }
    }
    html += '</div>';
  }

  const widget = document.getElementById('calendarWidget');
  if (widget) widget.innerHTML = html;
}
buildCalendar();


// ── Draggable — positions saved to localStorage automatically ─
const LAYOUT_KEY = 'sydney_desktop_layout';
const LAYOUT_VERSION = '16'; // bump to push new default positions to all visitors

// ── Two-widget layout — canyon photo + music player side by side ──
// dc-left is 500px wide. Both widgets are 182px wide.
// Left:  frosted (canyon)  x=16,  y=16  → 182×246 → bottom 262
// Right: miniplay          x=214, y=32  (slightly lower for visual rhythm)
const DEFAULT_LAYOUT = {
  "frosted":  { "left": "16px",  "top": "16px" },
  "miniplay": { "left": "214px", "top": "32px" },
};


// Press Ctrl+Shift+L to copy layout JSON to clipboard
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && e.key === 'L') {
    const data = localStorage.getItem(LAYOUT_KEY) || '{}';
    navigator.clipboard.writeText(data).then(() => alert('Layout copied! Paste it in the chat.'));
  }
});

function saveLayout(id, left, top) {
  try {
    const layout = JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}');
    // Save top as px, left as column-relative px (already relative since drag
    // uses getBoundingClientRect then sets left within the column's context)
    layout[id] = { left, top };
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
  } catch(e) {}
}

function loadLayout() {
  try {
    return JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}');
  } catch(e) { return {}; }
}

// On page load, apply default positions — resets on every refresh.
(function restoreLayout() {
  document.querySelectorAll('[data-layout-id]').forEach(el => {
    const id = el.dataset.layoutId;
    if (!id || !DEFAULT_LAYOUT[id]) return;
    const { left, top } = DEFAULT_LAYOUT[id];
    if (left) {
      el.style.left  = left;
      el.style.right = 'auto';
    }
    if (top) el.style.top = top;
  });
})();

function makeDraggable(el) {
  let startX, startY, startLeft, startTop, isDragging = false;
  const id = el.dataset.layoutId;

  el.addEventListener('mousedown', e => {
    if (['BUTTON','A','INPUT'].includes(e.target.tagName) && e.target !== el) return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = el.getBoundingClientRect();
    // Subtract the column's offset so left/top are column-relative, not viewport-relative
    const col = el.closest('.dc-left, .dc-middle, .dc-right');
    const colRect = col ? col.getBoundingClientRect() : { left: 0, top: 0 };
    startLeft = rect.left - colRect.left;
    startTop  = rect.top  - colRect.top;
    el.style.left  = startLeft + 'px';
    el.style.right = 'auto';
    el.style.top   = startTop  + 'px';
    el.classList.add('dragging');
    e.preventDefault();
  });

  document.addEventListener('mousemove', e => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    el.style.left = `${startLeft + dx}px`;
    el.style.top  = `${startTop  + dy}px`;
  });

  document.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    el.classList.remove('dragging');
    if (id) saveLayout(id, el.style.left, el.style.top);
  });
}

document.querySelectorAll('.draggable').forEach(makeDraggable);


// ── Custom Cursor ────────────────────────────────────────────
(function() {
  const dot  = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  // Pages without the dot and ring still get the pill that follows the cursor over gallery pieces.
  const pillOnly = !dot || !ring;
  if (pillOnly && !document.querySelector('[data-feed]')) return;

  let ringX = 0, ringY = 0;

  if (!pillOnly) document.addEventListener('mousemove', e => {
    // Inside #home the photo trail takes over (unless reduced-motion disabled
    // it, in which case __heroTrailActive is unset and the dot/ring stay live).
    if (window.__heroTrailActive && e.target.closest('#home')) return;
    dot.style.left  = e.clientX + 'px';
    dot.style.top   = e.clientY + 'px';
    // Ring follows with slight lag via requestAnimationFrame
    ringX += (e.clientX - ringX) * 0.18;
    ringY += (e.clientY - ringY) * 0.18;
    ring.style.left = e.clientX + 'px';
    ring.style.top  = e.clientY + 'px';
  });

  // Expand ring on hover over interactive elements
  const HOVER_SEL = 'a, button, .dock-icon, [onclick], .draggable, .cr-tab, .cs-file, .desktop-icon';
  document.addEventListener('mouseover', e => {
    if (e.target.closest(HOVER_SEL)) document.body.classList.add('cursor-hover');
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest(HOVER_SEL)) document.body.classList.remove('cursor-hover');
  });

  // Over a case study cover the dot becomes a "View case study" label, so it's clear the cover opens the case study.
  const view = document.createElement('div');
  view.className = 'cursor-view'; view.setAttribute('aria-hidden', 'true');
  view.innerHTML = '<span class="cv-in">View case study <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 9l6-6M4.5 3H9v4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  document.body.appendChild(view);
  const VIEW_SEL = '.cs-zone.is-list .cs-card:not(.is-soon), .cs-card.is-top, .cs-zone.is-exhibit .cs-card.is-on:not(.is-soon)';
  const viewIn = view.querySelector('.cv-in');
  const caseLabel = viewIn.innerHTML;
  // The label is a hand-drawn bubble with a small arrow from its corner back to the cursor, like the nav's
  // hover clouds. It's redrawn only when the text (and so the size) changes.
  const CV_ARROW = 'M12 3 C6 -2 0 -5 -7 -8 M-7 -8 L1 -9.5 M-7 -8 L-2 -1.5';
  const drawView = () => {
    let seed = 7; for (const ch of viewIn.textContent) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    // plain pill now (no drawn outline): digital UI stays clean black and white
    void seed; void CV_ARROW;
  };
  const setView = (html) => { viewIn.innerHTML = html; drawView(); };
  drawView();
  if (document.fonts) document.fonts.ready.then(drawView);
  const arrow = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 9l6-6M4.5 3H9v4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const escText = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let shown = caseLabel, pending = caseLabel, swapT = 0, lastPiece = null;
  // Over a playground piece the same pill shows the piece's name and medium instead.
  document.addEventListener('mousemove', e => {
    view.style.left = e.clientX + 'px'; view.style.top = e.clientY + 'px';
    const t = e.target.closest ? e.target : null;
    const pg = t && t.closest('.pg-tile');
    const html = pg
      ? '<b>' + escText(pg.dataset.title) + (pg.classList.contains('is-link') ? arrow : '') + '</b>' + (pg.dataset.medium ? '<span class="cv-m">' + escText(pg.dataset.medium) + '</span>' : '')
      : caseLabel;
    // Moving straight from one piece to another: the box shrinks into the cursor, swaps its text, then grows
    // back out, so the change is easy to see.
    if (html !== shown || swapT) {
      pending = html;
      if (pg && lastPiece && lastPiece !== pg && view.classList.contains('is-piece') && document.body.classList.contains('cursor-view-on')) {
        if (!swapT) {
          view.classList.add('is-swap');
          swapT = setTimeout(() => { swapT = 0; shown = pending; view.classList.remove('is-swap'); setView(shown); }, 170);
        }
      } else if (!swapT) { shown = html; view.classList.toggle('is-piece', !!pg); setView(html); }
    }
    if (pg) lastPiece = pg; else if (!swapT) lastPiece = null;
    view.classList.toggle('is-piece', !!pg || !!swapT);
    document.body.classList.toggle('cursor-view-on', !!(t && (pg || (!pillOnly && t.closest(VIEW_SEL)))));
  });
  document.addEventListener('mouseleave', () => document.body.classList.remove('cursor-view-on'));

  // Click flash
  document.addEventListener('mousedown', () => document.body.classList.add('cursor-click'));
  document.addEventListener('mouseup',   () => document.body.classList.remove('cursor-click'));
})();


// ── Hero Cursor Trail ────────────────────────────────────────
// Inside #home only, moving the mouse leaves a trail of small raw photos.
// It replaces the dot/ring + sparkle in the hero: when this trail is active
// (window.__heroTrailActive), those two IIFEs early-return over #home. Under
// prefers-reduced-motion the trail is disabled and never sets that flag, so
// the normal dot/ring + sparkle keep working in the hero too.
(function() {
  // Turned off 2026-12-04: she wants no cursor trail. Returning here also
  // leaves __heroTrailActive unset, so the normal cursor works over the hero.
  return;
  const hero = document.getElementById('home');
  if (!hero) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Filenames must match assets/cursor-trail/ exactly (GitHub Pages is
  // case-sensitive). 24 photos; the reference screenshot + clover-spiral are
  // intentionally not in the pool.
  const POOL = [
    'apple-stars.jpg', 'flower-stars.jpg', 'clover.jpg', 'swirl-pastel.jpg',
    'rain-dots-blue.jpg', 'confetti-street.jpg', 'kiwi-stars.jpg', 'pixel-ghost.jpg',
    'red-dots.jpg', 'diagonal-landscape.jpg', 'water-beads.jpg', 'star-spiral.jpg',
    'meadow-bokeh.jpg', 'dot-collage.jpg', 'garden-cutout.jpg', 'gummy-bears.jpg',
    'sparkle-grass.jpg', 'dance-figures.jpg', 'sheet-music-bokeh.jpg', 'ocean-sparkle.jpg',
    'soda-bottles.jpg', 'file-icons-sky.jpg', 'moss-pixel.jpg', 'orchid-pastel.jpg',
  ];
  const BASE = 'assets/cursor-trail/';
  const MOVE_THRESHOLD = 32;   // px the pointer must travel before another spawn
  const MAX_TRAILS = 22;       // hard cap on concurrent trail photos
  let lastX = null, lastY = null, lastIdx = -1, count = 0;

  // Signal the dot/ring + sparkle IIFEs to stand down over #home.
  window.__heroTrailActive = true;

  hero.addEventListener('mousemove', (e) => {
    if (lastX !== null) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (dx * dx + dy * dy < MOVE_THRESHOLD * MOVE_THRESHOLD) return;
    }
    lastX = e.clientX; lastY = e.clientY;
    if (count >= MAX_TRAILS) return;   // skip (don't queue) past the cap

    // random photo, never the immediately previous one
    let idx = Math.floor(Math.random() * POOL.length);
    if (POOL.length > 1 && idx === lastIdx) idx = (idx + 1) % POOL.length;
    lastIdx = idx;

    const size = Math.random() * 10 + 20;      // 20–30px
    const rot  = (Math.random() - 0.5) * 24;   // ±12deg
    const jx   = (Math.random() - 0.5) * 10;   // ±5px position jitter
    const jy   = (Math.random() - 0.5) * 10;

    const img = document.createElement('img');
    img.className = 'hero-cursor-trail';
    img.src = BASE + POOL[idx];
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.style.left  = (e.clientX + jx) + 'px';
    img.style.top   = (e.clientY + jy) + 'px';
    img.style.width = size + 'px';
    img.style.setProperty('--rot', rot + 'deg');

    document.body.appendChild(img);
    count++;
    img.addEventListener('animationend', () => { img.remove(); count--; }, { once: true });
  });
})();


// ── Bounce Animations ────────────────────────────────────────
function triggerBounce(el, cls = 'bounce-active') {
  el.classList.remove(cls);
  void el.offsetWidth; // reflow to restart animation
  el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
}

// Dock icons bounce on click
document.querySelectorAll('.dock-icon').forEach(el => {
  el.addEventListener('click', () => triggerBounce(el, 'bounce-active'));
});

// Make overlay windows draggable by their chrome
document.querySelectorAll('.overlay-window').forEach(win => {
  const chrome = win.querySelector('.window-chrome, .cr-chrome');
  if (!chrome) return;
  let isDragging = false, startX, startY, startMarginL, startMarginT;
  chrome.style.cursor = 'grab';
  chrome.addEventListener('mousedown', e => {
    if (e.target.closest('.traffic-lights-wrap')) return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startMarginL = parseFloat(win.style.marginLeft) || 0;
    startMarginT = parseFloat(win.style.marginTop)  || 0;
    chrome.style.cursor = 'grabbing';
    e.preventDefault();
  });
  document.addEventListener('mousemove', e => {
    if (!isDragging) return;
    win.style.marginLeft = `${startMarginL + (e.clientX - startX)}px`;
    win.style.marginTop  = `${startMarginT + (e.clientY - startY)}px`;
  });
  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      chrome.style.cursor = 'grab';
    }
  });
});

// ── Mobile helpers ───────────────────────────────────────────
function mobToggle(bodyId, chevId) {
  const body = document.getElementById(bodyId);
  const chev = document.getElementById(chevId);
  if (!body) return;
  body.classList.toggle('open');
  if (chev) chev.classList.toggle('open');
}

// The drawer is `inert` while closed, so its links stay out of the tab order
// and away from screen readers until the menu is opened.
function mobDrawerEls() {
  return {
    drawer: document.getElementById('mob-drawer'),
    backdrop: document.getElementById('mob-drawer-backdrop'),
    toggle: document.querySelector('.mob-hamburger'),
  };
}
function mobDrawerOpen() {
  const { drawer, backdrop, toggle } = mobDrawerEls();
  if (!drawer) return;
  drawer.classList.add('open');
  backdrop?.classList.add('open');
  drawer.inert = false;
  drawer.removeAttribute('aria-hidden');
  toggle?.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  drawer.querySelector('.mob-drawer-close')?.focus();
}
function mobDrawerClose() {
  const { drawer, backdrop, toggle } = mobDrawerEls();
  if (!drawer) return;
  const hadFocus = drawer.contains(document.activeElement);
  drawer.classList.remove('open');
  backdrop?.classList.remove('open');
  drawer.inert = true;
  drawer.setAttribute('aria-hidden', 'true');
  toggle?.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  if (hadFocus) toggle?.focus();
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.getElementById('mob-drawer')?.classList.contains('open')) mobDrawerClose();
});

(function initMobGallery() {
  const el = document.getElementById('mob-gallery');
  if (!el) return;

  const gdItems = (CREATIVE_ASSETS.graphic.rows || []).flat().filter(r => r.img);
  const artItems = (CREATIVE_ASSETS.artwork.rows || []).flat().filter(r => r.img && !r.empty);
  const photoItems = [
    ...(CREATIVE_ASSETS.photo.rows1 || []),
    ...(CREATIVE_ASSETS.photo.rows2 || []),
  ].map(({ src, year }) => ({
    img: src,
    title: src.split('/').pop().replace(/\.[^.]+$/, '').replace(/^ph-/, '').replace(/-/g, ' ')
  }));

  const all = [];
  const max = Math.max(gdItems.length, artItems.length, photoItems.length);
  for (let i = 0; i < max; i++) {
    if (gdItems[i]) all.push(gdItems[i]);
    if (photoItems[i]) all.push(photoItems[i]);
    if (artItems[i]) all.push(artItems[i]);
  }

  all.slice(0, 18).forEach(item => {
    const div = document.createElement('div');
    div.className = 'mob-gallery-item';
    const label = (item.title || '').replace(/\b\w/g, c => c.toUpperCase());
    div.innerHTML = `<img src="${item.img}" alt="${label}" loading="lazy" /><div class="mob-gallery-label">${label}</div>`;
    el.appendChild(div);
  });
})();


// ── Scroll-triggered reveal ──────────────────────────────────
// Watches any [data-reveal] element; when it scrolls into view, adds
// .is-visible (CSS handles the fade + rise) then stops watching it so it
// never re-animates. Honors [data-reveal-delay] (seconds) for staggered
// cascades, and respects prefers-reduced-motion by showing everything at once.
(function initReveal() {
  const els = document.querySelectorAll('[data-reveal]');
  if (!els.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const delay = el.getAttribute('data-reveal-delay');
      if (delay) el.style.transitionDelay = `${delay}s`;
      el.classList.add('is-visible');
      obs.unobserve(el); // reveal once, never again
    });
  }, { rootMargin: '0px 0px -100px 0px', threshold: 0 });

  els.forEach(el => observer.observe(el));
})();


// ── Marketing bento — open a card's write-up as a modal ───────────────────
// The panel is a portal: it lives in #mkw-panels (out of the grid) and is
// moved into the body-level .mkw-modal on open, so the grid never reserves
// space or shifts. One modal at a time; scrim + dialog animate in/out; the
// body is scroll-locked (scrollbar compensated) and focus is trapped, then
// returned to the triggering card on close.
(function initMktgModal() {
  const overlay = document.getElementById('mkw-modal-overlay');
  const store = document.getElementById('mkw-panels');
  if (!overlay || !store) return;

  const modal = overlay.querySelector('.mkw-modal');
  const scroll = overlay.querySelector('.mkw-modal-scroll');
  const closeBtn = overlay.querySelector('.mkw-modal-close');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

  let currentPanel = null; // the .mkw-panel currently portaled into the modal
  let lastTrigger = null;  // element to restore focus to on close
  let openKey = null;
  let animating = false;

  function keyFromTrigger(t) {
    if (t.hasAttribute('data-mkw-open')) return t.getAttribute('data-mkw-open');
    const card = t.closest('.mkw');
    return card && card.id.startsWith('mkw-') ? card.id.slice(4) : null;
  }

  function lockScroll() {
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.setProperty('--mkw-sbw', sbw + 'px');
    document.documentElement.classList.add('mkw-modal-lock');
  }
  function unlockScroll() {
    document.documentElement.classList.remove('mkw-modal-lock');
    document.documentElement.style.removeProperty('--mkw-sbw');
  }

  function open(key, trigger) {
    const panel = document.getElementById('panel-' + key);
    if (!panel || openKey === key || animating) return; // no panel yet → no-op
    if (currentPanel) store.appendChild(currentPanel); // enforce one at a time
    scroll.appendChild(panel);
    scroll.scrollTop = 0;
    currentPanel = panel;
    openKey = key;
    lastTrigger = trigger || null;

    const name = panel.querySelector('.mkw-panel-name');
    modal.setAttribute('aria-label', name ? name.textContent.trim() : 'Details');

    lockScroll();
    overlay.hidden = false;
    // paint the closed state, then transition to open on the next frame
    requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add('is-open')));
    modal.focus();
    document.addEventListener('keydown', onKeydown, true);
  }

  function close() {
    if (openKey === null || animating) return;
    const trigger = lastTrigger;
    animating = true;
    overlay.classList.remove('is-open');

    const finish = () => {
      if (!animating) return;
      animating = false;
      overlay.hidden = true;
      if (currentPanel) { store.appendChild(currentPanel); currentPanel = null; }
      openKey = null;
      unlockScroll();
      document.removeEventListener('keydown', onKeydown, true);
      if (trigger && trigger.focus) trigger.focus();
      lastTrigger = null;
    };

    if (reduce) { finish(); return; }
    let done = false;
    const onEnd = (e) => {
      if (e.target !== modal || done) return;
      done = true;
      modal.removeEventListener('transitionend', onEnd);
      finish();
    };
    modal.addEventListener('transitionend', onEnd);
    setTimeout(() => { if (!done) { done = true; modal.removeEventListener('transitionend', onEnd); finish(); } }, 400);
  }

  function onKeydown(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') trapTab(e);
  }

  function trapTab(e) {
    const items = [...modal.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
    if (!items.length) { e.preventDefault(); modal.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === modal)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  // ── Triggers (delegated on the document) ──
  // Delegated globally so it works for the archive Branding & Marketing prints
  // (built by initArchive) as well as any other [data-mkw-open] trigger.
  document.addEventListener('click', e => {
    const trigger = e.target.closest('.mkw-summary, [data-mkw-open]');
    if (!trigger) return;
    const key = keyFromTrigger(trigger);
    if (key) open(key, trigger);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const trigger = e.target.closest('.mkw-summary, [data-mkw-open]');
    if (!trigger) return;
    e.preventDefault();
    const key = keyFromTrigger(trigger);
    if (key) open(key, trigger);
  });

  // ── Close: × button and backdrop (anything outside the dialog box) ──
  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', e => {
    if (!e.target.closest('.mkw-modal')) close();
  });
})();


// ── "playground" — a photo feed (#playground) ────────────────
// Everything Sydney has made outside the case studies, in one masonry feed: projects (playing their
// recordings), design work and photos. Hovering a piece shows its name and medium. Projects open their
// live link; everything else opens larger in the ring lightbox.
// `ar` is each piece's height / width, so the columns can be balanced before anything loads.
(function initFeed() {
  const root = document.getElementById('playground');
  const feed = root && root.querySelector('[data-feed]');
  if (!feed) return;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const P = 'assets/stacks/photo-video/', A = 'assets/stacks/art/';
  // Listed here oldest to newest; the feed shows them newest first (reversed below). `band: 'wide'` = the
  // horizontal recordings, two to a row (`row` names the row); runs of other pieces between them form a
  // masonry block. Photography lives in one `stack` tile that deals through the photos.
  const ITEMS = [
    { stack: [
        { img: P + 'ph-joshua.webp', title: 'Joshua Tree', medium: 'Photography · Nikon Z7, Lightroom · 2021' },
        { img: P + 'ph-sunset.webp', title: 'Sunset Beach', medium: 'Photography · Nikon Z7, Lightroom · 2022' },
        { img: P + 'ph-confetti.webp', title: 'Concert Confetti', medium: 'Photography · iPhone, Lightroom · 2023' },
        { img: P + 'ph-space-needle.webp', title: 'Space Needle', medium: 'Photography · Nikon Z7, Lightroom · 2024' },
        { img: P + 'ph-flowers.webp', title: 'Spring Flowers', medium: 'Photography · Nikon Z7, Lightroom · 2024' },
        { img: P + 'ph-koi.webp', title: 'Koi Fish', medium: 'Photography · Nikon Z7, Lightroom · 2025' },
        { img: P + 'ph-temple.webp', title: 'Temple', medium: 'Photography · Nikon Z7, Lightroom · 2025' },
        { img: P + 'ph-bryant.webp', title: 'Bryant Barnes', medium: 'Photography · iPhone, Lightroom · 2025' },
        { img: P + 'ph-vendor.webp', title: 'Street Vendor', medium: 'Photography · Nikon Z7, Lightroom · 2025' },
      ], ar: 1.3, title: 'Photography', medium: '' },
    { img: A + 'art-music-album.webp', ar: 514 / 525, title: 'Music Album Illustration', medium: 'Illustration · Medibang Paint Pro · 2022',
      desc: 'Cover art I illustrated for LiiO\'s album Bright Skies.' },
    { img: A + 'gd-fall-rush.webp', ar: 514 / 529, title: 'UCR Alpha Phi Omega Rush Flyer', medium: 'Graphic design · Canva, Procreate, Photoshop · 2023',
      desc: 'The fall 2023 recruitment flyer for UCR\'s Alpha Phi Omega chapter. As chapter historian I designed the rush flyers, social media graphics and event photos.' },

    { band: 'wide', row: 'yt', video: 'assets/playground/seattle.mp4', img: 'assets/playground/seattle.jpg?v=2', ar: 360 / 640,
      title: 'seattle', medium: 'Video · 2024',
      desc: 'A personal video project.' },
    { band: 'wide', row: 'yt', video: 'assets/playground/lofi-room.mp4', img: 'assets/playground/lofi-room.jpg?v=2', ar: 720 / 1280,
      title: 'Lofi Room', medium: '3D model · Video · 2024',
      desc: 'A cozy lofi room I modeled and animated in Blender, then edited in CapCut.' },

    { img: A + 'art-haliene.webp', ar: 514 / 384, title: 'Official Jersey for HALIENE Water EP', medium: 'Merch design · Procreate, Photoshop · 2025',
      desc: 'Official merch for HALIENE, a touring EDM artist: a jersey for the Water EP, sold on the artist\'s site. I designed it while working with Next Step Management on HALIENE\'s artwork and visual identity.' },
    { img: A + 'art-tree.webp', ar: 514 / 476, title: 'Tree Illustration', medium: 'Illustration · Procreate · 2025',
      desc: 'A personal illustration project.' },
    { img: A + 'fruit plate illustration.webp', ar: 2360 / 1640, title: 'Fruit Plate Illustration', medium: 'Illustration · Procreate · 2026',
      desc: 'A personal illustration project.' },
    { img: 'assets/little wins bakehouse/physical and print/menu.webp', ar: 1014 / 901,
      title: 'Little Wins Bakehouse Menu', medium: 'Print design · 2026',
      desc: 'A printed menu for Little Wins Bakehouse, a micro-bakery in San Francisco. I designed the bakery\'s full brand identity: logo system, stickers, business cards and packaging.' },
    { video: 'assets/case studies/soundbite/soundbite screens - scanning qr code.mp4', img: 'assets/case studies/soundbite/soundbite-thumb.webp', ar: 1616 / 910,
      title: 'soundbite', medium: 'Product concept · Figma', href: 'soundbite', same: true, go: 'Read the case study',
      desc: 'A sensory-enhanced snack concept pairing mood-based flavors with QR-triggered 3D spatial audio. Scan the wrapper, put on headphones, and a soundscape matched to that flavor\'s mood plays while you eat.' },
    { img: 'assets/icons/ppf-thumb.webp', ar: 662 / 1024,
      title: 'past / present / future', medium: 'Website · Figma', href: 'https://www.figma.com/proto/MDJjsmm2Hyi5fHFBFJLIBn/m3-past-present-future-site?node-id=1-2&t=km5SQGWGHu2ioRcs-1&scaling=contain&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=1%3A2&show-proto-sidebar=1',
      desc: 'Technology visualized across three generations.', go: 'Open the prototype' },
    { img: 'assets/graphic design/gd-concept-map.webp', ar: 514 / 345, title: 'MDes Thesis Concept Map', medium: 'Information design',
      desc: 'Made for a class in my MDes program: a map of my thesis concept and the subjects and fields related to it.' },
    { video: 'assets/playground/pantry-pop.mp4', img: 'assets/playground/pantry-pop-cover.jpg', ar: 810 / 1440,
      title: 'pantry pop', medium: 'Blind box game · Web', href: 'https://pantry-pop.netlify.app/',
      desc: 'A vibe-coded food blind box simulator.' },

    { band: 'wide', row: 'aug', video: 'assets/playground/keeb-sim.mp4', img: 'assets/playground/keeb-sim.jpg', ar: 810 / 1440,
      title: 'keeb sim', medium: 'Keyboard simulator · Web', href: 'https://keebsim.netlify.app/',
      desc: 'A mechanical keyboard simulator. Pick a switch, paint the keycaps, hear every keypress, then type a test on the board you just built.' },
    { band: 'wide', row: 'aug', video: 'assets/playground/soundtrails.mp4', img: 'assets/playground/soundtrails.jpg', ar: 810 / 1440,
      title: 'soundtrails', medium: 'Data visualization · Web', href: 'https://soundtrails.netlify.app/',
      desc: 'A week of my listening history mapped onto the places I was in. Every song leaves a colored trail across the city, and zooming all the way in lands you in the floor plan of my room.' },
    { band: 'wide', row: 'aug', video: 'assets/playground/szn-group-chat.mp4?v=2', img: 'assets/playground/szn-group-chat.jpg?v=2', ar: 1080 / 840,
      title: 'szn in the Group Chat', medium: 'Product video · szn',
      desc: 'A product video for szn, the AI personal assistant that works through iMessage, showing it in a group chat. I lead brand and growth design at szn.' },
    { band: 'wide', row: 'aug', video: 'assets/playground/szn-lanyard.mp4', img: 'assets/playground/szn-lanyard.jpg', ar: 1440 / 1080,
      title: 'szn Team Lanyard', medium: 'Brand design · szn',
      desc: 'The team lanyard I designed for szn, the AI personal assistant that works through iMessage. I lead brand and growth design at szn.' },
    { band: 'wide', row: 'new', video: 'assets/playground/mismatcha.mp4', img: 'assets/playground/mismatcha.jpg', ar: 810 / 1440,
      title: 'mismatcha', medium: 'Data visualization · Web', href: 'https://mismatcha.netlify.app/',
      desc: 'Japan\'s green tea exports from 2016 to 2025, stacked as piles of boxes on a world map. Why the field can\'t keep up with your latte.' },
    { band: 'wide', row: 'new', video: 'assets/playground/oldest-congress.mp4', img: 'assets/playground/oldest-congress.jpg', ar: 834 / 1280,
      title: 'The Oldest Congress', medium: 'Data Visualization · Education',
      desc: 'A scrolling story about the age of Congress. Every member is one character in the chamber, colored by generation. It walks through how the median age has climbed, then ends in a small game where you try to win a seat.' },
    { band: 'wide', row: 'nov', video: 'assets/playground/trellis.mp4', img: 'assets/playground/trellis.jpg', ar: 720 / 1280,
      title: 'Trellis', medium: 'Agentic Workflow · Education', href: 'https://trellisapp.vercel.app/welcome', go: 'Try Trellis',
      award: { place: 'Top 5', label: 'Top 5 Finalist', event: 'Fig AI Design Makeathon 2026' },
      desc: 'A student planning app with Sprout, an agent that hands work to four helpers (reader, planner, backup finder, drafter) to map out terms, find ways to build skills, and get through registration and applications. Sprout prepares; the student decides.' },
    { band: 'wide', row: 'nov', video: 'assets/playground/cat-photobooth.mp4?v=2', img: 'assets/playground/cat-photobooth.jpg?v=2', ar: 802 / 1280,
      title: 'Cat Photobooth', medium: 'Vibecoding · Fun', href: 'https://sunasojubooth.vercel.app/', go: 'Try the photobooth',
      desc: 'A vibe-coded photo booth. Pick a strip and a frame, strike a pose on the countdown, cover it in stickers, then scan the QR code to take it home.' },
  ];
  // Trellis and soundbite live in the home row now; every other build sits in the gallery with the art.
  for (let i = ITEMS.length - 1; i >= 0; i--) if (ITEMS[i].title === 'Trellis' || ITEMS[i].title === 'soundbite') ITEMS.splice(i, 1);
  // every photo in the stack shares one line
  ITEMS.forEach((it) => { if (it.stack) it.stack.forEach((ph) => { ph.desc = ph.desc || 'From my photography. I also do photoshoots as @visualsbyskn.'; }); });
  ITEMS.reverse();
  ITEMS.forEach((it) => { if (it.stack) it.stack.reverse(); });
  // Each piece's overall look, so the masonry can keep similar ones apart (no blue next to blue, dark next
  // to dark, and so on).
  const TONE = {
    'soundbite': 'blue', 'pantry pop': 'blue', 'Fruit Plate Illustration': 'blue',
    'Official Jersey for HALIENE Water EP': 'blue', 'Music Album Illustration': 'dark', 'UCR Alpha Phi Omega Rush Flyer': 'dark',
    'Tree Illustration': 'dark', 'Little Wins Bakehouse Menu': 'light', 'past / present / future': 'light',
    'MDes Thesis Concept Map': 'light', 'Photography': 'photo',
  };
  // Very tall pieces are cropped from the top so one tile can't run the length of a column.
  const MAX_AR = 1.6;

  const tiles = ITEMS.map((it) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pg-tile' + (it.href ? ' is-link' : '');
    const ar = Math.min(it.ar, it.video ? 9 : MAX_AR);
    el.style.aspectRatio = '1 / ' + ar.toFixed(4);
    el.dataset.title = it.title; el.dataset.medium = it.medium;
    el.setAttribute('aria-label', it.title + ', ' + it.medium + (it.award ? ', ' + it.award.label + ', ' + it.award.event : '') + (it.href ? ' (opens details and a link)' : it.youtube ? ' (plays the video)' : ' (opens larger)'));
    if (it.stack) return stackTile(el, it, ar);
    el.innerHTML =
      (it.video
        ? '<video src="' + esc(it.video) + '" poster="' + esc(it.img) + '" muted loop playsinline preload="none"></video>'
        : '<img src="' + esc(it.img) + '" alt="" loading="lazy" decoding="async">') +
      (it.award ? ribbonHtml(it.award) : '') +
      (it.youtube ? '<span class="pg-play" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M4 2.5v9l7.5-4.5z" fill="currentColor"/></svg></span>' : '') +
      '<span class="pg-cap"><b>' + esc(it.title) + (it.href ? ' <i aria-hidden="true">↗</i>' : '') + '</b><small>' + esc(it.medium) + '</small></span>';
    el.addEventListener('click', () => openPop(it, el));
    return { el, ar, band: it.band || 'design', row: it.row || null, tone: TONE[it.title] };
  });

  // An award badge: an outlined crown in a rounded square, pinned to a tile's corner (and repeated in the pop-up caption).
  function crown() {
    return '<span class="pg-crown" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M4.5 16.5 3.6 8.2l4.6 3.6L12 6l3.8 5.8 4.6-3.6-.9 8.3z"/><path d="M5 19h14"/>' +
      '<circle cx="12" cy="13.6" r=".9" fill="currentColor" stroke="none"/></svg></span>';
  }
  function ribbonHtml(a) {
    return '<span class="pg-award" title="' + esc(a.label + ', ' + a.event) + '">' + crown() +
      '<span class="pg-award-txt"><b>' + esc(a.label) + '</b><small>' + esc(a.event) + '</small></span></span>';
  }

  // The photography stack: prints at their own shapes, slightly turned. Every few seconds the top print
  // slides off and goes to the back. Hover pauses it; the caption and the lightbox follow the top print.
  function stackTile(el, it, ar) {
    el.classList.add('pg-stack');
    el.setAttribute('aria-label', 'Photography, ' + it.stack.length + ' photos. Opens the photo on top.');
    el.innerHTML = it.stack.map((ph) => '<img class="pg-print" src="' + esc(ph.img) + '" alt="" loading="lazy" decoding="async">').join('') +
      '<span class="pg-cap"><b></b><small></small></span>';
    const prints = [...el.querySelectorAll('.pg-print')];
    const cap = el.querySelector('.pg-cap');
    let top = 0, timer = 0, hovering = false, onScreen = false;
    function label() {
      const ph = it.stack[top];
      cap.querySelector('b').textContent = el.dataset.title = ph.title;
      cap.querySelector('small').textContent = el.dataset.medium = ph.medium;
    }
    function paint() {
      prints.forEach((p, i) => { const pos = (i - top + prints.length) % prints.length; p.dataset.pos = Math.min(pos, 3); });
      label();
    }
    function next() {
      const out = prints[top];
      out.dataset.pos = 'out';
      top = (top + 1) % prints.length;
      setTimeout(paint, 420);
      prints.forEach((p, i) => { if (p !== out) p.dataset.pos = Math.min((i - top + prints.length) % prints.length, 3); });
      label();
    }
    function run() { clearInterval(timer); if (onScreen && !hovering && !reduceMotion) timer = setInterval(next, 2600); }
    el.addEventListener('mouseenter', () => { hovering = true; run(); });
    el.addEventListener('mouseleave', () => { hovering = false; run(); });
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; run(); }, { threshold: 0.3 }).observe(el);
    el.addEventListener('click', () => {
      if (reduceMotion) { next(); return; }
      openPop(it.stack[top], el, { list: it.stack, index: top });
    });
    paint();
    return { el, ar, band: 'design', row: null, tone: TONE[it.title] };
  }

  // ── The pop-up: a piece opens as a polaroid over a blurred page, growing out of its tile. Pieces with
  // a link open the same card with a short description and the link inside, so leaving the site is a
  // choice, never a surprise. Photos from the stack can be stepped through with the arrows.
  const pop = document.createElement('div');
  pop.className = 'pg-pop'; pop.hidden = true;
  pop.innerHTML =
    '<div class="pg-pop-bg" data-close></div>' +
    '<figure class="pg-pop-card" role="dialog" aria-modal="true" aria-labelledby="pg-pop-title" tabindex="-1">' +
      '<div class="pg-pop-media"></div>' +
      '<figcaption class="pg-pop-cap"><b id="pg-pop-title"></b><small></small><p></p>' +
        '<a class="pg-pop-go"><span></span><svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 9l6-6M4.5 3H9v4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></a></figcaption>' +
      '<button class="pg-pop-x" type="button" aria-label="Close" data-close><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>' +
      '<button class="pg-pop-nav is-prev" type="button" aria-label="Previous photo"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<button class="pg-pop-nav is-next" type="button" aria-label="Next photo"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '</figure>';
  document.body.appendChild(pop);
  const card = pop.querySelector('.pg-pop-card'), media = pop.querySelector('.pg-pop-media');
  const go = pop.querySelector('.pg-pop-go');
  let from = null, group = null, closing = false;
  const SPRING = 'cubic-bezier(.3,1.32,.5,1)';

  function fill(it) {
    const ar = it.ar || (it.img && natural[it.img]) || 1.32;
    const linked = !!it.href;
    // Tall pieces with a description put the text beside the media, so a narrow video doesn't leave the card
    // half empty. Everything else keeps the caption underneath, never wider than the media.
    const side = !!it.desc && ar > 1.15 && innerWidth > 760;
    card.classList.toggle('is-linked', linked);
    card.classList.toggle('is-side', side);
    const maxW = side ? Math.min(innerWidth * 0.5, 520) : Math.min(innerWidth * 0.82, linked ? 720 : 860);
    const maxH = innerHeight * (side ? 0.74 : linked ? 0.5 : 0.62);
    const w = Math.round(Math.min(maxW, maxH / ar));
    media.style.width = w + 'px'; media.style.height = Math.round(w * ar) + 'px';
    pop.querySelector('.pg-pop-cap').style.maxWidth = side ? '' : w + 'px';
    media.innerHTML = it.youtube
      ? '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(it.youtube) + '?autoplay=1&mute=1&rel=0&playsinline=1" title="' + esc(it.title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'
      : it.video
      ? '<video src="' + esc(it.video) + '" poster="' + esc(it.img) + '" muted loop playsinline autoplay></video>'
      : '<img src="' + esc(it.img) + '" alt="' + esc(it.title) + '">';
    pop.querySelector('.pg-pop-cap b').textContent = it.title;
    pop.querySelector('.pg-pop-cap small').textContent = it.medium;
    const capEl = pop.querySelector('.pg-pop-cap'), oldAward = capEl.querySelector('.pg-award');
    if (oldAward) oldAward.remove();
    if (it.award) capEl.querySelector('small').insertAdjacentHTML('afterend', ribbonHtml(it.award).replace('pg-award"', 'pg-award is-inline"'));
    pop.querySelector('.pg-pop-cap p').textContent = it.desc || '';
    go.hidden = !linked;
    if (linked) {
      go.href = it.href;
      if (it.same) { go.removeAttribute('target'); go.removeAttribute('rel'); } else { go.target = '_blank'; go.rel = 'noopener'; }
      go.querySelector('span').textContent = it.go || ('Open ' + it.title);
    }
  }
  // The card and its round buttons get the hand-drawn outline (wobblyBox), like the nav's hover clouds.
  let inkSeed = 3;
  function inkCard() {
    drawWobbly(card, 'pg-pop-ink', card.classList.contains('is-linked') ? 16 : 7, inkSeed++ % 50 + 11);
    pop.querySelectorAll('.pg-pop-x, .pg-pop-nav').forEach((b, i) => drawWobbly(b, 'pg-pop-ink', 99, 40 + i));
  }
  // Photos in the stack have no `ar`; read it once each image loads.
  const natural = {};
  function openPop(it, tile, grp) {
    if (it.img && !it.ar && !natural[it.img]) {
      const im = new Image(); im.onload = () => { natural[it.img] = im.naturalHeight / im.naturalWidth; openPop(it, tile, grp); }; im.src = it.img; return;
    }
    from = tile; group = grp || null; closing = false;
    fill(it);
    card.classList.toggle('has-nav', !!group);
    pop.hidden = false;
    inkCard();
    pop.getBoundingClientRect();
    pop.classList.add('is-open');
    if (!reduceMotion && tile) {
      const a = tile.getBoundingClientRect(), b = card.getBoundingClientRect();
      const dx = (a.left + a.width / 2) - (b.left + b.width / 2), dy = (a.top + a.height / 2) - (b.top + b.height / 2);
      card.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + Math.max(0.15, a.width / b.width).toFixed(3) + ') rotate(0deg)', opacity: 0.4 },
        { transform: 'translate(0,0) scale(1) rotate(var(--tilt))', opacity: 1 },
      ], { duration: 560, easing: SPRING });
    }
    card.focus({ preventScroll: true });
  }
  function closePop() {
    if (pop.hidden || closing) return;
    closing = true;
    pop.classList.remove('is-open');
    const done = () => { pop.hidden = true; media.innerHTML = ''; closing = false; if (from) from.focus({ preventScroll: true }); };
    const a = from && from.getBoundingClientRect();
    if (reduceMotion || !a || a.bottom < 0 || a.top > innerHeight) { card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = done; return; }
    const b = card.getBoundingClientRect();
    const dx = (a.left + a.width / 2) - (b.left + b.width / 2), dy = (a.top + a.height / 2) - (b.top + b.height / 2);
    card.animate([
      { transform: 'translate(0,0) scale(1) rotate(var(--tilt))', opacity: 1 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + Math.max(0.15, a.width / b.width).toFixed(3) + ') rotate(0deg)', opacity: 0 },
    ], { duration: 320, easing: 'cubic-bezier(.5,0,.75,0)' }).onfinish = done;
  }
  function step(d) {
    if (!group) return;
    group.index = (group.index + d + group.list.length) % group.list.length;
    const it = group.list[group.index];
    const show = () => {
      fill(it);
      inkCard();
      if (!reduceMotion) card.animate([{ transform: 'translateX(' + (d * 28) + 'px) rotate(calc(var(--tilt) + ' + (d * 3) + 'deg))', opacity: 0 }, { transform: 'translateX(0) rotate(var(--tilt))', opacity: 1 }], { duration: 380, easing: SPRING });
    };
    if (it.img && !natural[it.img]) { const im = new Image(); im.onload = () => { natural[it.img] = im.naturalHeight / im.naturalWidth; show(); }; im.src = it.img; } else show();
  }
  pop.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closePop(); });
  pop.querySelector('.is-prev').addEventListener('click', () => step(-1));
  pop.querySelector('.is-next').addEventListener('click', () => step(1));
  pop.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('keydown', (e) => {
    if (pop.hidden) return;
    if (e.key === 'Escape') closePop();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Tab') {
      const f = [...card.querySelectorAll('a:not([hidden]), button')].filter((x) => x.offsetParent);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  const div = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
  // A justified row: every tile gets the same height, so widths follow each piece's own shape.
  function row(list) {
    const r = div('pg-row');
    // a lone piece fills the row (a flex-grow under 1 would leave part of the row empty)
    list.forEach((t) => { t.el.style.flex = list.length === 1 ? '1 1 0' : (1 / t.ar).toFixed(4) + ' 1 0'; r.appendChild(t.el); });
    return r;
  }
  // Masonry: the biggest pieces are placed first, each in the shortest column, then pieces are moved or swapped between
  // columns until the heights nearly match (each column keeps the feed's order). Tiles in a shorter
  // column grow a few px each (cropping a little) so the columns end level with no holes.
  function masonry(list, n, cls) {
    const wrap = div('pg-cols' + (cls ? ' ' + cls : ''));
    const cs = Array.from({ length: n }, () => wrap.appendChild(div('pg-col')));
    const sz = (t) => t.ar + 0.05;
    const g = Array.from({ length: n }, () => []);
    const h = new Array(n).fill(0);
    list.forEach((t) => { const k = h.indexOf(Math.min(...h)); g[k].push(t); h[k] += sz(t); });
    const spread = () => Math.max(...h) - Math.min(...h);
    for (let pass = 0; pass < 60; pass++) {
      let best = null, bestS = spread() - 1e-6;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        if (a === b) continue;
        g[a].forEach((x, i) => {
          const tryIt = (dA, dB, y) => {
            h[a] += dA; h[b] += dB; const s = spread(); h[a] -= dA; h[b] -= dB;
            if (s < bestS) { bestS = s; best = [a, b, i, y]; }
          };
          if (g[a].length > 1) tryIt(-sz(x), sz(x), -1);           // move x from a to b
          g[b].forEach((y, j) => tryIt(sz(y) - sz(x), sz(x) - sz(y), j)); // swap x and y
        });
      }
      if (!best) break;
      const [a, b, i, j] = best, x = g[a][i];
      if (j < 0) { g[a].splice(i, 1); g[b].push(x); h[a] -= sz(x); h[b] += sz(x); }
      else { const y = g[b][j]; g[a][i] = y; g[b][j] = x; h[a] += sz(y) - sz(x); h[b] += sz(x) - sz(y); }
    }
    g.forEach((col) => col.sort((p, q) => list.indexOf(p) - list.indexOf(q)));
    // Colour mix: reorder within columns, and swap near-equal pieces across columns, so that pieces with the
    // same tone don't touch above/below (costs more) or sit side by side in neighbouring columns.
    const byDate = (col) => [...col].sort((p, q) => list.indexOf(p) - list.indexOf(q));
    const clash = () => {
      let c = 0;
      const spans = g.map((col) => byDate(col)).map((col) => { let y = 0; return col.map((t) => { const r = [y, y + sz(t), t.tone]; y += sz(t); return r; }); });
      spans.forEach((col, k) => col.forEach((r, i) => {
        if (i && col[i - 1][2] === r[2]) c += 3;
        if (k + 1 < n) spans[k + 1].forEach((q) => { const o = Math.min(r[1], q[1]) - Math.max(r[0], q[0]); if (o > 0.15 && q[2] === r[2]) c += o; });
      }));
      return c;
    };
    const tol = Math.max(spread(), 0.08);
    for (let pass = 0; pass < 80; pass++) {
      let best = null, bestC = clash() - 1e-6;
      const tryMove = (apply, undo) => { apply(); const c = clash(); const ok = spread() <= tol + 1e-9; undo(); if (ok && c < bestC) { bestC = c; best = apply; } };
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) g[a].forEach((x, i) => g[b].forEach((y, j) => {
        const d = sz(y) - sz(x);
        const sw = () => { [g[a][i], g[b][j]] = [g[b][j], g[a][i]]; h[a] += d; h[b] -= d; };
        const un = () => { [g[a][i], g[b][j]] = [g[b][j], g[a][i]]; h[a] -= d; h[b] += d; };
        tryMove(sw, un);
      }));
      if (!best) break;
      best();
    }
    g.forEach((col, k) => byDate(col).forEach((t) => { t.el.style.flex = ''; cs[k].appendChild(t.el); }));
    return wrap;
  }
  let key = '';
  function layout() {
    const W = feed.clientWidth;
    const narrow = W <= 640;
    const n = narrow ? 2 : 3;
    const k = n + 'w' + Math.round(W / 80);
    if (k === key) return;
    key = k;
    feed.innerHTML = '';
    // One clean gallery: every piece (art, photos, design, experiments) in a single balanced masonry.
    feed.appendChild(masonry(tiles, n));
  }
  layout();
  new ResizeObserver(layout).observe(feed);

  // ── The sandbox frame is drawn with the same pen as the case-study covers; the pieces inside stay plain.
  // The path is drawn at the frame's own pixel size and redrawn when it changes.
  const arch = root.querySelector('.arch');
  function drawFrame() {
    const pen = window.__handStroke;
    const w = Math.round(arch.offsetWidth), h = Math.round(arch.offsetHeight);
    if (!pen || !w || !h) return;
    let svg = arch.querySelector(':scope > .arch-ink');
    if (svg && +svg.dataset.w === w && +svg.dataset.h === h) return;
    if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'arch-ink'); svg.setAttribute('aria-hidden', 'true'); arch.appendChild(svg); }
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.style.width = w + 'px'; svg.style.height = h + 'px';
    svg.dataset.w = w; svg.dataset.h = h;
    svg.innerHTML = '<path d="' + pen(5, w, h, 24, 1, { AMPLITUDE: 2, WEIGHT: 1.8, SAMPLES: Math.round(140 * Math.max(1, (w + h) / 1200)) }) + '" fill="#1a1a1a"/>';
  }
  if (arch) { drawFrame(); addEventListener('load', drawFrame); new ResizeObserver(drawFrame).observe(arch); }

  // Pieces fade up into place as they scroll into view, a few at a time, top to bottom.
  if (!reduceMotion && 'IntersectionObserver' in window) {
    root.classList.add('pg-drop');
    const dropIO = new IntersectionObserver((es) => {
      const hits = es.filter((e) => e.isIntersecting).map((e) => e.target)
        .sort((a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return (p.top - q.top) || (p.left - q.left); });
      hits.forEach((el, i) => {
        dropIO.unobserve(el);
        el.style.transitionDelay = Math.min(i * 60, 360) + 'ms';
        el.classList.add('is-in');
        setTimeout(() => { el.style.transitionDelay = ''; }, 1200);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
    tiles.forEach((t) => dropIO.observe(t.el));
  }

  // Recordings play while they're on screen, unless the visitor paused them
  // (WCAG 2.2.2: looping motion needs a way to stop it). Reduced motion starts paused.
  const vids = tiles.map((t) => t.el.querySelector('video')).filter(Boolean);
  const onScreen = new Set();
  let paused = reduceMotion;
  const toggle = root.querySelector('.pg-motion-toggle');
  const syncToggle = () => {
    if (!toggle) return;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? 'Play videos' : 'Pause videos';
  };
  if (toggle && vids.length) {
    toggle.hidden = false;
    syncToggle();
    toggle.addEventListener('click', () => {
      paused = !paused;
      syncToggle();
      vids.forEach((v) => {
        if (paused) v.pause();
        else if (onScreen.has(v)) { v.preload = 'auto'; v.play().catch(() => {}); }
      });
    });
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) {
        onScreen.add(e.target);
        if (!paused) { e.target.preload = 'auto'; e.target.play().catch(() => {}); }
      } else { onScreen.delete(e.target); e.target.pause(); }
    }), { threshold: 0.25 });
    vids.forEach((v) => io.observe(v));
  }
})();


// ── More work: "Other work" (finished apps and products) and "Fun experiments" ──
// Other work: a sideways scroller of product cards with arrow buttons. The whole card is the link; a small bubble
// follows the pointer over the picture to say where it goes, and the recording plays while it's hovered or focused.
// Fun experiments: a grid of small tiles that play their recording on hover or focus.
(function initMoreWork() {
  const root = document.getElementById('more-work');
  if (!root) return;
  // Product work lives in the home row and experiments joined the Play gallery, so nothing renders here.
  if (!root.dataset.legacy) { const sec = root.closest('section'); (sec || root).remove(); return; }
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const PG = 'assets/playground/';
  const CS = 'assets/case studies/';
  const arrow = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 9 9 3M4.5 3H9v4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const OTHER = [
    { title: 'freeweek', brand: { bg: '#3B4EFF', ink: '#ffffff' },
      desc: 'An iOS app that takes plans with friends from “we should” to “it’s on.”',
      tags: ['SwiftUI', 'iOS 17'] },
    { title: 'Trellis', video: PG + 'trellis.mp4', img: PG + 'trellis.jpg',
      award: 'Top 5 · Fig AI Design Makeathon',
      desc: 'A planning app for transfer students. Its agent, Sprout, prepares the work; the student decides.',
      tags: ['Figma', 'Lovable', 'Claude Code'], href: 'https://trellisapp.vercel.app/welcome', go: 'Try Trellis' },
    { title: 'DewPath', brand: { bg: '#eaf4ef', ink: '#1a1a1a', mark: 'assets/dewpath/mark.svg' },
      desc: 'My job-search tracker for iPhone. It reads a live Google Sheet and keeps a home screen widget current.',
      tags: ['SwiftUI', 'WidgetKit', 'Google Sheets'] },
    { title: 'Tour Finder', video: CS + 'tour-finder/cover/scan.mp4', img: CS + 'tour-finder/cover/scan.jpg',
      desc: 'A dashboard that spots artists likely to tour, before anyone else notices.',
      tags: ['Data', 'Dashboard'], href: 'tour-finder', same: true, go: 'Read more' },
    { title: 'iterait', video: CS + 'iterait/cover/actions.mp4', img: CS + 'iterait/cover/actions.jpg',
      award: 'Top 3 track finalist · SJHacks 2026',
      desc: 'Track, compare and reuse iterations in AI design workflows.',
      tags: ['AI', 'Hackathon'], href: 'iterait', same: true, go: 'Read more' },
  ];
  const FUN = [
    { title: 'Cat Photobooth', kind: 'Web toy', video: PG + 'cat-photobooth.mp4?v=2', img: PG + 'cat-photobooth.jpg?v=2', href: 'https://sunasojubooth.vercel.app/', line: 'A photo booth with stickers and a QR code' },
    { title: 'pantry pop', kind: 'Web toy', video: PG + 'pantry-pop.mp4', img: PG + 'pantry-pop-cover.jpg', href: 'https://pantry-pop.netlify.app/', line: 'A food blind box simulator' },
    { title: 'keeb sim', kind: 'Web toy', video: PG + 'keeb-sim.mp4', img: PG + 'keeb-sim.jpg', href: 'https://keebsim.netlify.app/', line: 'Build a keyboard, then hear it' },
    { title: 'soundbite', kind: 'Concept', video: CS + 'soundbite/soundbite screens - scanning qr code.mp4', img: CS + 'soundbite/soundbite-thumb.webp', href: 'soundbite', same: true, line: 'Snacks that come with a soundscape' },
    { title: 'soundtrails', kind: 'Data viz', video: PG + 'soundtrails.mp4', img: PG + 'soundtrails.jpg', href: 'https://soundtrails.netlify.app/', line: 'A week of my listening, mapped to where I heard it' },
    { title: 'mismatcha', kind: 'Data viz', video: PG + 'mismatcha.mp4', img: PG + 'mismatcha.jpg', href: 'https://mismatcha.netlify.app/', line: 'Japan’s matcha exports as piles of boxes' },
    { title: 'The Oldest Congress', kind: 'Data viz', video: PG + 'oldest-congress.mp4', img: PG + 'oldest-congress.jpg', line: 'The rising age of Congress, one character per member' },
  ];

  const linkOpen = (it, cls, extra) => it.href
    ? `<a class="${cls}" href="${esc(it.href)}"${it.same ? '' : ' target="_blank" rel="noopener"'}${extra || ''}>`
    : `<div class="${cls} is-static"${extra || ''}>`;
  const linkClose = (it) => it.href ? '</a>' : '</div>';
  const mediaInner = (it) => it.img
    ? `<img src="${esc(it.img)}" alt="" loading="lazy"><video src="${esc(it.video)}" muted loop playsinline preload="none" aria-hidden="true"></video>`
    : `<div class="ow-brand" style="background:${it.brand.bg};color:${it.brand.ink}">${it.brand.mark ? `<img class="ow-brand-mark" src="${esc(it.brand.mark)}" alt="">` : ''}<span>${esc(it.title)}</span></div>`;

  const other = OTHER.map((it) => `
    <li class="ow-item">
      ${linkOpen(it, 'ow-card', it.href ? ` aria-label="${esc(it.title)}: ${esc(it.go)}${it.same ? '' : ' (opens in a new tab)'}"` : '')}
        <div class="ow-media">
          <div class="ow-tilt">${mediaInner(it)}</div>
          ${it.href
            ? `<span class="ow-go" aria-hidden="true">${arrow}</span><span class="ow-bubble" aria-hidden="true">${esc(it.go)} ${arrow}</span>`
            : '<span class="ow-sticker">coming soon!</span>'}
        </div>
        <div class="ow-body">
          <h4 class="ow-title">${esc(it.title)}${it.award ? `<span class="ow-award">★ ${esc(it.award)}</span>` : ''}</h4>
          <p class="ow-desc">${esc(it.desc)}</p>
          <ul class="ow-tags" aria-label="Built with">${it.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
      ${linkClose(it)}
    </li>`).join('');

  const chev = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const funTiles = FUN.map((it) => `
    <li class="fx-item">
      ${linkOpen(it, 'fx-tile', it.href ? '' : ' tabindex="0"')}
        <span class="fx-media">${mediaInner(it)}<span class="fx-l">${esc(it.line)}</span></span>
        <span class="fx-meta"><span class="fx-t">${esc(it.title)}</span>${it.href ? `<span class="fx-go" aria-hidden="true">${arrow}</span>` : ''}</span>
        <span class="fx-kind">${esc(it.kind)}</span>
        ${it.href && !it.same ? '<span class="sr-only">(opens in a new tab)</span>' : ''}
      ${linkClose(it)}
    </li>`).join('');

  root.innerHTML = `
    <div class="mw-head">
      <div>
        <h3 class="mw-heading">Other Work</h3>
        <p class="mw-sub">Apps and products I designed and built.</p>
      </div>
      <div class="ow-nav">
        <button class="ow-arrow" type="button" data-dir="-1" aria-label="Previous projects" aria-controls="ow-track">${chev('M10 3 5 8l5 5')}</button>
        <button class="ow-arrow" type="button" data-dir="1" aria-label="Next projects" aria-controls="ow-track">${chev('M6 3l5 5-5 5')}</button>
      </div>
    </div>
    <div class="ow-rail">
      <ul class="ow-track" id="ow-track" aria-label="Other work">${other}</ul>
    </div>
    <div class="ow-dots" aria-hidden="true">${OTHER.map(() => '<span></span>').join('')}</div>
    <div class="mw-head" id="fun">
      <div>
        <h3 class="mw-heading">Fun Experiments</h3>
        <p class="mw-sub">Small things I made to try out an idea.</p>
      </div>
    </div>
    <ul class="fx-grid">${funTiles}
    </ul>`;

  // Hover or focus plays a card's recording. On Other work cards the picture also tilts toward the
  // pointer and a bubble follows it.
  const wire = (card, media, bubble) => {
    const v = card.querySelector('video');
    const on = () => { card.classList.add('is-on'); if (v && !reduce) { v.preload = 'auto'; v.play().catch(() => {}); } };
    const off = () => { card.classList.remove('is-on'); if (v) v.pause(); if (media) { media.style.removeProperty('--rx'); media.style.removeProperty('--ry'); } };
    card.addEventListener('pointerenter', on); card.addEventListener('pointerleave', off);
    card.addEventListener('focusin', on); card.addEventListener('focusout', off);
    if (reduce || !media) return;
    media.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = media.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      media.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg');
      media.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
      if (bubble) { bubble.style.left = (e.clientX - r.left) + 'px'; bubble.style.top = (e.clientY - r.top) + 'px'; card.classList.add('has-bubble'); }
    });
    media.addEventListener('pointerleave', () => card.classList.remove('has-bubble'));
  };
  root.querySelectorAll('.ow-card').forEach((c) => wire(c, c.querySelector('.ow-media'), c.querySelector('.ow-bubble')));
  root.querySelectorAll('.fx-tile:not(.fx-more)').forEach((c) => wire(c, null, null));

  // Other work: on wide screens it is the same drifting row as the home page's case studies (slow loop, pauses
  // on hover, arrows on its sides, left/right keys, sideways swipe). Phones and reduced motion keep the plain scroller.
  const track = root.querySelector('.ow-track');
  const items = [...track.children];
  const rail = root.querySelector('.ow-rail');
  if (!reduce && !matchMedia('(max-width: 768px)').matches) {
    root.classList.add('ow-drift');
    const nav = root.querySelector('.ow-nav'); if (nav) nav.hidden = true;
    const dotsEl = root.querySelector('.ow-dots'); if (dotsEl) dotsEl.hidden = true;
    const clip = document.createElement('div'); clip.className = 'ow-clip';
    // the row runs to the window's right edge
    const fitRail = () => { rail.style.marginRight = '0px'; rail.style.marginRight = (rail.getBoundingClientRect().right - document.documentElement.clientWidth) + 'px'; };
    fitRail(); addEventListener('resize', fitRail); addEventListener('load', fitRail);
    track.before(clip); clip.appendChild(track);
    items.forEach((el) => {
      const c = el.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a, button, [tabindex]').forEach((x) => x.setAttribute('tabindex', '-1'));
      track.appendChild(c);
      c.querySelectorAll('.ow-card').forEach((k) => wire(k, k.querySelector('.ow-media'), k.querySelector('.ow-bubble')));
    });
    const loopW = () => track.children[items.length].offsetLeft - track.children[0].offsetLeft;
    const step = () => track.children[1].offsetLeft - track.children[0].offsetLeft;
    let x = 0, pending = 0, last = 0, raf = 0, visible = false, hover = false;
    const frame = (t) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0); last = t;
      if (!hover) x += 24 * dt;
      const m = pending * Math.min(1, dt * 12); x += m; pending -= m;
      const w = loopW(); if (w > 0) x = ((x % w) + w) % w;
      track.style.transform = `translate3d(${(-x).toFixed(2)}px, 0, 0)`;
      if (visible) raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; go(); }).observe(clip);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden && clip.getBoundingClientRect().bottom > 0; go(); });
    clip.addEventListener('pointermove', (e) => { if (e.movementX || e.movementY) hover = true; });
    clip.addEventListener('pointerleave', () => { hover = false; });
    clip.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); pending += e.deltaX; go();
    }, { passive: false });
    const nudge = (dir) => { pending += dir * step(); go(); };
    const arrows = document.createElement('div');
    arrows.className = 'cs-arrows ow-side';
    arrows.innerHTML = '<button type="button" class="cs-arrow" data-dir="-1" aria-label="Previous projects">\u2190</button>' +
                       '<button type="button" class="cs-arrow" data-dir="1" aria-label="Next projects">\u2192</button>';
    rail.appendChild(arrows);
    arrows.addEventListener('click', (e) => { const b = e.target.closest('.cs-arrow'); if (b) nudge(+b.dataset.dir); });
    document.addEventListener('keydown', (e) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.metaKey || e.ctrlKey || !visible) return;
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (document.querySelector('.pg-pop:not([hidden])')) return;
      e.preventDefault(); nudge(e.key === 'ArrowRight' ? 1 : -1);
    });
    items.forEach((el) => el.addEventListener('focusin', () => { x = Math.max(0, el.offsetLeft - 20); pending = 0; go(); }));
    return;
  }
  // phones and reduced motion: arrows move one card at a time, dots and arrows follow the scroll position.
  const dots = [...root.querySelectorAll('.ow-dots span')];
  const [prev, next] = root.querySelectorAll('.ow-arrow');
  const step = () => items[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
  root.querySelectorAll('.ow-arrow').forEach((b) => b.addEventListener('click', () => {
    track.scrollBy({ left: +b.dataset.dir * step(), behavior: reduce ? 'auto' : 'smooth' });
  }));
  const sync = () => {
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;
    const i = max <= 0 ? 0 : Math.round(track.scrollLeft / step());
    dots.forEach((d, j) => d.classList.toggle('is-on', j === Math.min(i, dots.length - 1)));
    root.querySelector('.ow-nav').hidden = max <= 2;
  };
  track.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  sync();
})();


// ── Panel slideshows — migrated from marketing.html (Designer Drains, etc.) ──
// Cycles the .ss-slide/.ss-dot pairs inside an .ig-slideshow by id.
function _slideStep(id, dir) {
  const ss = document.getElementById(id);
  if (!ss) return;
  const slides = ss.querySelectorAll('.ss-slide');
  const dots = ss.querySelectorAll('.ss-dot');
  let i = [...slides].findIndex(s => s.classList.contains('active'));
  slides[i].classList.remove('active');
  dots[i].classList.remove('active');
  i = (i + dir + slides.length) % slides.length;
  slides[i].classList.add('active');
  dots[i].classList.add('active');
}
function prevSlide(id) { _slideStep(id, -1); }
function nextSlide(id) { _slideStep(id, 1); }


// ── Hero name — typing animation ─────────────────────────────
// Cycles the hero heading: type a phrase, hold 3s, backspace, next.
// The real name lives in a visually-hidden sibling for screen readers;
// this animated text is aria-hidden. Under prefers-reduced-motion it
// simply shows "Sydney Nguyen" static with no cursor.
(function initRingNameType() {
  // Every .rn-text on the page runs its own independent typewriter. There are up
  // to two: the desktop ring name and the mobile hero wordmark — only one is
  // visible at a time, but both are cheap to drive.
  const textEls = document.querySelectorAll('.rn-text');
  if (!textEls.length) return;

  const PHRASES = ['sydney nguyen', 'product designer', 'design engineer', 'claude-coder', 'mdes @ sjsu', 'creative thinker', 'matcha lover'];
  const TYPE_MS = 60;    // per character while typing
  const DELETE_MS = 35;  // per character while deleting (reads faster)
  const HOLD_MS = 2000;  // pause on a completed phrase

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function startTyping(textEl) {
    if (reduceMotion) { textEl.textContent = 'sydney nguyen'; return; }

    let phrase = 0, chars = 0, deleting = false, timer = null;

    function step() {
      const target = PHRASES[phrase];
      if (!deleting) {
        textEl.textContent = target.slice(0, ++chars);
        if (chars === target.length) { deleting = true; timer = setTimeout(step, HOLD_MS); return; }
        timer = setTimeout(step, TYPE_MS);
      } else {
        textEl.textContent = target.slice(0, --chars);
        if (chars === 0) { deleting = false; phrase = (phrase + 1) % PHRASES.length; }
        timer = setTimeout(step, DELETE_MS);
      }
    }

    timer = setTimeout(step, TYPE_MS);
    // Clean up the pending timer if the page is torn down.
    window.addEventListener('pagehide', () => clearTimeout(timer), { once: true });
  }

  textEls.forEach(startTyping);
})();

// ── Mobile hero mascot — expression cycle ────────────────────
// The desktop center icon flips expressions inside buildPortfolio's ring init
// (which targets a single, first-in-DOM element). The mobile hero has its own
// mascot below that in the DOM, so it gets this small independent cycler —
// same four frames, same 1s beat, paused under reduced motion.
(function initMobileHeroIcon() {
  const img = document.getElementById('mob-hero-icon');
  if (!img) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ICONS = [
    'assets/icons/center-icon.webp',           // default / first frame
    'assets/icons/center-icon-wink.webp',
    'assets/icons/center-icon-sleep.webp',
    'assets/icons/center-icon-confused.webp',
  ];
  ICONS.forEach(src => { new Image().src = src; });   // preload for clean swaps

  let idx = 0;
  const timer = setInterval(() => {
    idx = (idx + 1) % ICONS.length;
    img.src = ICONS[idx];
  }, 1000);
  window.addEventListener('pagehide', () => clearInterval(timer), { once: true });
})();


// ── Side menu extras (home page, wide screens) ──
// The colour wash behind the menu, and letting the menu scroll when it's taller than the window.
// (The photo stack that used to sit here now lives in the footer, in nav.js.)
(function railExtras() {
  const start = () => {
    const nav = document.getElementById('site-nav');
    if (!nav || !document.getElementById('cs-inline-grid') || document.documentElement.classList.contains('is-home')) return;
    document.documentElement.classList.add('is-home');

    // when the menu is taller than the window (a long list docked under Work), let it scroll
    const fit = () => {
      if (!matchMedia('(min-width: 1180px)').matches) return;
      nav.classList.toggle('rail-scroll', nav.scrollHeight - nav.clientHeight > 1);
    };
    fit();
    addEventListener('resize', fit);
    const links = nav.querySelector('.nav-links');
    if (links && 'ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(fit)).observe(links);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0));
  else setTimeout(start, 0);
})();

// ── About and Resume on the home page ──
// The two sections at the end of the home page read their content from about.html and resume.html, so it lives in
// one place. The page titles become section headings, the margin doodles stay on the standalone pages, and the
// rows show at once instead of waiting for the standalone pages' scroll reveal. If a page can't be read, its section
// links to the page instead.
// ── Experience and About on the home page: motion that sets them apart from Work and Playground.
// Experience: an ink line draws itself down past the role logos as you scroll, the cat wakes up when the
// section comes into view, and the skill chips land one by one like stickers. About: the photo stacks fan out
// and settle as you reach them, and a thin ink line draws itself from photo to photo in the order of the story.
function homeMotion() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const rel = (el, host) => { const a = el.getBoundingClientRect(), b = host.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
  const once = (els, fn, opts) => {
    if (!('IntersectionObserver' in window)) { els.forEach(fn); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), opts || { threshold: 0.4 });
    els.forEach((el) => io.observe(el));
  };

  // Lines that draw themselves down to a "reading line" 70% of the way down the screen. Each entry is
  // { svg, paths: [path], samples } where samples map length along the path to its y in the page.
  const drawn = [];
  function sample(path) {
    const L = path.getTotalLength(), pts = [];
    for (let i = 0; i <= 120; i++) { const l = L * i / 120; pts.push([l, path.getPointAtLength(l).y]); }
    return { L, pts };
  }
  function paint() {
    const read = innerHeight * 0.7;
    drawn.forEach((d) => {
      const top = d.svg.getBoundingClientRect().top;
      d.paths.forEach((p) => {
        const s = p._s; if (!s) return;
        let len = 0;
        for (const [l, y] of s.pts) { if (top + y <= read) len = l; else break; }
        if (reduce) len = s.L;
        p.style.strokeDashoffset = (s.L - len).toFixed(1);
      });
    });
  }
  function track(svg, paths) {
    paths.forEach((p) => { p._s = sample(p); p.style.strokeDasharray = p._s.L.toFixed(1); });
    const i = drawn.findIndex((d) => d.svg === svg);
    if (i >= 0) drawn[i].paths = paths; else drawn.push({ svg, paths });
    paint();
  }
  addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint);

  // ── Experience ──
  const res = document.querySelector('.hp-resume');
  if (res) {
    // the line between the role logos: one short wobbly stroke from each logo to the next, so it reads as a
    // single line passing behind them
    const body = res.querySelector('.role-body');
    const logos = body ? [...body.querySelectorAll('.exp-header > .hand-frame')] : [];
    if (logos.length > 1) {
      const svg = mk('svg', { class: 'exp-line', 'aria-hidden': 'true' });
      body.prepend(svg);
      const build = () => {
        const W = body.offsetWidth, H = body.offsetHeight;
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.width = W + 'px'; svg.style.height = H + 'px';
        svg.innerHTML = '';
        const paths = [];
        logos.forEach((lg, i) => {
          if (!i) return;
          const a = rel(logos[i - 1], body), b = rel(lg, body);
          const x = a.x + a.w / 2, y0 = a.y + a.h + 6, y1 = b.y - 6;
          if (y1 - y0 < 8) return;
          const n = Math.max(2, Math.round((y1 - y0) / 26));
          let d = 'M' + x.toFixed(1) + ' ' + y0.toFixed(1);
          for (let k = 1; k <= n; k++) {
            const yk = y0 + (y1 - y0) * k / n, ym = y0 + (y1 - y0) * (k - 0.5) / n;
            d += ' Q' + (x + (k % 2 ? 1.6 : -1.6) + Math.sin(i * 3 + k) * 0.8).toFixed(1) + ' ' + ym.toFixed(1) + ' ' + x.toFixed(1) + ' ' + yk.toFixed(1);
          }
          paths.push(svg.appendChild(mk('path', { d, class: 'exp-line-seg' })));
        });
        track(svg, paths);
      };
      build();
      new ResizeObserver(build).observe(body);
    }
    // the cat wakes up while the section is on screen and dozes off again once it's gone
    const cat = res.querySelector('.resume-cat');
    if (cat && 'IntersectionObserver' in window) {
      let t = 0;
      new IntersectionObserver((es) => {
        clearTimeout(t);
        if (es[0].isIntersecting) t = setTimeout(() => cat.classList.add('is-awake'), reduce ? 0 : 650);
        else cat.classList.remove('is-awake');
      }, { threshold: 0.9 }).observe(cat);
    }
    // the skill chips land one at a time like stickers, each at a slight angle
    const chips = [...res.querySelectorAll('.skill-chip')];
    chips.forEach((c, i) => c.style.setProperty('--r', (((i * 53) % 9) / 2 - 2).toFixed(1) + 'deg'));
    if (!reduce && chips.length) {
      res.classList.add('chips-wait');
      once([...res.querySelectorAll('.skills-wrap')], (wrap) => {
        const offset = wrap.previousElementSibling && wrap.previousElementSibling.classList.contains('skills-wrap') ? 3 : 0;
        [...wrap.querySelectorAll('.skill-chip')].forEach((c, i) => setTimeout(() => c.classList.add('is-stuck'), (i + offset) * 55));
      }, { threshold: 0.3 });
    }
  }

  // ── About ──
  const ab = document.querySelector('.hp-about');
  if (ab) {
    // the flower sketch beside the closing line, as on the About page (its doodles are stripped on the way in)
    const close = ab.querySelector('.about-closing');
    if (close && !close.querySelector('.about-flowers')) {
      const fl = document.createElement('img');
      fl.src = 'assets/about-dual-flowers.svg'; fl.alt = ''; fl.className = 'about-flowers';
      close.appendChild(fl);
      if (reduce) fl.classList.add('is-in'); else once([close], () => fl.classList.add('is-in'), { threshold: 0.6 });
    }

    // the photo stacks fan out once as you reach them, then settle back
    if (!reduce) once([...ab.querySelectorAll('.about-media--fan')], (m) => {
      setTimeout(() => m.classList.add('is-peek'), 250);
      setTimeout(() => m.classList.remove('is-peek'), 1500);
    }, { threshold: 0.6 });

    // a thin ink line from photo to photo, in the order of the story, that draws itself as you scroll.
    // One gentle curve per step, through the space between the rows, so it never crosses the copy.
    const media = [...ab.querySelectorAll('.about-row .about-media')];
    if (media.length > 1) {
      const svg = mk('svg', { class: 'about-path', 'aria-hidden': 'true' });
      ab.prepend(svg);
      const build = () => {
        const W = ab.offsetWidth, H = ab.offsetHeight;
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.width = W + 'px'; svg.style.height = H + 'px';
        svg.innerHTML = '';
        const f = (n) => n.toFixed(1);
        const front = (m) => m.querySelector('.fan-front, .hand-frame') || m;
        const paths = [];
        media.forEach((m, i) => {
          if (!i) return;
          const a = rel(front(media[i - 1]), ab), b = rel(front(m), ab);
          const sx = a.x + a.w / 2, sy = a.y + a.h + 12, ex = b.x + b.w / 2, ey = b.y - 12;
          const k = (ey - sy) * 0.9;
          const d = 'M' + f(sx) + ' ' + f(sy) + ' C' + f(sx) + ' ' + f(sy + k) + ' ' + f(ex) + ' ' + f(ey - k) + ' ' + f(ex) + ' ' + f(ey);
          paths.push(svg.appendChild(mk('path', { d, class: 'about-path-line' })));
        });
        track(svg, paths);
      };
      build();
      new ResizeObserver(build).observe(ab);
    }
  }
}

(function homePages() {
  const secs = [...document.querySelectorAll('[data-page-src]')];
  const canvas = document.getElementById('desktop-canvas');
  if (!secs.length || !canvas) return;
  window.toggleExp = window.toggleExp || (el => el.classList.toggle('exp-open'));
  const fill = sec => fetch(sec.dataset.pageSrc)
    .then(r => r.ok ? r.text() : Promise.reject(r.status))
    .then(html => {
      const src = new DOMParser().parseFromString(html, 'text/html').querySelector(sec.dataset.pagePick);
      if (!src) throw new Error('missing');
      src.querySelectorAll('.doodle').forEach(d => d.remove());
      src.querySelectorAll('[data-reveal]').forEach(el => el.removeAttribute('data-reveal'));
      const h1 = src.querySelector('h1');
      if (h1) { const h2 = document.createElement('h2'); h2.className = 'arch-title'; h2.textContent = h1.textContent; h1.replaceWith(h2); }
      sec.querySelector('.hp-body').append(...src.childNodes);
    })
    .catch(() => {
      const name = sec.id === 'about' ? 'About' : 'Resume';
      sec.querySelector('.hp-body').innerHTML = `<h2 class="arch-title">${name}</h2><p><a href="${sec.dataset.pageSrc}">Open the ${name} page</a></p>`;
    });
  Promise.all(secs.map(fill)).then(() => {
    // the ink outlines around the photos, logos and skill chips
    const hf = document.createElement('script'); hf.src = 'hand-frame.js'; document.body.appendChild(hf);
    // the closing line's last word types itself out, as on the About page
    const tw = document.querySelector('.hp-about .typeword-text');
    if (tw && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const words = ['kindness', 'passion', 'love', 'empathy', 'generosity', 'reflection'];
      let wi = 0, ci = words[0].length, del = true;
      const tick = () => {
        const w = words[wi];
        if (del) { ci--; tw.textContent = w.slice(0, ci); if (ci === 0) { del = false; wi = (wi + 1) % words.length; setTimeout(tick, 400); } else setTimeout(tick, 45); }
        else { ci++; tw.textContent = w.slice(0, ci); if (ci === w.length) { del = true; setTimeout(tick, 1600); } else setTimeout(tick, 85); }
      };
      setTimeout(tick, 1600);
    }
    homeMotion();
    // arriving from another page at /#about or /#experience: the sections were empty when the browser jumped, so jump again
    const target = location.hash && document.querySelector(location.hash);
    if (target && target.classList.contains('hp-sec')) target.scrollIntoView();
  });
})();

// ── Hero work field ─────────────────────────────────────────────────────
// Her work covers as a repeating pattern of squares behind the hero. Two
// layers: .wf-blur shows the pattern soft-focus and pans slowly; the .wf-px
// canvas, only where the cursor has been, redraws it as sharp pixel squares
// sampled from the same pattern. Each cell keeps a heat value that the cursor
// raises and time cools, so moving the mouse leaves a fading trail of squares
// that swell near the pointer and get pushed a little away from it.
(function heroWorkField() {
  const field = document.getElementById('hero-orb');
  if (!field || document.documentElement.classList.contains('hero-ink')) return;
  field.className = 'work-field';
  field.setAttribute('aria-hidden', 'true');
  field.removeAttribute('aria-label');
  const hero = field.closest('.hero-section') || document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // case studies + playground (23 covers) woven with 11 of her polaroid photos,
  // which warm the field toward earth tones. 34 items: shares no factor with the
  // 7/11 stepping below, so the same image never sits next to itself.
  const WORK = ['shoal', 'voqa', 'hem', 'iterait', 'tour-finder', 'soundbite', 'room2talk', 'pantry-pop', 'ppf', 'sunright',
    'cat-photobooth', 'keeb-sim', 'lofi-room', 'memories-poster', 'mismatcha', 'oldest-congress', 'same-me-different-place',
    'seattle', 'soundtrails', 'synthesis-poster', 'szn-group-chat', 'szn-lanyard', 'trellis'].map(k => 'assets/hero-work/' + k + '.webp');
  const PHOTOS = ['baby-suna', 'myeongdong', 'toyosu-skewers', 'la-jolla', 'mdes-bffs', 'tokyo-night', 'grand-canyon',
    'adobe-symposium', 'palm-springs-moon', 'backpacking', 'hie-shrine'].map(k => 'assets/hero-arc/' + k + '.webp');
  const KEYS = [];
  for (let i = 0, w = 0, p = 0; i < WORK.length + PHOTOS.length; i++)
    KEYS.push((i % 3 === 2 && p < PHOTOS.length) || w >= WORK.length ? PHOTOS[p++] : WORK[w++]);
  const T = 64, G = 10, S = T + G;           // tile, gap, step
  const COLS = 12, ROWS = 8;                  // one period of the pattern (PW, PH divisible by C)
  const PW = COLS * S, PH = ROWS * S;
  // hover effect: tiny pixels (default) or a clear lens (?fx=lens), while she compares
  const FX = new URLSearchParams(location.search).get('fx') === 'lens' ? 'lens' : 'px';
  const C = 4;                                // pixel-square cell size

  const blur = document.createElement('div'); blur.className = 'wf-blur';
  const cv = document.createElement('canvas'); cv.className = 'wf-px';
  const sharp = document.createElement('div'); sharp.className = 'wf-sharp';
  field.append(blur, FX === 'lens' ? sharp : cv);
  const ctx = cv.getContext('2d');

  const load = k => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = k; });

  let cols = [], gw = 0, gh = 0;              // low-res colour grid of one period
  Promise.all(KEYS.map(load)).then(imgs => {
    const pc = document.createElement('canvas'); pc.width = PW; pc.height = PH;
    const p = pc.getContext('2d');
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      // brick offset on odd rows; step 7 across and 11 down so neighbours vary
      const im = imgs[(c * 7 + r * 11) % imgs.length]; if (!im) continue;
      const sw = Math.min(im.width, im.height);
      const x = c * S + (r % 2 ? S / 2 : 0) + G / 2, y = r * S + G / 2;
      for (const dx of [0, -PW]) {
        p.save(); p.beginPath(); p.roundRect(x + dx, y, T, T, 5); p.clip();
        p.drawImage(im, (im.width - sw) / 2, (im.height - sw) / 2, sw, sw, x + dx, y, T, T);
        p.restore();
      }
    }
    pc.toBlob(b => { const u = `url(${URL.createObjectURL(b)})`; blur.style.backgroundImage = u; sharp.style.backgroundImage = u; });
    // sample one colour per cell (alpha 0 in the gaps)
    gw = PW / C; gh = PH / C;
    const sm = document.createElement('canvas'); sm.width = gw; sm.height = gh;
    const sx = sm.getContext('2d', { willReadFrequently: true });
    sx.imageSmoothingQuality = 'high'; sx.drawImage(pc, 0, 0, gw, gh);
    const d = sx.getImageData(0, 0, gw, gh).data;
    cols = [];
    for (let i = 0; i < gw * gh; i++) cols.push(d[i * 4 + 3] > 140 ? `rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})` : null);
    start();
  });

  let W = 0, H = 0, nx = 0, ny = 0, heat = new Float32Array(0), dpr = 1;
  function size() {
    const r = field.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nx = Math.ceil(W / C) + 1; ny = Math.ceil(H / C) + 1;
    heat = new Float32Array(nx * ny);
    const a = document.querySelector('.hero-lockup img') || document.querySelector('.ring-photo');
    if (a) { const b = a.getBoundingClientRect(); field.style.setProperty('--wf-cx', (b.left - r.left + b.width / 2) + 'px'); field.style.setProperty('--wf-cy', (b.top - r.top + b.height * .95) + 'px'); }
  }

  let px = -1e4, py = -1e4, lx = px, ly = py, active = false;
  if (fine) {
    hero.addEventListener('pointermove', e => { const r = field.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; active = true; kick(); });
    hero.addEventListener('pointerleave', () => { active = false; });
  }

  const SPEED = 0;                            // the field holds still (was a slow diagonal pan)
  const R = 150;                              // cursor reach
  let ox = 0, oy = 0, last = 0, raf = 0, hot = false, visible = true, lr = 0, mx = 0, my = 0;

  function frame(t) {
    raf = 0;
    const dt = Math.min(.05, last ? (t - last) / 1000 : 0); last = t;
    ox = (ox + SPEED * dt) % PW; oy = (oy + SPEED * .6 * dt) % PH;
    blur.style.backgroundPosition = `${-ox}px ${-oy}px`;
    if (FX === 'lens') {
      // clear lens: the same pattern, unblurred, seen through a soft circle that
      // trails the pointer and closes when it leaves
      if (lr < .02) { mx = px; my = py; }   // open where the pointer is, don't glide in from a corner
      lr += ((active ? 1 : 0) - lr) * (1 - Math.pow(.002, dt));
      mx += (px - mx) * (1 - Math.pow(.0005, dt)); my += (py - my) * (1 - Math.pow(.0005, dt));
      sharp.style.backgroundPosition = `${-ox}px ${-oy}px`;
      sharp.style.setProperty('--mx', mx + 40 + 'px'); sharp.style.setProperty('--my', my + 40 + 'px');
      sharp.style.setProperty('--lr', (lr * 150).toFixed(1) + 'px');
      if (visible && (SPEED || active || lr > .01)) kick();
      return;
    }

    // stamp heat along the path since last frame so fast moves stay continuous
    if (active) {
      const steps = Math.max(1, Math.ceil(Math.hypot(px - lx, py - ly) / (C * 2)));
      for (let s = 1; s <= steps; s++) {
        const qx = lx + (px - lx) * s / steps, qy = ly + (py - ly) * s / steps;
        const i0 = Math.max(0, Math.floor((qx - R) / C)), i1 = Math.min(nx - 1, Math.ceil((qx + R) / C));
        const j0 = Math.max(0, Math.floor((qy - R) / C)), j1 = Math.min(ny - 1, Math.ceil((qy + R) / C));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const d = Math.hypot(i * C + C / 2 - qx, j * C + C / 2 - qy) / R;
          if (d < 1) { const v = (1 - d) * (1 - d); const k = j * nx + i; if (v > heat[k]) heat[k] = v; }
        }
      }
    }
    lx = px; ly = py;

    ctx.clearRect(0, 0, W, H);
    hot = false;
    const shx = ox + 40, shy = oy + 40;       // match the blur layer's inset
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; let h = heat[k];
      if (h < .02) { heat[k] = 0; continue; }
      hot = true;
      heat[k] = h * (reduce ? .88 : .95);
      const cx = i * C + C / 2, cy = j * C + C / 2;
      let gx = Math.floor(((cx + shx) % PW + PW) % PW / C), gy = Math.floor(((cy + shy) % PH + PH) % PH / C);
      const col = cols[gy * gw + gx]; if (!col) continue;
      // pixel square: swells with heat, nudged a little away from the pointer
      const s = C * (.25 + .8 * Math.min(1, h * 1.3));
      const dx = cx - px, dy = cy - py, dd = Math.hypot(dx, dy) || 1;
      const push = active ? Math.max(0, 1 - dd / R) * 3 : 0;
      ctx.globalAlpha = Math.min(1, h * 1.6);
      ctx.fillStyle = col;
      ctx.fillRect(cx + dx / dd * push - s / 2, cy + dy / dd * push - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    if (visible && (SPEED || hot || active)) kick();
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  function start() {
    size();
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }).observe(field);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = 0; if (visible) kick(); });
    addEventListener('resize', size);
    const show = () => { requestAnimationFrame(() => field.classList.add('is-in')); kick(); };
    if (window.__introBootActive) document.addEventListener('intro:done', show, { once: true }); else show();
  }
})();


// ── Ink hero ────────────────────────────────────────────────────────────────
// Plain page, no colour field: just the wordmark, and her icons tucked into the
// tagline beside the words they belong to.
(function inkHero() {
  if (!document.documentElement.classList.contains('hero-ink')) return;
  const tag = document.querySelector('.hero-section .ring-tagline');
  if (!tag) return;
  const I = n => 'assets/character/icons/' + n + '.svg';
  tag.innerHTML = 'designing experiences that help people ' +
    '<span class="ink-w">connect<img src="' + I('speech') + '" alt=""></span>, ' +
    '<span class="ink-w">understand<img src="' + I('bulb') + '" alt=""></span>, and ' +
    '<span class="ink-w">feel less alone<img src="' + I('heart-leaf') + '" alt=""></span>';
})();
