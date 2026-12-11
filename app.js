import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, sendPasswordResetEmail
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, query, where,
  orderBy, limit, onSnapshot, serverTimestamp, getDocs, writeBatch, arrayUnion, arrayRemove, deleteField
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig } from './config.js';
import { verseFor } from './verses.js';

/* ---------- basics ---------- */
const NAMES = ['Joe', 'Stephanie', 'Lani', 'Reese'];
const COLORS = { Joe: '#3B6FD8', Stephanie: '#7C4DDB', Lani: '#0B7F72', Reese: '#C9620F' };
const LISTS = [
  { id: 'family', name: 'Joe, Steph & Reese', allowed: ['Joe', 'Stephanie', 'Reese'] },
  { id: 'lani', name: 'Lani\'s list', allowed: ['Lani'] }
];
const GAMES_DEFAULT = ['Uno', 'Charades', 'Pictionary', 'Family trivia', 'Movie night pick', 'Card game'];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const root = document.getElementById('app');

const S = { user: null, me: null, members: {}, cleanup: [], route: 'home', calView: 'family', listId: null, album: 'All', calMonth: null, calSel: null };

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
const P = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  home: `<svg viewBox="0 0 24 24" ${P}><path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9 21v-6h6v6"/></svg>`,
  cal: `<svg viewBox="0 0 24 24" ${P}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`,
  chat: `<svg viewBox="0 0 24 24" ${P}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>`,
  photo: `<svg viewBox="0 0 24 24" ${P}><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>`,
  book: `<svg viewBox="0 0 24 24" ${P}><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M12 7v6M9 10h6"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" ${P} stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>`,
  send: `<svg viewBox="0 0 24 24" ${P} stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  back: `<svg viewBox="0 0 24 24" ${P}><path d="m15 18-6-6 6-6"/></svg>`,
  next: `<svg viewBox="0 0 24 24" ${P}><path d="m9 18 6-6-6-6"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" ${P}><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" ${P}><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>`,
  x: `<svg viewBox="0 0 24 24" ${P}><path d="M18 6 6 18M6 6l12 12"/></svg>`
};
const icon = (n) => h('span', { class: 'icon', 'aria-hidden': 'true', html: ICONS[n] });
const avatar = (name, small) => h('div', { class: 'avatar' + (small ? ' sm' : ''), style: `background:${COLORS[name] || '#5B6475'}` }, (name || '?')[0]);
function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t); setTimeout(() => t.remove(), 2600);
}
function fail(e) { console.error(e); toast('Something went wrong. Please try again.'); }

/* ---------- dates ---------- */
const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => keyOf(new Date());
const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function niceDate(k) { const d = parseKey(k); return `${DOW[d.getDay()]}, ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`; }
function niceTime(t) {
  if (!t) return '';
  const [H, M] = t.split(':').map(Number);
  return `${((H + 11) % 12) + 1}:${pad(M)} ${H < 12 ? 'AM' : 'PM'}`;
}
function tsTime(ts) {
  const d = ts?.toDate ? ts.toDate() : new Date();
  return niceTime(`${d.getHours()}:${d.getMinutes()}`);
}
function nextBirthday(mmdd) {
  if (!mmdd) return null;
  const [m, d] = mmdd.split('-').map(Number);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  let b = new Date(now.getFullYear(), m - 1, d);
  if (b < now) b = new Date(now.getFullYear() + 1, m - 1, d);
  return { date: b, days: Math.round((b - now) / 86400000) };
}

/* ---------- auth flow ---------- */
onAuthStateChanged(auth, async (user) => {
  S.user = user;
  clearAll();
  if (!user) return renderAuth();
  try {
    const snap = await getDoc(doc(db, 'members', user.uid));
    if (!snap.exists()) return renderJoin();
    S.me = { uid: user.uid, ...snap.data() };
    startMembers();
    route();
  } catch (e) { fail(e); renderAuth(); }
});

function clearAll() { S.cleanup.forEach((f) => f()); S.cleanup = []; (S.memberUnsub || (() => {}))(); S.memberUnsub = null; S.me = null; S.members = {}; }

function startMembers() {
  S.memberUnsub = onSnapshot(collection(db, 'members'), (qs) => {
    S.members = {};
    qs.forEach((d) => { S.members[d.id] = { uid: d.id, ...d.data() }; });
    if (S.members[S.user.uid]) S.me = S.members[S.user.uid];
    if (S.route === 'home') route();
  }, fail);
}

function renderAuth() {
  let mode = 'in';
  const email = h('input', { class: 'input', type: 'email', id: 'em', autocomplete: 'email', inputmode: 'email' });
  const pass = h('input', { class: 'input', type: 'password', id: 'pw', autocomplete: 'current-password' });
  const err = h('p', { class: 'err', role: 'alert' });
  const title = h('h2', {}, 'Sign in');
  const go = h('button', { class: 'btn block', type: 'submit' }, 'Sign in');
  const swap = h('button', { class: 'btn ghost', type: 'button' }, 'New here? Create your account');
  swap.onclick = () => {
    mode = mode === 'in' ? 'up' : 'in';
    title.textContent = mode === 'in' ? 'Sign in' : 'Create your account';
    go.textContent = mode === 'in' ? 'Sign in' : 'Create account';
    swap.textContent = mode === 'in' ? 'New here? Create your account' : 'Already have an account? Sign in';
    pass.setAttribute('autocomplete', mode === 'in' ? 'current-password' : 'new-password');
  };
  const forgot = h('button', { class: 'btn ghost', type: 'button', onclick: async () => {
    if (!email.value) { err.textContent = 'Type your email first, then tap Forgot password.'; return; }
    try { await sendPasswordResetEmail(auth, email.value.trim()); toast('Check your email for a reset link.'); } catch (e) { err.textContent = 'We couldn\'t send that. Check the email address.'; }
  } }, 'Forgot password');
  const form = h('form', { class: 'card', style: 'display:flex;flex-direction:column;gap:14px', onsubmit: async (e) => {
    e.preventDefault(); err.textContent = '';
    try {
      if (mode === 'in') await signInWithEmailAndPassword(auth, email.value.trim(), pass.value);
      else await createUserWithEmailAndPassword(auth, email.value.trim(), pass.value);
    } catch (x) {
      const c = x.code || '';
      err.textContent = c.includes('weak-password') ? 'Use at least 6 characters for your password.'
        : c.includes('email-already') ? 'That email already has an account. Tap Sign in instead.'
        : c.includes('invalid') || c.includes('wrong') || c.includes('not-found') ? 'That email and password don\'t match.'
        : 'Something went wrong. Please try again.';
    }
  } }, title,
    h('label', { class: 'field', for: 'em' }, 'Email', email),
    h('label', { class: 'field', for: 'pw' }, 'Password', pass), err, go, swap, forgot);
  root.replaceChildren(h('div', { class: 'auth' },
    h('div', { class: 'brand' }, h('div', { class: 'mark' }, 'D'), h('h1', {}, 'Dodd Family'), h('p', { class: 'muted' }, 'Our calendar, chat, photos and more, in one place.')),
    form));
}

async function renderJoin() {
  let started = false;
  try { started = (await getDoc(doc(db, 'config', 'public'))).exists(); } catch (e) { /* first run */ }
  let pick = null;
  const err = h('p', { class: 'err', role: 'alert' });
  const code = h('input', { class: 'input', id: 'code', autocomplete: 'off', autocapitalize: 'none' });
  const bday = h('input', { class: 'input', id: 'bday', type: 'date' });
  const picks = h('div', { class: 'people' }, NAMES.map((n) => {
    const b = h('button', { type: 'button', class: 'person', style: 'border:none;background:none;padding:4px;border-radius:12px', 'aria-pressed': 'false' }, avatar(n), n);
    b.onclick = () => { pick = n; picks.querySelectorAll('button').forEach((x) => { x.style.background = 'none'; x.setAttribute('aria-pressed', 'false'); }); b.style.background = '#E6EDFB'; b.setAttribute('aria-pressed', 'true'); };
    return b;
  }));
  const go = h('button', { class: 'btn block', type: 'submit' }, started ? 'Join the family' : 'Start the family app');
  const form = h('form', { class: 'card', style: 'display:flex;flex-direction:column;gap:16px', onsubmit: async (e) => {
    e.preventDefault(); err.textContent = '';
    if (!pick) { err.textContent = 'Tap your name first.'; return; }
    const c = code.value.trim();
    if (c.length < 4) { err.textContent = 'The family code needs at least 4 characters.'; return; }
    const mmdd = bday.value ? bday.value.slice(5) : '';
    const me = { name: pick, code: c, birthday: mmdd, joinedAt: serverTimestamp() };
    try {
      const b = writeBatch(db);
      if (!started) {
        b.set(doc(db, 'config', 'join'), { code: c, createdBy: S.user.uid });
        b.set(doc(db, 'config', 'public'), { started: true });
      }
      b.set(doc(db, 'members', S.user.uid), me);
      await b.commit();
      location.reload();
    } catch (x) { err.textContent = started ? 'That family code doesn\'t match. Ask Joe for the code.' : 'Something went wrong. Please try again.'; }
  } },
    h('h2', {}, started ? 'Join the Dodd family' : 'Set up the Dodd family'),
    h('p', { class: 'muted', style: 'margin:0' }, started ? 'Pick your name and type the family code.' : 'You\'re the first one here. Pick your name and make up a family code. Share the code with the family so they can join.'),
    picks,
    h('label', { class: 'field', for: 'code' }, started ? 'Family code' : 'Make up a family code', code),
    h('label', { class: 'field', for: 'bday' }, 'Your birthday (for the countdown)', bday),
    err, go,
    h('button', { class: 'btn ghost', type: 'button', onclick: () => signOut(auth) }, 'Use a different account'));
  root.replaceChildren(h('div', { class: 'auth' }, h('div', { class: 'brand' }, h('div', { class: 'mark' }, 'D'), h('h1', {}, 'Welcome')), form));
}

/* ---------- routing ---------- */
const TABS = [['home', 'Home', 'home'], ['calendar', 'Calendar', 'cal'], ['chat', 'Chat', 'chat'], ['photos', 'Photos', 'photo'], ['verse', 'Verse', 'book']];
window.addEventListener('hashchange', () => S.me && route());
function route() {
  S.cleanup.forEach((f) => f()); S.cleanup = [];
  S.route = (location.hash || '#home').slice(1) || 'home';
  const views = { home: viewHome, calendar: viewCalendar, chat: viewChat, photos: viewPhotos, verse: viewVerse, fun: viewFun, lists: viewLists };
  const v = (views[S.route] || viewHome)();
  const tab = ['fun', 'lists'].includes(S.route) ? 'home' : S.route;
  const nav = h('nav', { class: 'tabs', 'aria-label': 'Sections' }, h('div', { class: 'in' },
    TABS.map(([id, label, ic]) => h('a', { href: '#' + id, class: tab === id ? 'on' : '', 'aria-current': tab === id ? 'page' : null }, icon(ic), label))));
  root.replaceChildren(v, nav);
  window.scrollTo(0, 0);
}
function live(q, cb) { const u = onSnapshot(q, cb, fail); S.cleanup.push(u); return u; }

function sheet(title, ...body) {
  const wrap = h('div', { class: 'sheet-wrap', onclick: (e) => { if (e.target === wrap) wrap.remove(); } });
  const close = () => wrap.remove();
  wrap.append(h('div', { class: 'sheet', role: 'dialog', 'aria-label': title },
    h('div', { class: 'between' }, h('h2', {}, title), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: close }, icon('x'))), ...body));
  document.body.append(wrap);
  return close;
}

/* ---------- home ---------- */
function viewHome() {
  const me = S.me;
  const hr = new Date().getHours();
  const hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const v = verseFor(new Date());
  const members = Object.values(S.members).sort((a, b) => NAMES.indexOf(a.name) - NAMES.indexOf(b.name));
  const upcoming = h('div', { class: 'list' }, h('div', { class: 'empty' }, 'Loading…'));
  const chatPrev = h('span', { class: 'muted small', style: 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }, 'No messages yet');
  const bdays = members.map((m) => ({ m, b: nextBirthday(m.birthday) })).filter((x) => x.b).sort((a, b) => a.b.days - b.b.days);
  const soon = bdays[0];

  const evs = new Map();
  const drawUp = () => {
    const today = todayKey();
    const list = [...evs.values()].filter((e) => e.date >= today).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 4);
    upcoming.replaceChildren(...(list.length ? list.map(evRow) : [h('div', { class: 'empty' }, 'Nothing on the calendar yet.')]));
  };
  live(query(collection(db, 'events'), where('private', '==', false)), (qs) => { qs.docChanges().forEach((c) => c.type === 'removed' ? evs.delete(c.doc.id) : evs.set(c.doc.id, { id: c.doc.id, ...c.doc.data() })); drawUp(); });
  live(query(collection(db, 'events'), where('ownerUid', '==', S.user.uid)), (qs) => { qs.docChanges().forEach((c) => c.type === 'removed' ? evs.delete(c.doc.id) : evs.set(c.doc.id, { id: c.doc.id, ...c.doc.data() })); drawUp(); });
  live(query(collection(db, 'chat'), orderBy('at', 'desc'), limit(1)), (qs) => { const m = qs.docs[0]?.data(); if (m) chatPrev.textContent = `${m.name}: ${m.text}`; });

  return h('main', { class: 'screen' },
    h('header', { class: 'between' },
      h('div', {}, h('p', { class: 'muted', style: 'margin:0' }, `${hello}, ${me.name}`), h('h1', {}, 'The Dodds')),
      h('button', { class: 'icon-btn', 'aria-label': 'Settings', onclick: openSettings }, icon('gear'))),
    h('div', { class: 'people' }, members.map((m) => h('div', { class: 'person' }, avatar(m.name), m.name))),
    h('a', { href: '#verse', class: 'verse-card' },
      h('span', { class: 'label' }, 'Today\'s verse'), h('span', { class: 'text' }, `"${v.text}"`), h('span', { class: 'ref' }, v.ref)),
    soon && soon.b.days <= 60 ? h('div', { class: 'card between', style: 'background:#E3F4F1' },
      h('div', {}, h('div', { class: 'small', style: 'font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#24574F' }, 'Birthday countdown'),
        h('div', { class: 'display', style: 'font-size:20px;font-weight:700' }, soon.b.days === 0 ? `Happy birthday, ${soon.m.name}!` : `${soon.m.name}'s birthday`),
        h('div', { class: 'small', style: 'color:#24574F' }, niceDate(keyOf(soon.b.date)))),
      h('div', { class: 'avatar', style: `width:64px;height:64px;border-radius:32px;background:${COLORS[soon.m.name]};flex-direction:column` },
        h('span', { style: 'font-size:22px;font-weight:700;line-height:1' }, soon.b.days), h('span', { style: 'font-size:11px;font-weight:500' }, soon.b.days === 1 ? 'day' : 'days'))) : null,
    h('section', { style: 'display:flex;flex-direction:column;gap:10px' },
      h('div', { class: 'between' }, h('h2', {}, 'Coming up'), h('a', { href: '#calendar', class: 'small' }, 'Calendar')), upcoming),
    h('a', { href: '#chat', class: 'card row', style: 'color:var(--ink)' }, icon('chat'),
      h('div', { style: 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px' }, h('b', {}, 'Family chat'), chatPrev)),
    h('section', { style: 'display:flex;flex-direction:column;gap:10px' }, h('h2', {}, 'Family fun'),
      h('div', { class: 'tiles' },
        h('a', { href: '#lists', class: 'tile', style: 'background:#E6EDFB' }, h('b', {}, 'Shopping lists'), h('span', { style: 'color:#2B4580' }, 'Family and Lani\'s')),
        h('a', { href: '#fun', class: 'tile', style: 'background:#FFF1E4' }, h('b', {}, 'Dinner vote'), h('span', { style: 'color:#6B4A2B' }, 'What\'s for dinner?')),
        h('a', { href: '#fun', class: 'tile', style: 'background:#E3F4F1' }, h('b', {}, 'Chores'), h('span', { style: 'color:#24574F' }, 'Today\'s jobs')),
        h('a', { href: '#fun', class: 'tile', style: 'background:#ECE6FB' }, h('b', {}, 'Game night'), h('span', { style: 'color:#4A3784' }, 'Spin to pick'))))
  );
}
function evRow(e) {
  const who = (e.who && e.who.length) ? e.who : ['Everyone'];
  const col = e.private ? COLORS.Lani : COLORS[who[0]] || '#2F5BD3';
  return h('button', { class: 'item', style: 'border:none;background:none;width:100%;text-align:left', onclick: () => openEvent(e) },
    h('span', { class: 'dot', style: `background:${e.private ? COLORS[S.members[e.ownerUid]?.name] || col : col}` }),
    h('span', { class: 'grow' }, h('span', { class: 'title' }, e.title),
      h('span', { class: 'muted small' }, [niceDate(e.date), niceTime(e.time), who.length === 4 ? 'Everyone' : who.join(', '), e.private ? 'Private' : (e.calendar === 'personal' ? 'Shared' : '')].filter(Boolean).join(' · '))));
}

function openSettings() {
  const me = S.me;
  const bday = h('input', { class: 'input', type: 'date', id: 'sb', value: me.birthday ? `2000-${me.birthday}` : '' });
  const close = sheet('Settings',
    h('div', { class: 'row' }, avatar(me.name), h('div', {}, h('b', {}, me.name), h('div', { class: 'muted small' }, S.user.email))),
    h('label', { class: 'field', for: 'sb' }, 'Your birthday (only month and day are used)', bday),
    h('button', { class: 'btn', onclick: async () => { try { await updateDoc(doc(db, 'members', S.user.uid), { birthday: bday.value ? bday.value.slice(5) : '' }); toast('Saved'); close(); } catch (e) { fail(e); } } }, 'Save birthday'),
    h('div', { class: 'card', style: 'background:var(--bg)' }, h('b', {}, 'Family code'), h('p', { class: 'muted', style: 'margin:4px 0 0' }, `Share this with family so they can join: ${me.code}`)),
    h('button', { class: 'btn secondary', onclick: () => { close(); signOut(auth); } }, 'Sign out'));
}

/* ---------- calendar ---------- */
function viewCalendar() {
  const now = new Date();
  if (!S.calMonth) S.calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  if (!S.calSel) S.calSel = todayKey();
  const shared = new Map(); const mine = new Map();
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:16px' });
  const myLabel = S.me.name === 'Lani' ? 'Lani\'s calendar' : 'My calendar';

  const visible = () => {
    if (S.calView === 'family') return [...shared.values()];
    return [...mine.values()].filter((e) => e.calendar === 'personal');
  };
  const draw = () => {
    const evs = visible();
    const byDay = {};
    evs.forEach((e) => { (byDay[e.date] = byDay[e.date] || []).push(e); });
    const m = S.calMonth; const first = new Date(m.getFullYear(), m.getMonth(), 1).getDay();
    const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < first; i++) cells.push(h('span'));
    const tk = todayKey();
    for (let d = 1; d <= dim; d++) {
      const k = keyOf(new Date(m.getFullYear(), m.getMonth(), d));
      const dots = (byDay[k] || []).slice(0, 3).map((e) => h('i', { style: `background:${colorOf(e)}` }));
      cells.push(h('button', { class: 'day' + (k === tk ? ' today' : '') + (k < tk ? ' past' : '') + (k === S.calSel ? ' sel' : ''), 'aria-label': niceDate(k) + ((byDay[k] || []).length ? `, ${byDay[k].length} events` : ''), onclick: () => { S.calSel = k; draw(); } },
        h('span', { class: 'n' }, d), h('span', { class: 'dots' }, dots)));
    }
    const dayEvs = (byDay[S.calSel] || []).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const tk2 = todayKey();
    const upcoming = evs.filter((e) => e.date >= tk2 && e.date !== S.calSel).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 5);
    body.replaceChildren(
      h('section', { class: 'card', style: 'padding:14px 12px;display:flex;flex-direction:column;gap:8px' },
        h('div', { class: 'between', style: 'padding:0 4px' }, h('h2', { style: 'font-size:17px' }, `${MONTHS[m.getMonth()]} ${m.getFullYear()}`),
          h('div', { class: 'row', style: 'gap:4px' },
            h('button', { class: 'icon-btn', style: 'width:36px;height:36px', 'aria-label': 'Previous month', onclick: () => { S.calMonth = new Date(m.getFullYear(), m.getMonth() - 1, 1); draw(); } }, icon('back')),
            h('button', { class: 'icon-btn', style: 'width:36px;height:36px', 'aria-label': 'Next month', onclick: () => { S.calMonth = new Date(m.getFullYear(), m.getMonth() + 1, 1); draw(); } }, icon('next')))),
        h('div', { class: 'cal-head', 'aria-hidden': 'true' }, ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => h('span', {}, x))),
        h('div', { class: 'cal-grid' }, cells)),
      h('section', { style: 'display:flex;flex-direction:column;gap:8px' },
        h('div', { class: 'between' }, h('h2', { style: 'font-size:17px' }, niceDate(S.calSel)), h('button', { class: 'btn ghost', onclick: () => openEvent(null, S.calSel) }, 'Add')),
        h('div', { class: 'list' }, dayEvs.length ? dayEvs.map(evRow) : h('div', { class: 'empty' }, 'Nothing this day.'))),
      upcoming.length ? h('section', { style: 'display:flex;flex-direction:column;gap:8px' }, h('h2', { style: 'font-size:17px' }, 'Coming up'), h('div', { class: 'list' }, upcoming.map(evRow))) : null);
  };
  const apply = (map) => (qs) => { qs.docChanges().forEach((c) => c.type === 'removed' ? map.delete(c.doc.id) : map.set(c.doc.id, { id: c.doc.id, ...c.doc.data() })); draw(); };
  live(query(collection(db, 'events'), where('private', '==', false)), apply(shared));
  live(query(collection(db, 'events'), where('ownerUid', '==', S.user.uid)), apply(mine));

  const seg = h('div', { class: 'seg', role: 'tablist' },
    h('button', { class: S.calView === 'family' ? 'on' : '', role: 'tab', 'aria-selected': String(S.calView === 'family'), onclick: () => { S.calView = 'family'; route(); } }, 'Family'),
    h('button', { class: S.calView === 'mine' ? 'on' : '', role: 'tab', 'aria-selected': String(S.calView === 'mine'), onclick: () => { S.calView = 'mine'; route(); } }, myLabel));
  draw();
  return h('main', { class: 'screen' },
    h('div', { class: 'between' }, h('h1', {}, 'Calendar'), h('button', { class: 'icon-btn primary', 'aria-label': 'Add event', onclick: () => openEvent(null, S.calSel) }, icon('plus'))),
    seg,
    S.calView === 'mine'
      ? h('div', { class: 'note', style: 'background:#E3F4F1;color:#24574F' }, icon('lock'), h('span', {}, 'Only you see this calendar. Turn on "Show on family calendar" for anything you want the family to see.'))
      : h('div', { class: 'legend' }, NAMES.map((n) => h('span', {}, h('i', { class: 'dot', style: `width:8px;height:8px;background:${COLORS[n]}` }), n))),
    body);
}
function colorOf(e) {
  if (e.calendar === 'personal') return COLORS[S.members[e.ownerUid]?.name] || '#0B7F72';
  const w = e.who || []; return w.length === 1 ? COLORS[w[0]] : '#2F5BD3';
}
function openEvent(e, dateKey) {
  const editing = !!e;
  const canEdit = !e || e.ownerUid === S.user.uid || e.calendar === 'family';
  const isPersonalDefault = editing ? e.calendar === 'personal' : S.calView === 'mine';
  const title = h('input', { class: 'input', id: 'et', value: e?.title || '', required: true, maxlength: 120 });
  const date = h('input', { class: 'input', id: 'ed', type: 'date', value: e?.date || dateKey || todayKey(), required: true });
  const time = h('input', { class: 'input', id: 'eti', type: 'time', value: e?.time || '' });
  const notes = h('textarea', { class: 'input', id: 'en', maxlength: 1000 }, e?.notes || '');
  const whoSet = new Set(e?.who || (isPersonalDefault ? [S.me.name] : NAMES));
  const who = h('div', { class: 'who-picks' }, NAMES.map((n) => {
    const cb = h('input', { type: 'checkbox', checked: whoSet.has(n), onchange: () => cb.checked ? whoSet.add(n) : whoSet.delete(n) });
    return h('label', {}, cb, n);
  }));
  const shareBox = h('input', { type: 'checkbox', checked: editing ? !e.private : false });
  const err = h('p', { class: 'err', role: 'alert' });
  let close;
  const save = async (ev) => {
    ev.preventDefault();
    if (!title.value.trim()) { err.textContent = 'Give it a name.'; return; }
    const data = { title: title.value.trim(), date: date.value, time: time.value, notes: notes.value.trim(), who: [...whoSet] };
    try {
      if (editing) {
        const upd = { ...data };
        if (e.calendar === 'personal' && e.ownerUid === S.user.uid) upd.private = !shareBox.checked;
        await updateDoc(doc(db, 'events', e.id), upd);
      } else {
        await addDoc(collection(db, 'events'), { ...data, calendar: isPersonalDefault ? 'personal' : 'family', private: isPersonalDefault ? !shareBox.checked : false, ownerUid: S.user.uid, by: S.me.name, at: serverTimestamp() });
      }
      close(); toast('Saved');
    } catch (x) { fail(x); }
  };
  close = sheet(editing ? (canEdit ? 'Edit event' : e.title) : (isPersonalDefault ? 'Add to your calendar' : 'Add family event'),
    h('form', { onsubmit: save, style: 'display:flex;flex-direction:column;gap:14px' },
      h('label', { class: 'field', for: 'et' }, 'What', title),
      h('div', { class: 'row' }, h('label', { class: 'field', for: 'ed', style: 'flex:1' }, 'Day', date), h('label', { class: 'field', for: 'eti', style: 'flex:1' }, 'Time (optional)', time)),
      h('div', { class: 'field' }, 'Who', who),
      h('label', { class: 'field', for: 'en' }, 'Notes', notes),
      isPersonalDefault && (!editing || e.ownerUid === S.user.uid) ? h('label', { class: 'check' }, shareBox, 'Show on family calendar') : null,
      err,
      canEdit ? h('button', { class: 'btn block', type: 'submit' }, 'Save') : null,
      editing && canEdit ? h('button', { class: 'btn secondary block', type: 'button', onclick: async () => { if (!confirm('Delete this event?')) return; try { await deleteDoc(doc(db, 'events', e.id)); close(); } catch (x) { fail(x); } } }, 'Delete event') : null));
}

/* ---------- chat (family + verse) ---------- */
function chatThread(col, emptyText) {
  const box = h('div', { class: 'msgs', 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Loading…'));
  live(query(col, orderBy('at', 'desc'), limit(150)), (qs) => {
    const msgs = qs.docs.map((d) => ({ id: d.id, ...d.data() })).reverse();
    if (!msgs.length) { box.replaceChildren(h('p', { class: 'muted' }, emptyText)); return; }
    let lastDay = '';
    const out = [];
    msgs.forEach((m) => {
      const d = m.at?.toDate ? m.at.toDate() : new Date();
      const k = keyOf(d);
      if (k !== lastDay) { out.push(h('span', { class: 'day-sep' }, k === todayKey() ? 'Today' : niceDate(k))); lastDay = k; }
      const mine = m.uid === S.user.uid;
      out.push(h('div', { class: 'msg' + (mine ? ' mine' : '') },
        mine ? null : avatar(m.name, true),
        h('div', { class: 'bubble' }, mine ? null : h('span', { class: 'who', style: `color:${COLORS[m.name]}` }, m.name), h('span', {}, m.text), h('time', {}, tsTime(m.at)))));
    });
    box.replaceChildren(...out);
    requestAnimationFrame(() => window.scrollTo(0, document.body.scrollHeight));
  });
  return box;
}
function composer(col, placeholder) {
  const input = h('input', { class: 'input', id: 'cmp', placeholder, autocomplete: 'off', enterkeyhint: 'send', maxlength: 2000 });
  return h('div', { class: 'composer' }, h('form', { onsubmit: async (e) => {
    e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = '';
    try { await addDoc(col, { text: t, name: S.me.name, uid: S.user.uid, at: serverTimestamp() }); } catch (x) { fail(x); input.value = t; }
  } }, h('label', { class: 'sr', for: 'cmp' }, placeholder), input, h('button', { class: 'icon-btn primary', type: 'submit', 'aria-label': 'Send' }, icon('send'))));
}
function viewChat() {
  const col = collection(db, 'chat');
  return h('main', { class: 'screen with-composer' },
    h('div', { class: 'row' }, h('div', { class: 'row', style: 'gap:0' }, NAMES.map((n, i) => h('div', { style: i ? 'margin-left:-10px' : '' }, avatar(n, true)))), h('h1', {}, 'Family chat')),
    chatThread(col, 'Say hi to the family!'),
    composer(col, 'Message the family'));
}

/* ---------- verse ---------- */
function viewVerse() {
  const v = verseFor(new Date());
  const col = collection(db, 'verse', todayKey(), 'thoughts');
  return h('main', { class: 'screen with-composer' },
    h('div', { class: 'between' }, h('h1', {}, 'Daily verse'), h('span', { class: 'muted' }, niceDate(todayKey()))),
    h('section', { class: 'verse-card' }, icon('book'), h('p', { class: 'text', style: 'margin:0' }, `"${v.text}"`), h('span', { class: 'ref' }, v.ref),
      h('div', {}, h('button', { class: 'btn secondary', style: 'background:#fff;border:none;color:var(--navy)', onclick: async () => {
        const text = `"${v.text}" ${v.ref}`;
        try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Copied'); } } catch (e) { /* closed */ }
      } }, 'Share verse'))),
    h('section', { class: 'prompt' }, h('span', { class: 'label' }, 'Talk about it'), h('span', { style: 'font-weight:500' }, v.prompt)),
    h('h2', {}, 'Family thoughts'),
    chatThread(col, 'Be the first to share a thought or prayer today.'),
    composer(col, 'Share a thought or prayer'));
}

/* ---------- photos ---------- */
async function shrink(file, max, q) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    let quality = q; let out = c.toDataURL('image/jpeg', quality);
    while (out.length > 900000 && quality > 0.4) { quality -= 0.1; out = c.toDataURL('image/jpeg', quality); }
    return out;
  } finally { URL.revokeObjectURL(url); }
}
function viewPhotos() {
  const photos = [];
  const grid = h('div', { class: 'grid3' });
  const albumsBar = h('div', { class: 'albums', role: 'tablist' });
  const status = h('p', { class: 'muted', role: 'status' });
  const draw = () => {
    const albums = ['All', ...new Set(photos.map((p) => p.album).filter(Boolean))];
    if (!albums.includes(S.album)) S.album = 'All';
    albumsBar.replaceChildren(...albums.map((a) => h('button', { class: 'chip' + (a === S.album ? ' on' : ''), role: 'tab', 'aria-selected': String(a === S.album), onclick: () => { S.album = a; draw(); } }, a)));
    const shown = photos.filter((p) => S.album === 'All' || p.album === S.album);
    grid.replaceChildren(...shown.map((p) => h('button', { 'aria-label': `Photo from ${p.by}${p.album ? ' in ' + p.album : ''}`, onclick: () => openPhoto(p) }, h('img', { src: p.thumb, alt: '', loading: 'lazy' }))));
    status.textContent = shown.length ? '' : 'No photos yet. Tap Add photos to share some.';
  };
  live(query(collection(db, 'photos'), orderBy('at', 'desc'), limit(300)), (qs) => { photos.length = 0; qs.forEach((d) => photos.push({ id: d.id, ...d.data() })); draw(); });
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'hidden', id: 'pf' });
  file.onchange = () => {
    const files = [...file.files]; file.value = '';
    if (!files.length) return;
    const albumIn = h('input', { class: 'input', id: 'pa', list: 'albumlist', placeholder: 'For example: Christmas 2026', value: S.album !== 'All' ? S.album : '' });
    const dl = h('datalist', { id: 'albumlist' }, [...new Set(photos.map((p) => p.album).filter(Boolean))].map((a) => h('option', { value: a })));
    const close = sheet(`Share ${files.length} photo${files.length > 1 ? 's' : ''}`,
      h('label', { class: 'field', for: 'pa' }, 'Album (optional)', albumIn), dl,
      h('button', { class: 'btn block', onclick: async () => {
        close(); const album = albumIn.value.trim();
        let n = 0;
        for (const f of files) {
          n++; status.textContent = `Uploading ${n} of ${files.length}…`;
          try {
            const full = await shrink(f, 1600, 0.8); const thumb = await shrink(f, 360, 0.7);
            const ref = doc(collection(db, 'photos'));
            await setDoc(doc(db, 'photosFull', ref.id), { data: full, uid: S.user.uid });
            await setDoc(ref, { thumb, album, by: S.me.name, uid: S.user.uid, at: serverTimestamp() });
          } catch (x) { fail(x); }
        }
        status.textContent = ''; toast('Shared with the family');
      } }, 'Share'));
  };
  return h('main', { class: 'screen' },
    h('div', { class: 'between' }, h('h1', {}, 'Photos'), h('label', { class: 'btn', for: 'pf', role: 'button', tabindex: '0' }, icon('plus'), 'Add photos'), file),
    albumsBar, status, grid);
}
async function openPhoto(p) {
  const img = h('img', { src: p.thumb, alt: `Photo shared by ${p.by}` });
  const close = () => wrap.remove();
  const wrap = h('div', { class: 'viewer', role: 'dialog', 'aria-label': 'Photo' },
    h('div', { class: 'between' }, h('span', {}, `${p.by}${p.album ? ' · ' + p.album : ''}`),
      h('div', { class: 'row' },
        p.uid === S.user.uid ? h('button', { class: 'icon-btn', 'aria-label': 'Delete photo', onclick: async () => {
          if (!confirm('Delete this photo for everyone?')) return;
          try { await deleteDoc(doc(db, 'photos', p.id)); await deleteDoc(doc(db, 'photosFull', p.id)); close(); } catch (x) { fail(x); }
        } }, icon('trash')) : null,
        h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: close }, icon('x')))),
    img);
  document.body.append(wrap);
  try { const f = await getDoc(doc(db, 'photosFull', p.id)); if (f.exists()) img.src = f.data().data; } catch (e) { /* keep thumb */ }
}

/* ---------- shopping lists ---------- */
function viewLists() {
  const mine = LISTS.filter((l) => l.allowed.includes(S.me.name));
  if (!mine.find((l) => l.id === S.listId)) S.listId = mine[0]?.id;
  const L = mine.find((l) => l.id === S.listId);
  const body = h('div', { class: 'list' }, h('div', { class: 'empty' }, 'Loading…'));
  const count = h('span', { class: 'muted small', style: 'font-weight:600' });
  const input = h('input', { class: 'input', id: 'li', placeholder: `Add to ${L.name}`, autocomplete: 'off', enterkeyhint: 'done', maxlength: 200 });
  const listRef = doc(db, 'lists', L.id);
  // make sure the list exists
  getDoc(listRef).then((s) => { if (!s.exists()) return setDoc(listRef, { name: L.name, allowed: L.allowed }); }).catch(fail);
  live(query(collection(db, 'lists', L.id, 'items'), orderBy('at', 'asc')), (qs) => {
    const items = qs.docs.map((d) => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => Number(a.done) - Number(b.done));
    count.textContent = `${items.filter((i) => !i.done).length} left`;
    body.replaceChildren(...(items.length ? items.map((it) => h('div', { class: 'item' },
      h('label', { class: 'check', style: 'flex:1;min-width:0' },
        h('input', { type: 'checkbox', checked: it.done, onchange: (e) => updateDoc(doc(db, 'lists', L.id, 'items', it.id), { done: e.target.checked }).catch(fail) }),
        h('span', { class: 'grow' }, h('span', { class: it.done ? 'done-text' : '' }, it.text), h('span', { class: 'muted small' }, `Added by ${it.by}`))),
      h('button', { class: 'icon-btn', style: 'border:none;width:36px;height:36px', 'aria-label': `Remove ${it.text}`, onclick: () => deleteDoc(doc(db, 'lists', L.id, 'items', it.id)).catch(fail) }, icon('trash'))))
      : [h('div', { class: 'empty' }, 'The list is empty.')]));
  });
  const clearDone = async () => {
    try {
      const qs = await getDocs(query(collection(db, 'lists', L.id, 'items'), where('done', '==', true)));
      const b = writeBatch(db); qs.forEach((d) => b.delete(d.ref)); await b.commit();
    } catch (x) { fail(x); }
  };
  return h('main', { class: 'screen with-composer' },
    h('div', { class: 'row' }, h('a', { href: '#home', class: 'icon-btn', style: 'border:none;background:none;margin-left:-10px', 'aria-label': 'Back to home' }, icon('back')), h('h1', {}, 'Shopping lists')),
    mine.length > 1 ? h('div', { class: 'seg' }, mine.map((l) => h('button', { class: l.id === L.id ? 'on' : '', onclick: () => { S.listId = l.id; route(); } }, l.name))) : null,
    h('div', { class: 'between' }, h('div', { class: 'row', style: 'gap:6px' }, L.allowed.map((n) => avatar(n, true)), h('span', { class: 'muted small' }, L.allowed.length === 1 ? `Only ${L.allowed[0]}` : `Shared by ${L.allowed.length}`)), count),
    body,
    h('button', { class: 'btn ghost', style: 'align-self:flex-start', onclick: clearDone }, 'Clear checked items'),
    h('div', { class: 'composer' }, h('form', { onsubmit: async (e) => {
      e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = '';
      try { await addDoc(collection(db, 'lists', L.id, 'items'), { text: t, done: false, by: S.me.name, at: serverTimestamp() }); } catch (x) { fail(x); }
    } }, h('label', { class: 'sr', for: 'li' }, 'Add an item'), input, h('button', { class: 'icon-btn primary', type: 'submit', 'aria-label': 'Add item' }, icon('plus')))));
}

/* ---------- family fun ---------- */
function viewFun() {
  const tk = todayKey();
  const dinnerRef = doc(db, 'fun', 'dinner-' + tk);
  const dinnerBox = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
  live(dinnerRef, (s) => {
    const d = s.exists() ? s.data() : { options: ['Tacos', 'Pizza', 'Spaghetti'], votes: {} };
    if (!s.exists()) setDoc(dinnerRef, d).catch(() => {});
    const votes = d.votes || {};
    const myVote = votes[S.user.uid];
    dinnerBox.replaceChildren(...d.options.map((o) => {
      const n = Object.values(votes).filter((v) => v === o).length;
      const who = Object.entries(votes).filter(([, v]) => v === o).map(([u]) => S.members[u]?.name).filter(Boolean);
      return h('button', { class: 'btn secondary block', style: `justify-content:space-between;border-radius:12px;${myVote === o ? 'border:2px solid #C9620F;background:#FFF1E4' : ''}`, 'aria-pressed': String(myVote === o),
        onclick: () => updateDoc(dinnerRef, { ['votes.' + S.user.uid]: myVote === o ? deleteField() : o }).catch(fail) },
      h('span', {}, o), h('span', { class: 'small muted' }, who.join(', ') || ''), h('b', {}, n));
    }),
    h('button', { class: 'btn ghost', style: 'align-self:flex-start', onclick: () => { const o = prompt('Add a dinner idea'); if (o && o.trim()) updateDoc(dinnerRef, { options: arrayUnion(o.trim().slice(0, 40)) }).catch(fail); } }, 'Add an idea'));
  });

  const choreBox = h('div', { class: 'list' });
  live(collection(db, 'chores'), (qs) => {
    const chores = qs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => NAMES.indexOf(a.who) - NAMES.indexOf(b.who) || a.text.localeCompare(b.text));
    choreBox.replaceChildren(...(chores.length ? chores.map((c) => {
      const done = c.doneOn === tk;
      return h('div', { class: 'item' },
        h('label', { class: 'check', style: 'flex:1;min-width:0' },
          h('input', { type: 'checkbox', checked: done, style: `accent-color:${COLORS[c.who] || '#2F5BD3'}`, onchange: (e) => updateDoc(doc(db, 'chores', c.id), { doneOn: e.target.checked ? tk : '' }).catch(fail) }),
          h('span', { class: 'grow' }, h('span', { class: done ? 'done-text' : '' }, c.text), h('span', { class: 'muted small' }, c.who))),
        h('button', { class: 'icon-btn', style: 'border:none;width:36px;height:36px', 'aria-label': `Remove ${c.text}`, onclick: () => confirm('Remove this chore?') && deleteDoc(doc(db, 'chores', c.id)).catch(fail) }, icon('trash')));
    }) : [h('div', { class: 'empty' }, 'No chores yet. Add some below. They reset every day.')]));
  });
  const addChore = () => {
    const t = h('input', { class: 'input', id: 'ct', maxlength: 80 });
    const sel = h('select', { class: 'input', id: 'cw' }, NAMES.map((n) => h('option', { value: n, selected: n === 'Reese' ? true : null }, n)));
    const close = sheet('Add a daily chore', h('label', { class: 'field', for: 'ct' }, 'Chore', t), h('label', { class: 'field', for: 'cw' }, 'Whose job', sel),
      h('button', { class: 'btn block', onclick: async () => { if (!t.value.trim()) return; try { await addDoc(collection(db, 'chores'), { text: t.value.trim(), who: sel.value, doneOn: '' }); close(); } catch (x) { fail(x); } } }, 'Add chore'));
  };

  const gamesRef = doc(db, 'fun', 'games');
  let games = GAMES_DEFAULT;
  const gameName = h('span', { class: 'spin-name', 'aria-live': 'polite' }, 'Tap Spin');
  live(gamesRef, (s) => { if (s.exists()) games = s.data().list || GAMES_DEFAULT; else setDoc(gamesRef, { list: GAMES_DEFAULT }).catch(() => {}); });
  const spin = () => {
    let n = 0; const iv = setInterval(() => {
      gameName.textContent = games[Math.floor(Math.random() * games.length)];
      if (++n > 12) { clearInterval(iv); }
    }, 90);
  };

  const prayBox = h('div', { class: 'list' });
  live(query(collection(db, 'prayers'), orderBy('at', 'desc'), limit(30)), (qs) => {
    const ps = qs.docs.map((d) => ({ id: d.id, ...d.data() }));
    prayBox.replaceChildren(...(ps.length ? ps.map((p) => {
      const praying = p.praying || [];
      const am = praying.includes(S.me.name);
      return h('div', { class: 'item' },
        h('span', { class: 'grow' }, h('span', {}, p.text), h('span', { class: 'muted small' }, `${p.by}${praying.length ? ' · ' + praying.join(', ') + ' praying' : ''}`)),
        h('button', { class: 'chip' + (am ? ' on' : ''), 'aria-pressed': String(am), onclick: () => updateDoc(doc(db, 'prayers', p.id), { praying: am ? arrayRemove(S.me.name) : arrayUnion(S.me.name) }).catch(fail) }, am ? 'Praying' : 'Pray'),
        p.uid === S.user.uid ? h('button', { class: 'icon-btn', style: 'border:none;width:36px;height:36px', 'aria-label': 'Remove prayer request', onclick: () => confirm('Remove this request?') && deleteDoc(doc(db, 'prayers', p.id)).catch(fail) }, icon('trash')) : null);
    }) : [h('div', { class: 'empty' }, 'No prayer requests yet.')]));
  });
  const addPrayer = () => {
    const t = h('textarea', { class: 'input', id: 'pt', maxlength: 500 });
    const close = sheet('Add a prayer request', h('label', { class: 'field', for: 'pt' }, 'Request', t),
      h('button', { class: 'btn block', onclick: async () => { if (!t.value.trim()) return; try { await addDoc(collection(db, 'prayers'), { text: t.value.trim(), by: S.me.name, uid: S.user.uid, praying: [], at: serverTimestamp() }); close(); } catch (x) { fail(x); } } }, 'Add request'));
  };

  return h('main', { class: 'screen' },
    h('div', { class: 'row' }, h('a', { href: '#home', class: 'icon-btn', style: 'border:none;background:none;margin-left:-10px', 'aria-label': 'Back to home' }, icon('back')), h('h1', {}, 'Family fun')),
    h('a', { href: '#lists', class: 'card between', style: 'background:#E6EDFB;color:var(--ink)' }, h('div', {}, h('b', {}, 'Shopping lists'), h('div', { class: 'small', style: 'color:#2B4580' }, 'Joe, Steph & Reese · Lani\'s own list')), icon('next')),
    h('section', { class: 'card', style: 'display:flex;flex-direction:column;gap:10px' }, h('div', { class: 'between' }, h('h2', {}, 'What\'s for dinner?'), h('span', { class: 'muted small' }, 'Tap to vote')), dinnerBox),
    h('section', { style: 'display:flex;flex-direction:column;gap:8px' }, h('div', { class: 'between' }, h('h2', {}, 'Today\'s chores'), h('button', { class: 'btn ghost', onclick: addChore }, 'Add')), choreBox),
    h('section', { class: 'card between', style: 'background:#ECE6FB' }, h('div', { style: 'display:flex;flex-direction:column;gap:2px' }, h('h2', {}, 'Game night'), gameName), h('button', { class: 'btn', style: 'background:#5B3FC4', onclick: spin }, 'Spin')),
    h('section', { style: 'display:flex;flex-direction:column;gap:8px' }, h('div', { class: 'between' }, h('h2', {}, 'Prayer list'), h('button', { class: 'btn ghost', onclick: addPrayer }, 'Add')), prayBox));
}

/* ---------- install helper ---------- */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
