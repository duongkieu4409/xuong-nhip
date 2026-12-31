// Lịch sử lưu trong trình duyệt (IndexedDB), không gửi đi đâu
const mo = () => new Promise((ok, loi) => { const r = indexedDB.open('xuong-nhip', 1); r.onupgradeneeded = () => r.result.createObjectStore('viec', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => loi(r.error); });
const lam = async (kieu, f) => { const db = await mo(); try { return await new Promise((ok, loi) => { const t = db.transaction('viec', kieu), r = f(t.objectStore('viec')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => loi(t.error); }); } finally { db.close(); } };
export const luu = v => lam('readwrite', s => s.put(v));
export const xoa = id => lam('readwrite', s => s.delete(id));
export const tatCa = async () => (await lam('readonly', s => s.getAll())).sort((a, b) => b.id - a.id);
