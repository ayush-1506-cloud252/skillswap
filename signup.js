const $ = id => document.getElementById(id);
const MAX = 2 * 1024 * 1024;                       // 2 MB
const levels = ['Beginner','Basic','Intermediate','Advanced','Expert'];

/* ---------- Profile picture preview ---------- */
$('photo').addEventListener('change', e => {
  const f = e.target.files[0];
  if (!f) return;
  const ok = /^image\/(png|jpeg|webp)$/.test(f.type) && f.size <= MAX;
  e.target.classList.toggle('is-invalid', !ok);
  $('photoErr').textContent = 'Choose a JPG/PNG/WEBP image under 2 MB.';
  if (!ok) { e.target.value = ''; return; }
  const url = URL.createObjectURL(f);
  $('avatarBox').innerHTML = '<img src="' + url + '" alt="Profile preview">';
});

/* ---------- Marksheet file check ---------- */
document.querySelectorAll('.marksheet').forEach(inp => inp.addEventListener('change', () => {
  const f = inp.files[0];
  const bad = f && (f.size > MAX || !/(pdf|png|jpeg)$/.test(f.type));
  inp.classList.toggle('is-invalid', !!bad);
  inp.nextElementSibling.nextElementSibling.textContent = 'Upload a PDF, JPG or PNG under 2 MB.';
  if (bad) inp.value = '';
}));

/* ---------- Repeatable rows: skills ---------- */
function addSkill() {
  const row = document.createElement('div');
  row.className = 'repeat-row skill-row';
  row.innerHTML = `
    <button type="button" class="remove-btn" title="Remove"><i class="bi bi-x-lg"></i></button>
    <div class="row g-3">
      <div class="col-md-6"><label class="form-label">Skill name</label>
        <input type="text" class="form-control s-name" placeholder="e.g. Web Development"></div>
      <div class="col-md-6"><label class="form-label">Proficiency: <span class="level-badge">Intermediate</span></label>
        <input type="range" class="form-range s-level" min="1" max="5" value="3"></div>
      <div class="col-12"><label class="form-label">Short description (optional)</label>
        <input type="text" class="form-control s-desc" placeholder="What can you teach?"></div>
    </div>`;
  row.querySelector('.s-level').addEventListener('input', e =>
    row.querySelector('.level-badge').textContent = levels[e.target.value - 1]);
  $('skillList').appendChild(row);
}
/* ---------- Repeatable rows: experience ---------- */
function addExp() {
  const row = document.createElement('div');
  row.className = 'repeat-row exp-row';
  row.innerHTML = `
    <button type="button" class="remove-btn" title="Remove"><i class="bi bi-x-lg"></i></button>
    <div class="row g-3">
      <div class="col-md-6"><label class="form-label">Role / Title</label>
        <input type="text" class="form-control e-title" placeholder="e.g. Web Intern"></div>
      <div class="col-md-6"><label class="form-label">Company / Organisation</label>
        <input type="text" class="form-control e-org" placeholder="Company name"></div>
      <div class="col-md-6"><label class="form-label">Duration</label>
        <input type="text" class="form-control e-dur" placeholder="e.g. Jun 2025 – Aug 2025"></div>
      <div class="col-md-6"><label class="form-label">Description</label>
        <input type="text" class="form-control e-desc" placeholder="What did you do?"></div>
    </div>`;
  $('expList').appendChild(row);
}
$('addSkill').onclick = addSkill;
$('addExp').onclick = addExp;
document.addEventListener('click', e => {           // remove buttons
  const b = e.target.closest('.remove-btn');
  if (b) b.parentElement.remove();
});
$('fresher').addEventListener('change', e => $('expWrap').classList.toggle('d-none', e.target.checked));
addSkill(); addExp();                                // start with one row each

/* ---------- Validation + submit ---------- */
const mark = (el, valid) => { el.classList.toggle('is-invalid', !valid); return valid; };

$('signupForm').addEventListener('submit', e => {
  e.preventDefault();
  let ok = true;
  ok = mark($('name'),  $('name').value.trim().length >= 2) && ok;
  ok = mark($('email'), /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('email').value)) && ok;
  ok = mark($('pass'),  $('pass').value.length >= 6) && ok;
  ok = mark($('pass2'), $('pass2').value === $('pass').value && $('pass2').value !== '') && ok;
  ['marks10','marks12'].forEach(id => {
    const v = parseFloat($(id).value);
    ok = mark($(id), !isNaN(v) && v >= 0 && v <= 100) && ok;
  });
  const skills = [...document.querySelectorAll('.skill-row')]
    .map(r => ({ name: r.querySelector('.s-name').value.trim(),
                 level: levels[r.querySelector('.s-level').value - 1],
                 description: r.querySelector('.s-desc').value.trim() }))
    .filter(s => s.name);
  $('skillErr').classList.toggle('d-none', skills.length > 0);
  ok = skills.length > 0 && ok;
  ok = mark($('terms'), $('terms').checked) && ok;

  if (!ok) {
    const first = document.querySelector('.is-invalid, #skillErr:not(.d-none)');
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const data = {
    name: $('name').value.trim(), email: $('email').value.trim(),
    photo: $('photo').files[0] ? $('photo').files[0].name : null,
    class10: { school: $('school10').value, board: $('board10').value, year: $('year10').value,
               marks: $('marks10').value, file: $('file10').files[0]?.name || null },
    class12: { school: $('school12').value, stream: $('stream12').value, year: $('year12').value,
               marks: $('marks12').value, file: $('file12').files[0]?.name || null },
    skills,
    experience: $('fresher').checked ? [] : [...document.querySelectorAll('.exp-row')]
      .map(r => ({ title: r.querySelector('.e-title').value.trim(), org: r.querySelector('.e-org').value.trim(),
                   duration: r.querySelector('.e-dur').value.trim(), description: r.querySelector('.e-desc').value.trim() }))
      .filter(x => x.title || x.org)
  };
    const fd = new FormData();
  fd.append('name', data.name);
  fd.append('email', data.email);
  fd.append('password', $('pass').value);
  fd.append('school10', $('school10').value);
  fd.append('board10', $('board10').value);
  fd.append('year10', $('year10').value);
  fd.append('marks10', $('marks10').value);
  fd.append('school12', $('school12').value);
  fd.append('stream12', $('stream12').value);
  fd.append('year12', $('year12').value);
  fd.append('marks12', $('marks12').value);
  fd.append('skills', JSON.stringify(data.skills));
  fd.append('experience', JSON.stringify(data.experience));
  if ($('photo').files[0])  fd.append('photo',  $('photo').files[0]);
  if ($('file10').files[0]) fd.append('file10', $('file10').files[0]);
  if ($('file12').files[0]) fd.append('file12', $('file12').files[0]);

  api.post('signup.php', fd).then(res => {
    if (!res.ok) { alert(res.error); return; }   // shows the problem, e.g. email already used
    if (window.parent !== window) {              // form is inside the popup
      window.parent.postMessage({ type: 'signup-success', name: res.name }, '*');
    } else {
      location.href = 'dashboard.html';
    }
  });
});