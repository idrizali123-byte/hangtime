/* Gruppe ohne Anmeldung: Der Code steht hinter dem # im Link.
   Wer zuerst da ist, vermittelt für alle. Geht er, übernimmt automatisch jemand anderes. */
const GROUP = (() => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ok = /^[A-HJ-NP-Z2-9]{6}$/; let c = location.hash.slice(1).toUpperCase();
  if (!ok.test(c)) { const r = crypto.getRandomValues(new Uint32Array(6)); c = [...r].map(n => abc[n % abc.length]).join(''); history.replaceState(null, '', '#' + c) }
  addEventListener('hashchange', () => { if (location.hash.slice(1).toUpperCase() !== c) location.reload() });
  return c;
})();
window.HangNet = () => {
  const MAX = 7, QUIET = 12000, room = 'hangtime-v1-' + GROUP, others = new Map(); let me = {}, peer = null, conns = new Map(), host = null, up = null, isHost = false, live = false, cbs = [], timer = 0, gen = 0, busy = false;
  const state = v => { if (live !== v) { live = v; cbs.forEach(f => f(v)) } };
  const seat = (id, p) => ({ peer: id, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: true, presence: p, updatedAt: Date.now() });
  const good = p => p && typeof p === 'object' && !Array.isArray(p) && JSON.stringify(p).length < 3000;
  const send = (c, m) => { if (c && c.open) try { c.send(m) } catch (e) { } };
  const all = (m, not) => { for (const [id, c] of conns) if (id !== not) send(c, m) };
  function flush() { timer = 0; if (isHost) all({ t: 'p', id: peer.id, p: me }); else send(up, { t: 'p', p: me }) }
  function again(g) { if (g !== gen) return; gen++; state(false); others.clear(); conns.clear(); up = null; isHost = false; try { peer && peer.destroy() } catch (e) { } peer = null; setTimeout(claim, 500 + Math.random() * 2000) }
  function gone(id) { const c = conns.get(id); if (!c) return; conns.delete(id); others.delete(id); try { c.close() } catch (e) { } all({ t: 'x', id }) }
  /* 1. Versuch: selbst vermitteln */
  function claim() {
    const g = ++gen; busy = false; let done = false; peer = new Peer(room, window.HANG_PEER || {});
    peer.on('open', () => { if (g !== gen) return; done = true; isHost = true; state(true) });
    peer.on('error', e => { if (g !== gen) return; if (e.type === 'unavailable-id') { try { peer.destroy() } catch (x) { } join() } else if (!done) again(g) });
    peer.on('disconnected', () => { if (g === gen && done) setTimeout(() => { if (g === gen && peer && !peer.destroyed) try { peer.reconnect() } catch (e) { } }, 2000) });
    peer.on('connection', c => {
      if (g !== gen) return c.close();
      c.on('open', () => { if (conns.size >= MAX) { send(c, { t: 'full' }); setTimeout(() => c.close(), 500); return } conns.set(c.peer, c); c.seen = Date.now(); send(c, { t: 'p', id: peer.id, p: me }); for (const o of others.values()) send(c, { t: 'p', id: o.peer, p: o.presence }) });
      c.on('data', m => { if (g !== gen || !conns.has(c.peer) || !m) return; c.seen = Date.now(); if (m.t === 'p' && good(m.p)) { others.set(c.peer, seat(c.peer, m.p)); all({ t: 'p', id: c.peer, p: m.p }, c.peer) } });
      c.on('close', () => g === gen && gone(c.peer)); c.on('error', () => g === gen && gone(c.peer));
    });
  }
  /* 2. Es vermittelt schon jemand: beitreten */
  function join() {
    const g = ++gen; peer = new Peer(window.HANG_PEER || {}); const late = setTimeout(() => { if (g === gen && !live) again(g) }, 15000);
    peer.on('error', () => again(g)); peer.on('open', () => {
      if (g !== gen) return; const c = up = peer.connect(room, { reliable: true, serialization: 'json' });
      c.on('open', () => { clearTimeout(late); c.seen = Date.now(); state(true); flush() });
      c.on('data', m => { if (g !== gen || !m) return; c.seen = Date.now(); if (m.t === 'full') { busy = true; gen++; state(false); others.clear(); peer.destroy(); return } if (typeof m.id !== 'string' || m.id === peer.id) return; if (m.t === 'x') others.delete(m.id); if (m.t === 'p' && good(m.p) && (others.has(m.id) || others.size < MAX)) others.set(m.id, seat(m.id, m.p)) });
      c.on('close', () => again(g)); c.on('error', () => again(g));
    });
  }
  setInterval(() => { const n = Date.now(); if (isHost) { all({ t: 'h' }); for (const [id, c] of conns) if (n - c.seen > QUIET) gone(id) } else if (up && up.open) { send(up, { t: 'h' }); if (n - up.seen > QUIET) again(gen) } }, 2000);
  addEventListener('pagehide', () => { try { peer && peer.destroy() } catch (e) { } }); addEventListener('pageshow', e => { if (e.persisted) location.reload() });
  claim();
  return {
    presence: async o => { me = { ...me }; for (const k in o) o[k] === null ? delete me[k] : me[k] = o[k]; if (!timer) timer = setTimeout(flush, 30) },
    peers: () => [{ ...seat(peer && peer.id || 'ich', me), isMe: true, sameTab: true }, ...others.values()], onConnection: f => { cbs.push(f); f(live) }, full: () => busy
  };
};
