/* api.js - small helper so your pages can talk to the PHP files.
   Put <script src="api.js"></script> in any page that needs the backend. */
const API_FOLDER ='';  // folder that holds the PHP files, relative to the page

const api = {
  // api.get('users.php', {q:'python'})  -> reads data
  async get(file, params = {}) {
    const url = API_FOLDER + file + '?' + new URLSearchParams(params);
    return handle(await fetch(url, { credentials: 'same-origin' }));
  },
  // api.post('login.php', {email, password})  or  api.post('signup.php', formDataObject)
  async post(file, data = {}) {
    const body = data instanceof FormData ? data : toFormData(data);
    return handle(await fetch(API_FOLDER + file, { method: 'POST', body, credentials: 'same-origin' }));
  }
};
function toFormData(obj) { const fd = new FormData(); for (const k in obj) fd.append(k, obj[k]); return fd; }
async function handle(res) {
  const json = await res.json().catch(() => ({ ok: false, error: 'Server error' }));
  if (res.status === 401 && !location.pathname.endsWith('login.html')) location.href = 'login.html';  // not logged in
  return json;
}
// Use on every logged-in page:  const me = await requireUser();
async function requireUser() {
  const r = await api.get('me.php');
  if (!r.ok) { location.href = 'login.html'; return null; }
  return r;
}
async function logoutUser() { await api.post('logout.php'); location.href = 'index.html'; }
