// Used by the home page and by every game: saves everything for offline play,
// and offers a new version when there is one.

export async function startOffline(onReady) {
  if (!('serviceWorker' in navigator)) return;
  const offerUpdate = worker => {
    if (document.getElementById('update')) return;
    const bar = document.createElement('div');
    bar.id = 'update';
    bar.setAttribute('role', 'status');
    bar.innerHTML = 'A new version is ready. <button>Update now</button>';
    bar.querySelector('button').onclick = () => worker.postMessage('activate');
    document.body.append(bar);
  };
  try {
    const hadWorker = !!navigator.serviceWorker.controller;
    // sw.js sits at the top of the site, so that it covers all pages.
    const reg = await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url));
    if (reg.waiting && hadWorker) offerUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w); });
    });
    if (hadWorker) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
    await navigator.serviceWorker.ready;
    navigator.storage?.persist?.();
    onReady();
  } catch { /* the games still work online */ }
}

export const installed = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
