// UtilityOS extension service worker: remembers each tab's volume and opens UtilityOS on the global shortcut.
export const UTILITYOS_URL = "https://utilityos-alpha.vercel.app/";

async function volumes() {
  return (await chrome.storage.session.get("volumes")).volumes ?? {};
}

export async function setTabVolume(tabId, value) {
  const v = Math.max(0, Math.min(1, Number(value)));
  const all = await volumes();
  if (v === 1) delete all[tabId]; else all[tabId] = v;
  await chrome.storage.session.set({ volumes: all });
  await chrome.action.setBadgeText({ tabId, text: v === 1 ? "" : v === 0 ? "off" : String(Math.round(v * 100)) });
  await chrome.action.setBadgeBackgroundColor({ tabId, color: "#0A84FF" });
  await chrome.tabs.sendMessage(tabId, { type: "set-volume", value: v }).catch(() => {}); // all frames
  return v;
}

export async function getTabVolume(tabId) {
  const v = (await volumes())[tabId];
  return typeof v === "number" ? v : 1;
}

export async function openUtilityOS() {
  const [existing] = await chrome.tabs.query({ url: `${UTILITYOS_URL}*` });
  if (existing) {
    await chrome.tabs.update(existing.id, { active: true });
    await chrome.windows.update(existing.windowId, { focused: true });
    return existing.id;
  }
  const tab = await chrome.tabs.create({ url: UTILITYOS_URL });
  return tab.id;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type === "get-volume" && sender.tab?.id != null) { getTabVolume(sender.tab.id).then(reply); return true; }
  if (msg?.type === "set-tab-volume") { setTabVolume(msg.tabId, msg.value).then(reply); return true; }
  if (msg?.type === "get-tab-volumes") { volumes().then(reply); return true; }
  if (msg?.type === "open-utilityos") { openUtilityOS().then(reply); return true; }
  return false;
});

chrome.commands.onCommand.addListener((command) => { if (command === "open-utilityos") openUtilityOS(); });

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const all = await volumes();
  if (tabId in all) { delete all[tabId]; await chrome.storage.session.set({ volumes: all }); }
});

// Re-apply after navigation within a tab (new page, new content scripts).
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status === "complete") { const v = await getTabVolume(tabId); if (v !== 1) chrome.tabs.sendMessage(tabId, { type: "set-volume", value: v }).catch(() => {}); }
});

// Test hooks (service worker global).
Object.assign(globalThis, { setTabVolume, getTabVolume, openUtilityOS });
