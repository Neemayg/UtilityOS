const list = document.getElementById("tabs");
const empty = document.getElementById("empty");
const lastNonZero = new Map();

async function render() {
  const [tabs, volumes] = await Promise.all([chrome.tabs.query({}), chrome.runtime.sendMessage({ type: "get-tab-volumes" })]);
  const shown = tabs.filter((t) => t.audible || t.id in volumes);
  empty.hidden = shown.length > 0;
  const ids = new Set(shown.map((t) => String(t.id)));
  for (const li of [...list.children]) if (!ids.has(li.dataset.tab)) li.remove();
  for (const t of shown) {
    const v = volumes[t.id] ?? 1;
    let li = list.querySelector(`li[data-tab="${t.id}"]`);
    if (!li) {
      li = document.createElement("li");
      li.dataset.tab = String(t.id);
      li.innerHTML = `<img alt="" /><span class="title"></span><span class="pct"></span>
        <div class="row"><input type="range" min="0" max="100" step="1" /><button type="button" class="mute" aria-pressed="false">Mute</button></div>`;
      const range = li.querySelector("input");
      range.addEventListener("input", () => setVolume(t.id, Number(range.value) / 100));
      li.querySelector(".mute").addEventListener("click", () => {
        const cur = Number(range.value) / 100;
        if (cur > 0) { lastNonZero.set(t.id, cur); setVolume(t.id, 0); } else setVolume(t.id, lastNonZero.get(t.id) ?? 1);
      });
      list.appendChild(li);
    }
    li.querySelector("img").src = t.favIconUrl || "icons/icon-16.png";
    li.querySelector(".title").textContent = t.title || t.url || "Tab";
    const range = li.querySelector("input");
    if (document.activeElement !== range) range.value = String(Math.round(v * 100));
    range.setAttribute("aria-label", `Volume for ${t.title || "tab"}`);
    li.querySelector(".pct").textContent = `${Math.round(v * 100)}%`;
    const mute = li.querySelector(".mute");
    mute.setAttribute("aria-pressed", String(v === 0));
    mute.textContent = v === 0 ? "Unmute" : "Mute";
  }
}

async function setVolume(tabId, value) {
  await chrome.runtime.sendMessage({ type: "set-tab-volume", tabId, value });
  render();
}

document.getElementById("open").addEventListener("click", () => chrome.runtime.sendMessage({ type: "open-utilityos" }).then(() => window.close()));
chrome.commands.getAll().then((cmds) => {
  const c = cmds.find((x) => x.name === "open-utilityos");
  document.getElementById("shortcut").textContent = c?.shortcut ? `Open UtilityOS from anywhere: ${c.shortcut}` : "Set a shortcut at chrome://extensions/shortcuts";
});
render();
setInterval(render, 1000);
