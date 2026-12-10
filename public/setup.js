(async function () {
  const list = document.getElementById("checks");
  const mk = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function row(ok, title, fix, extra) {
    const li = mk("li", ok ? "ok" : "bad");
    li.append(mk("strong", null, (ok ? "\u2713 " : "\u2717 ") + title));
    if (!ok && fix) li.append(mk("p", null, fix));
    if (extra && !ok) li.append(extra);
    list.append(li);
    return ok;
  }
  const NETLIFY = "In Netlify open your site, then Site configuration, then Environment variables. After changing one, open Deploys and choose Trigger deploy.";

  let cfg = null;
  try { cfg = await getConfig(); } catch { /* reported below */ }

  // 1. Supabase connected
  if (!row(!!(cfg && cfg.supabaseUrl && cfg.supabaseAnonKey), "Supabase is connected",
    "Add SUPABASE_URL and SUPABASE_ANON_KEY (both are in Supabase under Project Settings, then API). " + NETLIFY)) return;

  // 2. Database tables and search function
  const head = { apikey: cfg.supabaseAnonKey, "Content-Type": "application/json" };
  const bad = []; let keyRejected = false;
  try {
    for (const t of ["documents", "memories", "conversations", "messages"]) {
      const r = await fetch(`${cfg.supabaseUrl}/rest/v1/${t}?select=*&limit=1`, { headers: head });
      if (r.status === 401 || r.status === 403) keyRejected = true;
      else if (!r.ok) bad.push(t);
    }
    const f = await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/search_memories`, { method: "POST", headers: head, body: JSON.stringify({ q: "test", n: 1 }) });
    if (f.status === 401 || f.status === 403) keyRejected = true;
    else if (!f.ok) bad.push("search_memories");
  } catch { keyRejected = true; }

  if (keyRejected) {
    row(false, "Supabase accepts your key", "Supabase did not accept the SUPABASE_ANON_KEY, or the URL is wrong. Copy both again from Project Settings, then API. " + NETLIFY);
    return;
  }
  const copy = mk("button", "primary", "Copy the setup SQL");
  copy.type = "button";
  copy.onclick = async () => {
    try {
      const t = await (await fetch("schema.sql")).text();
      await navigator.clipboard.writeText(t);
      copy.textContent = "Copied. Paste it into the Supabase SQL Editor and tap Run.";
    } catch { copy.textContent = "Could not copy. Open schema.sql in your GitHub repo and copy it from there."; }
  };
  if (!row(bad.length === 0, "Database tables are created",
    "Open Supabase, choose SQL Editor, paste the setup SQL and tap Run. (Missing: " + bad.join(", ") + ".)", copy)) return;

  // 3. OpenAI key and model
  row(cfg.hasOpenAIKey, "OpenAI key is set", "Add OPENAI_API_KEY. Your key comes from your OpenAI account, and the account needs billing set up. " + NETLIFY);
  row(cfg.hasModel, "Model name is set", "Add OPENAI_MODEL with the model name you want to use. " + NETLIFY);

  // 4. Signed in, and the core files saved
  const t = await token();
  const link = mk("a", null, "Go to the sign-in page");
  link.href = "/";
  if (!row(!!t, "You are signed in", "Open the portal and sign in (or create your account), then come back to this page.", link)) return;

  try {
    const docs = await db("documents?select=kind,content");
    const soul = (docs.find((d) => d.kind === "soul")?.content || "").trim();
    const settings = mk("a", null, "Open Settings");
    settings.href = "settings.html";
    row(!!soul, "Your companion's SOUL is saved", "Open Settings and add SOUL.md. Without it your companion has nothing to go on yet.", settings);
  } catch (e) { row(false, "Your files can be read", e.message); }

  // 5. Test message
  const li = mk("li", "ok");
  li.append(mk("strong", null, "Send a test"));
  const result = mk("p", "muted", "Checks that your OpenAI key, billing and model name all work.");
  const btn = mk("button", "primary", "Send a test message");
  btn.type = "button";
  btn.onclick = async () => {
    btn.disabled = true; result.className = "muted"; result.textContent = "Testing\u2026";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await token()) },
        body: JSON.stringify({ test: true }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) { result.className = ""; result.textContent = "\u2713 It works. Go and say hello."; }
      else { result.className = "error"; result.textContent = d.error || "The test failed. Check the steps above."; }
    } catch { result.className = "error"; result.textContent = "Could not reach the chat function. Check that the site has finished deploying."; }
    btn.disabled = false;
  };
  li.append(result, btn);
  list.append(li);
})();
