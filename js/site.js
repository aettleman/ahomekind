// Site analytics (PostHog) -- page views + custom "scan completed" events.
// Cookie-light, EU-hosted. Wrapped in try/catch so an ad-blocker or an
// analytics outage never breaks the site itself.
!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.uploaded_event_queue=t.uploaded_event_queue||[],t.uploaded_event_queue.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSurveysLoaded onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
try {
posthog.init('phc_qAqieswX6Zj78X7HuqkLuB87Ts9sMfTFvV95QrAH6vQt', {
api_host: 'https://eu.i.posthog.com',
person_profiles: 'identified_only',
// Nothing is saved in the visitor's browser: no cookie, no stored ID (Ash, 10 Dec).
// Page and scan counts still work; a repeat visit just counts as a new visit.
persistence: 'memory',
disable_session_recording: true
});
} catch(e) {}

// Inline "back to X" link -- replaces an earlier floating circular back
// button, which sat top-left and ended up covering the site logo. This
// is plain text at the top of the page content instead: forest green,
// small arrow, reads "back to brand check" / "back to home" / etc when
// we can tell where the visit came from (via document.referrer), or
// just "back" when we can't (a bookmark, a fresh tab, a link from
// Instagram) -- both cases use real browser history so it always goes
// to wherever you actually were, falling back to the homepage link only
// when there's no usable history at all. Skipped on the homepage
// itself (nothing useful to go "back" to there) and skipped wherever a
// page already has its own hand-written version of this same link
// (every brands/*/ page), matched by the shared .ahk-back-link class.
(function(){
var path = location.pathname;
var isHome = path === '/' || /\/index\.html$/.test(path) || path === '/ahomekind' || path === '';
if(isHome) return;
// The five tab pages are top-level destinations (the bottom nav and header
// already get you anywhere), so the mockup has no back link on them.
if(/\/(brand-check|learn|impact|vegan|shop|scan|quiz)(\.html)?$/.test(path) || /^\/brands\//.test(path)) return;

var PAGE_LABELS = {
'index.html': 'home',
'brand-check.html': 'brand check',
'scan.html': 'scan',
'shelf.html': 'shelf scan',
'ingredient-check.html': 'ingredient check',
'shop.html': 'shop',
'learn.html': 'learn',
'take-action.html': 'take action',
'impact.html': 'your impact',
'vegan.html': 'vegan',
'about.html': 'about'
};

function labelFromReferrer(){
if(!document.referrer || document.referrer.indexOf(location.origin) !== 0) return null;
var refPath = '';
try { refPath = new URL(document.referrer).pathname; } catch(e){ return null; }
if(refPath === location.pathname) return null;
if(refPath === '/' || /\/index\.html$/.test(refPath)) return PAGE_LABELS['index.html'];
if(/\/brands\//.test(refPath)) return 'brand check';
var file = refPath.split('/').filter(Boolean).pop();
return PAGE_LABELS[file] || null;
}

window.addEventListener('DOMContentLoaded', function(){
if(document.querySelector('.ahk-back-link')) return;
var main = document.getElementById('main');
if(!main) return;
var label = labelFromReferrer();
var p = document.createElement('p');
p.className = 'ahk-back-link';
// Set straight on the element rather than relying on the stylesheet.
// The .ahk-back-link rule in the shared CSS was verified present in the
// deployed file but absent from the browser's parsed stylesheet, so its
// text-align never applied and this link kept rendering centred on any
// page whose container centres its text (scan.html). An inline style
// beats every stylesheet rule and cannot be dropped in parsing.
p.style.textAlign = 'left';
var a = document.createElement('a');
a.href = '#';
a.innerHTML = '&larr; ' + (label ? ('back to ' + label) : 'back');
a.addEventListener('click', function(e){
e.preventDefault();
var cameFromSite = document.referrer && document.referrer.indexOf(location.origin) === 0;
if(cameFromSite && history.length > 1){ history.back(); }
else { location.href = location.origin + '/index.html'; }
});
p.appendChild(a);
main.insertBefore(p, main.firstChild);
});
})();

// Floating share button -- top-right mirror of the back button, shown
// on every page including the homepage. Matters most in the installed
// home-screen app, which has no browser chrome and so no address bar
// to copy a link from otherwise. Uses the device's real share sheet
// (AirDrop, Messages, Instagram, etc) where the browser supports it,
// and falls back to copying the link with a small toast confirming it
// worked, for the handful of browsers (mainly desktop) that don't.
(function(){
window.addEventListener('DOMContentLoaded', function(){
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'ahk-share-btn';
btn.setAttribute('aria-label', 'Share this page');
btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="18" cy="5" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="19" r="3" stroke="currentColor" stroke-width="1.8"/><line x1="8.6" y1="10.6" x2="15.4" y2="6.4" stroke="currentColor" stroke-width="1.8"/><line x1="8.6" y1="13.4" x2="15.4" y2="17.6" stroke="currentColor" stroke-width="1.8"/></svg>';
btn.addEventListener('click', function(){
var shareData = { title: document.title, url: location.href };
if(navigator.share){
navigator.share(shareData).catch(function(){});
return;
}
var fallback = function(){
var toast = document.createElement('div');
toast.className = 'ahk-toast';
toast.textContent = 'Link copied';
document.body.appendChild(toast);
requestAnimationFrame(function(){ toast.classList.add('show'); });
setTimeout(function(){
toast.classList.remove('show');
setTimeout(function(){ toast.remove(); }, 250);
}, 1800);
};
if(navigator.clipboard && navigator.clipboard.writeText){
navigator.clipboard.writeText(location.href).then(fallback).catch(function(){
prompt('Copy this link:', location.href);
});
} else {
prompt('Copy this link:', location.href);
}
});
document.body.appendChild(btn);
});
})();

// Live "X products scanned today" bubble. Says how many scans have
// happened, not "people" or "scans left" -- deliberately worded so it
// can't read as a quota or a headcount, since one person scanning five
// times and five different people scanning once look identical from
// here. Shown next to scanner buttons/links (page-specific slots
// already in the HTML) and, once more, in the footer of every other
// page. Dismissible with the little x -- hides it on that one page for
// the rest of this browser session (not sitewide, not permanently), so
// it's never a nag but still comes back next visit. Pulls from a small
// Cloudflare Worker that asks PostHog on the site's behalf -- the site
// itself never sees or exposes the PostHog account, just a plain
// number. Fails silently (bubble just never appears) if the Worker is
// unreachable, mid-deploy, or not set up yet.
(function(){
var WORKER_URL = 'https://ahomekind-scan-counter.ettlemanash.workers.dev';
var DISMISS_KEY = 'ahk-counter-dismissed:' + location.pathname;
window.addEventListener('DOMContentLoaded', function(){
if(!WORKER_URL) return;
var dismissed = false;
try { dismissed = sessionStorage.getItem(DISMISS_KEY) === '1'; } catch(e){}
if(dismissed) return;

var slots = Array.prototype.slice.call(document.querySelectorAll('.ahk-counter-bubble'));
// Every other page gets one added to its footer, so the bubble isn't
// limited to the handful of pages with a scan button on them.
// No footer fallback. The pill belongs next to the scanner on pages that
// have one; dropped into the footer it just looked like a stray badge at
// the bottom of an unrelated page.
if(!slots.length) return;

fetch(WORKER_URL).then(function(r){ return r.json(); }).then(function(data){
if(!data || typeof data.count !== 'number') return;
var text = data.count + (data.count === 1 ? ' product scanned today' : ' products scanned today');
slots.forEach(function(slot){
var label = document.createElement('span');
label.textContent = "🐰 " + text;
var closeBtn = document.createElement('button');
closeBtn.type = 'button';
closeBtn.className = 'ahk-counter-x';
closeBtn.setAttribute('aria-label', 'Dismiss');
closeBtn.textContent = '×';
closeBtn.addEventListener('click', function(){
slot.classList.remove('ahk-visible');
try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch(e){}
});
slot.textContent = '';
slot.appendChild(label);
slot.appendChild(closeBtn);
slot.classList.add('ahk-visible');
});
}).catch(function(){});
});
})();

// "Recently checked" brands: quietly remember the last few brand pages a
// visitor has looked at (name, url, tier) in localStorage, then show them
// as a small strip at the top of brand-check.html so it's easy to go back
// to something you looked up a minute ago. Purely local to the browser --
// nothing is sent anywhere, and it's just a handful of entries.
(function(){
var STORAGE_KEY = 'ahk-recent-brands';
var MAX_ITEMS = 6;

function readRecent(){
try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch(e){ return []; }
}
function writeRecent(list){
try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch(e){}
}

// On an individual brand page, record this visit.
var m = location.pathname.match(/\/brands\/([^\/]+)\/?$/);
if (m) {
var run = function(){
var h1 = document.querySelector('main h1, #main h1');
if (!h1) return;
var name = h1.textContent.trim();
if (!name) return;
var ratingEl = document.querySelector('.rating');
var tier = 'neutral';
if (ratingEl) {
if (ratingEl.classList.contains('bad')) tier = 'bad';
else if (ratingEl.classList.contains('warn')) tier = 'warn';
else if (ratingEl.classList.contains('check')) tier = 'neutral';
else if (ratingEl.classList.contains('unverified')) tier = 'neutral';
else if (ratingEl.classList.contains('neutral')) tier = 'neutral';
else if (ratingEl.classList.contains('good')) tier = 'good';
else tier = 'neutral';
}
var list = readRecent().filter(function(item){ return item.slug !== m[1]; });
list.unshift({ slug: m[1], name: name, tier: tier });
if (list.length > MAX_ITEMS) list = list.slice(0, MAX_ITEMS);
writeRecent(list);
};
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', run);
} else {
run();
}
}

// On brand-check.html, render the strip if we have anything to show.
if (location.pathname.replace(/^\//, '') === 'brand-check.html' || /\/brand-check\.html$/.test(location.pathname)) {
var renderStrip = function(){
var list = readRecent();
if (!list.length) return;
var slot = document.getElementById('main');
if (!slot) return;
var iconFor = { good: '🌿', warn: '⚠️', bad: '❌', neutral: '🐰' };
var wrap = document.createElement('div');
wrap.className = 'ahk-recent-strip';
var html = '<p class="ahk-recent-label">recently checked</p><div class="ahk-recent-pills">';
list.forEach(function(item){
html += '<a class="ahk-recent-pill ahk-recent-' + item.tier + '" href="brands/' + item.slug + '/">' +
'<span aria-hidden="true">' + (iconFor[item.tier] || iconFor.neutral) + '</span> ' + item.name + '</a>';
});
html += '</div>';
wrap.innerHTML = html;
var anchor = slot.querySelector('h1') || slot.firstElementChild;
if (anchor && anchor.parentNode === slot) {
anchor.insertAdjacentElement('afterend', wrap);
} else {
slot.insertBefore(wrap, slot.firstChild);
}
};
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', renderStrip);
} else {
renderStrip();
}
}
})();

// Register the service worker site-wide so the app shell (styling, this
// script, icons) loads instantly and offline visits get a proper "you're
// offline" screen instead of a browser error. See sw.js for what this
// does and, just as importantly, what it deliberately doesn't do (the
// scanner itself still needs a live connection).
if ('serviceWorker' in navigator) {
window.addEventListener('load', function(){
navigator.serviceWorker.register('/sw.js').catch(function(){});
});
}

// Small, contextual "buy me a coffee" float. Pages call
// window.ahkShowKofiFloat() only after something genuinely useful has
// just happened (a scan verdict, a brand-check match) -- never on load,
// and never more than once per page. The footer link stays the
// permanent, non-contextual way to find it.
(function(){
var KOFI_DISMISS_KEY = 'ahk-kofi-dismissed';
var shown = false;
window.ahkShowKofiFloat = function(){
if (shown) return;
try { if (localStorage.getItem(KOFI_DISMISS_KEY) === '1') return; } catch(e){}
shown = true;
var run = function(){
var el = document.createElement('a');
el.href = 'https://ko-fi.com/ahomekind';
el.target = '_blank';
el.rel = 'noopener';
el.className = 'kofi-float';
el.setAttribute('aria-label', 'Support a home kind on Ko-fi (opens in a new tab)');
el.innerHTML = '<span class="kofi-float-icon" aria-hidden="true">&#9749;</span><span>buy me a coffee</span><span class="kofi-float-x" role="button" tabindex="0" aria-label="dismiss">&times;</span>';
document.body.appendChild(el);
requestAnimationFrame(function(){ el.classList.add('show'); });
var dismiss = function(e){
e.preventDefault();
e.stopPropagation();
el.classList.remove('show');
setTimeout(function(){ el.remove(); }, 280);
try { localStorage.setItem(KOFI_DISMISS_KEY, '1'); } catch(e2){}
};
var x = el.querySelector('.kofi-float-x');
x.addEventListener('click', dismiss);
x.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ dismiss(e); } });
};
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', run);
} else {
run();
}
};
})();

// Homepage stats strip -- brands checked, and a couple of honest,
// personal facts, sitting just above "explore by category". Ash asked
// for this after looking at how Cruelty Free Kitty does it, but wanted
// it to look like its own thing rather than a copy: this is a small
// bordered card rather than a bold full-width colour bar, it's never
// dismissible (unlike the scan-count bubble elsewhere on the site), and
// the brand count is read live from data/brands.json every time the
// page loads, so it updates itself as brands are added, nobody has to
// remember to change a number by hand.
document.addEventListener('DOMContentLoaded', function(){
var slot = document.getElementById('homeStatsSlot');
if (!slot) return;
fetch('data/stats.json').then(function(r){ return r.json(); }).then(function(st){
var count = st && st.total ? st.total : null;
var countText = count ? count.toLocaleString() : 'over 1,000';
slot.innerHTML =
'<div class="ahk-stats-strip">' +
'<strong class="ahk-stats-num">' + countText + '</strong>' +
'<span class="ahk-stats-label">brands checked so far &middot; independently researched</span>' +
'</div>';
}).catch(function(){});
});

// Subtle scroll-reveal for the homepage service cards. Progressive
// enhancement only: .home-card has no opacity/transform in the base CSS,
// so if this never runs (no JS, old browser, reduced motion) the cards
// are simply visible the whole time, exactly as before this was added.
document.addEventListener('DOMContentLoaded', function(){
var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var revealables = document.querySelectorAll('.home-card');
if (!reduceMotion && revealables.length && 'IntersectionObserver' in window) {
var io = new IntersectionObserver(function(entries){
entries.forEach(function(entry){
if (entry.isIntersecting) {
var el = entry.target;
el.classList.remove('reveal-pre');
el.classList.add('reveal-in');
io.unobserve(el);
// Once the reveal transition has played, drop reveal-in too -- otherwise
// its "transform: none" rule ties in specificity with :hover/:active and,
// being declared later in the stylesheet, permanently cancels the tile's
// hover-lift and tap-bounce animations.
window.setTimeout(function(){ el.classList.remove('reveal-in'); }, 500);
}
});
}, { threshold: 0.15 });
revealables.forEach(function(el){
el.classList.add('reveal-pre');
io.observe(el);
});
}
});

// Same idea, site-wide (18 September - Ash asked for every page, and
// for it to replay on the way back up too, not just the first time).
// Applies to any element explicitly marked .ahk-reveal/.ahk-reveal-group,
// PLUS every direct top-level block of the page's #main content on every
// page automatically, so this doesn't need hand-adding section by
// section as pages change. Toggles on and off as something crosses in
// and out of view, rather than once-only, so scrolling back up over
// something already seen settles it into place again too. Off entirely
// with reduced motion or no IntersectionObserver support -- everything
// just stays visible, as it was before this existed.
document.addEventListener('DOMContentLoaded', function(){
var reduceMotion2 = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduceMotion2 || !('IntersectionObserver' in window)) return;

// Pages built around <main class="page-shell"> (brand check, shop, and
// most others) get their direct top-level blocks tagged. The homepage
// is laid out differently -- most of it sits directly under <body>
// rather than inside #main, with only one small section actually inside
// main -- so top-level <section>s and the newsletter block are picked
// up there too. Either way this is an allow-list of real content
// containers, not a block-list of nav.js's own injected chrome (the
// bottom nav, its sheet, the share button, the footer counter, the
// Ko-fi float), so none of that ever needs excluding by name here.
var autoCandidates = document.querySelectorAll('#main > *, body > section, body > div.newsletter');
autoCandidates.forEach(function(el){
  if (el.matches('script, style')) return;
  if (el.classList.contains('ahk-reveal') || el.classList.contains('ahk-reveal-group')) return;
  // A block that's already building its own reveal (the homepage
  // service cards), or already has a hand-placed .ahk-reveal/-group
  // somewhere inside it (like the category and myth sections),
  // handles itself -- don't wrap it in a second, outer animation too.
  if (el.querySelector && el.querySelector('.home-card, .ahk-reveal, .ahk-reveal-group')) return;
  el.classList.add('ahk-reveal');
});

var els = document.querySelectorAll('.ahk-reveal, .ahk-reveal-group');
if (!els.length) return;
var io2 = new IntersectionObserver(function(entries){
entries.forEach(function(entry){
entry.target.classList.toggle('ahk-reveal-in', entry.isIntersecting);
});
}, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
// threshold: 0 rather than 0.15 here specifically -- some of these
// auto-tagged blocks (the shop's whole product grid, for one) are
// much taller than the screen, and 0.15 meant "15% of THIS block's
// own height", which for a tall grid could be more than a full
// screen of scrolling before it ever counted as visible. 0 plus the
// rootMargin above means "as soon as its top edge is genuinely on
// screen", regardless of how tall the block itself is.
els.forEach(function(el){
el.classList.add('ahk-reveal-pre');
io2.observe(el);
});
});

// Instagram's/Facebook's in-app browser (the WebView those apps open
// links in, rather than a real browser) routinely blocks or half-supports
// camera access and native file pickers -- exactly the symptoms reported
// on the barcode/shelf scanners. There's nothing the page can do to fix
// that browser; the real fix is opening the link in Safari/Chrome instead,
// so this just tells people how, on the two pages where it actually
// matters. Shown once per browser session (not permanently dismissed)
// since it's genuinely useful information every time someone lands here
// from an in-app link.
document.addEventListener('DOMContentLoaded', function(){
var CAMERA_PAGES = ['/scan.html', '/shelf.html'];
var IG_DISMISS_KEY = 'ahk-ig-banner-dismissed';
function isInAppBrowser(){
var ua = navigator.userAgent || navigator.vendor || '';
return /Instagram|FBAN|FBAV/i.test(ua);
}
function onCameraPage(){
var p = window.location.pathname.replace(/\/$/, '') || '/';
return CAMERA_PAGES.some(function(cp){ return p === cp || p === cp.replace(/\.html$/, ''); });
}
if (onCameraPage() && isInAppBrowser()) {
try { if (sessionStorage.getItem(IG_DISMISS_KEY) === '1') return; } catch(e){}
var banner = document.createElement('div');
banner.className = 'ig-banner';
banner.innerHTML =
'<span class="ig-banner-text"><strong>Camera not opening?</strong> You\'re viewing this inside Instagram\'s browser, which often blocks it. Tap the &bull;&bull;&bull; menu (top right) and choose &ldquo;open in browser&rdquo; for scanning to work.</span>' +
'<button type="button" class="ig-banner-close" aria-label="dismiss">&times;</button>';
document.body.insertBefore(banner, document.body.firstChild);
banner.querySelector('.ig-banner-close').addEventListener('click', function(){
banner.remove();
try { sessionStorage.setItem(IG_DISMISS_KEY, '1'); } catch(e2){}
});
}
});

document.addEventListener('DOMContentLoaded', function(){
var dds = document.querySelectorAll('nav.main-nav .dd');
function setOpen(dd, open){
dd.classList.toggle('open', open);
dd.setAttribute('aria-expanded', open ? 'true' : 'false');
}
dds.forEach(function(dd){
var toggle = function(e){
if(e.target.closest('.dd-m')) return;
e.preventDefault();
var wasOpen = dd.classList.contains('open');
dds.forEach(function(other){ setOpen(other, false); });
if(!wasOpen){ setOpen(dd, true); }
};
dd.addEventListener('click', toggle);
// Enter/Space activate it like a real button, since it's a span with role="button".
dd.addEventListener('keydown', function(e){
if(e.key === 'Enter' || e.key === ' '){ toggle(e); }
});
});
document.addEventListener('click', function(e){
if(!e.target.closest('nav.main-nav .dd')){
dds.forEach(function(dd){ setOpen(dd, false); });
}
});
document.addEventListener('keydown', function(e){
if(e.key === 'Escape'){
dds.forEach(function(dd){ setOpen(dd, false); });
}
});

// App-style bottom nav (mobile only) -- injected here so it applies site-wide
// without editing every page. Uses root-relative paths so it works at any
// folder depth.
// Cloudflare serves clean URLs (e.g. "/scan" instead of "/scan.html"), so the
// live pathname often has no ".html" on it even though our links do. Strip
// ".html"/"index" and any trailing slash from both sides before comparing,
// so active-tab detection works whether or not the extension is present.
function normalizePath(p){
p = p.replace(/index\.html$/, '').replace(/\.html$/, '');
if (p.length > 1) p = p.replace(/\/$/, '');
if (p === '') p = '/';
return p;
}
var current = normalizePath(window.location.pathname);
function isActive(paths){
return paths.some(function(p){ return normalizePath(p) === current; });
}
// Clean line-art icons (stroke-based SVG, 24x24) instead of emoji glyphs --
// these read consistently across every OS/browser, unlike system emoji fonts.
var bnIcons = {
  /* The exact icons from the approved Kindred remade mockup. */
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M10 8v8M13.5 8v8M17 8v8"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg>',
  learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10.3 5 7.8 4.5 4 4.5v13c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-13c-3.8 0-6.3.5-8 2Z"/><path d="M12 6.5v13"/></svg>',
  impact: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19c3-4 6-7 10-9"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>'
};
function bnItem(href, icon, label, key){
var active = key === 'home' ? isActive(['/', '/index.html']) : isActive([href]);
return '<a href="' + href + '" class="bn-item' + (key === 'scan' ? ' bn-scan' : '') + (active ? ' active' : '') + '"' + (key === 'scan' ? ' aria-label="Scan a barcode"' : '') + '>' +
'<span class="bn-icon-wrap"><span class="bn-icon">' + icon + '</span></span>' +
'<span class="bn-label">' + label + '</span></a>';
}
var bn = document.createElement('div');
bn.className = 'bottom-nav';
/* Five real destinations, no Home tab and no "More" sheet. Tapping the
   logo in the header is how you get home - that's what people reach for
   anyway. A hidden/"More" menu was deliberately rejected: it asks people
   to already know something is behind it before they'll find it, which
   works against the whole point of simplifying this site. The pages that
   used to live in the sheet are either gone or in the footer now. */
bn.innerHTML =
bnItem('/scan.html', bnIcons.scan, 'Scan', 'scan') +
bnItem('/brand-check.html', bnIcons.check, 'Check', 'check') +
bnItem('/learn.html', bnIcons.learn, 'Learn', 'learn') +
bnItem('/vegan.html', bnIcons.impact, 'Vegan', 'vegan') +
bnItem('/shop.html', bnIcons.shop, 'Shop', 'shop');
document.body.appendChild(bn);

});

// Ambient impact counter, in-flow, just above the footer on every page
// except impact.html (which already has the full, dismissible version).
// Same rate/source as js/impact-counter.js: 87.9 billion land animals
// slaughtered for meat globally in 2024 (UN FAO via Our World in Data, updated Nov 2026),
// spread evenly across the year. This one never overlays the page and
// is never dismissed -- it's meant to be a quiet, constant fact of the
// site's footer, not an interruption.
document.addEventListener('DOMContentLoaded', function(){
var path = window.location.pathname;
  if (path.indexOf("/impact") === 0) return; // already has the full counter
var RATE_PER_SECOND = 87896724892 / (365.25 * 24 * 3600);

// Ash decided (18 September) that the homepage should go back to the
// same quiet, footer-only, never-dismissed version every other page
// already has, rather than a bar under the header - it read as too
// busy up there. So this no longer branches on the page: every page,
// homepage included, gets the plain footer counter.
var labelHtml =
  'land animals killed for meat worldwide, since this page loaded &middot; <a href="/vegan.html#numbers">see the full picture</a>';
var footer = document.querySelector('footer.site-footer');
if (!footer) return;
var wrap = document.createElement('div');
wrap.className = 'ambient-counter';
wrap.setAttribute('role', 'status');
wrap.setAttribute('aria-label', 'Live estimate of land animals slaughtered for meat worldwide since this page loaded');
wrap.innerHTML =
  '<div class="ambient-counter-inner">' +
  '<span class="ambient-counter-num" id="ambientCounterNum">0</span>' +
  '<p class="ambient-counter-label">' + labelHtml + '</p>' +
  '</div>';
footer.parentNode.insertBefore(wrap, footer);

var numEl = wrap.querySelector('#ambientCounterNum');
var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduceMotion) {
// Still an honest, real number -- just not animated: a running count
// for the time an average visitor spends on a page (roughly a minute).
numEl.textContent = Math.floor(60 * RATE_PER_SECOND).toLocaleString();
return;
}
var start = performance.now();
function tick(){
if (!document.body.contains(numEl)) return; // dismissed
var elapsedSeconds = (performance.now() - start) / 1000;
numEl.textContent = Math.floor(elapsedSeconds * RATE_PER_SECOND).toLocaleString();
requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
});

// Myth vs reality flip cards -- homepage only, built from a container
// div id="mythGrid" left empty in the markup. Click, tap or Enter/Space
// flips a card to reveal the fuller truth on the back -- the same
// flip-card pattern already used on the Learn page's testing tab, so
// the interaction is consistent site-wide. Long reality text scrolls
// within the card back (see .flip-back overflow-y in css/app.css)
// rather than needing to shrink the type to fit on a phone, which is
// what sent this section to a tap-opens-panel-below layout before.
document.addEventListener('DOMContentLoaded', function(){
var grid = document.getElementById('mythGrid');
if (!grid) return;
var MYTHS = [
{
myth: '"Cruelty-free" means a product was never tested on animals, full stop.',
reality: 'Usually it just means the finished product wasn’t tested by that brand. The individual ingredients, or the wider parent company, can still be tested elsewhere, especially if the brand also sells in mainland China, where animal testing on cosmetics can be legally required. That’s why a certification (Leaping Bunny, PETA, Cruelty Free International or The Vegan Society) matters more than the words on the label.'
},
{
myth: 'Vegan and cruelty-free are basically the same thing.',
reality: 'They’re answering two different questions. Vegan means no animal-derived ingredients, cruelty-free means not tested on animals. A product can be vegan and still tested on animals, or cruelty-free and still contain things like beeswax, lanolin or carmine, so I check both. The Vegan Society’s sunflower logo is the one that covers both: vegan, and not tested on animals by the company or on its behalf.'
},
{
myth: 'Leather is just a by-product of the meat industry, so it doesn’t really add to the harm.',
reality: 'For cattle it’s more accurately a co-product: the hide is sold alongside the meat and adds to what the animal is worth, which supports the overall economics of slaughter. For some animals, like exotic reptiles or certain cattle raised specifically for premium hides, leather is the primary product and meat is the secondary one.'
},
{
myth: '"Natural" or "organic" on the label means it’s cruelty-free.',
reality: 'Natural and organic describe where the ingredients came from, not whether the finished product or its ingredients were tested on animals, or whether the company sells somewhere that requires it. They’re unrelated claims. The only reliable way to know is a genuine third-party certification.'
},
{
myth: 'If it’s legal to sell here, it can’t have been tested on animals.',
reality: 'The UK and EU ban animal testing on finished cosmetics and most ingredients sold here. But a brand that also sells in a country with its own testing requirements can still commission tests on the same formula for that market, and the UK/EU ban doesn’t stop that happening elsewhere.'
},
{
myth: 'Unless I go fully vegan and cruelty-free overnight, it doesn’t really make a difference.',
reality: 'Every swap is a real, cumulative reduction, not an all-or-nothing switch. Cutting meat a few days a week or swapping a couple of bathroom products both add up over a year, in ways you can actually see for yourself on the impact calculator. Perfection was never the bar.'
}
];
var html = '';
MYTHS.forEach(function(m, i){
html += '<div class="flip-card">' +
'<button type="button" class="flip-card-btn" id="mythCard' + i + '" aria-label="Flip to see the reality">' +
'<div class="flip-card-inner">' +
'<div class="flip-front"><p class="flip-label">the myth</p><p class="flip-text">' + m.myth + '</p><p class="flip-hint"><span>Tap for the reality</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></p></div>' +
'<div class="flip-back"><p class="flip-label">the reality</p><p class="flip-text">' + m.reality + '</p><p class="flip-hint"><span>Tap to flip back</span></p></div>' +
'</div></button></div>';
});
grid.innerHTML = html;
grid.classList.add('myth-track');
var cards = Array.prototype.slice.call(grid.querySelectorAll('.flip-card'));
cards.forEach(function(card){
var btn = card.querySelector('.flip-card-btn');
btn.addEventListener('click', function(){ card.classList.toggle('flipped'); });
});

// Dots for the carousel. They only mean anything while the track is
// actually scrollable -- above 900px CSS lays the cards out as a grid
// and hides the dots, so nothing here needs to know the breakpoint.
var dots = document.createElement('div');
dots.className = 'myth-dots';
cards.forEach(function(_, i){
var d = document.createElement('button');
d.type = 'button';
d.className = 'myth-dot' + (i === 0 ? ' active' : '');
d.setAttribute('aria-label', 'Go to myth ' + (i + 1) + ' of ' + cards.length);
d.addEventListener('click', function(){
cards[i].scrollIntoView({ block: 'nearest', inline: 'center' });
});
dots.appendChild(d);
});
var nextBtn = document.createElement('button');
nextBtn.type = 'button';
nextBtn.className = 'myth-next';
nextBtn.innerHTML = 'Next myth <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
nextBtn.addEventListener('click', function(){
  var cur = 0; Array.prototype.forEach.call(dots.querySelectorAll('.myth-dot'), function(d, i){ if (d.classList.contains('active')) cur = i; });
  var nxt = (cur + 1) % cards.length;
  cards[nxt].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
});
dots.appendChild(nextBtn);
grid.parentNode.insertBefore(dots, grid.nextSibling);

// Mark the dot for whichever card is nearest the middle of the track.
var dotEls = Array.prototype.slice.call(dots.children);
var raf = null;
grid.addEventListener('scroll', function(){
if (raf) return;
raf = requestAnimationFrame(function(){
raf = null;
var mid = grid.scrollLeft + grid.clientWidth / 2;
var best = 0, bestDist = Infinity;
cards.forEach(function(card, i){
var centre = card.offsetLeft + card.offsetWidth / 2;
var dist = Math.abs(centre - mid);
if (dist < bestDist) { bestDist = dist; best = i; }
});
dotEls.forEach(function(d, i){ d.classList.toggle('active', i === best); });
});
}, { passive: true });
});

// "One small swap" -- a single instead-of/try pair on the homepage,
// picked from the day of the year so it's stable for the whole visit
// and changes daily rather than reshuffling on every reload. Pairs are
// the same ones already verified on swap-guide.html and brand-check,
// nothing new is claimed here.
document.addEventListener('DOMContentLoaded', function(){
var el = document.getElementById('swapOfDay');
if (!el) return;
var SWAPS = [
{ insteadName: 'Head &amp; Shoulders', insteadHref: '/brands/head-and-shoulders/index.html', insteadNote: 'Owned by Procter &amp; Gamble, who test where legally required.', tryName: 'Noughty', tryHref: '/brands/noughty/index.html', tryNote: 'Leaping Bunny certified, vegan, independent.' },
{ insteadName: 'Pantene', insteadHref: '/brands/pantene/index.html', insteadNote: 'Owned by Procter &amp; Gamble, who test where legally required.', tryName: 'Umberto Giannini', tryHref: '/brands/umberto-giannini/index.html', tryNote: 'PETA certified cruelty-free, 100% vegan.' },
{ insteadName: "L'Oréal", insteadHref: '/brands/l-oreal/index.html', insteadNote: 'The world’s largest cosmetics company, sells into mainland China where testing can be required.', tryName: 'Faith in Nature', tryHref: '/brands/faith-in-nature/index.html', tryNote: 'UK, Leaping Bunny certified, budget-friendly.' },
{ insteadName: 'Maybelline', insteadHref: '/brands/maybelline/index.html', insteadNote: 'Owned by L’Oréal, who sell into markets requiring animal testing.', tryName: 'e.l.f. Cosmetics', tryHref: '/brands/e-l-f-cosmetics/index.html', tryNote: 'Leaping Bunny and PETA certified, and fully vegan.' },
{ insteadName: 'Vaseline', insteadHref: '/brands/vaseline/index.html', insteadNote: 'Owned by Unilever, who sell into markets requiring animal testing.', tryName: 'Superdrug own-brand lip balm', tryHref: '/brands/superdrug-own-brand-wider-range/index.html', tryNote: 'Leaping Bunny approved, and an easy like-for-like swap - in almost any Superdrug store, or on superdrug.com if you’d rather order it in.' },
{ insteadName: 'Nivea', insteadHref: '/brands/nivea/index.html', insteadNote: 'Owned by Beiersdorf, who test where required by law.', tryName: 'Dr Organic', tryHref: '/brands/dr-organic/index.html', tryNote: 'Certified cruelty-free (Leaping Bunny / Cruelty Free International).' },
{ insteadName: 'CeraVe', insteadHref: '/brands/cerave/index.html', insteadNote: 'Owned by L’Oréal, sold in mainland China where testing can be required, and not fully vegan either.', tryName: 'BYOMA', tryHref: '/brands/byoma/index.html', tryNote: 'UK, Leaping Bunny certified – similar ceramide-focused formulas.' },
{ insteadName: 'Olay', insteadHref: '/brands/olay/index.html', insteadNote: 'Owned by Procter &amp; Gamble, who sell into markets requiring animal testing.', tryName: 'Sukin', tryHref: '/brands/sukin/index.html', tryNote: 'Leaping Bunny certified and 100% vegan.' },
{ insteadName: 'Axe', insteadHref: '/brands/axe/index.html', insteadNote: 'Owned by Unilever, who sell into markets requiring animal testing.', tryName: 'The Natural Deodorant Co', tryHref: '/brands/the-natural-deodorant-co/index.html', tryNote: 'Cruelty Free International certified, 100% vegan, independent UK brand.' },
{ insteadName: 'Sure', insteadHref: '/brands/sure/index.html', insteadNote: 'Owned by Unilever, who sell into markets requiring animal testing.', tryName: 'Salt of the Earth', tryHref: '/brands/salt-of-the-earth/index.html', tryNote: 'Vegan Society and Leaping Bunny approved, sold in Holland &amp; Barrett and Boots.' },
{ insteadName: 'Always', insteadHref: '/brands/always/index.html', insteadNote: 'Owned by Procter &amp; Gamble, who test where legally required.', tryName: 'Natracare', tryHref: '/brands/natracare/index.html', tryNote: 'Vegetarian Society Vegan Approved and PETA Business Friend.' },
{ insteadName: 'Tampax', insteadHref: '/brands/tampax/index.html', insteadNote: 'Owned by Procter &amp; Gamble, who test where legally required.', tryName: 'TOTM', tryHref: '/brands/totm/index.html', tryNote: 'PETA certified cruelty-free and vegan organic period care, B Corp certified.' },
{ insteadName: 'Colgate', insteadHref: '/brands/colgate/index.html', insteadNote: 'Parent company Colgate-Palmolive sells in mainland China and hasn’t adopted a full end to animal testing globally.', tryName: 'The Humble Co.', tryHref: '/brands/the-humble-co/index.html', tryNote: 'PETA cruelty-free, and certified by The Vegan Society, so it’s vegan and not tested on animals.' },
{ insteadName: 'Fairy', insteadHref: '/brands/fairy/index.html', insteadNote: 'Owned by Procter &amp; Gamble, who test where legally required.', tryName: 'Bio-D', tryHref: '/brands/bio-d/index.html', tryNote: 'Vegan Society and Cruelty Free International certified.' },
{ insteadName: 'Persil', insteadHref: '/brands/persil/index.html', insteadNote: 'Owned by Unilever, who sell into markets requiring animal testing.', tryName: 'Smol', tryHref: '/brands/smol/index.html', tryNote: 'Confirms no animal testing, listed on PETA’s database.' },
{ insteadName: 'Domestos', insteadHref: '/brands/domestos/index.html', insteadNote: 'Owned by Unilever, who sell into markets requiring animal testing.', tryName: 'Zoflora', tryHref: '/brands/zoflora/index.html', tryNote: 'Confirms no animal testing.' }
];
var now = new Date();
var startOfYear = new Date(now.getFullYear(), 0, 0);
var dayOfYear = Math.floor((now - startOfYear) / 86400000);
var pick = SWAPS[dayOfYear % SWAPS.length];
el.innerHTML =
'<p class="swap-of-day-kicker" style="color:#3A1F3D; font-size:10.5px; letter-spacing:3px; text-transform:uppercase; margin-bottom:12px;">one small swap</p>' +
'<h2 class="myth-heading" style="font-size:24px;">today’s swap, made for you</h2>' +
'<p class="myth-sub" style="margin-bottom:0;">A different genuine, certified alternative each day, straight from the brand check - no need to change everything at once.</p>' +
'<div class="swap-of-day-card">' +
'<div class="swap-of-day-row">' +
'<div class="swap-of-day-side"><p class="swap-label instead">instead of</p><p class="swap-name"><a href="' + pick.insteadHref + '">' + pick.insteadName + '</a></p><p class="swap-note">' + pick.insteadNote + '</p></div>' +
'<span class="swap-of-day-arrow" aria-hidden="true">&#8594;</span>' +
'<div class="swap-of-day-side"><p class="swap-label try">try</p><p class="swap-name"><a href="' + pick.tryHref + '">' + pick.tryName + '</a></p><p class="swap-note">' + pick.tryNote + '</p></div>' +
'</div>' +
'</div>' +
'<p style="margin-top:22px;"><a href="/brand-check.html" class="btn">check another brand</a></p>';
});

// Ko-fi + Instagram links, pinned to the header's right edge on every
// page. Added here (rather than into 26 separate header blocks) so it
// can't drift out of sync page to page; see the .header-social rules
// in css/style.css for how it's positioned on desktop vs. the phone
// header (which drops down to just the logo below 760px).
document.addEventListener('DOMContentLoaded', function(){
  var wrap = document.querySelector('header.site-header .wrap');
  if (!wrap || wrap.querySelector('.header-social')) return;
  var div = document.createElement('div');
  div.className = 'header-social';
  div.innerHTML =
    '<a href="/" aria-label="a home kind, home"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 11.5 12 4l8 7.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v9a1 1 0 0 0 1 1h3v-6h4v6h3a1 1 0 0 0 1-1v-9" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></a>' +
    '<a href="https://ko-fi.com/ahomekind" target="_blank" rel="noopener" aria-label="Support a home kind on Ko-fi"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h13v9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V6z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M17 8h1.5a2.5 2.5 0 0 1 0 5H17" stroke="currentColor" stroke-width="1.6"/><path d="M8 3.5c-.6.6-.6 1.4 0 2M11.5 3.5c-.6.6-.6 1.4 0 2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></a>' +
    '<a href="https://instagram.com/ahomekind" target="_blank" rel="noopener" aria-label="a home kind on Instagram"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.6"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor"/></svg></a>';
  wrap.appendChild(div);
});

/* ------------------------------------------------------------------
   Pin the bottom bar to the same place on every page
   ------------------------------------------------------------------
   The bar is fixed to the bottom of the screen, which should put it in
   an identical spot on every page. In the installed iPhone app it
   didn't: on the scanner it sat higher and shorter than everywhere
   else, leaving a strip of the page showing underneath. Two separate
   causes, both measured off a real screenshot:

     - iOS reported the home-indicator allowance as zero on that page,
       so the bar came out 27px shorter than on other pages.
     - iOS also gave that page a viewport 47px shorter than the actual
       screen, so "stick to the bottom" stuck it 47px too high.

   The root cause was overflow:hidden on that page and that's been
   removed, but relying on that alone means trusting iOS to behave.
   This measures what iOS is actually doing on each page and corrects
   for it, so the bar lands in the same place regardless:

     --ahk-safe-bottom  the real home-indicator allowance. Read from
                        the page; if a page reports zero but another
                        page reported a real number, the real one is
                        remembered and used, so the bar is never short.
     --ahk-nav-drop     how far this page's viewport falls short of the
                        actual screen. The bar is pushed down by this,
                        so it always reaches the bottom.

   Both are zero in a normal browser and on desktop, where the bar
   already behaves, so nothing changes there. Both fall back to the
   plain CSS value if this script never runs. */
(function(){
  var SAFE_KEY = 'ahk-safe-bottom';

  function readStored(){
    try { return parseInt(window.localStorage.getItem(SAFE_KEY) || '0', 10) || 0; }
    catch (e) { return 0; }
  }
  function writeStored(v){
    try { window.localStorage.setItem(SAFE_KEY, String(v)); } catch (e) {}
  }

  function isStandalone(){
    return window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }

  /* Measure what env(safe-area-inset-bottom) actually resolves to here,
     by rendering a hidden box of exactly that height and reading it. */
  function measureInset(){
    if (!document.body) return 0;
    var probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;' +
      'height:env(safe-area-inset-bottom, 0px);visibility:hidden;pointer-events:none;';
    document.body.appendChild(probe);
    var h = Math.round(probe.getBoundingClientRect().height);
    probe.parentNode.removeChild(probe);
    return (isFinite(h) && h >= 0 && h < 120) ? h : 0;
  }

  function apply(){
    var root = document.documentElement;
    var standalone = isStandalone();

    var inset = measureInset();
    var best = inset;
    if (standalone) {
      /* Only trust readings from the installed app for the remembered
         value, so a desktop browser's zero can never overwrite it. */
      var stored = readStored();
      if (inset > stored) writeStored(inset);
      else if (stored > inset) best = stored;
    }

    var drop = 0;
    if (standalone && window.screen && window.screen.height && window.innerHeight) {
      drop = Math.round(window.screen.height - window.innerHeight);
      /* In the installed app there is no browser chrome, so any
         shortfall is the bug, not a toolbar. Clamped so an unexpected
         reading can never fling the bar off the screen. */
      if (!isFinite(drop) || drop < 0 || drop > 120) drop = 0;
    }

    /* The clearance under the labels. Normally the real allowance, which
       puts the labels in exactly the same place as on every other page.

       If this page reports zero and nothing has been remembered yet
       (someone opened the app straight onto this page before any other),
       fall back to the viewport shortfall instead of zero. Zero was the
       bug that pushed the labels off the bottom of the screen: the bar
       had been moved down to reach the bottom but nothing was holding
       the labels up off it. The fallback is not always the exact figure,
       so the bar can sit slightly taller than on other pages until a
       real reading is taken, but nothing is ever clipped, and the moment
       any page reports the real allowance it is remembered and used from
       then on. */
    var clearance = best > 0 ? best : drop;

    root.style.setProperty('--ahk-safe-bottom', clearance + 'px');

    // Temporary, query-string-gated readout for diagnosing the "bar is
    // taller on the scanner" report (14 September). Visit any page with
    // ?ahkdebug=1 on the end of the address to see the raw numbers this
    // function is working from. Safe to remove once that's solved -- it
    // does nothing unless that exact query string is present.
    if (/[?&]ahkdebug=1\b/.test(location.search)) {
      var dbg = document.getElementById('ahkDebugBox');
      if (!dbg) {
        dbg = document.createElement('div');
        dbg.id = 'ahkDebugBox';
        dbg.style.cssText = 'position:fixed;top:8px;left:8px;right:8px;z-index:99999;background:#000;color:#0f0;font:11px/1.5 monospace;padding:8px 10px;border-radius:8px;opacity:0.92;white-space:pre-wrap;';
        document.body.appendChild(dbg);
      }
      dbg.textContent =
        'page: ' + location.pathname + '\n' +
        'standalone: ' + standalone + '\n' +
        'raw inset (env safe-area): ' + inset + 'px\n' +
        'stored (localStorage): ' + readStored() + 'px\n' +
        'best (inset or stored): ' + best + 'px\n' +
        'drop (screen.height - innerHeight): ' + drop + 'px\n' +
        'FINAL clearance used: ' + clearance + 'px\n' +
        'screen.height: ' + (window.screen && window.screen.height) + '  innerHeight: ' + window.innerHeight;
    }
    root.style.setProperty('--ahk-nav-drop', drop + 'px');
  }

  /* Measure straight away if the body already exists (this script sits
     at the end of the page, so it usually does). On the scanner that
     matters: its own setup switches the page into camera mode, and
     iOS then reports the allowance as zero, so the only chance to read
     the true figure is before that happens. */
  if (document.body) apply();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', apply);
  window.addEventListener('pageshow', apply);
})();

// Marks the current page in the desktop header nav (orange, as the
// mockup has it). Same clean-URL normalising as the bottom nav.
document.addEventListener('DOMContentLoaded', function(){
  function norm(p){ p = p.replace(/index\.html$/, '').replace(/\.html$/, ''); if (p.length > 1) p = p.replace(/\/$/, ''); return p || '/'; }
  var here = norm(location.pathname);
  var onBrand = /^\/brands\//.test(location.pathname);
  document.querySelectorAll('nav.main-nav a').forEach(function(a){
    if (a.classList.contains('nav-scan-btn')) return;
    var h = norm(a.getAttribute('href') || '');
    if (h === here || (onBrand && h === '/brand-check')) a.classList.add('on');
  });
});

// Footer: two tidy columns instead of one long line of links. Runs on every page
// (the footer markup is the same everywhere), so nothing else needs editing.
(function ahkFooter(){
var f = document.querySelector('footer.site-footer');
if (!f && document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', ahkFooter); return; }
if (!f || f.querySelector('.foot-cols')) return;
var links = {};
Array.prototype.forEach.call(f.querySelectorAll('a'), function(a){
  var t = (a.textContent || '').trim().toLowerCase();
  if (t) links[t] = a; else if (a.classList.contains('footer-ig')) links.ig = a;
});
function col(names){
  var ul = document.createElement('ul');
  names.forEach(function(n){ if(links[n]){ var li = document.createElement('li'); li.appendChild(links[n]); ul.appendChild(li); } });
  return ul;
}
var wrap = document.createElement('div'); wrap.className = 'foot-cols';
wrap.appendChild(col(['about', 'privacy', 'how this site is funded']));
wrap.appendChild(col(['how i decide', 'parent companies', 'take action', 'support a home kind']));
var brand = document.createElement('p'); brand.className = 'foot-brand';
brand.textContent = 'a home kind. · est. 2026';
if (links.ig) { brand.appendChild(document.createTextNode(' ')); brand.appendChild(links.ig); }
f.textContent = '';
f.appendChild(brand); f.appendChild(wrap);
})();

// Gentle scroll reveals (30 Nov 2026). Sections below the fold rise softly
// into place the first time they're scrolled to. Anything already on
// screen at load is left exactly as it is, the games manage their own
// motion, and reduce motion turns it off. If this never runs, everything
// is simply visible, as before.
document.addEventListener('DOMContentLoaded', function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window) || /\/games\//.test(location.pathname)) return;
  var main = document.querySelector('main');
  if (!main) return;
  var picks = [];
  function add(el){
    if (!el || el.nodeType !== 1 || picks.indexOf(el) > -1) return;
    if (/^(SCRIPT|STYLE|LINK|META|TEMPLATE)$/.test(el.tagName)) return;
    if (el.matches('.home-card, .bottom-nav, #results, #reader, .camera-wrap, .scan-frame, [hidden]')) return;
    if (el.querySelector('#reader, .camera-wrap, input:focus')) return;
    picks.push(el);
  }
  var kids = main.children;
  if (kids.length === 1 && kids[0].children.length > 1) kids = kids[0].children;
  [].forEach.call(kids, add);
  [].forEach.call(main.querySelectorAll('.k-sec, .vcard, .chain, .swp, .k-facts, .k-qa, section'), add);
  var fold = window.innerHeight * 0.95;
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if (!en.isIntersecting) return;
      var el = en.target;
      io.unobserve(el);
      el.classList.add('ahk-rv-in');
      setTimeout(function(){ el.classList.remove('ahk-rv', 'ahk-rv-in'); }, 900);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  picks.forEach(function(el){
    var r = el.getBoundingClientRect();
    if (r.top < fold || r.height < 24) return;
    if (el.parentElement && el.parentElement.closest('.ahk-rv')) return;
    el.classList.add('ahk-rv');
    io.observe(el);
  });
});
