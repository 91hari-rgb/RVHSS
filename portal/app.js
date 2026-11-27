/* RVHSS Chokli staff portal
   Plain JavaScript, no build step. Two storage back ends share one interface:
   - DemoStore: sample data in this browser's localStorage (used when config.js is empty)
   - SupaStore: Supabase Auth + Postgres with row-level security (portal/supabase/schema.sql) */
(function () {
  'use strict';

  var CFG = window.RVHSS_CONFIG || {};
  var YEAR = CFG.academicYear || '2026-27';
  var LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase && window.supabase.createClient);
  var CREST = window.RVHSS_CREST || '../assets/img/crest-full.webp';
  var SITE = window.RVHSS_SITE_URL || '../index.html';

  // ---------------------------------------------------------------- constants
  var CLASSES = [['5', 'Class 5'], ['6', 'Class 6'], ['7', 'Class 7'], ['8', 'Class 8'], ['9', 'Class 9'], ['10', 'Class 10'], ['11', 'Plus One'], ['12', 'Plus Two']];
  var DIVISIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  var STATUS = { present: 'Present', absent: 'Absent', half_day: 'Half day', late: 'Late' };
  var STATUS_TONE = { present: 'ok', absent: 'bad', half_day: 'warn', late: 'warn' };
  var TERMS = ['First Term', 'Second Term', 'Third Term'];
  var COMPONENTS = ['Class test', 'Assignment', 'Project', 'Seminar', 'Practical', 'Portfolio'];
  var EXAMS = ['First Terminal', 'Second Terminal', 'Annual', 'Model Exam'];
  var CATEGORIES = ['Kalolsavam (Arts)', 'Sasthrolsavam (Science / Maths / Social Science fair)', 'Work Experience fair', 'IT Mela', 'Sports & Games', 'NCC', 'Scouts & Guides', 'Junior Red Cross', 'Little KITEs', 'Quiz / Debate / Elocution', 'Scholarship exam', 'Other'];
  var LEVELS = ['School', 'Sub-district', 'District', 'Revenue district', 'State', 'National'];
  var RESULTS = ['1st', '2nd', '3rd', 'Participated', 'Selected to next level', 'Award'];
  var ACT_GRADES = ['A', 'B', 'C', 'No grade'];
  var EVENTS = ['School Kalolsavam', 'Sub-district Kalolsavam', 'District Kalolsavam', 'State School Kalolsavam', 'School Sasthrolsavam', 'Sub-district Sasthrolsavam', 'School Sports Meet', 'Sub-district Sports Meet', 'Kerala School Games', 'Revenue District Athletics', 'NCC Annual Training Camp', 'Rajya Puraskar', 'Little KITEs Camp', 'USS', 'NMMS'];
  var SUBJECTS = {
    up: ['First Language', 'Malayalam', 'English', 'Hindi', 'Social Science', 'Basic Science', 'Mathematics', 'IT', 'Health & Physical Education', 'Art', 'Work Experience'],
    hs: ['First Language (Paper I)', 'Malayalam II', 'English', 'Hindi', 'Social Science', 'Physics', 'Chemistry', 'Biology', 'Mathematics', 'IT', 'Health & Physical Education', 'Art', 'Work Experience'],
    hss: ['English', 'Second Language', 'Physics', 'Chemistry', 'Mathematics', 'Biology', 'Computer Science', 'Accountancy', 'Business Studies', 'Economics', 'History', 'Political Science', 'Sociology', 'Geography']
  };
  function subjectsFor(cls) { var n = +cls; return n <= 7 ? SUBJECTS.up : n <= 10 ? SUBJECTS.hs : SUBJECTS.hss; }
  function className(cls) { for (var i = 0; i < CLASSES.length; i++) if (CLASSES[i][0] === String(cls)) return CLASSES[i][1]; return 'Class ' + cls; }
  function classLabel(s) { return s ? className(s.class) + ' ' + s.division : ''; }

  // Kerala 9-point grading
  function grade(marks, max) {
    if (marks === null || marks === '' || isNaN(marks) || !max) return '';
    var p = (marks / max) * 100;
    return p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B+' : p >= 60 ? 'B' : p >= 50 ? 'C+' : p >= 40 ? 'C' : p >= 30 ? 'D+' : p >= 20 ? 'D' : 'E';
  }
  var GRADE_ORDER = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'E'];

  // ---------------------------------------------------------------- helpers
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function todayISO() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function fmtDate(iso) { if (!iso) return ''; var d = new Date(iso + 'T00:00:00'); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function uid() { return 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function byRoll(a, b) { return (a.roll_no || 999) - (b.roll_no || 999) || a.name.localeCompare(b.name); }
  function opts(list, sel, blank) {
    return (blank ? '<option value="">' + h(blank) + '</option>' : '') + list.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o;
      return '<option value="' + h(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + h(t) + '</option>';
    }).join('');
  }
  function num(v) { return v === '' || v == null ? null : Number(v); }
  function pct(a, b) { return b ? Math.round((a / b) * 1000) / 10 : 0; }
  function toast(msg, bad) {
    var t = document.createElement('div');
    t.className = 'toast' + (bad ? ' bad' : '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }
  function downloadCSV(name, rows) {
    var csv = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------------------------------------------------------------- demo store
  function DemoStore() {
    var KEY = 'rvhss_portal_demo_v1', SKEY = 'rvhss_portal_demo_user';
    var USERS = [
      { id: 'u-admin', email: 'hm@demo.school', password: 'demo123', name: 'Demo Headmistress', role: 'admin', classes: '', active: true },
      { id: 'u-teacher', email: 'teacher@demo.school', password: 'demo123', name: 'Demo Class Teacher', role: 'teacher', classes: '8A', active: true }
    ];
    var mem = {};
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }
    function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } }
    function del(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
    var db = null;
    try { db = JSON.parse(get(KEY)); } catch (e) { db = null; }
    if (!db || !db.students) { db = seed(); save(); }
    db.staff = USERS.map(function (u) { return { id: u.id, name: u.name, email: u.email, role: u.role, classes: u.classes, active: true }; });
    function save() { set(KEY, JSON.stringify(db)); }
    function matches(row, q) {
      q = q || {};
      for (var k in (q.eq || {})) if (String(row[k]) !== String(q.eq[k])) return false;
      if (q.in && q.in[1].map(String).indexOf(String(row[q.in[0]])) < 0) return false;
      if (q.gte && !(row[q.gte[0]] >= q.gte[1])) return false;
      if (q.lte && !(row[q.lte[0]] <= q.lte[1])) return false;
      return true;
    }
    function p(v) { return Promise.resolve(JSON.parse(JSON.stringify(v))); }
    return {
      live: false,
      signIn: function (email, pw) {
        var u = USERS.filter(function (x) { return x.email === String(email).trim().toLowerCase() && x.password === pw; })[0];
        if (!u) return Promise.reject(new Error('Email or password is incorrect. Use one of the demo logins shown above.'));
        set(SKEY, u.id);
        return p(db.staff.filter(function (s) { return s.id === u.id; })[0]);
      },
      current: function () { var id = get(SKEY); return p(db.staff.filter(function (s) { return s.id === id; })[0] || null); },
      signOut: function () { del(SKEY); return Promise.resolve(); },
      resetPassword: function () { return Promise.reject(new Error('Password reset is not available in demo mode.')); },
      list: function (t, q) { return p((db[t] || []).filter(function (r) { return matches(r, q); })); },
      insert: function (t, row) { row = Object.assign({ id: uid(), recorded_at: new Date().toISOString() }, row); db[t].push(row); save(); return p(row); },
      update: function (t, id, patch) { db[t].forEach(function (r) { if (r.id === id) Object.assign(r, patch); }); save(); return Promise.resolve(); },
      upsert: function (t, rows, keys) {
        rows.forEach(function (row) {
          var hit = db[t].filter(function (r) { return keys.every(function (k) { return String(r[k]) === String(row[k]); }); })[0];
          if (hit) Object.assign(hit, row, { recorded_at: new Date().toISOString() });
          else db[t].push(Object.assign({ id: uid(), recorded_at: new Date().toISOString() }, row));
        });
        save(); return Promise.resolve();
      },
      remove: function (t, id) { db[t] = db[t].filter(function (r) { return r.id !== id; }); save(); return Promise.resolve(); },
      resetDemo: function () { db = seed(); db.staff = []; save(); location.reload(); }
    };
  }

  // Fictional sample data so every screen has something to show in demo mode.
  function seed() {
    var s = 20261957;
    function rnd() { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    var first = ['Aadhya', 'Abhinav', 'Adwaith', 'Akshara', 'Alan', 'Amritha', 'Anagha', 'Ananya', 'Arjun', 'Aswin', 'Devika', 'Diya', 'Gautham', 'Hridya', 'Irfan', 'Krishnapriya', 'Malavika', 'Mohammed Rizwan', 'Navaneeth', 'Nandana', 'Niranjana', 'Pranav', 'Rahul', 'Riya', 'Sanjay', 'Shifa', 'Sreya', 'Vaishnav', 'Varun', 'Fathima Nida', 'Ishaan', 'Keerthana', 'Adithyan', 'Theertha', 'Muhammed Shaheen', 'Gopika'];
    var initials = ['K', 'P', 'M', 'T K', 'C', 'K P', 'V', 'A', 'N', 'P V'];
    var db = { students: [], attendance: [], assessments: [], exam_results: [], activities: [], staff: [] };
    var groups = [['6', 'C', 'Malayalam', 12], ['8', 'A', 'Malayalam', 14], ['10', 'B', 'English', 14], ['11', 'A', 'English', 12]];
    var n = 1001;
    groups.forEach(function (g) {
      for (var i = 0; i < g[3]; i++) {
        var nm = first[Math.floor(rnd() * first.length)] + ' ' + initials[Math.floor(rnd() * initials.length)];
        db.students.push({ id: 'st-' + n, admission_no: 'S' + n, name: nm, class: g[0], division: g[1], roll_no: i + 1, medium: g[2], gender: /a$|i$|ya$|Nida|Shifa|Diya|Theertha|Gopika/.test(nm.split(' ')[0]) ? 'Female' : 'Male', guardian_name: '', guardian_phone: '', active: true });
        n++;
      }
    });
    // attendance for the last 12 weekdays before today
    var days = [], d = new Date();
    while (days.length < 12) { d.setDate(d.getDate() - 1); if (d.getDay() !== 0 && d.getDay() !== 6) { var x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); days.push(x.toISOString().slice(0, 10)); } }
    var reasons = ['Fever', 'Family function', 'Hospital visit', 'Travel'];
    days.forEach(function (day) {
      db.students.forEach(function (st) {
        var r = rnd(), status = r < 0.9 ? 'present' : r < 0.95 ? 'absent' : r < 0.975 ? 'half_day' : 'late';
        db.attendance.push({ id: uid(), student_id: st.id, date: day, status: status, reason: status === 'absent' ? reasons[Math.floor(rnd() * 4)] : status === 'late' ? 'Bus delayed' : '', recorded_by: 'u-teacher' });
      });
    });
    // first terminal exam results for Class 8 A and Class 10 B
    db.students.forEach(function (st) {
      if (st.class !== '8' && st.class !== '10') return;
      var ability = 0.45 + rnd() * 0.5;
      ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Social Science'].forEach(function (sub) {
        var m = Math.max(8, Math.min(80, Math.round(80 * (ability + (rnd() - 0.5) * 0.25))));
        db.exam_results.push({ id: uid(), student_id: st.id, academic_year: YEAR, exam: 'First Terminal', subject: sub, marks: m, max_marks: 80, grade: grade(m, 80), recorded_by: 'u-teacher' });
      });
      var ct = Math.round(10 + rnd() * 10);
      db.assessments.push({ id: uid(), student_id: st.id, academic_year: YEAR, term: 'First Term', subject: 'Mathematics', component: 'Class test', marks: ct, max_marks: 20, remark: '', recorded_by: 'u-teacher' });
    });
    var acts = [
      ['Kalolsavam (Arts)', 'Sub-district Kalolsavam', 'Mohiniyattam', 'Sub-district', '1st', 'A'],
      ['Kalolsavam (Arts)', 'District Kalolsavam', 'Malayalam elocution', 'District', '2nd', 'A'],
      ['Sports & Games', 'Revenue District Athletics', '400 m', 'Revenue district', '2nd', 'No grade'],
      ['IT Mela', 'Sub-district Sasthrolsavam', 'Animation', 'Sub-district', '1st', 'A'],
      ['Sasthrolsavam (Science / Maths / Social Science fair)', 'School Sasthrolsavam', 'Working model', 'School', '1st', 'A'],
      ['Scouts & Guides', 'Rajya Puraskar', 'Rajya Puraskar award', 'State', 'Award', 'No grade']
    ];
    acts.forEach(function (a, i) {
      var st = db.students[3 + i * 7];
      db.activities.push({ id: uid(), student_id: st.id, academic_year: YEAR, category: a[0], event: a[1], item: a[2], level: a[3], result: a[4], grade: a[5], date: days[Math.min(days.length - 1, 2 + i)], remarks: '', recorded_by: 'u-admin' });
    });
    return db;
  }

  // ---------------------------------------------------------------- Supabase store
  function SupaStore() {
    var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    function check(res) { if (res.error) throw new Error(res.error.message); return res.data; }
    function profile(user) {
      return sb.from('staff').select('*').eq('id', user.id).maybeSingle().then(function (res) {
        var p = check(res);
        if (!p || !p.active) {
          return sb.auth.signOut().then(function () { throw new Error('This login is not linked to an active staff profile. Ask the Headmistress or Principal to add you.'); });
        }
        return p;
      });
    }
    return {
      live: true,
      signIn: function (email, pw) {
        return sb.auth.signInWithPassword({ email: String(email).trim(), password: pw }).then(function (res) {
          if (res.error) throw new Error(/invalid login/i.test(res.error.message) ? 'Email or password is incorrect.' : res.error.message);
          return profile(res.data.user);
        });
      },
      current: function () { return sb.auth.getSession().then(function (res) { return res.data && res.data.session ? profile(res.data.session.user) : null; }); },
      signOut: function () { return sb.auth.signOut(); },
      resetPassword: function (email) { return sb.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: location.href.split('#')[0] }).then(check); },
      list: function (t, q) {
        q = q || {};
        if (q.in && !q.in[1].length) return Promise.resolve([]);
        var r = sb.from(t).select('*');
        Object.keys(q.eq || {}).forEach(function (k) { r = r.eq(k, q.eq[k]); });
        if (q.in) r = r.in(q.in[0], q.in[1]);
        if (q.gte) r = r.gte(q.gte[0], q.gte[1]);
        if (q.lte) r = r.lte(q.lte[0], q.lte[1]);
        return r.range(0, 9999).then(check);
      },
      insert: function (t, row) { return sb.from(t).insert(row).select().single().then(check); },
      update: function (t, id, patch) { return sb.from(t).update(patch).eq('id', id).then(check); },
      upsert: function (t, rows, keys) { return rows.length ? sb.from(t).upsert(rows, { onConflict: keys.join(',') }).then(check) : Promise.resolve(); },
      remove: function (t, id) { return sb.from(t).delete().eq('id', id).then(check); }
    };
  }

  var store = LIVE ? SupaStore() : DemoStore();
  var me = null;
  var root = document.getElementById('root');

  // Shared class / division selection, kept while moving between screens
  var sel = { cls: '8', div: 'A', date: todayISO() };
  function setDefaultClass() {
    var m = /(\d{1,2})\s*([A-J])/i.exec(me.classes || '');
    if (m) { sel.cls = m[1]; sel.div = m[2].toUpperCase(); }
  }
  function students(cls, div) {
    return store.list('students', { eq: { class: cls, division: div, active: true } }).then(function (r) { return r.sort(byRoll); });
  }
  function classFields() {
    return '<div class="field"><label for="f-cls">Class</label><select id="f-cls">' + opts(CLASSES, sel.cls) + '</select></div>' +
      '<div class="field" style="flex:0 1 110px"><label for="f-div">Division</label><select id="f-div">' + opts(DIVISIONS, sel.div) + '</select></div>';
  }
  function bindClassFields(view, onChange) {
    view.querySelector('#f-cls').addEventListener('change', function (e) { sel.cls = e.target.value; onChange(); });
    view.querySelector('#f-div').addEventListener('change', function (e) { sel.div = e.target.value; onChange(); });
  }
  function noStudents() {
    return '<div class="empty">No students in ' + h(className(sel.cls)) + ' ' + h(sel.div) + ' yet. <a href="#students">Add students</a> first.</div>';
  }

  // ---------------------------------------------------------------- login
  function renderLogin(msg) {
    root.innerHTML =
      '<div class="login">' +
      '<aside class="login-side"><div>' +
      '<a class="login-brand" href="' + h(SITE) + '"><img src="' + h(CREST) + '" alt=""><span><b>RVHSS Chokli</b><span>Ramavilasam Higher Secondary School</span></span></a>' +
      '<h1 style="margin-top:40px">Staff portal</h1>' +
      '<p>Record and review what happens in your classes.</p>' +
      '<ul><li>Daily attendance and leave reasons</li><li>Continuous evaluation marks</li><li>Terminal and annual exam results with grades</li><li>Kalolsavam, sports and club achievements</li><li>Student and class reports</li></ul>' +
      '</div><p style="font-size:.82rem;margin:24px 0 0;color:#B9BEC2">For RVHSS teaching and office staff only. Student records are confidential.</p></aside>' +
      '<main class="login-main"><div class="login-card">' +
      '<h2>Sign in</h2>' +
      (LIVE ? '' : '<div class="notice-box"><b>Demo mode.</b> Sample data is stored only in this browser. Do not enter real student details.<br>Headmistress: <code>hm@demo.school</code><br>Class teacher: <code>teacher@demo.school</code><br>Password for both: <code>demo123</code></div>') +
      '<form id="login-form" novalidate>' +
      '<div><label for="email">Email</label><input id="email" type="email" autocomplete="username" required></div>' +
      '<div><label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required></div>' +
      '<p class="error" id="login-error" role="alert">' + h(msg || '') + '</p>' +
      '<button class="btn btn-primary" type="submit">Sign in</button>' +
      '<button class="btn btn-ghost" type="button" id="forgot">Forgot password</button>' +
      '</form>' +
      '<a href="' + h(SITE) + '" class="muted">Back to the school website</a>' +
      '</div></main></div>';
    var form = document.getElementById('login-form'), err = document.getElementById('login-error');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.email.value, pw = form.password.value;
      if (!email || !pw) { err.textContent = 'Enter your email and password.'; return; }
      var btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Signing in…';
      store.signIn(email, pw).then(function (p) { me = p; setDefaultClass(); renderApp(); })
        .catch(function (ex) { err.textContent = ex.message; btn.disabled = false; btn.textContent = 'Sign in'; });
    });
    document.getElementById('forgot').addEventListener('click', function () {
      var email = form.email.value;
      if (!email) { err.textContent = 'Enter your email above, then choose Forgot password.'; return; }
      store.resetPassword(email).then(function () { err.textContent = ''; toast('Password reset link sent to ' + email); })
        .catch(function (ex) { err.textContent = ex.message; });
    });
  }

  // ---------------------------------------------------------------- shell
  var ICONS = {
    dashboard: '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM14 4v4h6V4zM4 20h6v-4H4z"/>',
    attendance: '<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/>',
    academics: '<path d="M4 6h7a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H4zM20 6h-4a2 2 0 0 0-2 2"/>',
    results: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',
    activities: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 6h3a3 3 0 0 1-3 4M7 6H4a3 3 0 0 0 3 4"/>',
    students: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 7M21 20a6 6 0 0 0-4-5.6"/>',
    reports: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    staff: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  var NAV = [['dashboard', 'Dashboard'], ['attendance', 'Attendance'], ['academics', 'Academics'], ['results', 'Exam results'], ['activities', 'Activities'], ['students', 'Students'], ['reports', 'Reports'], ['staff', 'Staff']];

  function renderApp() {
    root.innerHTML =
      '<div class="app">' +
      '<header class="topbar"><a class="brand" href="#dashboard"><img src="' + h(CREST) + '" alt=""><span><b>RVHSS Staff Portal</b><small>Academic year ' + h(YEAR) + '</small></span></a>' +
      (LIVE ? '' : '<span class="demo-pill">Demo data</span>') +
      '<div class="user-chip">' + h(me.name) + '<span>' + (me.role === 'admin' ? 'Admin (HM / Principal)' : 'Teacher' + (me.classes ? ', ' + h(me.classes) : '')) + '</span></div>' +
      '<button class="btn btn-ghost btn-sm" id="logout">Sign out</button></header>' +
      '<nav class="sidenav" aria-label="Portal">' + NAV.map(function (n) {
        return '<a href="#' + n[0] + '" data-nav="' + n[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n[0]] + '</svg>' + n[1] + '</a>';
      }).join('') + '<a class="back" href="' + h(SITE) + '">School website</a></nav>' +
      '<main class="content" id="content"><div class="content-inner" id="view"></div></main></div>';
    document.getElementById('logout').addEventListener('click', function () { store.signOut().then(function () { me = null; renderLogin(); }); });
    route();
  }

  var VIEWS = {};
  function route() {
    if (!me) return;
    var name = (location.hash || '#dashboard').slice(1);
    if (!VIEWS[name]) name = 'dashboard';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var holder = document.getElementById('view');
    var view = document.createElement('div');
    holder.replaceChildren(view);
    view.innerHTML = '<p class="muted">Loading…</p>';
    Promise.resolve().then(function () { return VIEWS[name](view); }).catch(function (ex) {
      view.innerHTML = '<div class="panel"><h2>Could not load this screen</h2><p>' + h(ex.message) + '</p><p class="muted">Check your internet connection and try again.</p></div>';
    });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  // ---------------------------------------------------------------- dashboard
  VIEWS.dashboard = function (view) {
    var today = todayISO();
    return Promise.all([
      store.list('students', { eq: { active: true } }),
      store.list('attendance', { eq: { date: today } }),
      store.list('activities', { eq: { academic_year: YEAR } })
    ]).then(function (r) {
      var studs = r[0], att = r[1], acts = r[2];
      var byId = {}; studs.forEach(function (s) { byId[s.id] = s; });
      var groups = {};
      studs.forEach(function (s) { var k = s.class + '|' + s.division; (groups[k] = groups[k] || { cls: s.class, div: s.division, total: 0, marked: 0, present: 0 }).total++; });
      att.forEach(function (a) { var s = byId[a.student_id]; if (!s) return; var g = groups[s.class + '|' + s.division]; g.marked++; if (a.status !== 'absent') g.present++; });
      var keys = Object.keys(groups).sort(function (a, b) { var x = a.split('|'), y = b.split('|'); return x[0] - y[0] || x[1].localeCompare(y[1]); });
      var presentToday = att.filter(function (a) { return a.status !== 'absent'; }).length;
      var unmarked = keys.filter(function (k) { return !groups[k].marked; }).length;
      var recent = acts.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); }).slice(0, 6);
      view.innerHTML =
        '<div class="page-head"><div><h1>Good ' + (new Date().getHours() < 12 ? 'morning' : 'afternoon') + ', ' + h(me.name.split(' ')[0]) + '</h1><p>' + h(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</p></div>' +
        '<a class="btn btn-primary" href="#attendance">Take attendance</a></div>' +
        '<div class="stats"><div><b>' + studs.length + '</b><span>Students on roll</span></div>' +
        '<div><b>' + (att.length ? pct(presentToday, att.length) + '%' : '—') + '</b><span>Present today</span></div>' +
        '<div><b>' + (keys.length - unmarked) + ' / ' + keys.length + '</b><span>Classes marked today</span></div>' +
        '<div><b>' + acts.length + '</b><span>Achievements this year</span></div></div>' +
        '<div class="grid-2"><section class="panel"><h2>Today\'s attendance by class</h2>' +
        (keys.length ? '<ul class="list">' + keys.map(function (k) {
          var g = groups[k];
          return '<li><span><b>' + h(className(g.cls)) + ' ' + h(g.div) + '</b> <span class="muted">' + g.total + ' students</span></span>' +
            (g.marked ? '<span class="pill ok num">' + g.present + ' / ' + g.total + ' present</span>' : '<button class="btn btn-ghost btn-sm" data-go="' + h(k) + '">Mark now</button>') + '</li>';
        }).join('') + '</ul>' : '<div class="empty">No students yet. <a href="#students">Add students</a>.</div>') +
        '</section><section class="panel"><h2>Recent achievements</h2>' +
        (recent.length ? '<ul class="list">' + recent.map(function (a) {
          var s = byId[a.student_id];
          return '<li><span><b>' + h(s ? s.name : 'Student') + '</b> <span class="muted">' + h(classLabel(s)) + '</span><br><span class="muted">' + h(a.item || a.event) + ', ' + h(a.event) + '</span></span><span class="pill accent">' + h(a.result || a.level) + '</span></li>';
        }).join('') + '</ul>' : '<div class="empty">Nothing recorded yet. <a href="#activities">Add an achievement</a>.</div>') +
        '</section></div>';
      view.querySelectorAll('[data-go]').forEach(function (b) {
        b.addEventListener('click', function () { var p = b.getAttribute('data-go').split('|'); sel.cls = p[0]; sel.div = p[1]; sel.date = today; location.hash = 'attendance'; });
      });
    });
  };

  // ---------------------------------------------------------------- attendance
  VIEWS.attendance = function (view) {
    view.innerHTML =
      '<div class="page-head"><div><h1>Attendance</h1><p>Everyone starts as present. Change only the students who are absent, late or on half-day leave.</p></div></div>' +
      '<div class="filters">' + classFields() + '<div class="field" style="flex:0 1 170px"><label for="f-date">Date</label><input type="date" id="f-date" value="' + h(sel.date) + '" max="' + todayISO() + '"></div></div>' +
      '<div id="att-body"></div>';
    var body = view.querySelector('#att-body');
    function load() {
      body.innerHTML = '<p class="muted">Loading…</p>';
      students(sel.cls, sel.div).then(function (list) {
        if (!list.length) { body.innerHTML = '<div class="panel">' + noStudents() + '</div>'; return; }
        return store.list('attendance', { eq: { date: sel.date }, in: ['student_id', list.map(function (s) { return s.id; })] }).then(function (att) {
          var rec = {}; att.forEach(function (a) { rec[a.student_id] = a; });
          var already = att.length > 0;
          body.innerHTML =
            '<div class="summary-row" id="att-sum"></div>' +
            (already ? '<p class="muted">Attendance for this day was already saved. Changes will update it.</p>' : '') +
            '<div class="table-wrap"><table class="att-table"><thead><tr><th class="num">Roll</th><th>Name</th><th>Status</th><th>Reason / note</th></tr></thead><tbody>' +
            list.map(function (s) {
              var a = rec[s.id] || {}, st = a.status || 'present';
              return '<tr data-id="' + h(s.id) + '"><td class="num">' + h(s.roll_no || '') + '</td><td>' + h(s.name) + '</td><td><div class="seg" role="radiogroup" aria-label="Status for ' + h(s.name) + '">' +
                Object.keys(STATUS).map(function (k) {
                  var id = 'a-' + s.id + '-' + k;
                  return '<input type="radio" name="st-' + h(s.id) + '" id="' + h(id) + '" value="' + k + '"' + (st === k ? ' checked' : '') + '><label for="' + h(id) + '">' + STATUS[k] + '</label>';
                }).join('') + '</div></td><td><input type="text" class="reason" aria-label="Reason for ' + h(s.name) + '" value="' + h(a.reason || '') + '" placeholder="Reason, if not present"></td></tr>';
            }).join('') + '</tbody></table></div>' +
            '<div class="form-actions"><button class="btn btn-ghost" id="all-present">Mark all present</button><button class="btn btn-primary" id="save-att">Save attendance</button></div>';
          function summary() {
            var c = { present: 0, absent: 0, half_day: 0, late: 0 };
            body.querySelectorAll('tbody tr').forEach(function (tr) { c[tr.querySelector('input[type=radio]:checked').value]++; });
            body.querySelector('#att-sum').innerHTML = Object.keys(c).map(function (k) { return '<span class="pill ' + STATUS_TONE[k] + ' num">' + STATUS[k] + ': ' + c[k] + '</span>'; }).join('') + '<span class="muted">of ' + list.length + ' students, ' + h(fmtDate(sel.date)) + '</span>';
          }
          summary();
          body.querySelector('.table-wrap').addEventListener('change', function (e) { if (e.target.type === 'radio') summary(); });
          body.querySelector('#all-present').addEventListener('click', function () {
            body.querySelectorAll('input[value=present]').forEach(function (r) { r.checked = true; });
            body.querySelectorAll('.reason').forEach(function (r) { r.value = ''; });
            summary();
          });
          body.querySelector('#save-att').addEventListener('click', function (e) {
            var btn = e.target; btn.disabled = true;
            var rows = [].map.call(body.querySelectorAll('tbody tr'), function (tr) {
              var status = tr.querySelector('input[type=radio]:checked').value;
              return { student_id: tr.getAttribute('data-id'), date: sel.date, status: status, reason: status === 'present' ? '' : tr.querySelector('.reason').value.trim(), recorded_by: me.id };
            });
            store.upsert('attendance', rows, ['student_id', 'date']).then(function () {
              toast('Attendance saved for ' + className(sel.cls) + ' ' + sel.div); btn.disabled = false;
            }).catch(function (ex) { toast('Not saved: ' + ex.message, true); btn.disabled = false; });
          });
        });
      }).catch(function (ex) { body.innerHTML = '<div class="panel">' + h(ex.message) + '</div>'; });
    }
    bindClassFields(view, load);
    view.querySelector('#f-date').addEventListener('change', function (e) { if (e.target.value) { sel.date = e.target.value; load(); } });
    load();
  };

  // ---------------------------------------------------------------- marks grid (used by academics + exam results)
  function marksScreen(view, cfg) {
    var state = cfg.state;
    view.innerHTML =
      '<div class="page-head"><div><h1>' + cfg.title + '</h1><p>' + cfg.intro + '</p></div></div>' +
      '<div class="filters">' + classFields() + cfg.fields() +
      '<div class="field"><label for="f-sub">Subject</label><input id="f-sub" list="sub-list" value="' + h(state.subject) + '"><datalist id="sub-list"></datalist></div>' +
      '<div class="field" style="flex:0 1 110px"><label for="f-max">Max marks</label><input id="f-max" type="number" min="1" value="' + h(state.max) + '"></div>' +
      '<div class="actions"><button class="btn btn-ghost" id="load">Open marks list</button></div></div>' +
      '<div id="mk-body"></div>' + (cfg.after ? '<div id="mk-after"></div>' : '');
    var body = view.querySelector('#mk-body');
    function fillSubjects() { view.querySelector('#sub-list').innerHTML = opts(subjectsFor(sel.cls)); }
    fillSubjects();
    function load() {
      state.subject = view.querySelector('#f-sub').value.trim();
      state.max = Number(view.querySelector('#f-max').value) || 0;
      cfg.read(view);
      if (!state.subject) { body.innerHTML = '<div class="panel empty">Choose a subject to open the marks list.</div>'; return; }
      if (!state.max) { body.innerHTML = '<div class="panel empty">Enter the maximum marks.</div>'; return; }
      body.innerHTML = '<p class="muted">Loading…</p>';
      students(sel.cls, sel.div).then(function (list) {
        if (!list.length) { body.innerHTML = '<div class="panel">' + noStudents() + '</div>'; return; }
        var q = { eq: Object.assign({ academic_year: YEAR, subject: state.subject }, cfg.keyEq()), in: ['student_id', list.map(function (s) { return s.id; })] };
        return store.list(cfg.table, q).then(function (rows) {
          var rec = {}; rows.forEach(function (r) { rec[r.student_id] = r; });
          body.innerHTML =
            '<div class="summary-row" id="mk-sum"></div>' +
            '<div class="table-wrap"><table><thead><tr><th class="num">Roll</th><th>Name</th><th class="num">Marks / ' + state.max + '</th><th>' + (cfg.showGrade ? 'Grade' : 'Remark') + '</th></tr></thead><tbody>' +
            list.map(function (s) {
              var r = rec[s.id] || {};
              return '<tr data-id="' + h(s.id) + '" data-existing="' + (r.id ? '1' : '') + '"><td class="num">' + h(s.roll_no || '') + '</td><td>' + h(s.name) + '</td>' +
                '<td class="num"><input class="marks" type="number" inputmode="decimal" min="0" max="' + state.max + '" step="0.5" aria-label="Marks for ' + h(s.name) + '" value="' + h(r.marks == null ? '' : r.marks) + '"></td>' +
                (cfg.showGrade ? '<td><span class="pill grade">' + h(grade(r.marks, state.max)) + '</span></td>' : '<td><input class="remark" aria-label="Remark for ' + h(s.name) + '" value="' + h(r.remark || '') + '"></td>') + '</tr>';
            }).join('') + '</tbody></table></div>' +
            '<p class="error" id="mk-err"></p><div class="form-actions"><button class="btn btn-primary" id="mk-save">Save marks</button></div>';
          function refresh() {
            var dist = {}, entered = 0, total = 0, bad = false;
            body.querySelectorAll('tbody tr').forEach(function (tr) {
              var inp = tr.querySelector('.marks'), v = num(inp.value);
              var invalid = v !== null && (v < 0 || v > state.max);
              inp.setAttribute('aria-invalid', invalid ? 'true' : 'false');
              inp.style.borderColor = invalid ? 'var(--bad)' : '';
              if (invalid) bad = true;
              if (v !== null && !invalid) { entered++; total += v; var g = grade(v, state.max); dist[g] = (dist[g] || 0) + 1; }
              var gp = tr.querySelector('.grade'); if (gp) gp.textContent = invalid ? '' : grade(v, state.max);
            });
            body.querySelector('#mk-sum').innerHTML = '<span class="pill num">' + entered + ' of ' + list.length + ' entered</span>' +
              (entered ? '<span class="pill num">Class average ' + pct(total / entered, state.max) + '%</span>' : '') +
              (cfg.showGrade ? GRADE_ORDER.filter(function (g) { return dist[g]; }).map(function (g) { return '<span class="pill accent num">' + g + ': ' + dist[g] + '</span>'; }).join('') : '');
            body.querySelector('#mk-err').textContent = bad ? 'Some marks are outside 0–' + state.max + '. Fix the highlighted boxes before saving.' : '';
            return !bad;
          }
          refresh();
          body.querySelector('.table-wrap').addEventListener('input', refresh);
          body.querySelector('#mk-save').addEventListener('click', function (e) {
            if (!refresh()) return;
            var btn = e.target; btn.disabled = true;
            var out = [];
            body.querySelectorAll('tbody tr').forEach(function (tr) {
              var v = num(tr.querySelector('.marks').value), rm = tr.querySelector('.remark');
              if (v === null && !(rm && rm.value.trim()) && !tr.getAttribute('data-existing')) return;
              out.push(Object.assign({ student_id: tr.getAttribute('data-id'), academic_year: YEAR, subject: state.subject, marks: v, max_marks: state.max, recorded_by: me.id },
                cfg.keyEq(), cfg.showGrade ? { grade: grade(v, state.max) } : { remark: rm ? rm.value.trim() : '' }));
            });
            store.upsert(cfg.table, out, cfg.conflict).then(function () {
              toast('Marks saved: ' + state.subject + ', ' + className(sel.cls) + ' ' + sel.div); btn.disabled = false;
              if (cfg.after) cfg.after(view.querySelector('#mk-after'), list);
            }).catch(function (ex) { toast('Not saved: ' + ex.message, true); btn.disabled = false; });
          });
          if (cfg.after) cfg.after(view.querySelector('#mk-after'), list);
        });
      }).catch(function (ex) { body.innerHTML = '<div class="panel">' + h(ex.message) + '</div>'; });
    }
    bindClassFields(view, function () { fillSubjects(); load(); });
    view.querySelector('#load').addEventListener('click', load);
    view.querySelectorAll('.filters select:not(#f-cls):not(#f-div)').forEach(function (s) { s.addEventListener('change', load); });
    view.querySelector('#f-sub').addEventListener('change', load);
    view.querySelector('#f-max').addEventListener('change', load);
    load();
  }

  var ceState = { term: TERMS[0], component: COMPONENTS[0], subject: 'Mathematics', max: 20 };
  VIEWS.academics = function (view) {
    marksScreen(view, {
      title: 'Academics',
      intro: 'Continuous evaluation: class tests, assignments, projects, seminars and practicals for each term.',
      state: ceState, table: 'assessments', conflict: ['student_id', 'academic_year', 'term', 'subject', 'component'], showGrade: false,
      fields: function () {
        return '<div class="field"><label for="f-term">Term</label><select id="f-term">' + opts(TERMS, ceState.term) + '</select></div>' +
          '<div class="field"><label for="f-comp">Type</label><select id="f-comp">' + opts(COMPONENTS, ceState.component) + '</select></div>';
      },
      read: function (v) { ceState.term = v.querySelector('#f-term').value; ceState.component = v.querySelector('#f-comp').value; },
      keyEq: function () { return { term: ceState.term, component: ceState.component }; }
    });
  };

  var exState = { exam: EXAMS[0], subject: 'English', max: 80 };
  VIEWS.results = function (view) {
    marksScreen(view, {
      title: 'Exam results',
      intro: 'Enter marks subject by subject. Grades follow the Kerala 9-point scale (A+ is 90% and above, E is below 20%).',
      state: exState, table: 'exam_results', conflict: ['student_id', 'academic_year', 'exam', 'subject'], showGrade: true,
      fields: function () { return '<div class="field"><label for="f-exam">Exam</label><select id="f-exam">' + opts(EXAMS, exState.exam) + '</select></div>'; },
      read: function (v) { exState.exam = v.querySelector('#f-exam').value; },
      keyEq: function () { return { exam: exState.exam }; },
      after: function (box, list) { resultSheet(box, list, exState.exam); }
    });
  };

  function resultSheet(box, list, exam) {
    store.list('exam_results', { eq: { academic_year: YEAR, exam: exam }, in: ['student_id', list.map(function (s) { return s.id; })] }).then(function (rows) {
      if (!rows.length) { box.innerHTML = ''; return; }
      var subs = [], m = {};
      rows.forEach(function (r) { if (subs.indexOf(r.subject) < 0) subs.push(r.subject); (m[r.student_id] = m[r.student_id] || {})[r.subject] = r; });
      var data = list.map(function (s) {
        var got = 0, max = 0, cells = subs.map(function (sub) { var r = (m[s.id] || {})[sub]; if (r && r.marks != null) { got += +r.marks; max += +r.max_marks; } return r; });
        return { s: s, cells: cells, got: got, max: max };
      });
      box.innerHTML = '<section class="panel" style="margin-top:20px"><div class="page-head"><h2>' + h(exam) + ' result sheet, ' + h(className(sel.cls)) + ' ' + h(sel.div) + '</h2><button class="btn btn-ghost btn-sm" id="sheet-csv">Download CSV</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th class="num">Roll</th><th>Name</th>' + subs.map(function (x) { return '<th class="num">' + h(x) + '</th>'; }).join('') + '<th class="num">Total</th><th class="num">%</th><th>Grade</th></tr></thead><tbody>' +
        data.map(function (d) {
          return '<tr><td class="num">' + h(d.s.roll_no || '') + '</td><td>' + h(d.s.name) + '</td>' + d.cells.map(function (r) { return '<td class="num">' + (r && r.marks != null ? h(r.marks) + ' <span class="muted">' + h(r.grade) + '</span>' : '—') + '</td>'; }).join('') +
            '<td class="num">' + (d.max ? d.got + ' / ' + d.max : '—') + '</td><td class="num">' + (d.max ? pct(d.got, d.max) : '—') + '</td><td>' + (d.max ? '<span class="pill accent">' + grade(d.got, d.max) + '</span>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></section>';
      box.querySelector('#sheet-csv').addEventListener('click', function () {
        downloadCSV(exam.replace(/\s/g, '-') + '-' + sel.cls + sel.div + '.csv', [['Roll', 'Name'].concat(subs, ['Total', 'Max', '%', 'Grade'])].concat(data.map(function (d) {
          return [d.s.roll_no, d.s.name].concat(d.cells.map(function (r) { return r && r.marks != null ? r.marks : ''; }), [d.got, d.max, d.max ? pct(d.got, d.max) : '', d.max ? grade(d.got, d.max) : '']);
        })));
      });
    });
  }

  // ---------------------------------------------------------------- activities
  var actFilter = { category: '', level: '' };
  VIEWS.activities = function (view) {
    view.innerHTML =
      '<div class="page-head"><div><h1>Cultural &amp; co-curricular activities</h1><p>Kalolsavam, Sasthrolsavam, sports, clubs and scholarships. These also feed the grace-mark list.</p></div></div>' +
      '<section class="panel"><h2>Add an achievement</h2><form id="act-form" novalidate><div class="form-grid">' +
      '<div><label for="a-cls">Class</label><select id="a-cls">' + opts(CLASSES, sel.cls) + '</select></div>' +
      '<div><label for="a-div">Division</label><select id="a-div">' + opts(DIVISIONS, sel.div) + '</select></div>' +
      '<div><label for="a-stu">Student</label><select id="a-stu" required></select></div>' +
      '<div><label for="a-cat">Category</label><select id="a-cat">' + opts(CATEGORIES) + '</select></div>' +
      '<div><label for="a-event">Event</label><input id="a-event" list="ev-list" required placeholder="e.g. Sub-district Kalolsavam"><datalist id="ev-list">' + opts(EVENTS) + '</datalist></div>' +
      '<div><label for="a-item">Item</label><input id="a-item" placeholder="e.g. Mohiniyattam, 400 m, Quiz"></div>' +
      '<div><label for="a-level">Level</label><select id="a-level">' + opts(LEVELS) + '</select></div>' +
      '<div><label for="a-result">Result</label><select id="a-result">' + opts(RESULTS) + '</select></div>' +
      '<div><label for="a-grade">Grade</label><select id="a-grade">' + opts(ACT_GRADES) + '</select></div>' +
      '<div><label for="a-date">Date</label><input id="a-date" type="date" value="' + todayISO() + '"></div>' +
      '<div class="span-2"><label for="a-rem">Remarks</label><input id="a-rem" placeholder="Optional, e.g. eligible for grace marks"></div>' +
      '</div><p class="error" id="act-err"></p><div class="form-actions"><button class="btn btn-primary" type="submit">Add achievement</button></div></form></section>' +
      '<div class="filters"><div class="field"><label for="fl-cat">Show category</label><select id="fl-cat">' + opts(CATEGORIES, actFilter.category, 'All categories') + '</select></div>' +
      '<div class="field"><label for="fl-level">Level</label><select id="fl-level">' + opts(LEVELS, actFilter.level, 'All levels') + '</select></div>' +
      '<div class="actions"><button class="btn btn-ghost" id="act-csv">Download CSV</button></div></div>' +
      '<div id="act-list"></div>';
    var form = view.querySelector('#act-form');
    function fillStudents() {
      var c = view.querySelector('#a-cls').value, d = view.querySelector('#a-div').value;
      students(c, d).then(function (list) {
        view.querySelector('#a-stu').innerHTML = list.length ? opts(list.map(function (s) { return [s.id, (s.roll_no ? s.roll_no + '. ' : '') + s.name]; })) : '<option value="">No students in this class</option>';
      });
    }
    view.querySelector('#a-cls').addEventListener('change', fillStudents);
    view.querySelector('#a-div').addEventListener('change', fillStudents);
    fillStudents();
    var cache = [];
    function renderList() {
      Promise.all([store.list('activities', { eq: { academic_year: YEAR } }), store.list('students', {})]).then(function (r) {
        var byId = {}; r[1].forEach(function (s) { byId[s.id] = s; });
        cache = r[0].filter(function (a) { return (!actFilter.category || a.category === actFilter.category) && (!actFilter.level || a.level === actFilter.level); })
          .sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); })
          .map(function (a) { a._s = byId[a.student_id]; return a; });
        var box = view.querySelector('#act-list');
        if (!cache.length) { box.innerHTML = '<div class="panel empty">No achievements match these filters.</div>'; return; }
        box.innerHTML = '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Student</th><th>Event</th><th>Item</th><th>Level</th><th>Result</th><th>Grade</th><th></th></tr></thead><tbody>' +
          cache.map(function (a) {
            return '<tr><td class="num">' + h(fmtDate(a.date)) + '</td><td>' + h(a._s ? a._s.name : '—') + '<br><span class="muted">' + h(classLabel(a._s)) + '</span></td><td>' + h(a.event) + '<br><span class="muted">' + h(a.category) + '</span></td><td>' + h(a.item) + '</td><td>' + h(a.level) + '</td><td><span class="pill accent">' + h(a.result) + '</span></td><td>' + h(a.grade) + '</td>' +
              '<td>' + (me.role === 'admin' ? '<button class="btn btn-danger btn-sm" data-del="' + h(a.id) + '">Delete</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
        box.querySelectorAll('[data-del]').forEach(function (b) {
          b.addEventListener('click', function () {
            if (b.getAttribute('data-confirm')) {
              store.remove('activities', b.getAttribute('data-del')).then(function () { toast('Achievement deleted'); renderList(); }).catch(function (ex) { toast(ex.message, true); });
            } else { b.setAttribute('data-confirm', '1'); b.textContent = 'Confirm delete'; }
          });
        });
      });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = view.querySelector('#act-err');
      var row = {
        student_id: view.querySelector('#a-stu').value, academic_year: YEAR, category: view.querySelector('#a-cat').value,
        event: view.querySelector('#a-event').value.trim(), item: view.querySelector('#a-item').value.trim(), level: view.querySelector('#a-level').value,
        result: view.querySelector('#a-result').value, grade: view.querySelector('#a-grade').value, date: view.querySelector('#a-date').value || null,
        remarks: view.querySelector('#a-rem').value.trim(), recorded_by: me.id
      };
      if (!row.student_id) { err.textContent = 'Choose a student.'; return; }
      if (!row.event) { err.textContent = 'Enter the event name.'; return; }
      err.textContent = '';
      store.insert('activities', row).then(function () {
        toast('Achievement added');
        view.querySelector('#a-item').value = ''; view.querySelector('#a-rem').value = '';
        renderList();
      }).catch(function (ex) { err.textContent = ex.message; });
    });
    view.querySelector('#fl-cat').addEventListener('change', function (e) { actFilter.category = e.target.value; renderList(); });
    view.querySelector('#fl-level').addEventListener('change', function (e) { actFilter.level = e.target.value; renderList(); });
    view.querySelector('#act-csv').addEventListener('click', function () {
      downloadCSV('activities-' + YEAR + '.csv', [['Date', 'Student', 'Class', 'Category', 'Event', 'Item', 'Level', 'Result', 'Grade', 'Remarks']].concat(cache.map(function (a) {
        return [a.date, a._s ? a._s.name : '', classLabel(a._s), a.category, a.event, a.item, a.level, a.result, a.grade, a.remarks];
      })));
    });
    renderList();
  };

  // ---------------------------------------------------------------- students
  VIEWS.students = function (view) {
    view.innerHTML =
      '<div class="page-head"><div><h1>Students</h1><p>The class register used by every other screen.</p></div><div class="actions" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost" id="bulk-open">Add a class list</button><button class="btn btn-primary" id="add-open">Add student</button></div></div>' +
      '<div class="filters">' + classFields() + '</div>' +
      '<section class="panel" id="stu-form-panel" hidden></section>' +
      '<section class="panel" id="bulk-panel" hidden><h2>Add a class list</h2><p class="muted">One student per line: <b>admission number, name, roll number</b>. They are added to the class and division selected above.</p>' +
      '<label for="bulk-text">Students</label><textarea id="bulk-text" rows="6" placeholder="14021, Anagha K, 1&#10;14022, Arjun P, 2"></textarea><p class="error" id="bulk-err"></p>' +
      '<div class="form-actions"><button class="btn btn-ghost" id="bulk-cancel">Cancel</button><button class="btn btn-primary" id="bulk-save">Add students</button></div></section>' +
      '<div id="stu-list"></div>';
    var formPanel = view.querySelector('#stu-form-panel'), bulk = view.querySelector('#bulk-panel');
    function showForm(s) {
      s = s || { class: sel.cls, division: sel.div, medium: 'Malayalam' };
      bulk.hidden = true; formPanel.hidden = false;
      formPanel.innerHTML = '<h2>' + (s.id ? 'Edit student' : 'Add student') + '</h2><form id="stu-form" novalidate><div class="form-grid">' +
        '<div><label for="s-adm">Admission number</label><input id="s-adm" required value="' + h(s.admission_no || '') + '"></div>' +
        '<div class="span-2"><label for="s-name">Full name</label><input id="s-name" required value="' + h(s.name || '') + '"></div>' +
        '<div><label for="s-cls">Class</label><select id="s-cls">' + opts(CLASSES, s.class) + '</select></div>' +
        '<div><label for="s-div">Division</label><select id="s-div">' + opts(DIVISIONS, s.division) + '</select></div>' +
        '<div><label for="s-roll">Roll number</label><input id="s-roll" type="number" min="1" value="' + h(s.roll_no || '') + '"></div>' +
        '<div><label for="s-med">Medium</label><select id="s-med">' + opts(['Malayalam', 'English'], s.medium) + '</select></div>' +
        '<div><label for="s-gen">Gender</label><select id="s-gen">' + opts(['Female', 'Male', 'Other'], s.gender, 'Not specified') + '</select></div>' +
        '<div><label for="s-gname">Parent / guardian</label><input id="s-gname" value="' + h(s.guardian_name || '') + '"></div>' +
        '<div><label for="s-gph">Guardian phone</label><input id="s-gph" type="tel" value="' + h(s.guardian_phone || '') + '"></div>' +
        '</div><p class="error" id="s-err"></p><div class="form-actions">' +
        (s.id && me.role === 'admin' ? '<button type="button" class="btn btn-danger" id="s-remove">Remove from roll</button>' : '') +
        '<button type="button" class="btn btn-ghost" id="s-cancel">Cancel</button><button class="btn btn-primary" type="submit">' + (s.id ? 'Save changes' : 'Add student') + '</button></div></form>';
      formPanel.querySelector('#s-cancel').addEventListener('click', function () { formPanel.hidden = true; });
      var rm = formPanel.querySelector('#s-remove');
      if (rm) rm.addEventListener('click', function () {
        if (!rm.getAttribute('data-confirm')) { rm.setAttribute('data-confirm', '1'); rm.textContent = 'Confirm: remove ' + s.name; return; }
        store.update('students', s.id, { active: false }).then(function () { toast(s.name + ' removed from the roll. Past records are kept.'); formPanel.hidden = true; load(); });
      });
      formPanel.querySelector('#stu-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var row = {
          admission_no: formPanel.querySelector('#s-adm').value.trim(), name: formPanel.querySelector('#s-name').value.trim(),
          class: formPanel.querySelector('#s-cls').value, division: formPanel.querySelector('#s-div').value,
          roll_no: num(formPanel.querySelector('#s-roll').value), medium: formPanel.querySelector('#s-med').value,
          gender: formPanel.querySelector('#s-gen').value || null, guardian_name: formPanel.querySelector('#s-gname').value.trim(),
          guardian_phone: formPanel.querySelector('#s-gph').value.trim(), active: true
        };
        var err = formPanel.querySelector('#s-err');
        if (!row.admission_no || !row.name) { err.textContent = 'Admission number and name are required.'; return; }
        store.list('students', { eq: { admission_no: row.admission_no } }).then(function (dup) {
          if (dup.some(function (d) { return d.id !== s.id; })) throw new Error('Admission number ' + row.admission_no + ' is already used by ' + dup[0].name + '.');
          return s.id ? store.update('students', s.id, row) : store.insert('students', row);
        }).then(function () {
          toast(s.id ? 'Student updated' : 'Student added'); sel.cls = row.class; sel.div = row.division;
          formPanel.hidden = true; view.querySelector('#f-cls').value = sel.cls; view.querySelector('#f-div').value = sel.div; load();
        }).catch(function (ex) { err.textContent = ex.message; });
      });
      formPanel.querySelector('#s-adm').focus();
    }
    var current = [];
    function load() {
      var box = view.querySelector('#stu-list');
      students(sel.cls, sel.div).then(function (list) {
        current = list;
        if (!list.length) { box.innerHTML = '<div class="panel empty">No students in ' + h(className(sel.cls)) + ' ' + h(sel.div) + '. Use <b>Add student</b> or <b>Add a class list</b>.</div>'; return; }
        box.innerHTML = '<p class="muted">' + list.length + ' students in ' + h(className(sel.cls)) + ' ' + h(sel.div) + '</p><div class="table-wrap"><table><thead><tr><th class="num">Roll</th><th>Adm. no</th><th>Name</th><th>Medium</th><th>Gender</th><th>Guardian phone</th><th></th></tr></thead><tbody>' +
          list.map(function (s, i) {
            return '<tr><td class="num">' + h(s.roll_no || '') + '</td><td class="num">' + h(s.admission_no) + '</td><td>' + h(s.name) + '</td><td>' + h(s.medium) + '</td><td>' + h(s.gender || '') + '</td><td class="num">' + h(s.guardian_phone || '') + '</td><td><button class="btn btn-ghost btn-sm" data-edit="' + i + '">Edit</button></td></tr>';
          }).join('') + '</tbody></table></div>';
        box.querySelectorAll('[data-edit]').forEach(function (b) { b.addEventListener('click', function () { showForm(current[+b.getAttribute('data-edit')]); }); });
      });
    }
    view.querySelector('#add-open').addEventListener('click', function () { showForm(); });
    view.querySelector('#bulk-open').addEventListener('click', function () { formPanel.hidden = true; bulk.hidden = false; view.querySelector('#bulk-text').focus(); });
    view.querySelector('#bulk-cancel').addEventListener('click', function () { bulk.hidden = true; });
    view.querySelector('#bulk-save').addEventListener('click', function () {
      var err = view.querySelector('#bulk-err'), lines = view.querySelector('#bulk-text').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      var rows = [], bad = [];
      lines.forEach(function (l, i) {
        var p = l.split(/\t|,/).map(function (x) { return x.trim(); });
        if (p.length < 2 || !p[0] || !p[1]) bad.push(i + 1);
        else rows.push({ admission_no: p[0], name: p[1], roll_no: num(p[2]), class: sel.cls, division: sel.div, medium: 'Malayalam', active: true });
      });
      if (!rows.length) { err.textContent = 'Paste at least one line in the form: admission number, name, roll number.'; return; }
      if (bad.length) { err.textContent = 'Lines ' + bad.join(', ') + ' need an admission number and a name.'; return; }
      store.list('students', { in: ['admission_no', rows.map(function (r) { return r.admission_no; })] }).then(function (dup) {
        if (dup.length) throw new Error('These admission numbers already exist: ' + dup.map(function (d) { return d.admission_no; }).join(', '));
        return rows.reduce(function (pr, r) { return pr.then(function () { return store.insert('students', r); }); }, Promise.resolve());
      }).then(function () { toast(rows.length + ' students added to ' + className(sel.cls) + ' ' + sel.div); bulk.hidden = true; view.querySelector('#bulk-text').value = ''; err.textContent = ''; load(); })
        .catch(function (ex) { err.textContent = ex.message; });
    });
    bindClassFields(view, load);
    load();
  };

  // ---------------------------------------------------------------- reports
  var repState = { tab: 'student', studentId: '', month: todayISO().slice(0, 7) };
  VIEWS.reports = function (view) {
    view.innerHTML =
      '<div class="page-head"><div><h1>Reports</h1><p>Progress for one student, or monthly attendance for a whole class.</p></div>' +
      '<div class="filters" style="margin:0;padding:6px" role="group" aria-label="Report type"><button class="btn btn-sm" id="t-student">Student report</button><button class="btn btn-sm" id="t-class">Class attendance</button></div></div>' +
      '<div class="filters">' + classFields() + '<div class="field" id="pick"></div></div><div id="rep-body"></div>';
    var pick = view.querySelector('#pick'), body = view.querySelector('#rep-body');
    function tabs() {
      ['student', 'class'].forEach(function (t) {
        var b = view.querySelector('#t-' + t);
        b.className = 'btn btn-sm ' + (repState.tab === t ? 'btn-primary' : 'btn-ghost');
        b.setAttribute('aria-pressed', repState.tab === t ? 'true' : 'false');
      });
    }
    function setup() {
      tabs();
      if (repState.tab === 'class') {
        pick.innerHTML = '<label for="r-month">Month</label><input type="month" id="r-month" value="' + h(repState.month) + '">';
        pick.querySelector('#r-month').addEventListener('change', function (e) { repState.month = e.target.value; classReport(); });
        classReport();
      } else {
        students(sel.cls, sel.div).then(function (list) {
          if (!list.some(function (s) { return s.id === repState.studentId; })) repState.studentId = list[0] ? list[0].id : '';
          pick.innerHTML = '<label for="r-stu">Student</label><select id="r-stu">' + (list.length ? opts(list.map(function (s) { return [s.id, (s.roll_no ? s.roll_no + '. ' : '') + s.name]; }), repState.studentId) : '<option value="">No students</option>') + '</select>';
          pick.querySelector('#r-stu').addEventListener('change', function (e) { repState.studentId = e.target.value; studentReport(list); });
          studentReport(list);
        });
      }
    }
    function studentReport(list) {
      var s = list.filter(function (x) { return x.id === repState.studentId; })[0];
      if (!s) { body.innerHTML = '<div class="panel">' + noStudents() + '</div>'; return; }
      body.innerHTML = '<p class="muted">Loading…</p>';
      var q = { eq: { student_id: s.id } };
      Promise.all([store.list('attendance', q), store.list('exam_results', { eq: { student_id: s.id, academic_year: YEAR } }), store.list('assessments', { eq: { student_id: s.id, academic_year: YEAR } }), store.list('activities', { eq: { student_id: s.id, academic_year: YEAR } })]).then(function (r) {
        var att = r[0], ex = r[1], ce = r[2], acts = r[3];
        var c = { present: 0, absent: 0, half_day: 0, late: 0 };
        att.forEach(function (a) { c[a.status]++; });
        var days = att.length, attended = c.present + c.late + c.half_day * 0.5, ap = pct(attended, days);
        var byExam = {}; ex.forEach(function (e) { (byExam[e.exam] = byExam[e.exam] || []).push(e); });
        var ceSub = {}; ce.forEach(function (a) { var x = ceSub[a.subject] = ceSub[a.subject] || { got: 0, max: 0, n: 0 }; if (a.marks != null) { x.got += +a.marks; x.max += +a.max_marks; x.n++; } });
        var absences = att.filter(function (a) { return a.status !== 'present'; }).sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 8);
        body.innerHTML =
          '<section class="panel"><div class="report-head"><div><h2 style="margin:0">' + h(s.name) + '</h2><span class="meta">' + h(classLabel(s)) + ' · Roll ' + h(s.roll_no || '—') + ' · Adm. no ' + h(s.admission_no) + ' · ' + h(s.medium) + ' medium</span></div></div></section>' +
          '<div class="stats"><div><b>' + (days ? ap + '%' : '—') + '</b><span>Attendance (' + days + ' days marked)</span></div><div><b>' + c.absent + '</b><span>Days absent</span></div><div><b>' + (c.half_day + c.late) + '</b><span>Half days / late</span></div><div><b>' + acts.length + '</b><span>Achievements</span></div></div>' +
          (days && ap < 75 ? '<p class="pill bad" style="margin-bottom:16px">Attendance below 75%. Inform the parent.</p>' : '') +
          '<div class="grid-2"><section class="panel"><h3>Exam results</h3>' +
          (Object.keys(byExam).length ? EXAMS.filter(function (e) { return byExam[e]; }).map(function (e) {
            var rows = byExam[e], got = 0, max = 0;
            rows.forEach(function (x) { if (x.marks != null) { got += +x.marks; max += +x.max_marks; } });
            return '<h4 style="margin:12px 0 6px">' + h(e) + ' <span class="pill accent">' + (max ? pct(got, max) + '% · ' + grade(got, max) : '') + '</span></h4><div class="table-wrap"><table><tbody>' +
              rows.map(function (x) { return '<tr><td>' + h(x.subject) + '</td><td class="num">' + h(x.marks == null ? '—' : x.marks) + ' / ' + h(x.max_marks) + '</td><td><span class="pill">' + h(x.grade || '') + '</span></td></tr>'; }).join('') + '</tbody></table></div>';
          }).join('') : '<p class="muted">No exam marks yet.</p>') +
          '</section><section class="panel"><h3>Continuous evaluation</h3>' +
          (Object.keys(ceSub).length ? '<ul class="list">' + Object.keys(ceSub).map(function (k) { var x = ceSub[k]; return '<li><span>' + h(k) + ' <span class="muted">(' + x.n + ' entries)</span></span><span class="num">' + x.got + ' / ' + x.max + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">No evaluation marks yet.</p>') +
          '<h3 style="margin-top:18px">Recent absences and late arrivals</h3>' +
          (absences.length ? '<ul class="list">' + absences.map(function (a) { return '<li><span>' + h(fmtDate(a.date)) + (a.reason ? ' <span class="muted">' + h(a.reason) + '</span>' : '') + '</span><span class="pill ' + STATUS_TONE[a.status] + '">' + STATUS[a.status] + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">None recorded.</p>') +
          '</section></div>' +
          '<section class="panel"><h3>Activities &amp; achievements</h3>' +
          (acts.length ? '<ul class="list">' + acts.map(function (a) { return '<li><span><b>' + h(a.item || a.event) + '</b> <span class="muted">' + h(a.event) + ', ' + h(a.level) + ', ' + h(fmtDate(a.date)) + '</span></span><span class="pill accent">' + h(a.result) + (a.grade && a.grade !== 'No grade' ? ' · ' + h(a.grade) + ' grade' : '') + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">No activities recorded this year.</p>') + '</section>';
      }).catch(function (ex) { body.innerHTML = '<div class="panel">' + h(ex.message) + '</div>'; });
    }
    function classReport() {
      body.innerHTML = '<p class="muted">Loading…</p>';
      var m = repState.month, start = m + '-01', end = m + '-31';
      students(sel.cls, sel.div).then(function (list) {
        if (!list.length) { body.innerHTML = '<div class="panel">' + noStudents() + '</div>'; return; }
        return store.list('attendance', { gte: ['date', start], lte: ['date', end], in: ['student_id', list.map(function (s) { return s.id; })] }).then(function (att) {
          var dates = {}, per = {};
          att.forEach(function (a) { dates[a.date] = 1; var p = per[a.student_id] = per[a.student_id] || { present: 0, absent: 0, half_day: 0, late: 0 }; p[a.status]++; });
          var nDays = Object.keys(dates).length;
          var rows = list.map(function (s) {
            var p = per[s.id] || { present: 0, absent: 0, half_day: 0, late: 0 }, marked = p.present + p.absent + p.half_day + p.late;
            return { s: s, p: p, marked: marked, pc: pct(p.present + p.late + p.half_day * 0.5, marked) };
          });
          var low = rows.filter(function (r) { return r.marked && r.pc < 75; }).length;
          var monthName = new Date(start + 'T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
          body.innerHTML = '<div class="summary-row"><span class="pill num">' + nDays + ' working days marked in ' + h(monthName) + '</span>' + (low ? '<span class="pill bad num">' + low + ' below 75%</span>' : '') + '<button class="btn btn-ghost btn-sm" id="cls-csv">Download CSV</button></div>' +
            (nDays ? '<div class="table-wrap"><table><thead><tr><th class="num">Roll</th><th>Name</th><th class="num">Present</th><th class="num">Absent</th><th class="num">Half day</th><th class="num">Late</th><th class="num">%</th><th style="width:22%"></th></tr></thead><tbody>' +
              rows.map(function (r) {
                return '<tr><td class="num">' + h(r.s.roll_no || '') + '</td><td>' + h(r.s.name) + '</td><td class="num">' + r.p.present + '</td><td class="num">' + r.p.absent + '</td><td class="num">' + r.p.half_day + '</td><td class="num">' + r.p.late + '</td><td class="num">' + (r.marked ? '<span class="pill ' + (r.pc < 75 ? 'bad' : 'ok') + '">' + r.pc + '</span>' : '—') + '</td><td><div class="bar" aria-hidden="true"><i style="width:' + r.pc + '%"></i></div></td></tr>';
              }).join('') + '</tbody></table></div>' : '<div class="panel empty">No attendance recorded for this class in ' + h(monthName) + '.</div>');
          body.querySelector('#cls-csv').addEventListener('click', function () {
            downloadCSV('attendance-' + sel.cls + sel.div + '-' + m + '.csv', [['Roll', 'Name', 'Present', 'Absent', 'Half day', 'Late', 'Days marked', '%']].concat(rows.map(function (r) { return [r.s.roll_no, r.s.name, r.p.present, r.p.absent, r.p.half_day, r.p.late, r.marked, r.pc]; })));
          });
        });
      }).catch(function (ex) { body.innerHTML = '<div class="panel">' + h(ex.message) + '</div>'; });
    }
    view.querySelector('#t-student').addEventListener('click', function () { repState.tab = 'student'; setup(); });
    view.querySelector('#t-class').addEventListener('click', function () { repState.tab = 'class'; setup(); });
    bindClassFields(view, setup);
    setup();
  };

  // ---------------------------------------------------------------- staff
  VIEWS.staff = function (view) {
    return store.list('staff', {}).then(function (list) {
      view.innerHTML = '<div class="page-head"><div><h1>Staff</h1><p>Who can sign in to this portal.</p></div></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Classes</th><th>Status</th></tr></thead><tbody>' +
        list.map(function (s) { return '<tr><td>' + h(s.name) + '</td><td>' + h(s.email) + '</td><td>' + (s.role === 'admin' ? 'Admin' : 'Teacher') + '</td><td>' + h(s.classes || '—') + '</td><td><span class="pill ' + (s.active ? 'ok' : '') + '">' + (s.active ? 'Active' : 'Inactive') + '</span></td></tr>'; }).join('') +
        '</tbody></table></div>' +
        '<section class="panel" style="margin-top:16px"><h2>Adding or removing staff</h2>' +
        (LIVE
          ? '<p>Staff accounts are managed by the admin in the Supabase dashboard, so nobody can sign themselves up.</p><ol><li>Authentication → Users → <b>Invite user</b> with the teacher\'s email.</li><li>In the SQL editor, add their profile to the <code>staff</code> table with their role and classes (see <code>portal/supabase/schema.sql</code>).</li><li>To remove access, set <code>active</code> to false for that staff row.</li></ol>'
          : '<p>In demo mode there are two fixed sample logins. When the school connects its own Supabase project, the HM or Principal invites each teacher by email. See <code>portal/supabase/schema.sql</code> and the README.</p>' +
          (me.role === 'admin' ? '<div class="form-actions" style="justify-content:flex-start"><button class="btn btn-danger" id="reset-demo">Reset demo data</button></div>' : '')) +
        '</section>';
      var rd = view.querySelector('#reset-demo');
      if (rd) rd.addEventListener('click', function () {
        if (!rd.getAttribute('data-confirm')) { rd.setAttribute('data-confirm', '1'); rd.textContent = 'Confirm: reset all demo data'; return; }
        store.resetDemo();
      });
    });
  };

  // ---------------------------------------------------------------- start
  store.current().then(function (p) {
    if (p) { me = p; setDefaultClass(); renderApp(); } else renderLogin();
  }).catch(function (ex) { renderLogin(ex.message); });
})();
