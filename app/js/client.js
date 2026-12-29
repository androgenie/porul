// The screen's side of the worker. ask('page', 'അക്ഷരം') returns a promise.
export function connect({ progress, early, ready, failed }) {
  const waiting = new Map();
  let port, next = 0, heard = false;
  const hear = ({ data }) => {
    heard = true;
    if (data.progress !== undefined) return progress(data.progress);
    if (data.early) return early();
    if (data.ready) return ready();
    if (data.failed) return failed(data.failed);
    const w = waiting.get(data.id);
    if (!w) return;
    waiting.delete(data.id);
    'error' in data ? w.reject(new Error(data.error)) : w.resolve(data.ok);
  };
  const post = m => port.postMessage(m);
  // Where a worker cannot start, the same code runs on the page.
  const inPage = async () => {
    if (heard) return;
    const { serve } = await import('./serve.js'), c = new MessageChannel();
    port = c.port1; port.onmessage = hear;
    serve(c.port2);
    for (const w of waiting.values()) post(w.message);
  };
  try {
    port = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    port.onmessage = hear;
    port.onerror = e => { e.preventDefault?.(); inPage(); };
  } catch { port = { postMessage() {} }; inPage(); }
  return (call, ...args) => new Promise((resolve, reject) => {
    const message = { id: ++next, call, args };
    waiting.set(message.id, { resolve, reject, message });
    post(message);
  });
}
