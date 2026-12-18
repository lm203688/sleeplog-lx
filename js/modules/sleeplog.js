/* SleepLog business module: local-first sleep journal + BYOK AI pattern insights.
   Flow: log bed time, wake time, quality and notes -> average sleep window and quality trend ->
   AI insights from your own records.
   Free: unlimited manual entries and averages, up to ~20 AI insights per month (soft limit).
   Pro: unlimited AI insights + CSV export. SleepLog is a sleep journaling and habit tracking
   tool, not a medical device. v1 excludes sleep monitoring hardware or smartwatch sync,
   a subscription, and a mobile native app.
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }. */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'sleeplog',
  title: 'Sleep',
  order: 70,
  async init(ctx) {
    const api = makeSleeplog(ctx.config, ctx);
    ctx.sleeplog = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

function makeMonthLimit(prefix, max) {
  function monthKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function getUsage() {
    try { return parseInt(window.localStorage.getItem(prefix + monthKey()) || '0', 10) || 0; }
    catch (e) { return 0; }
  }
  function remaining() { return Math.max(0, max - getUsage()); }
  function recordUsage() { try { window.localStorage.setItem(prefix + monthKey(), String(getUsage() + 1)); } catch (e) {} }
  return { max, getUsage, remaining, recordUsage };
}

export function makeSleeplog(config, ctx) {
  const cfg = config || {};
  const sc = cfg.sleeplog || {};
  const windowDays = sc.windowDays || 30;
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'sleeplog_ai_', max: 20 });
  const isPro = () => Boolean(ctx && ctx.pro && ctx.pro.isPro && ctx.pro.isPro());

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function isoDay(d) { const x = d ? new Date(d) : new Date(); return x.toISOString().slice(0, 10); }
  function todayISO() { return isoDay(new Date()); }
  function hoursBetween(bed, wake) {
    const p = (t) => { const a = String(t || '').split(':'); return (parseInt(a[0], 10) || 0) * 60 + (parseInt(a[1], 10) || 0); };
    let t = p(wake) - p(bed);
    if (t <= 0) t += 1440;
    return Math.round((t / 60) * 10) / 10;
  }

  /* ---------- data ---------- */
  async function listSleeps() {
    return (await ctx.db.getAll('sleeps')).sort((a, b) => String(b.dateISO).localeCompare(String(a.dateISO)));
  }
  async function addSleep(rec) {
    const dateISO = String(rec.dateISO || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return { ok: false, error: 'Choose a date.' };
    const bedTime = String(rec.bedTime || '').trim();
    const wakeTime = String(rec.wakeTime || '').trim();
    if (!/^\d{1,2}:\d{2}$/.test(bedTime) || !/^\d{1,2}:\d{2}$/.test(wakeTime)) return { ok: false, error: 'Enter bed and wake times (HH:MM).' };
    const quality = Math.min(5, Math.max(1, parseInt(rec.quality, 10) || 3));
    const id = await ctx.db.add('sleeps', {
      dateISO, bedTime, wakeTime, quality,
      note: String(rec.note || '').trim(),
      createdAt: new Date().toISOString()
    });
    return { ok: true, id };
  }
  async function removeSleep(id) { await ctx.db.remove('sleeps', id); return { ok: true }; }

  /* ---------- stats ---------- */
  async function recent(n) {
    return (await listSleeps()).slice(0, n);
  }
  async function stats() {
    const all = await listSleeps();
    const week = all.slice(0, 7);
    const month = all.slice(0, windowDays);
    const avg = (arr) => arr.length ? Math.round((arr.reduce((s, x) => s + hoursBetween(x.bedTime, x.wakeTime), 0) / arr.length) * 10) / 10 : 0;
    const qavg = (arr) => arr.length ? Math.round((arr.reduce((s, x) => s + (parseInt(x.quality, 10) || 0), 0) / arr.length) * 10) / 10 : 0;
    return {
      count: all.length,
      week: { avg: avg(week), quality: qavg(week), n: week.length },
      month: { avg: avg(month), quality: qavg(month), n: month.length }
    };
  }

  /* ---------- AI insights (BYOK, no proxy) ---------- */
  function recentText(entries) {
    const lines = entries.slice(0, windowDays).map((e) => e.dateISO + ' bed=' + e.bedTime + ' wake=' + e.wakeTime + ' duration=' + hoursBetween(e.bedTime, e.wakeTime) + 'h quality=' + (parseInt(e.quality, 10) || 0) + '/5' + (e.note ? ' (' + e.note + ')' : ''));
    return 'Sleep journal (most recent first):\n' + (lines.join('\n') || 'no entries yet');
  }
  async function generateInsights(opts) {
    opts = opts || {};
    if (!isPro() && aiLimit.remaining() === 0) {
      return { ok: false, error: 'Free plan AI insights are used up this month (up to ~' + aiLimit.max + '). Pro removes the limit.' };
    }
    const entries = await listSleeps();
    const input = recentText(entries);
    const apiKey = (ctx.settings && ctx.settings.getKey()) || '';
    const r = await ctx.gemini.extract(input, { mock: !!opts.mock, apiKey, provider: 'gemini' });
    if (!r.ok) return { ok: false, error: r.error || 'AI request failed.' };
    if (!isPro()) aiLimit.recordUsage();
    return { ok: true, data: r.data };
  }

  /* ---------- CSV export (Pro) ---------- */
  async function csvExport() {
    if (!isPro()) return { ok: false, error: 'CSV export is a Pro feature. Upgrade to Pro to export your journal.' };
    const lines = ['date,bed,wake,duration_hours,quality,note'];
    for (const e of (await listSleeps()).slice().sort((a, b) => String(a.dateISO).localeCompare(String(b.dateISO)))) {
      lines.push([e.dateISO, e.bedTime, e.wakeTime, String(hoursBetween(e.bedTime, e.wakeTime)), String(parseInt(e.quality, 10) || 0), e.note || ''].map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'sleeplog-journal.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return { ok: true, count: (await listSleeps()).length, file: 'sleeplog-journal.csv' };
  }

  /* ---------- UI ---------- */
  async function render(el) {
    const api = el.__api;
    const monthLeft = aiLimit.remaining();
    const today = todayISO();
    el.innerHTML =
      '<div class="panel"><h2>Log a night</h2>' +
      '<div class="grid">' +
      '<label><span>Date</span><input data-x="date" type="date" value="' + today + '" /></label>' +
      '<label><span>Bed time</span><input data-x="bed" type="time" value="22:30" /></label>' +
      '<label><span>Wake time</span><input data-x="wake" type="time" value="06:30" /></label>' +
      '<label><span>Quality (1-5)</span><select data-x="quality">' + [1, 2, 3, 4, 5].map((q) => '<option value="' + q + '">' + q + '</option>').join('') + '</select></label>' +
      '<label><span>Note</span><input data-x="note" maxlength="120" placeholder="Optional note" /></label>' +
      '</div>' +
      '<div class="row"><button class="primary" data-x="add">Add entry</button>' +
      '<button class="ghost" data-x="exp">Export CSV (Pro)</button></div>' +
      '<p class="muted small" data-x="notice"></p>' +
      '</div>' +
      '<div class="panel"><h2>Your journal</h2><div class="list" data-x="journal"></div>' +
      '<p class="muted small">Free plan: unlimited manual entries and averages, plus up to ~' + aiLimit.max + ' AI insights per month. Pro removes the AI limit and adds CSV export.</p>' +
      '</div>' +
      '<div class="panel"><h2>Averages</h2><div class="grid" data-x="stats"></div></div>' +
      '<div class="panel"><h2>AI insights</h2>' +
      '<p class="muted small">Uses your own Gemini key, sent directly from your browser to the provider. We are not in the middle. ' + (isPro() ? 'Pro: unlimited insights.' : 'Free: up to ~' + aiLimit.max + ' per month, ' + monthLeft + ' left.') + '</p>' +
      '<div class="row"><button class="ghost" data-x="insights">Generate insights</button>' +
      '<button class="ghost" data-x="insmock">Preview (offline demo)</button></div>' +
      '<div data-x="insout" class="small"></div>' +
      '<p class="muted small">Insights are informational only — not medical advice. Talk to your doctor about sleep or health concerns.</p>' +
      '</div>';

    function q(s) { return el.querySelector(s); }

    async function renderJournal() {
      const all = await listSleeps();
      const box = q('[data-x="journal"]');
      if (!all.length) { box.innerHTML = '<p class="muted">No entries yet. Log your first night above.</p>'; return; }
      box.innerHTML = all.map((e) =>
        '<div class="item"><b>' + esc(e.dateISO) + '</b> <span class="muted small">' + esc(e.bedTime) + ' - ' + esc(e.wakeTime) + ' (' + hoursBetween(e.bedTime, e.wakeTime) + 'h, quality ' + esc(e.quality) + '/5)' + (e.note ? ' - ' + esc(e.note) : '') + '</span>' +
        '<span class="grow"></span><button class="ghost" data-del="' + esc(e.id) + '">Delete</button></div>').join('');
      box.querySelectorAll('[data-del]').forEach((b) => {
        b.addEventListener('click', async () => { await api.removeSleep(Number(b.dataset.del)); await render(el); });
      });
    }
    async function renderStats() {
      const s = await stats();
      q('[data-x="stats"]').innerHTML =
        '<div class="metric"><b>' + s.week.avg + 'h</b><span>avg last 7 entries</span></div>' +
        '<div class="metric"><b>' + s.month.avg + 'h</b><span>avg last ' + windowDays + ' entries</span></div>' +
        '<div class="metric"><b>' + s.month.quality + '/5</b><span>avg quality (' + s.month.n + ')</span></div>' +
        '<div class="metric"><b>' + s.count + '</b><span>total nights logged</span></div>';
    }
    function renderInsights(data) {
      q('[data-x="insout"]').innerHTML =
        '<p><b>' + esc(data.summary || '') + '</b></p>' +
        (data.patterns && data.patterns.length ? '<p><b>Patterns:</b></p><ul>' + data.patterns.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>' : '') +
        (data.suggestions && data.suggestions.length ? '<p><b>Suggestions:</b></p><ul>' + data.suggestions.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>' : '') +
        '<p class="muted small">Informational only — not medical advice.</p>';
    }

    q('[data-x="add"]').addEventListener('click', async () => {
      const r = await api.addSleep({ dateISO: q('[data-x="date"]').value, bedTime: q('[data-x="bed"]').value, wakeTime: q('[data-x="wake"]').value, quality: q('[data-x="quality"]').value, note: q('[data-x="note"]').value });
      q('[data-x="notice"]').textContent = r.ok ? 'Entry added.' : r.error;
      if (r.ok) { q('[data-x="note"]').value = ''; }
      await render(el);
    });
    q('[data-x="insights"]').addEventListener('click', async () => {
      const r = await api.generateInsights({});
      if (r.ok) renderInsights(r.data);
      else q('[data-x="insout"]').innerHTML = '<p class="muted small">' + esc(r.error || 'Insights failed.') + '</p>';
    });
    q('[data-x="insmock"]').addEventListener('click', async () => {
      const r = await api.generateInsights({ mock: true });
      if (r.ok) renderInsights(r.data);
      else q('[data-x="insout"]').innerHTML = '<p class="muted small">' + esc(r.error || 'Insights failed.') + '</p>';
    });
    q('[data-x="exp"]').addEventListener('click', async () => {
      const r = await api.csvExport();
      q('[data-x="notice"]').textContent = r.ok ? 'Exported ' + r.count + ' entries to ' + r.file + '.' : r.error;
    });

    await renderJournal();
    await renderStats();
  }

  return {
    listSleeps, addSleep, removeSleep, recent, stats, generateInsights, csvExport, render
  };
}
