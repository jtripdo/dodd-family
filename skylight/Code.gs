/**
 * Dodd Family App <-> Skylight sync.
 * Keeps the app's FAMILY calendar and the Google Calendar that your Skylight
 * uses in step, both ways, every 15 minutes. Personal calendars (like Lani's)
 * are never read or sent.
 *
 * Setup: paste this file, then pick "setup" at the top and tap Run once.
 */

// The email of the Google account your Skylight uses (or the calendar's name). Leave '' to use your own main calendar.
const SKYLIGHT_CALENDAR = '';

const PROJECT = 'dodd-family';
const BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';
const TZ = 'America/New_York';
const PAST_DAYS = 30, FUTURE_DAYS = 365;

function setup() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sync').timeBased().everyMinutes(15).create();
  sync();
  Logger.log('All set. The family calendar now syncs with "' + cal_().getName() + '" every 15 minutes.');
}

function cal_() {
  if (SKYLIGHT_CALENDAR) {
    const byId = CalendarApp.getCalendarById(SKYLIGHT_CALENDAR);
    if (byId) return byId;
    const found = CalendarApp.getCalendarsByName(SKYLIGHT_CALENDAR);
    if (!found.length) throw new Error('Can\'t find the calendar "' + SKYLIGHT_CALENDAR + '". Check that it was shared with this account and accepted, and check the spelling at the top of the script.');
    return found[0];
  }
  return CalendarApp.getDefaultCalendar();
}

function sync() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try { run_(); } finally { lock.releaseLock(); }
}

function run_() {
  const cal = cal_();
  const now = new Date();
  const from = new Date(now.getTime() - PAST_DAYS * 864e5);
  const to = new Date(now.getTime() + FUTURE_DAYS * 864e5);
  const fromKey = ymd_(from), toKey = ymd_(to);

  // Google side
  const gmap = {};
  cal.getEvents(from, to).forEach(ev => { gmap[gkey_(ev)] = ev; });

  // App side (family calendar only)
  const docs = fsQuery_();
  const seen = {};
  const canDelete = docs.length > 0; // safety: never delete Skylight events if the app read came back empty

  docs.forEach(d => {
    const f = d.f;
    const inWindow = f.date >= fromKey && f.date <= toKey;
    if (f.gkey) {
      const ev = gmap[f.gkey];
      if (!ev) { if (inWindow) fsDelete_(d.name); return; }
      seen[f.gkey] = true;
      const synced = Number(f.syncedAt || 0);
      if (ev.isRecurringEvent()) {
        if (!same_(f, fromG_(ev))) fsPatch_(d.name, Object.assign(fromG_(ev), { syncedAt: Date.now() }));
        return;
      }
      if (ev.getLastUpdated().getTime() > synced + 1000) {
        if (!same_(f, fromG_(ev))) fsPatch_(d.name, Object.assign(fromG_(ev), { syncedAt: Date.now() }));
        else fsPatch_(d.name, { syncedAt: Date.now() });
      } else if (d.updated > synced + 60000) {
        toG_(ev, f);
        fsPatch_(d.name, { syncedAt: Date.now() });
      }
    } else if (inWindow && f.title) {
      const ev = createG_(cal, f);
      ev.setTag('dodd', '1');
      const k = gkey_(ev);
      seen[k] = true;
      fsPatch_(d.name, { gkey: k, syncedAt: Date.now() });
    }
  });

  Object.keys(gmap).forEach(k => {
    if (seen[k]) return;
    const ev = gmap[k];
    if (!ev.isRecurringEvent() && ev.getTag('dodd') === '1') {
      if (canDelete) ev.deleteEvent(); // it was removed in the app
      return;
    }
    fsCreate_(Object.assign(fromG_(ev), {
      calendar: 'family', private: false, ownerUid: 'skylight', by: 'Skylight', who: [], gkey: k, syncedAt: Date.now()
    }));
    if (!ev.isRecurringEvent()) ev.setTag('dodd', '1');
  });
}

// ---- helpers ----
function ymd_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function gkey_(ev) { return ev.isRecurringEvent() ? ev.getId() + '@' + ymd_(ev.getStartTime()) : ev.getId(); }
function fromG_(ev) {
  return {
    title: (ev.getTitle() || '(No title)').slice(0, 120),
    date: ymd_(ev.isAllDayEvent() ? ev.getAllDayStartDate() : ev.getStartTime()),
    time: ev.isAllDayEvent() ? '' : Utilities.formatDate(ev.getStartTime(), TZ, 'HH:mm'),
    notes: (ev.getDescription() || '').replace(/<[^>]*>/g, ' ').slice(0, 500)
  };
}
function same_(f, g) { return f.title === g.title && f.date === g.date && (f.time || '') === g.time && (f.notes || '') === g.notes; }
function startOf_(f) {
  const t = f.time || '00:00';
  return Utilities.parseDate(f.date + ' ' + t, TZ, 'yyyy-MM-dd HH:mm');
}
function createG_(cal, f) {
  const opts = { description: f.notes || '' };
  if (!f.time) return cal.createAllDayEvent(f.title, startOf_(f), opts);
  const s = startOf_(f);
  return cal.createEvent(f.title, s, new Date(s.getTime() + 3600000), opts);
}
function toG_(ev, f) {
  ev.setTitle(f.title || '(No title)');
  ev.setDescription(f.notes || '');
  if (!f.time) ev.setAllDayDate(startOf_(f));
  else { const s = startOf_(f); ev.setTime(s, new Date(s.getTime() + 3600000)); }
}

// ---- Firestore (REST, using your own Google sign-in) ----
function req_(method, url, body) {
  const res = UrlFetchApp.fetch(url, {
    method: method, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': PROJECT },
    payload: body ? JSON.stringify(body) : undefined
  });
  const code = res.getResponseCode();
  if (code >= 300) throw new Error('Firestore ' + method + ' ' + code + ': ' + res.getContentText().slice(0, 300));
  return res.getContentText() ? JSON.parse(res.getContentText()) : {};
}
function enc_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc_) } };
  return { stringValue: String(v) };
}
function dec_(v) {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec_);
  if ('timestampValue' in v) return v.timestampValue;
  return undefined;
}
function fields_(o) { const r = {}; Object.keys(o).forEach(k => r[k] = enc_(o[k])); return r; }
function fsQuery_() {
  const out = req_('post', BASE + ':runQuery', { structuredQuery: {
    from: [{ collectionId: 'events' }],
    where: { fieldFilter: { field: { fieldPath: 'calendar' }, op: 'EQUAL', value: { stringValue: 'family' } } }
  } });
  return out.filter(r => r.document).map(r => {
    const f = {}; Object.keys(r.document.fields || {}).forEach(k => f[k] = dec_(r.document.fields[k]));
    return { name: r.document.name, f: f, updated: new Date(r.document.updateTime).getTime() };
  });
}
function fsCreate_(o) {
  const body = { fields: fields_(o) };
  body.fields.at = { timestampValue: new Date().toISOString() };
  req_('post', BASE + '/events', body);
}
function fsPatch_(name, o) {
  const mask = Object.keys(o).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
  req_('patch', 'https://firestore.googleapis.com/v1/' + name + '?' + mask, { fields: fields_(o) });
}
function fsDelete_(name) { req_('delete', 'https://firestore.googleapis.com/v1/' + name); }
