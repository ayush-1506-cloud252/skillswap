/* ===== SkillSwap shared helpers =====
   This file is the "fake backend". It saves data in the browser (localStorage)
   so every page can share users, requests and sessions.
   Later you can replace these functions with real server calls. */

// LS = small helper to read/write data in localStorage as JSON
const LS = {
  get(k, d){ try{ const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; }catch(e){ return d; } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
};
// esc = makes text safe before showing it in HTML (stops code injection)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const todayStr = () => new Date(Date.now() - new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);

// Demo people so the Explore page is not empty
const SEED = [
  {email:'priya@demo.com', name:'Priya Sharma', city:'Delhi', bio:'UI/UX designer who loves clean, simple interfaces.', skills:[{name:'UI/UX Design',level:'Expert'},{name:'Graphic Design',level:'Advanced'}], learn:['Web Development','Python Programming'], rating:4.9, reviews:18},
  {email:'rahul@demo.com', name:'Rahul Verma', city:'Noida', bio:'React developer. Happy to teach web basics.', skills:[{name:'Web Development',level:'Advanced'},{name:'Python Programming',level:'Intermediate'}], learn:['UI/UX Design','Video Editing'], rating:4.7, reviews:12},
  {email:'ananya@demo.com', name:'Ananya Gupta', city:'Gurugram', bio:'Data science student, loves charts.', skills:[{name:'Data Science',level:'Advanced'},{name:'Python Programming',level:'Expert'}], learn:['Digital Marketing','Communication'], rating:4.8, reviews:9},
  {email:'karan@demo.com', name:'Karan Mehta', city:'Delhi', bio:'Video editor and YouTube creator.', skills:[{name:'Video Editing',level:'Expert'},{name:'Graphic Design',level:'Intermediate'}], learn:['Web Development','Data Science'], rating:4.6, reviews:7},
  {email:'sneha@demo.com', name:'Sneha Iyer', city:'Mumbai', bio:'Marketer who runs small brand campaigns.', skills:[{name:'Digital Marketing',level:'Expert'},{name:'Communication',level:'Advanced'}], learn:['Video Editing','UI/UX Design'], rating:4.9, reviews:21},
  {email:'arjun@demo.com', name:'Arjun Nair', city:'Pune', bio:'Public speaking coach and debater.', skills:[{name:'Communication',level:'Expert'}], learn:['Python Programming','Graphic Design'], rating:4.5, reviews:5},
  {email:'meera@demo.com', name:'Meera Joshi', city:'Jaipur', bio:'Frontend learner turned mentor.', skills:[{name:'Web Development',level:'Intermediate'},{name:'Graphic Design',level:'Advanced'}], learn:['Data Science','Digital Marketing'], rating:4.4, reviews:6}
];

// ----- Users -----
function users(){
  let u = LS.get('ss_users', []);
  if(!LS.get('ss_seeded', false)){            // add demo people only once
    SEED.forEach(s => { if(!u.some(x => x.email === s.email)) u.push(s); });
    LS.set('ss_users', u); LS.set('ss_seeded', true);
  }
  return u;
}
const findUser = email => users().find(x => x.email === email);
function saveUser(u){
  const all = users(), i = all.findIndex(x => x.email === u.email);
  i >= 0 ? all[i] = u : all.push(u);
  LS.set('ss_users', all);
}
const me = () => findUser(LS.get('ss_current', null)) || null;
function requireLogin(){ const u = me(); if(!u) location.href = 'login.html'; return u; }   // kick out visitors who are not logged in
function logout(){ localStorage.removeItem('ss_current'); location.href = 'index.html'; }

// ----- Requests & sessions -----
const reqs = () => LS.get('ss_requests', []);
const saveReqs = r => LS.set('ss_requests', r);
const sessions = () => LS.get('ss_sessions', []);
const saveSessions = s => LS.set('ss_sessions', s);

// Give every new user 2 demo requests so the Requests page has something to show
function ensureDemo(u){
  const key = 'ss_demo_' + u.email;
  if(LS.get(key, false)) return;
  const r = reqs();
  r.push({id:uid(), from:'priya@demo.com', to:u.email, offer:'UI/UX Design', want:'Web Development', msg:'Hi! I can teach you design if you can teach me web basics.', status:'pending', date:todayStr()});
  r.push({id:uid(), from:'rahul@demo.com', to:u.email, offer:'Web Development', want:'Graphic Design', msg:'Hello! Want to swap skills?', status:'pending', date:todayStr()});
  saveReqs(r); LS.set(key, true);
}

// ----- Small UI helpers -----
const initials = n => String(n||'?').split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase();
const avatar = (u, size='md') => u.photo ? `<img class="av av-${size}" src="${u.photo}" alt="">` : `<div class="av av-${size}">${esc(initials(u.name))}</div>`;
const skillNames = u => (u.skills||[]).map(s => s.name);

// Match % : do I want what they teach? do they want what I teach?
function matchScore(a, b){
  const low = s => s.toLowerCase();
  const aLearn = (a.learn||[]).map(low), bTeach = skillNames(b).map(low);
  const bLearn = (b.learn||[]).map(low), aTeach = skillNames(a).map(low);
  const x = aLearn.length ? aLearn.filter(s => bTeach.includes(s)).length / aLearn.length : 0;
  const y = bLearn.length ? bLearn.filter(s => aTeach.includes(s)).length / bLearn.length : 0;
  return Math.round(40 + 60 * (x + y) / 2);
}

function toast(msg){
  let box = document.getElementById('toastBox');
  if(!box){ box = document.createElement('div'); box.id = 'toastBox'; box.className = 'toast-container position-fixed top-0 end-0 p-3'; box.style.cssText = 'z-index:3000;margin-top:70px'; document.body.appendChild(box); }
  const el = document.createElement('div');
  el.className = 'toast align-items-center text-bg-success border-0';
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(msg)}</div><button class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div>`;
  box.appendChild(el);
  new bootstrap.Toast(el, {delay:2800}).show();
}

// Top bar shared by all logged-in pages
function renderNav(active){
  const u = requireLogin(); if(!u) return null;
  ensureDemo(u);
  const pend = reqs().filter(r => r.to === u.email && r.status === 'pending').length;
  const items = [['dashboard','Dashboard'],['explore','Explore'],['requests','Requests'],['sessions','Sessions'],['profile','Profile']];
  const links = items.map(([k,t]) => `<li class="nav-item"><a class="nav-link ${k===active?'active':''}" href="${k}.html">${t}${k==='requests'&&pend ? ` <span class="badge rounded-pill" style="background:var(--primary)">${pend}</span>`:''}</a></li>`).join('');
  document.getElementById('appNav').innerHTML = `
  <nav class="navbar navbar-expand-lg fixed-top scrolled"><div class="container">
    <a class="navbar-brand brand" href="dashboard.html"><span class="brand-icon"><i class="bi bi-arrow-left-right"></i></span>SkillSwap</a>
    <button class="navbar-toggler border-0" data-bs-toggle="collapse" data-bs-target="#appMenu"><i class="bi bi-list fs-2"></i></button>
    <div class="collapse navbar-collapse" id="appMenu">
      <ul class="navbar-nav mx-auto">${links}</ul>
      <div class="dropdown"><a href="#" class="d-flex align-items-center gap-2 text-decoration-none text-dark" data-bs-toggle="dropdown">${avatar(u,'sm')}<strong>${esc(u.name.split(' ')[0])}</strong></a>
        <ul class="dropdown-menu dropdown-menu-end"><li><a class="dropdown-item" href="profile.html">My profile</a></li><li><a class="dropdown-item text-danger" href="#" onclick="logout()">Logout</a></li></ul></div>
    </div></div></nav>`;
  return u;
}
