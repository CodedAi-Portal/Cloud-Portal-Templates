// Shared helpers for every page. No libraries: plain fetch calls to Supabase.

const store = {
  get() { try { return JSON.parse(localStorage.getItem("cp_session") || "null"); } catch { return null; } },
  set(s) { try { localStorage.setItem("cp_session", JSON.stringify(s)); } catch { /* private mode */ } },
  clear() { try { localStorage.removeItem("cp_session"); } catch { /* ignore */ } },
};

let _cfg = null;
async function getConfig() {
  if (!_cfg) {
    const res = await fetch("/api/config", { cache: "no-store" });
    if (!res.ok) throw new Error("Could not reach the portal's config.");
    _cfg = await res.json();
  }
  return _cfg;
}

function friendly(d) {
  const msg = d.msg || d.error_description || d.message || d.error || "Something went wrong.";
  if (/invalid login/i.test(msg)) return "That email and password don't match.";
  if (/signups? not allowed|signup.*disabled/i.test(msg)) return "New accounts are switched off for this portal. Sign in with your existing account.";
  if (/already registered/i.test(msg)) return "That email already has an account. Try signing in.";
  if (/password should be/i.test(msg)) return "Choose a longer password (at least 8 characters).";
  return msg;
}

async function authCall(path, body) {
  const c = await getConfig();
  const res = await fetch(`${c.supabaseUrl}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: c.supabaseAnonKey, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(friendly(d));
  return d;
}

function saveSession(d) {
  store.set({
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
  });
}

async function signIn(email, password) {
  saveSession(await authCall("token?grant_type=password", { email, password }));
}

async function signUp(email, password) {
  const d = await authCall("signup", { email, password });
  if (d.access_token) saveSession(d);
  else throw new Error("Check your email to confirm your account, then sign in.");
}

// Returns a valid access token, refreshing it if needed, or null if signed out.
async function token() {
  const s = store.get();
  if (!s) return null;
  if (s.expires_at - 60 < Date.now() / 1000) {
    try { saveSession(await authCall("token?grant_type=refresh_token", { refresh_token: s.refresh_token })); }
    catch { store.clear(); return null; }
  }
  return store.get().access_token;
}

// Talk to the database as the signed-in person (row level security applies).
async function db(path, opts = {}) {
  const c = await getConfig();
  const t = await token();
  if (!t) throw new Error("signed-out");
  const res = await fetch(`${c.supabaseUrl}/rest/v1/${path}`, {
    ...opts,
    headers: { apikey: c.supabaseAnonKey, Authorization: `Bearer ${t}`, "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403)
      throw new Error(`Supabase is refusing access to your tables (${res.status}). Run the permission lines at the end of schema.sql in the Supabase SQL Editor, or sign out and in again.`);
    throw new Error(`Database error (${res.status}). Has schema.sql been run in Supabase?`);
  }
  const body = await res.text();
  return body ? JSON.parse(body) : null;
}

function signOut() { store.clear(); location.href = "/"; }
