// Isolated-world bridge: receives this tab's volume from the extension and hands it to inject.js.
const send = (value) => window.postMessage({ __utilityos: "set-volume", value }, "*");

chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "set-volume") send(msg.value);
});

chrome.runtime.sendMessage({ type: "get-volume" }).then((v) => { if (typeof v === "number" && v !== 1) send(v); }).catch(() => {});
