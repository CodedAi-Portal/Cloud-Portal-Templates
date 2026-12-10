(async function () {
  const $ = (id) => document.getElementById(id);

  // First run: if Supabase isn't connected yet, send them to the setup checker.
  let cfg = null;
  try { cfg = await getConfig(); } catch { /* handled below */ }
  if (!cfg || !cfg.supabaseUrl || !cfg.supabaseAnonKey) { location.replace("setup.html"); return; }

  let convId = null;
  let busy = false;

  /* ---------- Sign in / create account ---------- */
  let creating = false;
  function renderAuth() {
    $("authTitle").textContent = creating ? "Create your account" : "Sign in";
    $("authSubmit").textContent = creating ? "Create account" : "Sign in";
    $("authToggle").textContent = creating ? "Already have an account? Sign in" : "First time here? Create your account";
    $("authHint").textContent = creating
      ? "Choose a password with at least 8 characters. You will use it every time you open this portal."
      : "Use your email and password. This portal is private to you.";
    $("password").autocomplete = creating ? "new-password" : "current-password";
    $("authError").hidden = true;
  }
  $("authToggle").onclick = () => { creating = !creating; renderAuth(); };
  $("authForm").onsubmit = async (e) => {
    e.preventDefault();
    $("authSubmit").disabled = true;
    try {
      const email = $("email").value.trim(), password = $("password").value;
      if (creating) await signUp(email, password); else await signIn(email, password);
      await start();
    } catch (err) {
      $("authError").textContent = err.message;
      $("authError").hidden = false;
    } finally { $("authSubmit").disabled = false; }
  };

  /* ---------- Chat helpers ---------- */
  const log = $("log");
  const scrollDown = () => { log.scrollTop = log.scrollHeight; };
  const showError = (m) => { $("banner").textContent = m; $("banner").hidden = false; };
  const clearError = () => { $("banner").hidden = true; };

  function addMsg(role, text) {
    const wrap = document.createElement("div");
    wrap.className = "msg " + role;
    const body = document.createElement("div");
    body.className = "body";
    body.textContent = text;
    wrap.append(body);
    if (role === "assistant") {
      const copy = document.createElement("button");
      copy.type = "button"; copy.className = "copy"; copy.textContent = "Copy";
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(body.textContent); copy.textContent = "Copied"; }
        catch { copy.textContent = "Press and hold the text to copy"; }
        setTimeout(() => (copy.textContent = "Copy"), 2000);
      };
      wrap.append(copy);
    }
    log.append(wrap);
    scrollDown();
    return body;
  }

  function showEmpty() {
    log.innerHTML = "";
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "Say hello. If you haven't yet, open Settings to add your companion's files first.";
    log.append(p);
  }

  function setTitle(t) {
    $("title").textContent = t || "New chat";
    $("tools").hidden = !convId;
  }

  /* ---------- Conversations ---------- */
  async function loadList() {
    const rows = await db("conversations?select=id,title&order=created_at.desc&limit=100");
    const list = $("list");
    list.innerHTML = "";
    rows.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = c.title;
      if (c.id === convId) b.setAttribute("aria-current", "true");
      b.onclick = () => openChat(c.id, c.title);
      list.append(b);
    });
    return rows;
  }

  async function openChat(id, title) {
    convId = id; setTitle(title); clearError();
    document.body.classList.remove("open");
    log.innerHTML = "";
    const msgs = await db(`messages?select=role,content&conversation_id=eq.${id}&order=created_at.asc`);
    msgs.forEach((m) => addMsg(m.role, m.content));
    loadList();
  }

  function newChat() {
    convId = null; setTitle("New chat"); clearError();
    document.body.classList.remove("open");
    showEmpty(); loadList(); $("input").focus();
  }

  $("newChat").onclick = newChat;
  $("menu").onclick = () => document.body.classList.add("open");
  $("scrim").onclick = () => document.body.classList.remove("open");
  $("signOut").onclick = signOut;
  $("rename").onclick = async () => {
    const t = prompt("New name for this chat", $("title").textContent);
    if (!t || !t.trim()) return;
    await db(`conversations?id=eq.${convId}`, { method: "PATCH", body: JSON.stringify({ title: t.trim() }) });
    setTitle(t.trim()); loadList();
  };
  $("remove").onclick = async () => {
    if (!confirm("Delete this chat and all its messages? This can't be undone.")) return;
    await db(`conversations?id=eq.${convId}`, { method: "DELETE" });
    newChat();
  };

  /* ---------- Sending ---------- */
  async function send(text) {
    if (busy || !text.trim()) return;
    busy = true; $("send").disabled = true; clearError();
    if (log.querySelector(".empty")) log.innerHTML = "";
    addMsg("user", text);
    const out = addMsg("assistant", "");
    out.parentElement.classList.add("waiting");
    try {
      const t = await token();
      if (!t) { location.reload(); return; }
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + t },
        body: JSON.stringify({ conversation_id: convId, message: text }),
      });
      if (!res.ok) {
        let m = "Something went wrong. Please try again.";
        try { m = (await res.json()).error || m; } catch { /* keep default */ }
        if (res.status === 401) store.clear();
        throw new Error(m);
      }
      const id = res.headers.get("X-Conversation-Id");
      const isNew = !convId;
      if (id) convId = id;
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        out.textContent = acc;
        scrollDown();
      }
      out.parentElement.classList.remove("waiting");
      if (isNew) { const rows = await loadList(); setTitle(rows.find((r) => r.id === convId)?.title); }
    } catch (err) {
      // Put their words back so nothing typed or dictated is lost.
      out.parentElement.previousSibling?.remove();
      out.parentElement.remove();
      $("input").value = text;
      showError(err.message);
    } finally {
      busy = false; $("send").disabled = false;
    }
  }

  const input = $("input");
  const grow = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, window.innerHeight * 0.4) + "px"; };
  input.addEventListener("input", grow);
  // On a computer Enter sends (Shift+Enter for a new line). On a phone Enter makes a new line.
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault(); $("composer").requestSubmit();
    }
  });
  $("composer").onsubmit = (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = ""; grow();
    send(text);
  };

  /* ---------- Start ---------- */
  async function start() {
    const t = await token();
    $("auth").hidden = !!t;
    $("app").hidden = !t;
    if (!t) { renderAuth(); return; }
    try { await loadList(); } catch (err) { showError(err.message); }
    newChat();
  }
  start();
})();
