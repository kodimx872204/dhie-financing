/* Admin page: sign in, upload + validate, save drafts, publish/rollback, manage the team.
 * Security is enforced in the database (row-level security + owner-only functions);
 * this page only shows or hides controls. */
(function () {
  'use strict';
  const CFG = window.DHIE_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const bind = (n, v) => $$(`[data-bind="${n}"]`).forEach((e) => { e.textContent = v; });
  const fmtDate = (d) => d ? new Date(d).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
  const el = (tag, props = {}, kids = []) => { const e = document.createElement(tag); Object.assign(e, props); for (const k of [].concat(kids)) e.append(k); return e; };
  const say = (sel, msg) => { $(sel).textContent = msg || ''; };

  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) { $('#cfg-missing').hidden = false; return; }
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, detectSessionInUrl: true } });

  let ROLE = null, USER = null, PUBLISHED = null, CANDIDATE = null;

  // ---------- Auth ----------
  function show(id) { for (const s of ['#signin', '#noaccess', '#app']) $(s).hidden = s !== id; }
  async function refreshAuth() {
    const { data: { session } } = await sb.auth.getSession();
    USER = session ? session.user : null;
    $('#signout').hidden = !USER; $('#who').hidden = !USER; $('#who').textContent = USER ? USER.email : '';
    if (!USER) { show('#signin'); return; }
    const { data: role, error } = await sb.rpc('my_role');
    if (error) { show('#noaccess'); bind('me', USER.email); console.error(error); return; }
    ROLE = role;
    if (!ROLE) { show('#noaccess'); bind('me', USER.email); return; }
    show('#app');
    $$('.owner-only').forEach((e) => { e.hidden = ROLE !== 'owner'; });
    await Promise.all([loadPublished(), loadVersions(), loadAudit(), ROLE === 'owner' ? loadTeam() : null]);
  }
  sb.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_IN' || evt === 'SIGNED_OUT') refreshAuth(); });

  $('#signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#email').value.trim().toLowerCase();
    say('#signin-msg', 'Sending…');
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    say('#signin-msg', error ? 'Could not send the link: ' + error.message : `Check ${email} for a sign-in link. It can take a minute; look in spam too.`);
  });
  $('#signout').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });

  // ---------- Published dataset ----------
  async function loadPublished() {
    const { data, error } = await sb.rpc('get_published_dataset');
    const body = $('#current-body');
    if (error) { body.textContent = 'Could not load: ' + error.message; return; }
    PUBLISHED = data && data.meta ? data : null;
    body.replaceChildren();
    if (!PUBLISHED) { body.textContent = 'Nothing is published yet. The public site is showing its built-in copy of the data.'; return; }
    const m = PUBLISHED.meta, dl = el('dl', { className: 'kv' });
    for (const [k, v] of [['Version', m.label], ['Source', m.release || '—'], ['Years', `${m.first_year}–${m.last_year} (constant ${m.constant_year} US$)`],
      ['Size', `${m.country_count} countries, ${m.row_count} rows`], ['Published', fmtDate(m.published_at)]]) dl.append(el('dt', { textContent: k }), el('dd', { textContent: v }));
    body.append(dl);
  }

  // ---------- Upload + validation ----------
  const setProgress = (stage, frac) => { $('#progress').hidden = false; $('#bar').style.width = Math.round(frac * 100) + '%'; $('#stage').textContent = stage; };
  async function sha256(buf) { const h = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); }

  function runWorker(buf) {
    return new Promise((resolve, reject) => {
      const w = new Worker('assets/ingest-worker.js');
      w.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'progress') setProgress(m.stage, m.frac);
        else { w.terminate(); m.type === 'done' ? resolve(m.res) : reject(new Error(m.message)); }
      };
      w.onerror = (e) => { w.terminate(); reject(new Error(e.message || 'The file could not be processed.')); };
      w.postMessage(buf, [buf]);
    });
  }

  $('#file').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    CANDIDATE = null; $('#result').hidden = true; say('#save-msg', '');
    if (f.size > 150 * 1024 * 1024) { setProgress('This file is larger than 150 MB, which is more than a GHED export should be.', 0); return; }
    try {
      setProgress('Reading the file', 0);
      const buf = await f.arrayBuffer();
      const hash = await sha256(buf);
      let res;
      if (/\.csv$/i.test(f.name)) { res = GHED.ingestPanelCSV(new TextDecoder().decode(buf)); setProgress('Done', 1); }
      else res = await runWorker(buf);
      setProgress('Checking the data', 1);
      const validation = GHED.validate(res.rows, res.meta, PUBLISHED);
      CANDIDATE = Object.assign(res, { validation, file: f.name, hash });
      renderValidation();
      setProgress(`Read ${res.meta.row_count} rows for ${res.meta.countries} countries, ${res.meta.first_year}–${res.meta.last_year}.`, 1);
    } catch (err) {
      console.error(err); setProgress('Could not read this file: ' + err.message, 0);
    }
  });

  function renderValidation() {
    const v = CANDIDATE.validation, b = $('#val-badge');
    b.className = 'badge ' + v.status; b.textContent = { pass: 'All checks passed', warn: 'Passed with warnings', fail: 'Failed' }[v.status];
    $('#checks').replaceChildren(...v.checks.map((c) => el('li', { className: c.level }, [
      el('span', { className: 'ic', textContent: { pass: '✓', warn: '!', fail: '✕', info: 'i' }[c.level], ariaHidden: 'true' }),
      el('span', {}, [el('b', { textContent: c.title + ': ' }), c.detail])])));
    $('#log').replaceChildren(...CANDIDATE.log.map((l) => el('li', { textContent: l })));
    $('#label').value = `${CANDIDATE.meta.release} (${CANDIDATE.meta.first_year}–${CANDIDATE.meta.last_year})`;
    $('#save').disabled = v.status === 'fail';
    if (v.status === 'fail') say('#save-msg', 'This file failed a check and cannot be saved. Fix the source file and upload it again.');
    $('#result').hidden = false;
  }

  $('#discard').addEventListener('click', () => { CANDIDATE = null; $('#result').hidden = true; $('#progress').hidden = true; $('#file').value = ''; });

  $('#save-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!CANDIDATE) return;
    const btn = $('#save'); btn.disabled = true;
    const m = CANDIDATE.meta;
    say('#save-msg', 'Saving the version…');
    const { data: ds, error } = await sb.from('datasets').insert({
      label: $('#label').value.trim(), notes: $('#notes').value.trim() || null, release: m.release, source_file: CANDIDATE.file,
      source_sha256: CANDIDATE.hash, constant_year: m.constant_year, first_year: m.first_year, last_year: m.last_year,
      preliminary_year: m.preliminary_year, row_count: CANDIDATE.rows.length, country_count: m.countries, validation: CANDIDATE.validation
    }).select('id').single();
    if (error) { say('#save-msg', 'Could not save: ' + error.message); btn.disabled = false; return; }
    const rows = CANDIDATE.rows.map((r) => Object.assign({ dataset_id: ds.id }, r));
    for (let i = 0; i < rows.length; i += 500) {
      say('#save-msg', `Uploading rows ${i + 1}–${Math.min(i + 500, rows.length)} of ${rows.length}…`);
      const { error: e2 } = await sb.from('panel_rows').insert(rows.slice(i, i + 500));
      if (e2) {
        await sb.rpc('delete_dataset', { p_id: ds.id });
        say('#save-msg', 'Upload stopped and the draft was removed: ' + e2.message); btn.disabled = false; return;
      }
    }
    say('#save-msg', 'Saved as a draft. Preview it from the Versions list, then publish when ready.');
    CANDIDATE = null; $('#result').hidden = true; $('#progress').hidden = true; $('#file').value = ''; $('#notes').value = '';
    await Promise.all([loadVersions(), loadAudit()]);
    $('#versions').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  // ---------- Versions ----------
  async function loadVersions() {
    const { data, error } = await sb.from('datasets')
      .select('id,label,status,release,first_year,last_year,constant_year,row_count,country_count,validation,notes,created_by,created_by_email,created_at,published_by_email,published_at')
      .order('created_at', { ascending: false });
    const tb = $('#ds-body'); tb.replaceChildren();
    if (error) { say('#ds-msg', 'Could not load versions: ' + error.message); return; }
    if (!data.length) { tb.append(el('tr', {}, el('td', { colSpan: 7, textContent: 'No versions yet. Upload a file above.' }))); return; }
    for (const d of data) {
      const v = d.validation || {}, tr = el('tr');
      tr.append(el('td', {}, el('span', { className: 'badge ' + d.status, textContent: d.status })));
      const name = el('td', {}, [el('div', { textContent: d.label })]);
      if (d.notes) name.append(el('div', { className: 'small', textContent: d.notes }));
      tr.append(name);
      tr.append(el('td', { className: 'small', textContent: `${d.first_year}–${d.last_year}, ${d.country_count} countries, ${d.row_count} rows` }));
      const chk = el('td');
      chk.append(el('span', { className: 'badge ' + (v.status || 'info'), textContent: v.status || '—' }));
      if (v.checks) { const det = el('details', {}, el('summary', { textContent: 'Details' })); det.append(el('ul', { className: 'checks' }, v.checks.map((c) => el('li', { className: c.level }, [el('span', { className: 'ic', textContent: { pass: '✓', warn: '!', fail: '✕', info: 'i' }[c.level] }), el('span', { textContent: `${c.title}: ${c.detail}` })])))); chk.append(det); }
      tr.append(chk);
      tr.append(el('td', { className: 'small', textContent: `${fmtDate(d.created_at)}\n${d.created_by_email}` }));
      tr.append(el('td', { className: 'small', textContent: d.published_at ? `${fmtDate(d.published_at)}\n${d.published_by_email}` : '—' }));
      const act = el('div', { className: 'actions' });
      act.append(el('a', { className: 'btn btn-sm', href: d.status === 'published' ? './' : `./?preview=${d.id}`, target: '_blank', rel: 'noopener', textContent: d.status === 'published' ? 'View' : 'Preview' }));
      if (ROLE === 'owner' && d.status !== 'published' && v.status !== 'fail') {
        const b = el('button', { type: 'button', className: 'btn btn-sm btn-primary', textContent: d.status === 'archived' ? 'Restore' : 'Publish' });
        b.addEventListener('click', () => publish(d)); act.append(b);
      }
      if (d.status !== 'published' && (ROLE === 'owner' || (d.status === 'draft' && d.created_by === USER.id))) {
        const b = el('button', { type: 'button', className: 'btn btn-sm btn-danger', textContent: 'Delete' });
        b.addEventListener('click', () => remove(d)); act.append(b);
      }
      tr.append(el('td', {}, act));
      tb.append(tr);
    }
    $$('#ds-body td.small').forEach((t) => { t.style.whiteSpace = 'pre-line'; });
  }

  async function publish(d) {
    const verb = d.status === 'archived' ? 'Restore' : 'Publish';
    if (!confirm(`${verb} “${d.label}”?\n\nThe public site will switch to this version immediately. The current version stays available to restore.`)) return;
    say('#ds-msg', verb + 'ing…');
    const { error } = await sb.rpc('publish_dataset', { p_id: d.id });
    say('#ds-msg', error ? `Could not ${verb.toLowerCase()}: ${error.message}` : `“${d.label}” is now live on the public site.`);
    await Promise.all([loadPublished(), loadVersions(), loadAudit()]);
  }
  async function remove(d) {
    if (!confirm(`Delete “${d.label}”? This cannot be undone.`)) return;
    const { error } = await sb.rpc('delete_dataset', { p_id: d.id });
    say('#ds-msg', error ? 'Could not delete: ' + error.message : 'Deleted.');
    await Promise.all([loadVersions(), loadAudit()]);
  }

  // ---------- Team ----------
  async function loadTeam() {
    const { data, error } = await sb.from('team_members').select('email,role,added_at,added_by').order('role').order('email');
    const tb = $('#team-body'); tb.replaceChildren();
    if (error) { say('#team-msg', error.message); return; }
    for (const m of data) {
      const tr = el('tr');
      tr.append(el('td', { textContent: m.email }), el('td', { textContent: m.role }), el('td', { className: 'small', textContent: fmtDate(m.added_at) }));
      const td = el('td');
      if (m.email !== USER.email.toLowerCase()) {
        const b = el('button', { type: 'button', className: 'btn btn-sm btn-danger', textContent: 'Remove' });
        b.addEventListener('click', async () => {
          if (!confirm(`Remove ${m.email} from the team?`)) return;
          const { error: e } = await sb.rpc('remove_team_member', { p_email: m.email });
          say('#team-msg', e ? e.message : `${m.email} removed.`); loadTeam(); loadAudit();
        });
        td.append(b);
      }
      tr.append(td); tb.append(tr);
    }
  }
  $('#team-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#t-email').value.trim().toLowerCase(), role = $('#t-role').value;
    const { error } = await sb.rpc('add_team_member', { p_email: email, p_role: role });
    say('#team-msg', error ? error.message : `${email} added as ${role}. Tell them to sign in at ${location.origin + location.pathname} with that address.`);
    if (!error) $('#t-email').value = '';
    loadTeam(); loadAudit();
  });

  // ---------- Activity ----------
  const ACTION = { upload: 'uploaded a draft', publish: 'published', rollback: 'restored', delete: 'deleted a version', team_add: 'added a team member', team_remove: 'removed a team member' };
  async function loadAudit() {
    const { data, error } = await sb.from('audit_log').select('at,actor_email,action,detail').order('at', { ascending: false }).limit(20);
    const ul = $('#audit'); ul.replaceChildren();
    if (error) { ul.append(el('li', { textContent: error.message })); return; }
    if (!data.length) { ul.append(el('li', { textContent: 'Nothing yet.' })); return; }
    for (const a of data) {
      const extra = a.detail ? (a.detail.label || a.detail.email || '') : '';
      ul.append(el('li', { textContent: `${fmtDate(a.at)} · ${a.actor_email || 'system'} ${ACTION[a.action] || a.action}${extra ? ': ' + extra : ''}` }));
    }
  }

  refreshAuth();
})();
