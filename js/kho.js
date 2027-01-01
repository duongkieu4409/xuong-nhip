// Lịch sử, kho và bản đang làm dở: lưu trong trình duyệt (IndexedDB), không gửi đi đâu
const mo = () => new Promise((ok, loi) => { const r = indexedDB.open('xuong-nhip', 2); r.onupgradeneeded = () => { for (const k of ['viec', 'kho', 'nhap']) if (!r.result.objectStoreNames.contains(k)) r.result.createObjectStore(k, { keyPath: 'id' }); }; r.onblocked = () => loi(new Error('Đóng các trang Xưởng Nhịp khác rồi tải lại')); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => loi(r.error); });
const lam = async (bang, kieu, f) => { const db = await mo(); try { return await new Promise((ok, loi) => { const t = db.transaction(bang, kieu), r = f(t.objectStore(bang)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => loi(t.error); }); } finally { db.close(); } };
export const luu = (v, bang = 'viec') => lam(bang, 'readwrite', s => s.put(v));
export const xoa = (id, bang = 'viec') => lam(bang, 'readwrite', s => s.delete(id));
export const lay = (id, bang) => lam(bang, 'readonly', s => s.get(id));
export const tatCa = async (bang = 'viec') => (await lam(bang, 'readonly', s => s.getAll())).sort((a, b) => b.id - a.id);
