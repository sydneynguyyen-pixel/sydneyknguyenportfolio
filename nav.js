/* ══════════════════════════════════════════════════════════
   SHARED TOP NAV — the single nav implementation for the site.
   Included on every page via <script src="nav.js"></script>.
   Injects its own styles + markup + active state, so a page
   needs nothing but the script tag. There are no per-page nav
   copies anymore.

   Behaviour (agreed): transparent while floating over the home
   hero, then gains a frosted background once you scroll past it.
   Pages without a hero (all subpages) render frosted from the top.
   ══════════════════════════════════════════════════════════ */
(function () {
  // ── Styles ── injected into <head> immediately so the nav is
  // never shown unstyled. Mirrors the original homepage nav.
  var css = '\
.site-nav {\
  position: sticky; top: 0; z-index: 2000;\
  height: var(--nav-h, 60px);\
  display: flex; align-items: center; gap: 20px;\
  padding: 0 24px;\
  background: transparent;\
  border-bottom: 1px solid transparent;\
  transition: background 0.25s ease, backdrop-filter 0.25s ease, border-color 0.25s ease;\
}\
/* Frosted bar — on subpages always, on the homepage once scrolled. */\
.site-nav.is-solid {\
  background: rgba(242,242,240,0.72);\
  -webkit-backdrop-filter: blur(14px) saturate(1.1);\
  backdrop-filter: blur(14px) saturate(1.1);\
  border-bottom-color: rgba(0,0,0,0.06);\
}\
/* ── Dark mode: the page is flipped as a whole; photos, video and covers flip back so they look true, and her line drawings stay flipped (white ink on the dark page). ── */\
html.dark { filter: invert(1) hue-rotate(180deg); background: #0f0f0f; }\
html.dark :is(img, video, canvas, picture, iframe, .csc-media):not([src*="character/"]):not(.tt-sun) { filter: invert(1) hue-rotate(180deg); }\
html.dark .csc-media :is(img, video, canvas, picture) { filter: none !important; }\
html.dark picture :is(img, video) { filter: none !important; }\
html.dark :is(.ft-photo, .hand-frame:not(.hand-frame--inline), .polaroid) { filter: invert(1) hue-rotate(180deg); }\
html.dark :is(.ft-photo, .hand-frame:not(.hand-frame--inline), .polaroid) :is(img, video, canvas, picture, iframe, .csc-media) { filter: none !important; }\
html.dark .site-footer .ft-photo, html.dark .polaroid { background: #d6d0c6; }\
html.dark .hand-frame:not(.hand-frame--inline) { background: transparent; border-radius: 14px; }\
html.dark :is(.cs-card, .ow-card, .exp-row, .edu-row) { outline: 1px solid rgba(0,0,0,.55); outline-offset: -1px; }\
.hand-frame-svg, .arch-ink, .pg-pop-ink, .cv-ink, .ring-card-frame, .csi-ink { display: none !important; }\
html.dark *, html.dark *::before, html.dark *::after { box-shadow: none !important; text-shadow: none !important; }\
.theme-toggle { display: inline-grid; place-items: center; width: 46px; height: 46px; padding: 0; border: 1px solid rgba(0,0,0,.1); border-radius: 50%; background: #fff; cursor: pointer; flex: none; transition: transform .3s cubic-bezier(.3,1.6,.5,1); }\
.theme-toggle:hover { transform: rotate(-14deg) scale(1.06); }\
.theme-toggle:focus-visible { outline: 2px solid #1a1a1a; outline-offset: 2px; }\
.theme-toggle .tt-sun { width: 30px; height: auto; display: block; }\
.theme-toggle .tt-moon { display: none; width: 21px; height: auto; }\
html.dark .theme-toggle .tt-sun { display: none; } html.dark .theme-toggle .tt-moon { display: block; }\
html .theme-toggle { position: fixed; left: 20px; bottom: 20px; z-index: 10001; }\
html.has-rail .theme-toggle { left: calc(var(--rail-x) + 10px); bottom: 26px; }\
@keyframes tt-out { to { opacity: 0; } } @keyframes tt-in { from { opacity: 0; } }\
html.theme-fade::view-transition-group(*) { animation-duration: 0s; }\
html.theme-fade::view-transition-old(*) { animation: tt-out .9s ease-in-out both; }\
html.theme-fade::view-transition-new(*) { animation: tt-in .9s ease-in-out both; }\
.site-nav .nav-brand { display: flex; align-items: center; gap: 11px; flex-shrink: 0; text-decoration: none; }\
.site-nav .nav-brand { gap: 5px; }\
.site-nav .nav-logo { width: 30px; height: auto; display: block; overflow: visible; transform-origin: 50% 90%; margin-top: -2px; }\
/* The flower grows up from its stem the first time the site opens, and sways once on hover. */\
@keyframes nav-flower-grow { from { clip-path: inset(100% -20% 0 -20%); } to { clip-path: inset(-10% -20% 0 -20%); } }\
@keyframes nav-flower-sway { 0%, 100% { transform: rotate(0); } 30% { transform: rotate(-7deg); } 65% { transform: rotate(4deg); } }\
.site-nav .nav-logo.is-growing { animation: nav-flower-grow .9s cubic-bezier(.2,.7,.2,1) .15s both, nav-flower-sway .9s ease-in-out .95s; }\
.site-nav .nav-brand:hover .nav-logo { animation: nav-flower-sway .9s ease-in-out; }\
@media (prefers-reduced-motion: reduce) { .site-nav .nav-logo, .site-nav .nav-brand:hover .nav-logo { animation: none !important; } }\
.site-nav .nav-brand-name { font-size: 18px; font-weight: 700; color: #1a1a1a; letter-spacing: -0.01em; white-space: nowrap; }\
.site-nav .nav-contact { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }\
.site-nav .nav-icon-btn { display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 50%; color: #555; background: rgba(255,255,255,0.6); border: 1px solid rgba(0,0,0,0.09); transition: transform 0.18s cubic-bezier(0.34,1.56,0.64,1), background 0.15s, color 0.15s; }\
.site-nav .nav-icon-btn:hover { color: #1a1a1a; background: rgba(0,0,0,0.06); transform: translateY(-1px); }\
.site-nav .nav-links { display: flex; align-items: center; gap: 4px; flex-shrink: 0; margin-left: auto; }\
.site-nav .nav-link { font-size: 14px; font-weight: 600; color: #555; padding: 7px 14px; border-radius: 20px; text-decoration: none; transition: background 0.15s, color 0.15s; }\
.site-nav .nav-link:hover { color: #1a1a1a; background: rgba(0,0,0,0.05); }\
/* Active route — the current page is indicated on every route. */\
.site-nav .nav-link.is-active { color: #1a1a1a; background: rgba(0,0,0,0.06); }\
@media (max-width: 768px) { .site-nav { display: none; } }\
.site-nav .nav-link { position: relative; }\
\
/* ══ Shared hand-drawn hover bubble ══════════════════════════════\
   ONE component, two consumers: these nav bubbles AND the homepage\
   avatar bubble (index.html) both use the .hand-bubble base for the\
   motion + the decorative-overlay contract. What varies per use is the\
   drawn SHAPE, the TEXT, and the arrow/tail DIRECTION — carried by a\
   variant class and the --hb-* custom properties, so nothing about the\
   motion is duplicated. Purely decorative: pointer-events:none (never\
   intercepts a nav tap), aria-hidden, and hover-only so it simply never\
   appears on touch or on mobile (the nav itself is display:none there). */\
.hand-bubble {\
  position: absolute;\
  display: flex; align-items: center; justify-content: center;\
  pointer-events: none;\
  opacity: 0;\
  transform: translate(var(--hb-x, 0px), var(--hb-y, 6px)) scale(0.9);\
  transform-origin: var(--hb-origin, bottom center);\
  transition: opacity 0.25s cubic-bezier(0.16,1,0.3,1),\
              transform 0.25s cubic-bezier(0.16,1,0.3,1);\
}\
.hand-bubble.is-visible {\
  opacity: 1;\
  transform: translate(var(--hb-x, 0px), 0px) scale(1);\
}\
.hand-bubble-shape { position: absolute; left: 0; top: 0; width: 100%; height: auto; overflow: visible; pointer-events: none; z-index: 0; }\
.hand-bubble-text { position: relative; z-index: 1; font-family: \'Manrope\', -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, sans-serif; color: #1a1a1a; text-align: center; white-space: nowrap; line-height: 1.3; }\
/* Nav variant — a puffy cloud that hangs BELOW its own nav item, with a\
   hand-drawn arrow pointing up at the thing it describes. Grows out of\
   the arrow tip (transform-origin near the top). */\
.hand-bubble--nav {\
  top: calc(100% + 1px);\
  left: 50%;\
  z-index: 2500;\
  --hb-y: -6px;\
  /* width, height, --hb-x and --hb-origin are set per-bubble in JS: each cloud\
     is its own drawn shape (different viewBox + arrow position), so the box\
     size and where the arrow tip lands differ between About and Resume. */\
}\
.hand-bubble--nav .hand-bubble-text {\
  position: absolute; left: 50%; top: 60%;\
  transform: translate(-50%, -50%);\
  font-weight: 500; font-size: 12px; letter-spacing: -0.005em;\
  /* left/top are overwritten in JS to sit on each cloud body\'s visual center. */\
}\
@media (prefers-reduced-motion: reduce) {\
  .hand-bubble { transform: translate(var(--hb-x, 0px), 0px); transition: opacity 0.25s linear; }\
  .hand-bubble.is-visible { transform: translate(var(--hb-x, 0px), 0px); }\
}\
\
/* ── Shared site footer ── a white card that closes every page: who to reach and how. */\
body.has-site-footer { min-height: 100vh; display: flex; flex-direction: column; }\
.site-footer { margin-top: auto; padding: 14vh clamp(16px, 4vw, 48px) 28px; font-family: \'Manrope\', system-ui, sans-serif; }\
.site-footer .ft-card { position: relative; max-width: 1080px; margin: 0 auto; display: block; padding: 92px clamp(24px, 5vw, 56px) 44px; background: #fff; border: 1px solid rgba(0,0,0,.07); border-radius: 28px; box-shadow: 0 1px 2px rgba(0,0,0,.03), 0 24px 60px -32px rgba(0,0,0,.18); }\
/* ── Sydney Hand: her own lettering, traced from her alphabet. Mynerve stays as the fallback for punctuation and numbers she has not drawn. ── */\
@font-face { font-family: \'Sydney Hand\'; src: url(/assets/fonts/SydneyHand.woff2?v=3) format(\'woff2\'); font-display: swap; }\
html:root { --font-hand: \'Sydney Hand\', \'Mynerve\', \'Manrope\', system-ui, sans-serif; }\
.polaroid .cap, .scroll-cue .lbl { font-family: var(--font-hand) !important; }\
/* Her handwriting is always black ink. */\
.ft-hand, .polaroid .cap, .scroll-cue .lbl, .exp-role, .edu-detail, .about-closing, .resume-subheading, .fx-more-in, .ex-label, .cmp-kicker, .play-kicker, .pg-kicker, .ow-sticker, .ring-otw, .mob-otw { color: #1a1a1a !important; }\
.site-footer .ft-hand { font-family: var(--font-hand); font-size: 19px; color: #1a1a1a; margin: 6px 0 16px; }\
.site-footer .ft-big { font-size: clamp(26px, 2.7vw, 34px); line-height: 1.05; letter-spacing: -0.035em; font-weight: 700; color: #1a1a1a; margin: 0 0 26px; text-wrap: balance; max-width: 14ch; }\
.site-footer .ft-actions { display: flex; flex-wrap: wrap; gap: 10px; }\
.site-footer .ft-btn { display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 20px; border-radius: 999px; font: 600 14.5px/1 \'Manrope\', system-ui, sans-serif; text-decoration: none; cursor: pointer; transition: transform .2s cubic-bezier(.3,1.6,.5,1), background .15s, color .15s; }\
.site-footer .ft-btn:hover { transform: translateY(-2px); }\
.site-footer .ft-primary { background: #1a1a1a; color: #fff; border: 0; transition: transform .2s cubic-bezier(.3,1.6,.5,1), background .2s; } .site-footer .ft-primary:hover { background: #000; }\
.site-footer .ft-ghost { background: transparent; color: #1a1a1a; border: 1px solid rgba(0,0,0,.14); }\
.site-footer .ft-ghost:hover { border-color: rgba(0,0,0,.4); }\
.site-footer .ft-copy .ft-copy-t { display: inline-block; }\
.site-footer .ft-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-content: end; padding-top: 40px; }\
.site-footer .ft-col h3 { margin: 0 0 12px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #9a9a9a; }\
.site-footer .ft-col a { display: block; width: fit-content; padding: 4px 0; font-size: 15px; font-weight: 500; color: #1a1a1a; text-decoration: none; background: linear-gradient(currentColor, currentColor) 0 100% / 0 1.5px no-repeat; transition: background-size .3s ease; }\
.site-footer .ft-col a:hover { background-size: 100% 1.5px; }\
.site-footer .ft-col a em { font-style: normal; color: #9a9a9a; font-size: 12px; margin-left: 3px; }\
.site-footer .ft-base { max-width: 1080px; margin: 18px auto 0; padding: 0 8px; display: flex; justify-content: space-between; font-size: 12.5px; color: #8a8a8a; }\
.site-footer .ft-base a { color: inherit; text-decoration: none; }\
.site-footer .ft-base a:hover { color: #1a1a1a; }\
.site-footer p, .site-footer h2 { max-width: none; }\
.site-footer .ft-big { max-width: 14ch; }\
.site-footer .ft-scene { position: absolute; right: clamp(24px, 5vw, 56px); bottom: 30px; width: clamp(200px, 23vw, 260px); height: auto; pointer-events: none; }\
@media (max-width: 720px) { .site-footer .ft-scene { position: static; display: block; width: min(300px, 100%); margin: 36px auto 0; } }\
.site-footer .ft-photos { position: relative; z-index: 2; margin: -38px calc(-1 * clamp(16px, 4vw, 48px)) -44px; padding: 56px 0 0; overflow-x: clip; overflow-y: visible; }\
.site-footer .ft-track { display: flex; width: max-content; animation: ft-drift 80s linear infinite; }\
.site-footer .ft-photos:hover .ft-track, .site-footer .ft-photos:focus-within .ft-track { animation-play-state: paused; }\
@keyframes ft-drift { to { transform: translateX(-50%); } }\
.site-footer .ft-photo { --r: 0deg; position: relative; flex: none; width: 92px; margin: 0 -5px; padding: 5px 5px 15px; background: #fff; border-radius: 5px; box-shadow: 0 6px 16px rgba(0,0,0,.11), 0 1px 3px rgba(0,0,0,.08); transform: rotate(var(--r)); transition: transform .35s cubic-bezier(.3,1.5,.5,1), box-shadow .3s; }\
.site-footer .ft-photo img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 2px; background: #ebe8e3; }\
.site-footer .ft-photo:hover { z-index: 5; transform: translateY(-12px) rotate(calc(var(--r) * .3)) scale(1.18); box-shadow: 0 14px 30px rgba(0,0,0,.18); }\
.site-footer .ft-cap { position: absolute; left: 50%; bottom: calc(100% + 8px); transform: translate(-50%, 4px); padding: 5px 10px; border-radius: 99px; font-size: 11px; line-height: 1.2; color: #fff; background: rgba(20,20,20,.88); white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .15s, transform .15s; }\
.site-footer .ft-photo:hover .ft-cap { opacity: 1; transform: translate(-50%, 0); }\
@media (prefers-reduced-motion: reduce) { .site-footer .ft-photo { transition: none; } .site-footer .ft-track { animation: none; } .site-footer .ft-photos { overflow-x: auto; scrollbar-width: none; } }\
@media (max-width: 720px) { .site-footer .ft-card { grid-template-columns: 1fr; gap: 32px; padding-top: 76px; } .site-footer .ft-big { font-size: 28px; } }\
@media (prefers-reduced-motion: reduce) { .site-footer .ft-btn { transition: none; } }\
';
  // ── The side menu ── on wide screens the bar becomes a quiet list down the left side, like Rithvika's and
  // Cherry Hu's sites. Under "Work" it holds whatever list the page docks there: the case studies on the home
  // page, a case study's own contents on its page. Below 1180px it's the top bar as before.
  css += [
    '.site-nav .nav-sub { display: none; }',
    '.site-nav .nav-bio, .site-nav .nc-label, .site-nav .nc-resume { display: none; }',
    '@media (min-width: 1180px) {',
    '  :root { --nav-h: 0px; --rail-x: clamp(24px, 4vw, 72px); --rail-in: 290px; --rail-w: calc(var(--rail-x) + var(--rail-in)); }',
    '  .site-nav, .site-nav.is-solid { position: fixed; top: 0; left: 0; bottom: 0; width: var(--rail-w); height: auto; flex-direction: column; align-items: stretch; gap: 0;',
    '    padding: 26px 14px 26px var(--rail-x); background: transparent; border: 0; -webkit-backdrop-filter: none; backdrop-filter: none; overflow-y: auto; scrollbar-width: none; }',
    '  .site-nav::-webkit-scrollbar { display: none; }',
    '  .site-nav .nav-brand { order: 0; padding-left: 10px; }',
    '  .site-nav .nav-links { order: 1; flex-direction: column; align-items: stretch; gap: 2px; margin: 18vh 0 0; }',
    '  .site-nav .nav-link { padding: 7px 10px; border-radius: 10px; font-size: 15px; font-weight: 500; color: #9a9a9a; }',
    '  .site-nav .nav-link:hover { color: #1a1a1a; background: transparent; }',
    '  .site-nav .nav-link.is-active { color: #1a1a1a; background: transparent; }',
    '  .site-nav .nav-contact { order: 2; margin-top: auto; padding: 24px 0 0 10px; }',
    '  .site-nav .hand-bubble--nav { display: none; }',
    '  .site-nav .nav-sub { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .45s cubic-bezier(.2,.7,.2,1); }',
    '  .site-nav .nav-sub.is-open { grid-template-rows: 1fr; }',
    '  .site-nav .nav-sub-in { overflow: hidden; min-height: 0; padding: 0 0 0 6px; }',
    '  .site-nav .nav-sub-in > * { margin-bottom: 8px !important; }',
    '  body.rail-pad { padding-left: var(--rail-w); }',
    '  body:not(.rail-pad) > .site-footer { padding-left: calc(var(--rail-w) + clamp(16px, 4vw, 48px)); }',
    '  .site-nav .toc { position: static; display: block; width: auto; top: auto; left: auto; margin: 2px 0 0; }',
    '  .site-nav .toc-label { display: none; }',
    '  .site-nav { transition: opacity .4s ease; }',
    '  .site-nav.rail-away { opacity: 0; pointer-events: none; }',
    '  .site-nav .nav-bio { order: 1; display: block; margin-top: auto; padding: 48px 0 0 10px; }',
    '  .site-nav .nb-garden { display: flex; align-items: flex-end; gap: 6px; margin: 0 0 -14px; }',
    '  .site-nav .nb-garden img { height: var(--h); width: auto; transform: rotate(var(--r)); transform-origin: 50% 100%; transition: transform .45s cubic-bezier(.3,1.6,.5,1); }',
    '  .site-nav .nb-garden img:hover { transform: rotate(calc(var(--r) * -1.6)) translateY(-3px); }',
    '  .site-nav .nb-role { position: relative; display: flex; flex-direction: column; align-items: flex-start; margin: 28px 0 10px; font-size: 18px; line-height: 1.32; font-weight: 600; letter-spacing: -0.02em; color: #1a1a1a; cursor: default; }',
    '  .site-nav .nb-t { position: relative; display: block; } .site-nav .nb-g { font-family: var(--font-hand); font-weight: 400; font-size: 1.12em; line-height: 1; letter-spacing: .01em; color: #1a1a1a; }',
    '  .site-nav .nb-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }',
    '  .site-nav .nb-line { margin: 0 0 12px; font-size: 14px; line-height: 1.5; color: #6b6b6b; text-wrap: balance; }',
    '  @keyframes nb-ping { 0% { box-shadow: 0 0 0 0 rgba(26,26,26,.3); } 70%, 100% { box-shadow: 0 0 0 7px rgba(26,26,26,0); } }',
    '  .site-nav .nav-contact, html .site-nav .nav-contact { order: 2; margin: 18px 0 0; padding: 0 0 0 4px; flex-direction: column; align-items: stretch; gap: 2px; }',
    '  .site-nav .nav-contact .nav-icon-btn { width: auto; height: auto; justify-content: flex-start; gap: 11px; padding: 7px 8px 7px 6px; border-radius: 10px; background: transparent; border: 0; color: #1a1a1a; font-size: 14.5px; font-weight: 500; text-decoration: none; }',
    '  .site-nav .nav-contact .nav-icon-btn svg { flex: none; width: 17px; height: 17px; color: #555; }',
    '  .site-nav .nav-contact .nav-icon-btn:hover { background: rgba(0,0,0,.05); transform: none; }',
    '  .site-nav .nc-label { display: inline; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '  .site-nav .nc-label em { font-style: normal; color: #9a9a9a; font-size: 12px; margin-left: 2px; }',
    '  .site-nav .nc-resume { display: flex; }',
    '  .site-nav .nav-contact a[href^="mailto"] .nc-label { font-size: 13.5px; letter-spacing: -0.015em; overflow: visible; }',
    '  .site-nav .nav-links { order: 3; margin: 30px -14px auto 0; padding: 22px 14px 0 0; border-top: 1px solid rgba(0,0,0,.07); }',
    '  .site-nav::after { content: ""; order: 9; flex: none; height: 6vh; }',
    '  html.rail-narrow .site-nav .nb-line { display: none; }',
    // case studies: same width as home. The page column clears the wider menu; contacts shrink to a row of icons,
    // and the chapter list gets its own section under the links that scrolls on its own when it's long
    '  html.rail-narrow .wrap { margin-left: max(calc(var(--rail-w) + 40px), calc((100vw - 1040px) / 2)); }',
    // the footer card lines up with the case study's text column (the .wrap's margins plus its 24px padding)
    '  html.rail-narrow body > .site-footer { padding-left: calc(max(calc(var(--rail-w) + 40px), calc((100vw - 1040px) / 2)) + 24px); padding-right: calc(max(56px, calc((100vw - 1040px) / 2)) + 24px); }',
    '  html.rail-narrow .site-footer .ft-card { max-width: none; margin: 0; }',
    '  html.rail-narrow .site-nav { overflow: hidden; }',
    '  html.rail-narrow .site-nav > * { flex-shrink: 0; }',
    '  html.rail-narrow .site-nav .nav-contact, html.rail-narrow .site-nav .nav-contact { flex-direction: row; gap: 2px; margin-top: 14px; }',
    '  html.rail-narrow .site-nav .nav-contact .nav-icon-btn { padding: 8px; }',
    '  html.rail-narrow .site-nav .nav-contact .nav-icon-btn svg { width: 18px; height: 18px; }',
    '  html.rail-narrow .site-nav .nc-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }',
    '  html.rail-narrow .site-nav .nav-links { margin-bottom: 0; }',
    '  .site-nav .nav-toc { display: none; }',
    '  html.rail-narrow .site-nav .nav-toc { order: 4; display: block; flex: 0 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: none; margin: 18px -14px auto 0; padding: 18px 14px 4px 10px; border-top: 1px solid rgba(0,0,0,.07); }',
    '  html.rail-narrow .site-nav .nav-toc::-webkit-scrollbar { display: none; }',
    '  html.rail-narrow .site-nav .nav-toc .toc-label { display: block; margin: 0 0 10px; }',
    '  html.rail-narrow .site-nav::after { height: 86px; }',
    '}',
    '/* ── Palette (Sydney\'s picks). Colour is only for drawn things (doodles, the logo, pen marks); everything digital stays black and white. ── */',
    ':root { --matcha: #70941b; --matcha-ink: #4d6810; --mint: #d5ebe3; --matcha-soft: #d5ebe3; --pink: #f5e4e9; --berry-soft: #f5e4e9; --taro: #dbd5f0; --taro-soft: #dbd5f0; }',
    '::selection { background: rgba(26,26,26,.12); color: #1a1a1a; }',
    '/* ── The real cursor everywhere (the custom dot could vanish). The \'View case study\' label still follows it. ── */',
    'html, html *, html *::before, html *::after { cursor: auto !important; }',
    'html :is(a, button, summary, label, select, [role=button], [role=tab], [onclick], .cs-card, .pg-tile, .ft-photo, .exp-row), html :is(a, button, summary, label, [role=button], [role=tab], [onclick], .cs-card, .pg-tile, .ft-photo, .exp-row) * { cursor: pointer !important; }',
    'html :is(input[type=text], input[type=email], textarea) { cursor: text !important; }',
    '.cursor-dot, .cursor-ring, #cursor-dot, #cursor-ring, .cursor-sparkle { display: none !important; }'
  ].join('\n');

  // ── Moving between pages ── pages crossfade instead of flashing white. Opening a case study from the home
  // page grows its cover into that case study's top image (the element marked data-cs-cover). The cover's
  // snapshot fades out early, so what you see growing is the new page's own sharp image, not a stretched copy.
  css += [
    '@view-transition { navigation: auto; }',
    '::view-transition-old(root), ::view-transition-new(root) { animation-duration: .3s; }',
    '::view-transition-group(cs-cover) { animation-duration: .6s; animation-timing-function: cubic-bezier(.22,1,.36,1); }',
    '::view-transition-image-pair(cs-cover) { border-radius: 8px; overflow: hidden; }',
    '::view-transition-old(cs-cover), ::view-transition-new(cs-cover) { height: 100%; object-fit: cover; object-position: top; }',
    '::view-transition-old(cs-cover) { animation: cs-cover-out .14s ease-out both; }',
    '::view-transition-new(cs-cover) { animation: cs-cover-in .18s ease-out both; }',
    '@keyframes cs-cover-out { to { opacity: 0; } }',
    '@keyframes cs-cover-in { from { opacity: 0; } }',
    // When a cover grows, the home page leaves first and the case study arrives once the cover is nearly in place, so
    // the two pages never sit on top of each other.
    'html:active-view-transition-type(cs-open)::view-transition-old(root) { animation: cs-cover-out .16s ease-out both; }',
    'html:active-view-transition-type(cs-open)::view-transition-new(root) { animation: cs-cover-in .35s ease-out .18s both; }',
    '@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; } }'
  ].join('\n');
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    var from = window.navigation && navigation.activation && navigation.activation.from;
    var fromHome = from && /^\/?(index(\.html)?)?$/.test(new URL(from.url).pathname.replace(/^\//, ''));
    if (!fromHome) return;
    // Pages without a marked top image just crossfade.
    var target = document.querySelector('[data-cs-cover]');
    if (!target) return;
    target.style.viewTransitionName = 'cs-cover';
    if (e.viewTransition.types) e.viewTransition.types.add('cs-open');
    e.viewTransition.finished.finally(function () { target.style.viewTransitionName = ''; });
  });
  // Coming back to the home page: the cover that was handed off goes back to normal.
  window.addEventListener('pageshow', function () {
    [].forEach.call(document.querySelectorAll('.csc-img-panel'), function (p) { p.style.viewTransitionName = ''; });
  });

  // ── Phone menu for pages without their own ── below 769px the bar above is hidden and each page brings its own
  // top bar and drawer; About and Experience don't, so nav.js builds a small one for them
  css += [
    '.pm-bar, .pm-drawer, .pm-scrim { display: none; }',
    '@media (max-width: 768px) {',
    // one phone menu on every page: the older per-page bar and drawer step aside
    '  .menubar, .mob-bar, .mob-drawer, .mob-drawer-backdrop, .mob-hamburger { display: none !important; }',
    '  body:has(> .menubar), body:has(> .mob-bar) { padding-top: 0 !important; }',
    '  :root { --nav-h: 52px; }',
    '  .pm-bar { position: sticky; top: 0; z-index: 1600; display: flex; align-items: center; justify-content: space-between; gap: 4px; height: 52px; padding: 0 16px; background: rgba(246,246,244,.9); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); border-bottom: 1px solid rgba(0,0,0,.06); }',
    '  .pm-bar .nav-brand { display: flex; align-items: center; gap: 6px; text-decoration: none; }',
    '  .pm-bar .nav-brand-name { font-size: 17px; font-weight: 700; color: #1a1a1a; letter-spacing: -0.01em; }',
    '  .pm-bar .nav-logo { width: 30px; height: 28px; }',
    '  .pm-burger { display: grid; place-content: center; gap: 5px; width: 44px; height: 44px; margin-left: -10px; padding: 0; border: 0; background: none; cursor: pointer; }',
    '  .pm-burger span { display: block; width: 20px; height: 2px; border-radius: 2px; background: #1a1a1a; }',
    '  .pm-burger span:nth-child(2) { width: 14px; }',
    '  .pm-scrim { display: block; position: fixed; inset: 0; z-index: 2600; background: rgba(20,20,18,.28); opacity: 0; pointer-events: none; transition: opacity .25s ease; }',
    '  .pm-drawer { display: flex; flex-direction: column; position: fixed; top: 0; left: 0; bottom: 0; z-index: 2610; width: min(340px, 88vw); padding: 14px 24px calc(24px + env(safe-area-inset-bottom)); overflow-y: auto; overscroll-behavior: contain; background: #f6f6f4; border-radius: 0 22px 22px 0; box-shadow: 12px 0 40px rgba(0,0,0,.14); transform: translateX(-105%); transition: transform .34s cubic-bezier(.2,.8,.2,1); visibility: hidden; }',
    '  html.pm-open .pm-scrim { opacity: 1; pointer-events: auto; }',
    '  html.pm-open .pm-drawer { transform: none; visibility: visible; }',
    '  .pm-top { display: flex; align-items: center; justify-content: space-between; margin: 0 -6px 0 0; }',
    '  .pm-top .nav-brand { display: flex; align-items: center; gap: 6px; text-decoration: none; }',
    '  .pm-top .nav-brand-name { font-size: 17px; font-weight: 700; color: #1a1a1a; letter-spacing: -0.01em; }',
    '  .pm-top .nav-logo { width: 30px; height: 28px; }',
    '  .pm-close { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: none; font-size: 28px; line-height: 1; color: #1a1a1a; cursor: pointer; }',
    // pages: big rows, each with one of her doodles
    '  .pm-nav { display: flex; flex-direction: column; gap: 2px; margin: 22px 0 0; }',
    '  .pm-nav > a { display: flex; align-items: center; gap: 14px; min-height: 46px; padding: 0 10px; margin: 0 -10px; border-radius: 12px; font-size: 17px; font-weight: 600; letter-spacing: -0.015em; color: #1a1a1a; text-decoration: none; }',
    '  .pm-nav > a img { width: 24px; height: 24px; object-fit: contain; flex: none; transition: transform .35s cubic-bezier(.3,1.6,.5,1); }',
    '  .pm-nav > a:active img { transform: rotate(-10deg) scale(1.1); }',
    '  .pm-contact { display: flex; flex-direction: column; margin: 18px 0 0; padding: 14px 0 0; border-top: 1px solid rgba(0,0,0,.08); }',
    '  .pm-contact a { display: flex; align-items: center; gap: 14px; min-height: 42px; font-size: 15px; font-weight: 500; color: #4a4a4a; text-decoration: none; }',
    '  .pm-contact a svg { width: 18px; height: 18px; margin: 0 3px; flex: none; color: #1a1a1a; }',
    '  .pm-contact a em { font-style: normal; font-size: 12px; color: #9a9a9a; }',
    '  .theme-toggle { display: none !important; }',
    '  .pm-theme { display: flex; align-items: center; gap: 14px; min-height: 42px; margin: 6px 0 0; padding: 14px 0 0; border: 0; border-top: 1px solid rgba(0,0,0,.08); background: none; font-family: inherit; font-size: 15px; font-weight: 500; color: #4a4a4a; text-align: left; cursor: pointer; }',
    '  .pm-theme img { width: 22px; height: 22px; margin: 0 1px; } .pm-theme .tt-moon, html.dark .pm-theme .tt-sun { display: none; } html.dark .pm-theme .tt-moon { display: block; }',
    '  .pm-theme .pm-dark-on { display: none; } html.dark .pm-theme .pm-dark-on { display: inline; } html.dark .pm-theme .pm-dark-off { display: none; }',
    '  .pm-nav > a small { margin-left: auto; font-size: 12.5px; font-weight: 500; letter-spacing: 0; color: #8a8a8a; }',
    '  .pm-nav > a[aria-current] { background: #fff; box-shadow: 0 1px 0 rgba(0,0,0,.04), 0 0 0 1px rgba(0,0,0,.05); }',
    '}',
    '@media (prefers-reduced-motion: reduce) { .pm-drawer, .pm-scrim { transition: none; } }',
    /* no single word left alone on a last line, on every page (zero specificity, so page rules still win) */
    ':where(p, li, figcaption, dd, dt, blockquote, h1, h2, h3, h4, h5, h6) { text-wrap-style: pretty; }',
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'site-nav-styles';
  style.textContent = css;
  document.head.appendChild(style);

  // ── Docking a list under "Work" ──
  // A page hands over an element; on wide screens it moves into the side menu under Work, and below 1180px it
  // goes back where it came from. Pages can call this before the nav has mounted.
  var railMQ = window.matchMedia('(min-width: 1180px)');
  var docked = [], workSub = null;
  function placeDocked() {
    docked.forEach(function (d) {
      var into = d.into || workSub; if (railMQ.matches && into) { if (d.el.parentNode !== into) into.appendChild(d.el); }
      else if (d.ph.parentNode && d.el.previousSibling !== d.ph) d.ph.parentNode.insertBefore(d.el, d.ph.nextSibling);
    });
    document.documentElement.classList.toggle('has-rail', railMQ.matches);
  }
  window.siteRail = {
    dock: function (el, into) {
      if (!el || !el.parentNode) return;
      var ph = document.createComment('docked in the side menu on wide screens');
      el.parentNode.insertBefore(ph, el);
      docked.push({ el: el, ph: ph, into: into });
      placeDocked();
    },
    isOn: function () { return railMQ.matches; },
    onChange: function (fn) { railMQ.addEventListener('change', function () { fn(railMQ.matches); }); }
  };
  railMQ.addEventListener('change', placeDocked);

  // ── Mynerve (handwriting) travels with the footer ──
  // The footer's closing line is set in Mynerve, but only index.html requests
  // that family in its own <head>. Since the footer mounts on every route, pull
  // the font in here too so the handwriting renders everywhere — otherwise the
  // other pages silently fall back to Manrope. Guarded so pages that already
  // load Mynerve don't double-request it.
  if (!document.querySelector('link[href*="Mynerve"]')) {
    var fontLink = document.createElement('link');
    fontLink.rel = 'stylesheet';
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Mynerve&display=swap';
    document.head.appendChild(fontLink);
  }

  // ── Markup ── links are page-absolute so they work from any route.
  // dark mode: remembered per browser, applied before the page paints
  try { if (localStorage.getItem('theme') === 'dark') document.documentElement.classList.add('dark'); } catch (e) {}
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.theme-toggle'); if (!b) return;
    var root = document.documentElement;
    var swap = function () {
      var dark = root.classList.toggle('dark');
      try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (err) {}
      labelToggle(dark);
    };
    // slow crossfade between the two modes where the browser can do it
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('theme-fade');
      var vt = document.startViewTransition(swap);
      vt.finished.then(done, done);
      function done() { root.classList.remove('theme-fade'); }
    } else swap();
  });
  function labelToggle(dark) {
    [].forEach.call(document.querySelectorAll('.theme-toggle'), function (t) { t.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); t.title = dark ? 'Light mode' : 'Dark mode'; });
  }
  // the toggle sits fixed in the bottom-left corner of every page
  function mountToggle() {
    if (document.querySelector('.theme-toggle')) return;
    var t = document.createElement('button');
    t.type = 'button'; t.className = 'theme-toggle';
    t.innerHTML = '<img class="tt-sun" src="/assets/character/icons/sun.svg" alt="" aria-hidden="true" /><img class="tt-moon" src="/assets/character/icons/moon.svg?v=2" alt="" aria-hidden="true" />';
    document.body.appendChild(t);
    labelToggle(document.documentElement.classList.contains('dark'));
  }
  if (document.body) mountToggle(); else document.addEventListener('DOMContentLoaded', mountToggle);
  var html = '\
<a class="nav-brand" href="/#home" aria-label="Home — Sydney Nguyen">\
  <img class="nav-logo" src="/assets/character/syd.svg" alt="" aria-hidden="true" width="30" height="28" />\
  <span class="nav-brand-name">sydney nguyen</span>\
</a>\
<div class="nav-bio">\
  <div class="nb-garden" aria-hidden="true"><img src="/assets/character/icons/flower.svg" alt="" style="--h:30px;--r:-6deg"><img src="/assets/character/icons/tulip.svg" alt="" style="--h:36px;--r:3deg"><img src="/assets/character/icons/blossom.svg" alt="" style="--h:28px;--r:-2deg"><img src="/assets/character/icons/tulip-2.svg" alt="" style="--h:34px;--r:5deg"><img src="/assets/character/icons/bud.svg" alt="" style="--h:24px;--r:-4deg"></div>\
  <p class="nb-role"><span class="nb-sr">Product design, design engineer</span>\
    <span class="nb-t" aria-hidden="true">Product <b class="nb-g">design</b>,</span>\
    <span class="nb-t" aria-hidden="true"><b class="nb-g">design</b> engineer</span></p>\
  <p class="nb-line">I design interfaces and build them in code. Finishing my Master of Design at SJSU. In my free time: baking bread, whisking matcha, and cuddling with my cat.</p>\
</div>\
<div class="nav-contact">\
  <a href="mailto:sydneynguyyen@gmail.com" class="nav-icon-btn" title="Email" aria-label="Email">\
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>\
    <span class="nc-label">sydneynguyyen@gmail.com</span>\
  </a>\
  <a href="https://www.linkedin.com/in/sydneyknguyen" target="_blank" rel="noopener" class="nav-icon-btn" title="LinkedIn" aria-label="LinkedIn">\
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>\
    <span class="nc-label">LinkedIn <em>↗</em></span>\
  </a>\
  <a href="https://github.com/sydneynguyyen-pixel" target="_blank" rel="noopener" class="nav-icon-btn" title="GitHub" aria-label="GitHub">\
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>\
    <span class="nc-label">GitHub <em>↗</em></span>\
  </a>\
  <a href="/assets/sydney-nguyen-resume.pdf" target="_blank" rel="noopener" class="nav-icon-btn nc-resume" title="Résumé" aria-label="Résumé (PDF)">\
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg>\
    <span class="nc-label">Résumé <em>PDF</em></span>\
  </a>\
</div>\
<div class="nav-links">\
  <a href="/" class="nav-link" data-route="home">Home</a>\
  <div class="nav-sub" id="nav-sub-work"><div class="nav-sub-in"></div></div>\
  <a href="play" class="nav-link" data-route="more">Archive</a>\
  <a href="about" class="nav-link" data-route="about">About</a>\
  <a href="resume" class="nav-link" data-route="resume">Experience</a>\
</div>\
<div class="nav-toc"></div>';

  // The reset above flattens every cursor to the arrow (it was there to kill a custom cursor that could vanish).
  // Put back each standard cursor a page's own stylesheets ask for (the hand on clickable things, grab on drag areas).
  function restorePointers() {
    var sels = [], OK = /^(pointer|grab|grabbing|zoom-in|zoom-out|text|move|ew-resize|ns-resize|col-resize|not-allowed|help)$/;
    [].forEach.call(document.styleSheets, function (sh) {
      var rules; try { rules = sh.cssRules; } catch (e) { return; }
      (function walk(list) { [].forEach.call(list || [], function (r) {
        if (r.cssRules && !r.selectorText) walk(r.cssRules);
        else if (r.style && OK.test(r.style.cursor) && r.selectorText) sels.push([r.selectorText, r.style.cursor]);
      }); })(rules);
    });
    if (!sels.length) return;
    var st = document.getElementById('pointer-restore') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'pointer-restore' }));
    // one rule per selector, so one odd selector can't void the rest
    st.textContent = sels.map(function (pair) { var c = pair[1];
      return pair[0].split(',').map(function (y) { y = y.trim();
        return y && y.indexOf('::') < 0 ? 'html ' + y + ' { cursor: ' + c + ' !important; }\nhtml ' + y + ' * { cursor: ' + c + ' !important; }' : ''; }).join('\n'); }).join('\n');
  }
  if (document.readyState === 'complete') restorePointers(); else window.addEventListener('load', restorePointers);

  // ── No hover on touch screens ── a tap fires :hover and it sticks, so things jump and stay moved. On touch-only
  // devices every :hover selector is taken out of the page's own stylesheets (focus styles stay)
  function dropHover() {
    if (!matchMedia('(hover: none)').matches) return;
    var walk = function (list) {
      for (var i = list.length - 1; i >= 0; i--) {
        var r = list[i];
        if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; }
        if (!r.selectorText || r.selectorText.indexOf(':hover') < 0) continue;
        var keep = r.selectorText.split(',').filter(function (sel) { return sel.indexOf(':hover') < 0; });
        try { if (keep.length) r.selectorText = keep.join(','); else (r.parentRule || r.parentStyleSheet).deleteRule(i); } catch (e) {}
      }
    };
    [].forEach.call(document.styleSheets, function (sh) { try { walk(sh.cssRules); } catch (e) {} });
  }
  if (document.readyState === 'complete') dropHover(); else window.addEventListener('load', dropHover);

  // ── Footer markup ── the closing beat of every scrolling page.
  var footerHtml = '\
<div class="ft-photos" role="list" aria-label="Photos from Sydney&#39;s life"></div>\
<div class="ft-card">\
  <div class="ft-main">\
    <p class="ft-hand">thanks for stopping by!</p>\
    <h2 class="ft-big">Let&#39;s make something together.</h2>\
    <div class="ft-actions">\
      <button type="button" class="ft-btn ft-primary ft-copy" data-email="sydneynguyyen@gmail.com" aria-label="Copy my email address, sydneynguyyen@gmail.com"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg><span class="ft-copy-t">Email</span></button>\
      <a class="ft-btn ft-ghost" href="/assets/sydney-nguyen-resume.pdf" target="_blank" rel="noopener">Résumé <span aria-hidden="true">↗</span></a>\
    </div>\
  </div>\
  <img class="ft-scene" src="/assets/character/footer-scene.svg" alt="Sydney at her laptop with her cat Suna" width="2000" height="1470" loading="lazy" />\
</div>\
<div class="ft-base"><span>© 2026 Sydney Nguyen</span><a href="#" class="ft-top">Back to top ↑</a></div>';

  // ── Nav hover bubbles ──────────────────────────────────────
  // Each nav item gets its OWN hand-drawn cloud — same loose pen as the margin
  // doodles and the avatar bubble (round caps/joins, a little wobble, white
  // fill so it reads over the page), but a different lobe arrangement so the two
  // read as two clouds drawn by the same person, not one cloud duplicated.
  // "About" is compact and round for its short copy; "Resume" is wider and
  // flatter, proportioned for the longer "experience + education" rather than
  // stretched to fit (a stretched path would distort the line weight). A curving
  // arrow at the top-right of each cloud points up at its nav item, so the cloud
  // body can hang to the LEFT of a right-edge item without running off-screen.
  //
  // Text is centered on each cloud's VISUAL BODY — the drawn path's own bbox,
  // which excludes the arrow — not the whole SVG box; otherwise the arrow and
  // top puffs pull the copy high and to one side. A small downward nudge
  // accounts for the top puffs sitting above the body's optical center. It's
  // measured from the real path geometry at mount, so it stays right for each
  // cloud's own shape and copy length.
  var OPTICAL_DY = 3; // viewBox units to drop the text below the bbox center
  var NAV_BUBBLES = {
    about: {
      text: 'get to know me!', vw: 170, vh: 104, boxW: 180,
      cloud: 'M32 90 Q13 90 14 71 Q3 61 16 51 Q10 38 28 41 Q31 28 50 35 Q62 24 78 33 Q95 26 110 35 Q129 28 138 42 Q156 44 152 60 Q162 70 149 78 Q152 92 134 89 Q116 96 100 89 Q82 95 64 89 Q47 95 32 90 Z',
      arrow: 'M140 40 C138 26 141 15 147 9 M147 9 L139 16 M147 9 L153 17',
      tipX: 147, tipY: 9
    },
    resume: {
      text: 'experience + education', vw: 210, vh: 100, boxW: 230,
      cloud: 'M30 84 Q12 85 13 68 Q2 59 14 50 Q8 39 25 42 Q28 30 45 36 Q54 26 69 33 Q82 25 96 33 Q110 26 124 33 Q139 27 152 35 Q170 33 176 46 Q192 49 188 63 Q198 72 184 79 Q186 92 168 88 Q152 95 136 88 Q120 94 104 88 Q88 94 72 88 Q56 94 42 87 Q32 92 30 84 Z',
      arrow: 'M178 42 C176 28 179 17 185 11 M185 11 L177 18 M185 11 L191 19',
      tipX: 185, tipY: 11
    }
  };

  function makeNavBubble(cfg) {
    var scale = cfg.boxW / cfg.vw;      // rendered px per viewBox unit
    var b = document.createElement('span');
    b.className = 'hand-bubble hand-bubble--nav';
    b.setAttribute('aria-hidden', 'true');
    b.style.width = cfg.boxW + 'px';
    b.style.height = (cfg.vh * scale).toFixed(1) + 'px';
    // Land the arrow tip under the nav item, and grow the bubble out of it.
    b.style.setProperty('--hb-x', '-' + (cfg.tipX * scale).toFixed(1) + 'px');
    b.style.setProperty('--hb-origin',
      (cfg.tipX / cfg.vw * 100).toFixed(1) + '% ' +
      (cfg.tipY / cfg.vh * 100).toFixed(1) + '%');
    b.innerHTML =
      '<svg class="hand-bubble-shape" viewBox="0 0 ' + cfg.vw + ' ' + cfg.vh + '" fill="none" aria-hidden="true">' +
        '<path d="' + cfg.cloud + '" fill="#fff" stroke="#1a1a1a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<path d="' + cfg.arrow + '" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '</svg>' +
      '<span class="hand-bubble-text"></span>';
    var txt = b.querySelector('.hand-bubble-text');
    txt.textContent = cfg.text; // textContent → no injection

    // Center the copy on the drawn cloud's body once it's measurable. getBBox
    // needs layout, so retry on the next frame if the node isn't measured yet.
    var cloudPath = b.querySelector('.hand-bubble-shape path');
    function centerText() {
      var bb = cloudPath.getBBox();
      if (!bb.width) return false;
      txt.style.left = ((bb.x + bb.width / 2) / cfg.vw * 100).toFixed(2) + '%';
      txt.style.top = ((bb.y + bb.height / 2 + OPTICAL_DY) / cfg.vh * 100).toFixed(2) + '%';
      return true;
    }
    if (!centerText() && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(centerText);
    }
    return b;
  }

  // Which nav item represents the current page.
  function currentRoute() {
    var page = (location.pathname.split('/').pop() || '').toLowerCase().replace(/\.html$/, '');
    if (page === '' || page === 'index') return 'home';
    if (page === 'about') return 'about';
    if (page === 'resume') return 'resume';
    if (page === 'marketing' || page === 'play') return 'more';
    // Case studies are "Work".
    return 'work';
  }

  function mount() {
    if (document.querySelector('.site-nav')) return; // never mount twice
    var nav = document.createElement('nav');
    nav.className = 'site-nav';
    nav.id = 'site-nav';
    nav.setAttribute('aria-label', 'Primary');
    nav.innerHTML = html;
    // the flower grows in once per visit, not on every page change
    try { if (!sessionStorage.getItem('flowerGrown')) { nav.querySelector('.nav-logo').classList.add('is-growing'); sessionStorage.setItem('flowerGrown', '1'); } } catch (e) {}
    var skipLink = document.querySelector('body > .skip-link');
    document.body.insertBefore(nav, skipLink ? skipLink.nextSibling : document.body.firstChild);

    {
      var bar = document.createElement('div'); bar.className = 'pm-bar';
      bar.appendChild(nav.querySelector('.nav-brand').cloneNode(true));
      bar.insertAdjacentHTML('afterbegin', '<button type="button" class="pm-burger" aria-label="Menu" aria-expanded="false" aria-controls="pmDrawer"><span></span><span></span><span></span></button>');
      var drawer = document.createElement('div'); drawer.className = 'pm-drawer'; drawer.id = 'pmDrawer';
      drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-label', 'Menu'); drawer.inert = true;
      var I = '/assets/character/icons/', here = currentRoute(), page = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
      var row = function (href, icon, label, route, note) { var on = route === here || (route === 'home' && here === 'work' && ['shoal', 'voqa', 'tour-finder'].indexOf(page) < 0); return '<a href="' + href + '"' + (on ? ' aria-current="page"' : '') + '><img src="' + I + icon + '" alt="" aria-hidden="true">' + label + (note ? '<small>' + note + '</small>' : '') + '</a>'; };
      drawer.innerHTML = '<div class="pm-top"></div>' +
        '<nav class="pm-nav" aria-label="Pages">' + row('/', 'sprout.svg', 'Work', 'home') + row('play', 'star.svg', 'Archive', 'more') + row('about', 'heart-leaf.svg', 'About', 'about') + row('resume', 'bulb.svg', 'Experience', 'resume') + '</nav>' +
        '<div class="pm-contact"></div>';
      var top = drawer.querySelector('.pm-top'); top.appendChild(nav.querySelector('.nav-brand').cloneNode(true));
      top.insertAdjacentHTML('beforeend', '<button type="button" class="pm-close" aria-label="Close menu">×</button>');
      [].forEach.call(nav.querySelectorAll('.nav-contact a'), function (a) { var c = a.cloneNode(true); c.removeAttribute('class'); drawer.querySelector('.pm-contact').appendChild(c); });
      drawer.insertAdjacentHTML('beforeend', '<button type="button" class="pm-theme"><img class="tt-sun" src="' + I + 'sun.svg" alt="" aria-hidden="true"><img class="tt-moon" src="' + I + 'moon.svg?v=2" alt="" aria-hidden="true"><span class="pm-dark-off">Dark mode</span><span class="pm-dark-on">Light mode</span></button>');
      drawer.querySelector('.pm-theme').addEventListener('click', function () { var t = document.querySelector('.theme-toggle'); if (t) t.click(); });
      var scrim = document.createElement('div'); scrim.className = 'pm-scrim';
      var burger = bar.querySelector('.pm-burger');
      var setOpen = function (open) {
        document.documentElement.classList.toggle('pm-open', open); drawer.inert = !open; burger.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
        if (open) drawer.querySelector('.pm-close').focus({ preventScroll: true }); else burger.focus({ preventScroll: true });
      };
      burger.addEventListener('click', function () { setOpen(true); });
      drawer.querySelector('.pm-close').addEventListener('click', function () { setOpen(false); });
      scrim.addEventListener('click', function () { setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.documentElement.classList.contains('pm-open')) setOpen(false); });
      nav.parentNode.insertBefore(bar, nav.nextSibling);
      document.body.appendChild(scrim); document.body.appendChild(drawer);
    }

    // Active state.
    var route = currentRoute();
    workSub = nav.querySelector('#nav-sub-work .nav-sub-in');
    var sub = nav.querySelector('#nav-sub-work');
    function setActive(r) {
      nav.querySelectorAll('.nav-link').forEach(function (a) {
        var on = a.dataset.route === r || (a.dataset.route === 'home' && r === 'work');
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', route === 'home' ? 'true' : 'page'); else a.removeAttribute('aria-current');
      });
      sub.classList.toggle('is-open', r === 'work');
    }
    setActive(route);


    // A case study's contents list sits under Work. Pages without one get room on the left for the menu.
    var toc = document.querySelector('nav.toc');
    if (toc) { document.documentElement.classList.add('rail-narrow'); var tocBox = nav.querySelector('.nav-toc'); window.siteRail.dock(toc, tocBox);
      // keep the chapter you're reading in view when the list is longer than its section
      new MutationObserver(function () { var a = toc.querySelector('a.active'); if (!a || !railMQ.matches) return;
        var r = a.getBoundingClientRect(), b = tocBox.getBoundingClientRect();
        if (r.top < b.top + 30 || r.bottom > b.bottom - 10) tocBox.scrollTo({ top: tocBox.scrollTop + r.top - b.top - b.height / 3, behavior: 'smooth' });
      }).observe(toc, { subtree: true, attributes: true, attributeFilter: ['class'] }); }
    else document.body.classList.add('rail-pad');
    placeDocked();

    // Case studies that open on a full-screen title board: the menu waits until you've scrolled past it.
    var pin = document.getElementById('heroPin');
    if (pin) {
      var away = function () { nav.classList.toggle('rail-away', railMQ.matches && pin.getBoundingClientRect().bottom > innerHeight * 1.15); };
      window.addEventListener('scroll', away, { passive: true });
      railMQ.addEventListener('change', away);
      away();
    }

    // Home page: the menu follows the section you're in.
    if (route === 'home') {
      var spots = [['work', document.getElementById('work')]];
      var spy = function () {
        var mid = innerHeight * 0.5, r = 'home';
        spots.forEach(function (sp) { if (sp[1]) { var b = sp[1].getBoundingClientRect(); if (b.top <= mid && b.bottom > mid) r = sp[0]; } });
        setActive(r);
      };
      window.addEventListener('scroll', spy, { passive: true });
      spy();
    }

    // Hover bubbles — each hangs off its OWN nav item and points back at it.
    // pointer-events:none on the bubble means a tap still navigates.
    Object.keys(NAV_BUBBLES).forEach(function (r) {
      var link = nav.querySelector('.nav-link[data-route="' + r + '"]');
      if (!link) return;
      var bubble = makeNavBubble(NAV_BUBBLES[r]);
      link.appendChild(bubble);
      link.addEventListener('mouseenter', function () { bubble.classList.add('is-visible'); });
      link.addEventListener('mouseleave', function () { bubble.classList.remove('is-visible'); });
    });

    // ── Footer ── mounted on every scrolling route with a real page bottom.
    // The desktop homepage canvas now scrolls natively (it used to be a fixed,
    // overflow:hidden overlay that opted out), so it gets the footer too — this
    // also gives the closing "Other Projects" chips the scroll runway their
    // reveal needs. Only the mobile homepage opts out, since it ships its own
    // .mob-footer (its #desktop-canvas is display:none). A min-height flex body
    // keeps the footer pinned to the bottom on short pages instead of floating.
    var dc = document.getElementById('desktop-canvas');
    var canvasHidden = dc && getComputedStyle(dc).display === 'none';
    if (!canvasHidden && !document.querySelector('.site-footer')) {
      var footer = document.createElement('footer');
      footer.className = 'site-footer';
      footer.innerHTML = footerHtml;
      document.body.appendChild(footer);
      document.body.classList.add('has-site-footer');
      // the polaroids: all of them in a loose row under the card; hover one for its caption.
      // Same photos and captions as the hero arc on the home page.
      var strip = footer.querySelector('.ft-photos');
      if (strip) {
        var P = '/assets/hero-arc/';
        var photos = [   // people and places alternate
          ['baby-suna.webp', 'my baby suna'], ['myeongdong.webp', 'myeongdong, seoul'], ['toyosu-skewers.webp', 'street food, toyosu'],
          ['la-jolla.webp', 'la jolla cove'], ['mdes-bffs.webp', 'found my people'], ['tokyo-night.webp', 'tokyo after dark'],
          ['grand-canyon.webp', 'on the edge of the grand canyon'], ['pikachu-felt-hat.webp', 'pikachu in a grey felt hat'], ['adobe-symposium.webp', 'adobe ai symposium, 2025'],
          ['palm-springs-moon.webp', 'moon over palm springs'], ['backpacking.webp', 'backpacking the sierra'], ['hie-shrine.webp', 'torii gates, tokyo']
        ];
        var tilt = [-6, 3, -2, 5, -4, 2, -5, 4, -3, 6, -2, 3, -6, 2, 5];
        // two copies on one track that drifts left by half its width, so the row loops without a seam;
        // it starts under the side menu and pauses while hovered
        var track = document.createElement('div'); track.className = 'ft-track'; strip.appendChild(track);
        photos.concat(photos).forEach(function (ph, i) {
          var dup = i >= photos.length;
          var f = document.createElement('span');
          f.className = 'ft-photo'; if (dup) f.setAttribute('aria-hidden', 'true'); else f.setAttribute('role', 'listitem');
          f.style.setProperty('--r', tilt[i % tilt.length] + 'deg');
          f.style.marginTop = (i % 3 === 1 ? 10 : i % 3 === 2 ? 4 : 0) + 'px';
          f.innerHTML = '<img alt="' + (dup ? '' : ph[1]) + '" data-src="' + P + ph[0] + '"><span class="ft-cap" aria-hidden="true">' + ph[1] + '</span>';
          track.appendChild(f);
        });
        var loadAll = function () { [].forEach.call(strip.querySelectorAll('img[data-src]'), function (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); }); };
        // the photos load once the footer is close, not with the page
        if ('IntersectionObserver' in window) {
          var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { loadAll(); io.disconnect(); } }, { rootMargin: '600px' });
          io.observe(footer);
        } else loadAll();
      }
      var copyBtn = footer.querySelector('.ft-copy');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        // one button labelled Email: a click copies the address; if copying isn't allowed it opens the mail app instead
        var label = copyBtn.querySelector('.ft-copy-t');
        var done = function () { label.textContent = 'Copied!'; copyBtn.classList.add('is-done');
          setTimeout(function () { label.textContent = 'Email'; copyBtn.classList.remove('is-done'); }, 1800); };
        var show = function () { location.href = 'mailto:' + copyBtn.dataset.email; };
        if (navigator.clipboard) navigator.clipboard.writeText(copyBtn.dataset.email).then(done, show); else show();
      });
      var topBtn = footer.querySelector('.ft-top');
      if (topBtn) topBtn.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
    }

    // Conditional frosted background. Subpages (no hero) stay solid;
    // the homepage hero starts transparent and frosts once scrolled.
    var hero = document.querySelector('.hero-section');
    if (!hero) {
      nav.classList.add('is-solid');
    } else {
      var onScroll = function () {
        nav.classList.toggle('is-solid', window.scrollY > 24);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  // Short paragraphs whose last line is a stub ("then went / all in.") switch to
  // balanced wrapping so their lines come out even. Balance only works up to about
  // six lines, so longer paragraphs are left to the pretty rule above. Re-checked on resize.
  var EVEN = 'p, li, figcaption, dd, blockquote';
  function evenOut() {
    [].forEach.call(document.querySelectorAll('[data-even]'), function (el) { el.style.textWrapStyle = ''; el.removeAttribute('data-even'); });
    [].forEach.call(document.querySelectorAll(EVEN), function (el) {
      if (el.querySelector(EVEN) || el.closest('nav, svg, .gb, [aria-hidden="true"]')) return;
      var cs = getComputedStyle(el);
      if (cs.display !== 'block' && cs.display !== 'list-item') return;
      if (cs.textWrapStyle === 'balance') return;
      var r = document.createRange(); r.selectNodeContents(el);
      var lines = [];
      [].forEach.call(r.getClientRects(), function (x) {
        if (!x.width) return;
        var L = null;
        for (var i = 0; i < lines.length; i++) if (Math.abs(lines[i].t - x.top) < x.height * 0.5) { L = lines[i]; break; }
        if (!L) lines.push({ t: x.top, l: x.left, r: x.right }); else { L.l = Math.min(L.l, x.left); L.r = Math.max(L.r, x.right); }
      });
      if (lines.length < 2 || lines.length > 6) return;
      lines.sort(function (a, b) { return a.t - b.t; });
      var last = lines[lines.length - 1], widest = 0;
      for (var j = 0; j < lines.length - 1; j++) widest = Math.max(widest, lines[j].r - lines[j].l);
      if (widest && (last.r - last.l) / widest < 0.25) { el.style.textWrapStyle = 'balance'; el.setAttribute('data-even', ''); }
    });
  }
  var evenT;
  function evenSoon() { clearTimeout(evenT); evenT = setTimeout(evenOut, 150); }
  if (window.CSS && CSS.supports('text-wrap-style', 'balance')) {
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { evenSoon(); window.addEventListener('resize', evenSoon); });
  }
})();
