import { installed } from './store.js';
// The website on the device: offline files, installation and new versions. Does nothing where service workers are not allowed.
export const device = { offline: null, going: false, failed: false, newer: null, install: null };
const heard = new Set();
export const onDevice = f => { heard.add(f); return () => heard.delete(f); };
const tell = () => heard.forEach(f => f());

let reg;
const post = m => reg?.active?.postMessage(m);
export const takeAll = () => { device.going = true; device.failed = false; tell(); post({ do: 'rest' }); };
export const openNewer = () => device.newer?.postMessage({ do: 'update' });
/** The browser's own question. True when the answer was yes. It can be asked once for each event the browser sends. */
export const installApp = async () => {
  const p = device.install; device.install = null; tell();
  if (!p) return false;
  try { await p.prompt(); return (await p.userChoice).outcome === 'accepted'; } catch { return false; }
};
export const asApp = () => ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone === true;
/**
 * How the app can be installed here: 'ask' (the browser has its own question), 'ios', 'menu' (Android) , 'bar' (a computer), 'dock' (Safari on a Mac),
 * 'none' (this browser cannot), or null where it makes no sense: already open as an app, inside a frame, or inside the Android app.
 */
export function way() {
  if (window.top !== window || window.Capacitor || asApp()) return null;
  if (device.install) return 'ask';
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && touch) return 'ios';
  if (/Android/.test(ua)) return 'menu';
  if (/Chrome\//.test(ua)) return 'bar';
  return /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Firefox/.test(ua) ? 'dock' : 'none';
}
/** Whether to bring it up unasked. Chrome says nothing when the app is already installed, so its silence is not a reason to ask. */
export const mayOffer = () => { const w = way(); return w === 'ask' || w === 'ios' || w === 'menu' && /Firefox/.test(navigator.userAgent); };

device.install = window.porulInstall || null;                // it may come before this file: index.html catches it
addEventListener('beforeinstallprompt', e => { e.preventDefault(); device.install = e; tell(); });
addEventListener('appinstalled', () => { device.install = null; installed(); tell(); });
if (asApp()) installed();

/** Called when the dictionaries are open, so the download never slows the first search. */
export async function start() {
  if (!('serviceWorker' in navigator) || window.top !== window || reg) return;
  try {
    const sw = navigator.serviceWorker, had = !!sw.controller;
    sw.addEventListener('message', ({ data }) => {
      if (data.offline === undefined) return;
      device.offline = data.offline; device.going = !!data.going; device.failed = !!data.failed; tell();
    });
    let reloaded = false;
    sw.addEventListener('controllerchange', () => { if (had && device.newer && !reloaded) { reloaded = true; location.reload(); } });
    reg = await sw.register(new URL('../sw.js', import.meta.url), { updateViaCache: 'none' });
    const watch = w => w?.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) { device.newer = w; tell(); } });
    if (reg.waiting && sw.controller) { device.newer = reg.waiting; tell(); }
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    await sw.ready;
    navigator.storage?.persist?.().catch(() => {});
    if (navigator.connection?.saveData) post({ do: 'state' }); else post({ do: 'rest' });
    addEventListener('online', () => { if (device.failed) takeAll(); });
  } catch { reg = null; /* the website still works online */ }
}
