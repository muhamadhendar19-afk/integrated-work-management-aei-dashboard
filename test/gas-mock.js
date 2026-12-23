/* Simulator layanan Google Apps Script (Sheets, Drive, Calendar, Mail, Properties, Cache) untuk pengujian lokal. */
const vm = require('vm'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const SRC = fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8');
module.exports = function create() {
  const W = { now: null, props: {}, cache: {}, books: {}, files: {}, folders: {}, triggers: [], mails: [], cals: {}, logs: [], fetches: [], mailFail: false, fetch: null, seq: 0, email: 'owner@aei.test', locked: false };
  const id = p => p + (++W.seq), clock = () => W.now ? new Date(W.now).getTime() : Date.now();
  const parts = (d, tz) => { const o = {}; new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).forEach(p => { o[p.type] = p.value; }); return o; };
  const isBlob = (bytes, mime, name) => ({ getBytes: () => Array.from(bytes, b => b > 127 ? b - 256 : b), getAs: m => isBlob(Buffer.from('%PDF-1.4 mock'), m, name), getName: () => name, mime });
  function Sheet(name) {
    const s = { name, v: [], f: [], max: 1000, hidden: false };
    const conv = (x, f) => {
      if (typeof x === 'string') {
        if (x[0] === "'") return x.slice(1); if (x[0] === '=') return '#FORMULA!' + x; if (f === '@') return x;
        if (/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(x)) return new (W.Date || Date)(x.length === 10 ? x + 'T00:00:00+07:00' : x + '+07:00'); if (/^[+-]?\d+(\.\d+)?$/.test(x)) return Number(x); return x;
      }
      if (f === '@' && typeof x === 'number') return String(x); return x === undefined || x === null ? '' : x;
    };
    s.api = {
      _s: s, getName: () => s.name, setName: n => { s.name = n; }, getMaxRows: () => s.max, insertRowsAfter: (a, n) => { s.max += n; }, setFrozenRows() {}, getLastRow: () => s.v.length, getLastColumn: () => Math.max(0, ...s.v.map(r => r.length)),
      deleteRows: (r, n) => { s.v.splice(r - 1, n); s.f.splice(r - 1, n); s.max -= n; },
      getDataRange: () => s.api.getRange(1, 1, Math.max(1, s.v.length), Math.max(1, s.api.getLastColumn())),
      getRange: (r, c, h = 1, w = 1) => {
        if (r + h - 1 > s.max) throw new Error('Range di luar batas sheet'); const R = {
          getValues: () => { W.reads = (W.reads || 0) + 1; return Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => { const x = (s.v[r - 1 + i] || [])[c - 1 + j]; return x === undefined ? '' : x; })); },
          getDisplayValues: () => R.getValues().map(q => q.map(x => x instanceof Date || Object.prototype.toString.call(x) === '[object Date]' ? x.toISOString().slice(0, 10) : String(x))),
          setNumberFormats: f => { if (f.length !== h || f[0].length !== w) throw new Error('Dimensi format salah'); f.forEach((q, i) => { const t = s.f[r - 1 + i] = s.f[r - 1 + i] || []; q.forEach((x, j) => { t[c - 1 + j] = x; }); }); return R; },
          setValues: v => { if (v.length !== h || v.some(q => q.length !== w)) throw new Error('Dimensi data salah'); v.forEach((q, i) => { while (s.v.length < r + i) s.v.push([]); q.forEach((x, j) => { const y = conv(x, (s.f[r - 1 + i] || [])[c - 1 + j]); if (typeof y === 'string' && y.length > 50000) throw new Error('Sel > 50000 karakter'); s.v[r - 1 + i][c - 1 + j] = y; }); }); return R; },
          setFontWeight: () => R, setBackground: () => R, setFontColor: () => R }; return R;
      } };
    return s;
  }
  function Book(name) {
    const b = { id: id('ss'), name, sheets: [Sheet('Sheet1')], tz: 'Asia/Jakarta' }; b.url = 'https://docs.google.com/spreadsheets/d/' + b.id + '/edit';
    b.api = { getId: () => b.id, getName: () => b.name, getUrl: () => b.url, getSheetByName: n => (b.sheets.find(s => s.name === n) || { api: null }).api, getSheets: () => b.sheets.map(s => s.api), insertSheet: n => { const s = Sheet(n); b.sheets.push(s); return s.api; }, deleteSheet: a => { b.sheets = b.sheets.filter(s => s.api !== a); }, setSpreadsheetTimeZone: t => { b.tz = t; }, getSpreadsheetTimeZone: () => b.tz, setSpreadsheetLocale() {} };
    W.books[b.id] = b; W.files[b.id] = File(b.id, name, 'sheet'); return b;
  }
  const iter = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  function File(fid, name, mime, bytes) { const f = { id: fid, name, bytes, trashed: false }; f.api = { getId: () => fid, getName: () => f.name, getUrl: () => 'https://drive.google.com/file/d/' + fid, moveTo: d => { f.folder = d; return f.api; }, makeCopy: (n, d) => { const c = File(id('file'), n, mime); W.files[c.id] = c; d._files.push(c.api); return c.api; }, setTrashed: t => { f.trashed = t; }, getBlob: () => isBlob(bytes, mime, name), getLastUpdated: () => new Date(clock()) }; return f; }
  function Folder(name) { const f = { id: id('dir'), name, subs: [], _files: [] }; f.api = { _files: f._files, getId: () => f.id, getName: () => name, getUrl: () => 'https://drive.google.com/drive/folders/' + f.id, getFoldersByName: n => iter(f.subs.filter(s => s.name === n).map(s => s.api)), createFolder: n => { const s = Folder(n); f.subs.push(s); return s.api; }, getFiles: () => iter(f._files.slice()), createFile: b => { const x = File(id('file'), b.getName(), b.mime, Buffer.from(b.getBytes().map(z => z & 255))); W.files[x.id] = x; f._files.push(x.api); return x.api; } }; W.folders[f.id] = f; return f; }
  function Ev(cal, t, a, b, o) { const e = { id: id('ev'), title: t, start: a, end: b, desc: o && o.description, rem: [30] }; e.api = { getId: () => e.id, setTitle: x => { e.title = x; return e.api; }, setTime: (x, y) => { e.start = x; e.end = y; return e.api; }, setDescription: x => { e.desc = x; return e.api; }, setLocation: x => { e.loc = x; }, removeAllReminders: () => { e.rem = []; }, addPopupReminder: m => { if (m < 5) throw new Error('min 5'); e.rem.push(m); }, deleteEvent: () => { delete cal.ev[e.id]; } }; cal.ev[e.id] = e; return e.api; }
  const G = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in W.props ? W.props[k] : null, setProperty: (k, v) => { if (String(v).length > 9200) throw new Error('Properti > 9KB'); W.props[k] = String(v); }, deleteProperty: k => { delete W.props[k]; }, getProperties: () => ({ ...W.props }) }) },
    CacheService: { getScriptCache: () => ({ get: k => { const c = W.cache[k]; return c && c.e > clock() ? c.v : null; }, put: (k, v, s) => { if (s > 21600) throw new Error('TTL'); W.cache[k] = { v, e: clock() + s * 1000 }; }, remove: k => { delete W.cache[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => { if (W.locked) return false; W.locked = true; return true; }, releaseLock: () => { W.locked = false; } }) },
    SpreadsheetApp: { openById: i => { if (!W.books[i]) throw new Error('no'); return W.books[i].api; }, openByUrl: u => { const m = String(u).match(/\/d\/([^/]+)/); if (!m || !W.books[m[1]]) throw new Error('no'); return W.books[m[1]].api; }, create: n => Book(n).api, flush() {} },
    DriveApp: { getFolderById: i => W.folders[i].api, createFolder: n => Folder(n).api, getFileById: i => { if (!W.files[i]) throw new Error('no'); return W.files[i].api; }, searchFiles: () => iter(Object.values(W.books).map(b => W.files[b.id].api).map((f, i) => ({ ...f, getUrl: () => Object.values(W.books)[i].url }))) },
    CalendarApp: { getCalendarById: i => W.cals[i] ? W.cals[i].api : null, createCalendar: n => { const c = { id: id('cal'), n, ev: {} }; c.api = { getId: () => c.id, getEventById: i => c.ev[i] ? c.ev[i].api : null, createEvent: (t, a, b, o) => Ev(c, t, a, b, o) }; W.cals[c.id] = c; return c.api; } },
    MailApp: { sendEmail: m => { if (W.mailFail) throw new Error('Kuota email habis'); if (!m.to) throw new Error('no to'); W.mails.push(m); }, getRemainingDailyQuota: () => 100 - W.mails.length },
    Session: { getEffectiveUser: () => ({ getEmail: () => W.email }) },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' }), getOAuthToken: () => 'tok', getProjectTriggers: () => W.triggers, newTrigger: h => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => { const u = id('trg'); W.triggers.push({ getHandlerFunction: () => h, getUniqueId: () => u }); } }) }) }) },
    UrlFetchApp: { fetch: (u, o) => { W.fetches.push({ u, o }); const r = W.fetch ? W.fetch(u, o) : { code: 200, body: 'x' }; return { getResponseCode: () => r.code, getContentText: () => r.body, getBlob: () => isBlob(Buffer.from('xlsx'), 'x', 'x') }; } },
    Utilities: { formatDate: (d, tz, p) => { const o = parts(d, tz); return p.replace(/'([^']*)'|yyyy|MM|dd|HH|mm|ss/g, (m, q) => q !== undefined ? q : { yyyy: o.year, MM: o.month, dd: o.day, HH: o.hour, mm: o.minute, ss: o.second }[m]); },
      parseDate: (s, tz) => { const base = new Date(s + ':00Z'), o = parts(base, tz), off = Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute) - base.getTime(); return new Date(base.getTime() - off); },
      getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest(), b => b > 127 ? b - 256 : b), newBlob: (d, m, n) => isBlob(typeof d === 'string' ? Buffer.from(d) : Buffer.from(d.map(x => x & 255)), m, n), base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64'), base64Decode: s => Array.from(Buffer.from(s, 'base64'), b => b > 127 ? b - 256 : b), sleep() {} },
    HtmlService: { createHtmlOutputFromFile: () => { const h = { setTitle: () => h, addMetaTag: () => h }; return h; } }, Logger: { log: s => W.logs.push(s) }, console: { error: s => { W.errors = (W.errors || []).concat(String(s)); }, log() {} }
  };
  const script = new vm.Script(SRC + '\n;globalThis.__x = { runAll_, pbkdf2_, occurs_, num_, coerce_, TABLES };', { filename: 'Code.gs' });
  /* Setiap panggilan = eksekusi baru dengan global kosong, seperti di Apps Script. */
  W.ctx = () => { const c = vm.createContext({ ...G }); vm.runInContext('(()=>{const D=Date;globalThis.__setNow=f=>{const N=class extends D{constructor(...a){a.length?super(...a):super(f())}static now(){return f()}};globalThis.Date=N;}})()', c); c.__setNow(clock); W.Date = c.Date; Object.values(W.books).forEach(b => b.sheets.forEach(s => s.v.forEach(r => r.forEach((x, i) => { if (Object.prototype.toString.call(x) === '[object Date]') r[i] = new c.Date(x.getTime()); })))); script.runInContext(c); return c; };
  W.api = (t, a, p) => JSON.parse(W.ctx().api(t, a, JSON.stringify(p || {})));
  W.tick = () => W.ctx().jobTick({ triggerUid: W.triggers[0].getUniqueId() });
  W.book = n => { const b = Book(n); return b; };
  return W;
};
