import { CONG_CU, NHOM, tim } from './congcu.js';
import { datKhoa, dichLoi } from './ai.js';
import { chuanAnh, doDai } from './dung.js';
import * as kho from './kho.js';
import { taoXuong } from './xuong.js';

const $ = (s, g = document) => g.querySelector(s), chinh = $('#chinh'), oViec = $('#viec');
const an = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nho = { doc: k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, ghi: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} } };
let khoa = nho.doc('khoa-hf'); datKhoa(khoa);
const tran = () => khoa ? 300 : 120;

const V = {
  nguoi: '<circle cx="24" cy="13" r="6"/><path d="M12 41v-8a12 12 0 0 1 24 0v8"/>',
  nhay: '<circle cx="29" cy="9" r="5"/><path d="M12 14l10 6 9-1 6 8M22 20l-2 11 9 4-3 9M20 31l-8 10"/>',
  phim: '<rect x="6" y="11" width="36" height="26" rx="4"/><path d="M20 18l10 6-10 6z"/>',
  hop: '<path d="M7 17l17-8 17 8v17l-17 8-17-8zM7 17l17 8 17-8M24 25v17"/>',
  ao: '<path d="M17 8l-11 7 5 9 4-2v19h18V22l4 2 5-9-11-7c-2 5-12 5-14 0z"/>',
  doi: '<path d="M8 18h28l-7-8M40 30H12l7 8"/>',
  mat: '<circle cx="24" cy="24" r="17"/><path d="M17 20v1M31 20v1M16 29c4 6 12 6 16 0"/>',
  noi: '<rect x="18" y="6" width="12" height="22" rx="6"/><path d="M11 22c0 17 26 17 26 0M24 35v7"/>',
  anh: '<rect x="7" y="9" width="34" height="30" rx="4"/><circle cx="17" cy="19" r="3"/><path d="M9 36l11-10 7 6 6-6 7 7"/>',
  chu: '<path d="M10 13V9h28v4M24 9v30M18 39h12"/>',
  nhac: '<circle cx="14" cy="36" r="5"/><circle cx="35" cy="32" r="5"/><path d="M19 36V12l21-4v24"/>',
  net: '<path d="M24 6l4 14 14 4-14 4-4 14-4-14-14-4 14-4z"/>',
  am: '<path d="M8 20v8M16 13v22M24 7v34M32 14v20M40 20v8"/>',
};
const ve = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${V[k] || V.anh}</svg>`;
const banner = t => `<div class="hinh n-${t.nhom[0]}" aria-hidden="true"><span>${ve(t.vao[0])}</span><b>+</b><span>${ve(t.vao[1])}</span><b>=</b><span class="ra">${ve(t.ra === 'video' ? 'phim' : t.ra)}</span></div>`;
const NUT = { video: 'Tạo video', anh: 'Tạo ảnh', am: 'Tạo âm thanh' };
const the = t => `<a class="the" href="#/tao/${t.id}"><h3>${an(t.ten)}</h3>${banner(t)}<p>${an(t.mo)}</p><span class="nut">${NUT[t.ra]}</span></a>`;

// ---- Trang chủ ----
let loc = 'tat', tu = '';
const khongDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
function trangChu() {
  chinh.innerHTML = `<h1>Công cụ khác</h1>
  ${khoa ? '' : `<p class="nhac">Bạn đang dùng thử với 2 phút máy AI mỗi ngày. <a href="#/cai-dat">Thêm khoá miễn phí</a> để có 5 phút.</p>`}
  <div class="tim"><label class="an" for="tim">Tìm công cụ</label><input id="tim" type="search" placeholder="Tìm công cụ, ví dụ: nhảy, giày, remix" value="${an(tu)}"></div>
  <div class="loc" role="group" aria-label="Lọc theo nhóm">${NHOM.map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === loc}">${t}</button>`).join('')}</div><div id="ds"></div>`;
  const hien = () => {
    const q = khongDau(tu), ds = CONG_CU.filter(t => (loc === 'tat' || t.nhom.includes(loc)) && (!q || khongDau(t.ten + ' ' + t.mo).includes(q)));
    const trend = CONG_CU.filter(t => t.nhom.includes('trend'));
    $('#ds').innerHTML = loc === 'tat' && !q
      ? `<section><h2>Tất cả công cụ</h2><div class="luoi">${ds.filter(t => !t.nhom.includes('trend')).slice(0, 2).map(the).join('')}</div></section>
         <section><h2>Bắt trend</h2><div class="hang" tabindex="0" role="region" aria-label="Các mẫu bắt trend">${trend.map(the).join('')}</div></section>
         <section><h2 class="an">Các công cụ khác</h2><div class="luoi">${ds.filter(t => !t.nhom.includes('trend')).slice(2).map(the).join('')}</div></section>`
      : `<section><h2>${q ? 'Kết quả tìm' : an(NHOM.find(n => n[0] === loc)[1])} <small>${ds.length}</small></h2>${ds.length ? `<div class="luoi">${ds.map(the).join('')}</div>` : '<p class="trong">Không có công cụ nào khớp. Thử từ khác hoặc chọn nhóm Tất cả.</p>'}</section>`;
  };
  $('#tim').oninput = e => { tu = e.target.value.trim(); hien(); };
  $('.loc').onclick = e => { const b = e.target.closest('button'); if (!b) return; loc = b.dataset.k; for (const x of $('.loc').children) x.setAttribute('aria-pressed', x === b); hien(); };
  hien();
}

// ---- Trang tạo ----
const LOAI = { anh: 'image/*', clip: 'video/*', am: 'audio/*,.mp3,.wav,.m4a' };
function oNhap(f) {
  const n = `<span class="nhan">${an(f.nhan)}</span>`;
  if (LOAI[f.t]) return `<div class="o"><label class="file" for="o-${f.k}">${n}<span class="chon">${ve({ anh: 'anh', clip: 'phim', am: 'nhac' }[f.t])}<em>Chọn ${{ anh: 'ảnh', clip: 'video', am: 'âm thanh' }[f.t]}</em></span></label><input class="an" type="file" id="o-${f.k}" name="${f.k}" accept="${LOAI[f.t]}"><div class="xem"></div><p class="loi" role="alert"></p></div>`;
  if (f.t === 'dai') return `<div class="o"><label for="o-${f.k}">${n}</label><textarea id="o-${f.k}" name="${f.k}" rows="4" maxlength="5000" placeholder="${an(f.goi)}"></textarea><p class="loi" role="alert"></p></div>`;
  if (f.t === 'chon') return `<div class="o"><label for="o-${f.k}">${n}</label><select id="o-${f.k}" name="${f.k}">${f.ds.map(([v, t]) => `<option value="${an(v)}"${v === f.mac ? ' selected' : ''}>${an(t)}</option>`).join('')}</select></div>`;
  if (f.t === 'giay') return `<fieldset class="o"><legend>${n}</legend><div class="giay">${f.ds.map(s => `<label><input type="radio" name="${f.k}" value="${s}"${s === f.mac ? ' checked' : ''}><span>${s} giây</span></label>`).join('')}</div></fieldset>`;
  return `<div class="o"><label for="o-${f.k}">${n}</label><input id="o-${f.k}" name="${f.k}" ${f.t === 'so' ? `type="number" inputmode="decimal" min="0" step="0.1" value="${f.mac ?? 0}"` : `type="text" maxlength="200" placeholder="${an(f.goi || '')}"`}><p class="loi" role="alert"></p></div>`;
}
function trangTao(id) {
  const t = tim(id); if (!t) return khongThay();
  const cam = [t.nguoi && 'Người trong ảnh và video đã đồng ý, hoặc là nhân vật AI.', t.nguoiLon && 'Tất cả người trong ảnh và video đều từ 18 tuổi.', t.quyen && 'Tôi có quyền dùng video, nhạc này.', t.giongMau && 'Giọng mẫu (nếu có) là của tôi hoặc chủ giọng đã đồng ý.'].filter(Boolean);
  chinh.innerHTML = `<article class="tao"><a class="lui" href="#/cong-cu">Tất cả công cụ</a><h1>${an(t.ten)}</h1>${banner(t)}<p class="mo">${an(t.mo)}</p>
  <form novalidate>${t.o.map(oNhap).join('')}
  ${cam.length ? `<label class="cam"><input type="checkbox" name="_cam"><span>${cam.join(' ')}</span></label><p class="loi" id="loi-cam" role="alert"></p>` : ''}
  <p class="luot" id="luot"></p>
  <div class="bam">${t.haiMuc ? '<button class="nut to" value="nhanh">Tạo nhanh</button><button class="nut phu to" value="dep">Tạo chất lượng cao</button>' : `<button class="nut to" value="nhanh">${NUT[t.ra]}</button>`}</div></form><div id="kq"></div></article>`;
  const f = $('form'), file = {}, url = {};
  const giaTri = () => { const v = {}; for (const o of t.o) v[o.k] = LOAI[o.t] ? file[o.k] : ['giay', 'so'].includes(o.t) ? Number(f.elements[o.k].value) : f.elements[o.k].value; return v; };
  const tinh = () => {
    const v = giaTri(), n = t.luot(v), d = t.haiMuc ? t.luot({ ...v, dep: 1 }) : 0, g = tran();
    $('#luot').innerHTML = n === 0 ? 'Chạy trên máy bạn, không tốn lượt AI.' : `Cần khoảng <b>${n}</b> giây máy AI${d ? `, bản chất lượng cao <b>${d}</b> giây` : ''}. Mỗi ngày bạn có ${g} giây miễn phí.` + (n > g ? ` <strong>Nhiều hơn lượt một ngày, hãy chọn ngắn hơn${khoa ? '' : ' hoặc <a href="#/cai-dat">thêm khoá miễn phí</a>'}.</strong>` : d > g ? ' <strong>Bản chất lượng cao vượt lượt một ngày.</strong>' : '');
  };
  f.oninput = tinh; tinh();
  f.onchange = async e => {
    const o = t.o.find(x => x.k === e.target.name); if (!o || !LOAI[o.t]) return;
    const g = e.target.closest('.o'), b = e.target.files[0], loi = $('.loi', g); loi.textContent = ''; if (!b) return;
    try {
      if (b.size > 200e6) throw new Error('File lớn hơn 200 MB, hãy cắt bớt');
      const x = o.t === 'anh' ? await chuanAnh(b) : b, dai = o.t === 'anh' ? null : (await doDai(b)).giay;
      file[o.k] = x; URL.revokeObjectURL(url[o.k]); const u = url[o.k] = URL.createObjectURL(x);
      $('.xem', g).innerHTML = o.t === 'anh' ? `<img src="${u}" alt="${an(o.nhan)} đã chọn">` : o.t === 'clip' ? `<video src="${u}" controls playsinline muted></video>` : `<audio src="${u}" controls></audio>`;
      $('em', g).textContent = b.name.slice(0, 40) + (dai ? ` (${dai.toFixed(1)} giây)` : '');
    } catch (x) { delete file[o.k]; $('.xem', g).innerHTML = ''; loi.textContent = x.message; }
    tinh();
  };
  f.onsubmit = async e => {
    e.preventDefault(); const v = giaTri(); let dau;
    for (const o of t.o) {
      const g = $(`#o-${o.k}`)?.closest('.o'), l = g && $('.loi', g); if (!l) continue;
      const m = o.can && (LOAI[o.t] ? !v[o.k] : !String(v[o.k]).trim()) ? 'Bạn chưa điền mục này' : '';
      l.textContent = m; if (m) dau ||= $(`#o-${o.k}`);
    }
    if (cam.length) { const c = f.elements._cam.checked; $('#loi-cam').textContent = c ? '' : 'Cần xác nhận trước khi tạo'; if (!c) dau ||= f.elements._cam; }
    if (dau) { dau.focus(); dau.closest('.o,.cam')?.scrollIntoView({ block: 'center' }); return; }
    v.dep = e.submitter?.value === 'dep';
    if (viec) { $('#kq').innerHTML = '<p class="bao-loi" role="alert">Đang có một việc chạy. Đợi xong hoặc bấm Dừng ở thanh dưới.</p>'; return; }
    lam(t, v);
  };
}

// ---- Chạy việc ----
let viec = null;
// Chạy một việc AI: hiện thanh tiến trình, lưu Lịch sử, báo lỗi. fn trả về file, hoặc null nếu không cần lưu.
async function chay({ ten, cong, ra, link }, fn, khiBao) {
  if (viec) return { loi: Object.assign(new Error('Đang có một việc chạy. Đợi xong hoặc bấm Dừng ở thanh dưới.'), { loai: 'ban' }) };
  const dung = new AbortController(), bd = Date.now(); let chu = 'Bắt đầu', khoaMan;
  viec = { ten }; navigator.wakeLock?.request('screen').then(k => { viec ? khoaMan = k : k.release(); }).catch(() => {});
  const ve = () => { oViec.hidden = false; oViec.innerHTML = `<div><b>${an(ten)}</b><span>${an(chu)}, đã ${Math.round((Date.now() - bd) / 1000)} giây. Giữ trang này mở.</span></div><button class="nut phu">Dừng</button>`; $('button', oViec).onclick = () => { dung.abort(); chu = 'Đang dừng'; }; };
  // Đang đứng ở chính trang đó thì kết quả đã hiện sẵn, không che bằng thông báo
  const oDay = () => location.hash === link, baoXong = () => oDay() ? setTimeout(() => { if (!viec) oViec.hidden = true; }, 0) : thongBao('Xong: ' + ten, link);
  oViec.setAttribute('aria-live', 'off'); const nhip = setInterval(ve, 1000); ve();
  try {
    let b = await fn({ bao: s => { chu = s; khiBao?.(s); }, tinHieu: dung.signal });
    if (dung.signal.aborted) throw Object.assign(new Error('Đã dừng'), { loai: 'dung' });
    if (!b) { baoXong(); return {}; }
    b = new Blob([b], { type: { video: 'video/mp4', am: 'audio/wav', anh: b.type.startsWith('image/') ? b.type : 'image/png' }[ra] });
    if (ra === 'am' && b.size > 3) { const h = new Uint8Array(await b.slice(0, 4).arrayBuffer()); if (h[0] !== 0x52) b = new Blob([b], { type: 'audio/mpeg' }); }
    const m = { id: Date.now(), cong, ten, ra, blob: b, giay: Math.round((Date.now() - bd) / 1000) };
    let luu = true; try { await kho.luu(m); } catch { luu = false; }
    baoXong(); return { m, luu };
  } catch (e) {
    const l = e.loai ? e : dichLoi(e); console.error(e);
    if (oDay()) setTimeout(() => { if (!viec) oViec.hidden = true; }, 0); else thongBao(l.loai === 'dung' ? l.message : 'Chưa tạo được: ' + l.message.slice(0, 120)); return { loi: l };
  } finally { clearInterval(nhip); viec = null; khoaMan?.release().catch(() => {}); }
}
async function lam(t, v) {
  const oKq = () => location.hash === '#/tao/' + t.id ? $('#kq') : null, nut = document.querySelectorAll('.bam button');
  nut.forEach(b => b.disabled = true); if (oKq()) oKq().innerHTML = '';
  const { m, luu, loi: l } = await chay({ ten: t.ten, cong: t.id, ra: t.ra, link: '#/lich-su' }, o => t.chay(v, o));
  nut.forEach(b => b.disabled = false); if (!oKq()) return;
  if (l) { oKq().innerHTML = `<p class="bao-loi" role="alert">${an(l.message)}${['het-luot', 'khoa'].includes(l.loai) ? ' <a href="#/cai-dat">Mở Cài đặt</a>' : ''}</p>`; oKq().scrollIntoView({ block: 'center' }); }
  else { oKq().innerHTML = `<h2>Kết quả</h2>${ketQua(m)}<p class="mo">${luu ? 'Đã lưu vào Lịch sử trên máy này.' : 'Không lưu được vào Lịch sử, hãy tải về ngay.'}</p>`; oKq().scrollIntoView({ behavior: 'smooth' }); }
}
function thongBao(s, link) {
  setTimeout(() => { oViec.setAttribute('aria-live', 'polite'); oViec.hidden = false; oViec.innerHTML = `<div><b>${an(s)}</b></div>${link ? `<a class="nut phu" href="${link}">Xem</a>` : ''}<button class="nut phu">Đóng</button>`; $('button', oViec).onclick = () => { oViec.hidden = true; }; }, 0);
}
const link = []; const taoLink = b => { const u = URL.createObjectURL(b); link.push(u); return u; };
function ketQua(m) {
  const u = taoLink(m.blob), duoi = { video: 'mp4', am: m.blob.type === 'audio/wav' ? 'wav' : 'mp3', anh: m.blob.type.split('/')[1].replace('jpeg', 'jpg') }[m.ra];
  return `<figure>${m.ra === 'video' ? `<video src="${u}" controls playsinline loop></video>` : m.ra === 'anh' ? `<img src="${u}" alt="Kết quả ${an(m.ten)}">` : `<audio src="${u}" controls></audio>`}<a class="nut" download="${m.cong}-${m.id}.${duoi}" href="${u}">Tải về</a></figure>`;
}

async function lichSu() {
  chinh.innerHTML = '<h1>Lịch sử</h1><p class="mo">Kết quả chỉ lưu trong trình duyệt này. Tải về những file bạn muốn giữ.</p><div id="ls" class="luoi ba"></div>';
  let ds; try { ds = await kho.tatCa(); } catch { $('#ls').innerHTML = '<p class="trong">Trình duyệt không cho lưu dữ liệu. Tắt chế độ ẩn danh rồi thử lại.</p>'; return; }
  if (!$('#ls')) return;
  $('#ls').innerHTML = ds.length ? ds.map(m => `<div class="muc" data-id="${m.id}"><h3>${an(m.ten)}</h3><p>${new Date(m.id).toLocaleString('vi-VN')}, làm trong ${m.giay} giây</p>${ketQua(m)}<button class="xoa">Xoá</button></div>`).join('') : '<p class="trong">Chưa có gì. <a href="#/">Làm video đầu tiên</a></p>';
  $('#ls').onclick = async e => { if (!e.target.matches('.xoa')) return; const b = e.target; if (!b.dataset.chac) { b.dataset.chac = 1; b.textContent = 'Bấm lần nữa để xoá hẳn'; return; } await kho.xoa(+b.closest('.muc').dataset.id); lichSu(); };
}

function caiDat() {
  chinh.innerHTML = `<article class="tao"><h1>Cài đặt</h1><h2>Khoá Hugging Face</h2>
  <p>Web dùng máy AI miễn phí của Hugging Face. Tài khoản miễn phí có 5 phút máy mỗi ngày, chưa có khoá thì được 2 phút. Lượt được tính lại sau 24 giờ.</p>
  <ol><li><a href="https://huggingface.co/join" target="_blank" rel="noopener">Tạo tài khoản miễn phí</a> và xác nhận email.</li><li><a href="https://huggingface.co/settings/tokens/new?tokenType=read" target="_blank" rel="noopener">Tạo khoá loại Read</a>, đặt tên bất kỳ.</li><li>Dán khoá vào ô dưới rồi bấm Lưu.</li></ol>
  <form><div class="o"><label for="khoa"><span class="nhan">Khoá của bạn</span></label><input id="khoa" type="password" autocomplete="off" spellcheck="false" placeholder="hf_..." value="${an(khoa)}"><p class="loi" role="alert"></p></div><div class="bam"><button class="nut to">Lưu và kiểm tra</button>${khoa ? '<button type="button" class="nut phu to" id="bo">Xoá khoá</button>' : ''}</div></form>
  <p class="mo">Khoá chỉ nằm trong trình duyệt này và chỉ gửi tới Hugging Face. Các AI ở đây do cộng đồng vận hành, vì vậy đừng gửi ảnh riêng tư hoặc giấy tờ. Bạn có thể thu hồi khoá bất cứ lúc nào trên Hugging Face.</p></article>`;
  $('form').onsubmit = async e => {
    e.preventDefault(); const k = $('#khoa').value.trim(), l = $('.loi'), n = $('.bam .nut'); l.className = 'loi'; l.textContent = '';
    if (!/^hf_\w{20,}$/.test(k)) { l.textContent = 'Khoá phải bắt đầu bằng hf_'; return; }
    n.disabled = true;
    try { const r = await fetch('https://huggingface.co/api/whoami-v2', { headers: { Authorization: 'Bearer ' + k } }); if (!r.ok) throw new Error(r.status === 401 ? 'Khoá không đúng hoặc đã bị thu hồi' : 'Hugging Face báo lỗi ' + r.status); khoa = k; nho.ghi('khoa-hf', k); datKhoa(k); caiDat(); $('.loi').className = 'loi duoc'; $('.loi').textContent = 'Khoá dùng được. Bạn có 5 phút máy mỗi ngày.'; }
    catch (x) { l.textContent = x.message === 'Failed to fetch' ? 'Không nối được tới Hugging Face' : x.message; n.disabled = false; }
  };
  if ($('#bo')) $('#bo').onclick = () => { khoa = ''; nho.ghi('khoa-hf', ''); datKhoa(''); caiDat(); };
}
const khongThay = () => { chinh.innerHTML = '<h1>Không có trang này</h1><p><a href="#/">Về trang đầu</a></p>'; };

const xuong = taoXuong({ chinh, $, an, chay, tran, coKhoa: () => !!khoa });
async function dan() {
  const [, a = '', b] = location.hash.split('/'); link.splice(0).forEach(u => URL.revokeObjectURL(u));
  const muc = { tao: 'cong-cu', lam: '' }[a] ?? a;
  for (const x of document.querySelectorAll('header nav a')) x.dataset.t === muc ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current');
  scrollTo(0, 0);
  const r = ({ '': xuong.dau, lam: () => xuong.lam(b), kho: () => xuong.kho(b || 'mau'), 'cong-cu': trangChu, tao: () => trangTao(b), 'lich-su': lichSu, 'cai-dat': caiDat }[a] || khongThay)();
  if (['lam', 'kho'].includes(a) && await r === false) khongThay();
  document.title = ($('h1')?.textContent || 'Xưởng Nhịp') + (a ? ' | Xưởng Nhịp' : ': làm video AI miễn phí');
}
addEventListener('hashchange', dan); addEventListener('beforeunload', e => { if (viec) e.preventDefault(); });
dan();
