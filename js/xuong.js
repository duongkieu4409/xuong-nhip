// Ba kiểu video chính (mặc đồ trước gương, mặc đồ rồi nhảy, quảng cáo) và kho dùng lại
import { ai, luotNhanh } from './ai.js';
import * as d from './dung.js';
import * as kho from './kho.js';
import { CU_DONG, hinhCu } from './cudong.js';

const TEN = { guong: 'Mặc đồ trước gương', nhay: 'Mặc đồ rồi nhảy', qc: 'Quảng cáo 10 giây' };
const CHO = { 'Phòng ngủ': 'a bright tidy bedroom', 'Phòng thử đồ': 'a clean boutique fitting room', 'Quán cà phê': 'a cozy cafe corner', 'Ngoài phố': 'a quiet sunny street', 'Studio': 'a plain light grey photo studio' };
const GIONG = [['nu-tre', 'Nữ trẻ'], ['nu-tram', 'Nữ trầm'], ['nam-tre', 'Nam trẻ'], ['nam-tram', 'Nam trầm']];
const NHOM_DO = ['Áo', 'Váy', 'Cả bộ', 'Phụ kiện'];
// Lượt tối thiểu AI đòi phải còn thì mới chịu chạy (đo từ trang công khai của từng AI)
const GIU = { sua: 120, quay: 150, doc: 60 };
const SAN = [{ id: 'ha', ten: 'Hà', mo: 'Có sẵn, chụp cả người', url: ['img/nhay.jpg'] }, ...['Vy', 'Ngân', 'Thư', 'Lam'].map((ten, i) => ({ id: 'm' + (i + 1), ten, mo: 'Có sẵn, chỉ có gương mặt', url: [`img/m${i + 1}.jpg`] }))].map(x => ({ ...x, loai: 'mau', san: 1 }));
const CANH = [
  'The person looks at the camera as if about to share something useful, the product stands on the table next to them',
  'The person holds the product up with both hands toward the camera, smiling',
  'Close-up of two hands holding the product, product fills most of the frame, soft background',
  'The person is using the product naturally in daily life at home',
  'The product alone on a clean table near a window, detailed product photo, no person',
  'The person smiles and gives a thumbs up with the product in the other hand',
];
const moi = () => ({ mau: 'ha', do: 0, cu: 'toi', cho: 'Phòng ngủ', giay: 5, tu: 0, sua: '', anhMac: null, ban: [], xem: 0, sp: null, ten: '', hay: '', giong: 'nu-tre', cach: '1', loi: [], canh: [], dongY: false });

export function taoXuong({ chinh, $, an, chay, tran, coKhoa }) {
  const S = {}; let K = [], dang = null, loi = {}, tu = '', loc = 'Tất cả', hop = null, khoHong = false;
  const url = new WeakMap(), u = b => { if (typeof b === 'string') return b; if (!url.has(b)) url.set(b, URL.createObjectURL(b)); return url.get(b); };
  const taiKho = async () => { try { K = await kho.tatCa('kho'); } catch { khoHong = true; } };
  const mo = async t => { if (S[t]) return; S[t] = moi(); if (t === 'nhay') S[t].cu = ''; try { Object.assign(S[t], (await kho.lay(t, 'nhap'))?.s); } catch {} };
  const giu = t => kho.luu({ id: t, s: S[t] }, 'nhap').catch(() => { khoHong = true; });
  const mau = id => SAN.find(x => x.id === id) || K.find(x => x.id === id && x.loai === 'mau') || SAN[0];
  const mon = id => K.find(x => x.id === id && x.loai === 'do');
  const cu = id => CU_DONG.find(x => x.id === id) || K.find(x => x.id === id && x.loai === 'cu');
  const anhMau = m => m.url || m.anh;
  const layBlob = async x => typeof x === 'string' ? (await fetch(x)).blob() : x;
  const xemCu = c => c.p ? hinhCu(c.id) : `<img src="${u(c.anh)}" alt="">`;
  const oDang = t => location.hash.split('/')[2] === t;
  const ma = s => String(s).replace(/"/g, '&quot;');

  // ---- Mảnh giao diện ----
  const o = (h, x, k = '') => `<section class="x-o ${k}"><h2>${h}</h2>${x}</section>`;
  const nut = (k, v, nay, chu, lop = '') => `<button type="button" class="${lop}" data-dat="${k}" data-v="${ma(v)}" aria-pressed="${String(v) === String(nay)}">${chu}</button>`;
  const chon = (k, ds, nay) => `<div class="x-ch">${ds.map(([v, t]) => nut(k, v, nay, t)).join('')}</div>`;
  const tep = (k, chu, nhan, lop = 'phu nut', kieu = 'image/*', nhieu = '') => `<label class="${lop} x-tep">${chu}<input class="an" type="file" accept="${kieu}" data-tep="${k}" aria-label="${nhan}" ${nhieu}></label>`;
  const oMau = s => o('Người mẫu', `<div class="x-hang">${[...K.filter(x => x.loai === 'mau'), ...SAN].map(m => nut('mau', m.id, s.mau, `<span><img src="${u(anhMau(m)[0])}" alt=""></span>${an(m.ten)}`)).join('')}<a href="#/kho/mau" class="x-them"><span>+</span>Thêm</a></div>`);
  const oAnh = (s, k, chu) => { const b = k === 'sp' ? s.sp : mon(s.do)?.anh[0]; return o(chu, b ? `<div class="x-anh"><img src="${u(b)}" alt="${chu} đã chọn">${tep(k, 'Đổi ảnh', 'Đổi ' + chu.toLowerCase(), 'x-doi')}</div>` : tep(k, `<b>+</b>Chọn ảnh`, chu, 'x-trong')); };
  const dsDo = s => { const x = K.filter(x => x.loai === 'do'); return x.length > 1 ? `<div class="x-nho">${x.slice(0, 8).map(m => nut('do', m.id, s.do, `<img src="${u(m.anh[0])}" alt="${an(m.ten)}">`)).join('')}</div>` : ''; };
  const oCu = (s, tieu) => o(tieu, `<div class="x-cu">${[...K.filter(x => x.loai === 'cu').slice(0, 4), ...CU_DONG].map(c => nut('cu', c.id, s.cu, `<span>${xemCu(c)}</span>${an(c.ten)}`)).join('')}</div>`);
  const dongY = s => s.dongY ? '' : `<label class="cam x-cam"><input type="checkbox" data-dongy><span>Người mẫu là nhân vật AI hoặc đã đồng ý, từ 18 tuổi trở lên. Tôi có quyền dùng ảnh và clip này.</span></label>`;
  const can = (n, them = '') => `<p class="x-can ${n > tran() ? 'x-thieu' : ''}">${n > tran() ? (coKhoa() ? `Cần còn ${n} giây lượt, nhiều hơn cả ngày. Hãy chọn ngắn hơn.` : `Cần còn ${n} giây lượt, chưa có khoá chỉ được ${tran()}. <a href="#/cai-dat">Thêm khoá miễn phí</a>`) : `Cần còn ít nhất ${n} giây lượt để bắt đầu. ${them}`}</p>`;
  const khung = (x, lop = '') => `<div class="x-dt ${lop}">${x}</div>`;
  const baoLoi = t => loi[t] ? `<p class="bao-loi" role="alert">${an(loi[t].message)}${['het-luot', 'khoa'].includes(loi[t].loai) ? ' <a href="#/cai-dat">Mở Cài đặt</a>' : ''}</p>` : '';
  const the = t => `<nav class="x-tab" aria-label="Kiểu video">${Object.entries(TEN).map(([k, x]) => `<a href="#/lam/${k}" ${k === t ? 'aria-current="page"' : ''}>${x}</a>`).join('')}</nav>`;
  const giayQuay = s => cu(s.cu)?.clip ? luotNhanh(s.giay) : GIU.quay;
  const catDoan = s => { const c = cu(s.cu); return c?.clip ? o('Lấy đoạn nào', `<label>Bắt đầu từ giây <b id="x-tu">${s.tu}</b><input type="range" data-tu min="0" max="${Math.max(0, Math.floor(c.dai - 2))}" value="${s.tu}"></label><p class="mo">Clip dài ${c.dai.toFixed(1)} giây. Nên dùng clip một người, thấy rõ cả người.</p>`) : ''; };
  const oGiay = s => o('Thời lượng', chon('giay', [[5, '5 giây'], [10, '10 giây']], s.giay));

  function trai(t, s) {
    if (t === 'qc') return s.loi.length ? canhQc(s) : `<div class="x-doi1">${oAnh(s, 'sp', 'Ảnh sản phẩm')}${oMau(s)}</div>
      ${o('Sản phẩm', `<label>Tên sản phẩm<input data-chu="ten" value="${an(s.ten)}" maxlength="60" placeholder="Ví dụ: cốc sứ đỏ"></label><label>Có gì hay, mỗi ý cách nhau bằng dấu phẩy<textarea data-chu="hay" rows="2" maxlength="300" placeholder="Ví dụ: giữ nóng lâu, tay cầm to, rửa được bằng máy">${an(s.hay)}</textarea></label>`)}
      <div class="x-doi2">${o('Giọng đọc', chon('giong', GIONG, s.giong))}${o('Cách quay', chon('cach', [['1', '1 cảnh động, 5 cảnh ảnh'], ['0', '6 cảnh ảnh']], s.cach))}</div>${dongY(s)}
      <div class="x-chay"><button class="nut" data-lam="viet">Viết 6 câu</button><p class="x-can">Bước này không tốn lượt. Bạn sửa lời trước khi vẽ.</p></div>`;
    if (s.ban.length) return doiCu(t, s);
    const clip = K.filter(x => x.loai === 'cu');
    return `<div class="x-doi1">${oAnh(s, 'do', 'Ảnh bộ đồ')}${oMau(s)}</div>${dsDo(s)}
      ${t === 'guong' ? oCu(s, 'Cử động') : o('Clip nhảy mẫu', `<div class="x-cu">${clip.map(c => nut('cu', c.id, s.cu, `<span>${xemCu(c)}</span>${an(c.ten)}`)).join('')}${tep('clip', '<span><b>+</b></span>Đưa clip lên', 'Đưa clip nhảy lên', 'x-trong x-o1', 'video/*')}</div>`)}
      ${catDoan(s)}<div class="x-doi2">${o('Chỗ quay', chon('cho', Object.keys(CHO).map(x => [x, x]), s.cho))}${oGiay(s)}</div>${dongY(s)}
      ${s.anhMac ? '' : `<div class="x-chay"><button class="nut" data-lam="mac">Mặc đồ cho người mẫu</button>${can(GIU.sua, `Quay video cần ${giayQuay(s)}.`)}</div>`}`;
  }
  const doiCu = (t, s) => `<div><h2 class="x-h">Chưa ưng cử động?</h2><p class="mo">Ảnh mặc đồ giữ nguyên, web chỉ quay lại. Bản cũ vẫn còn.</p></div>${t === 'guong' ? oCu(s, 'Chọn cử động khác') : o('Chọn clip khác', `<div class="x-cu">${K.filter(x => x.loai === 'cu').map(c => nut('cu', c.id, s.cu, `<span>${xemCu(c)}</span>${an(c.ten)}`)).join('')}</div>`)}
    <div class="x-doi2">${o('Làm theo clip của bạn', `<p class="mo">Tự quay một đoạn tạo dáng, người mẫu làm theo. Cách này sát ý nhất.</p>${tep('clip', 'Đưa clip lên', 'Đưa clip tạo dáng lên', 'nut phu', 'video/*')}`)}${cu(s.cu)?.clip ? catDoan(s) : o('Nói muốn sửa gì', `<textarea data-chu="sua" rows="3" maxlength="200" aria-label="Muốn sửa gì" placeholder="Ví dụ: đi chậm hơn, đừng che áo bằng tay">${an(s.sua)}</textarea>`)}</div>${oGiay(s)}
    <div class="x-chay"><button class="nut" data-lam="quay">Quay lại với cử động này</button>${can(giayQuay(s))}</div><p><button class="nut phu" data-lam="lai">Làm bộ khác</button></p>`;
  const canhQc = s => `${o('6 cảnh và lời đọc', `<div class="x-canh">${s.loi.map((l, i) => `<div><div class="x-hinh">${s.canh[i] ? `<img src="${u(s.canh[i])}" alt="Cảnh ${i + 1}">` : `<b>${i + 1}</b>`}${s.canh[i] ? `<button class="x-doi" data-lam="ve1" data-i="${i}">Vẽ lại</button>` : ''}</div><textarea data-loi="${i}" rows="2" maxlength="90" aria-label="Lời cảnh ${i + 1}">${an(l)}</textarea></div>`).join('')}</div>`)}<p><button class="nut phu" data-lam="suaqc">Sửa sản phẩm, viết lại lời</button></p>`;

  function phai(t, s) {
    if (dang?.t === t) return khung(`${s.anhMac && t !== 'qc' ? `<img src="${u(s.anhMac)}" alt="">` : ''}<div class="x-dang"><b>${dang.ten}</b><span id="x-bao">${an(dang.chu)}</span><i></i></div>`);
    const l = baoLoi(t);
    if (s.ban.length) {
      const b = s.ban[s.xem] || s.ban.at(-1);
      return `${l}${s.ban.length > 1 ? `<div class="x-ban">${s.ban.map((_, i) => nut('xem', i, s.xem, 'Bản ' + (i + 1))).join('')}</div>` : ''}${khung(`<video src="${u(b.blob)}" controls playsinline loop autoplay ${t === 'guong' ? 'muted' : ''}></video>`)}<div class="x-hanh"><a class="nut" download="xuong-nhip-${t}-${s.xem + 1}.mp4" href="${u(b.blob)}">Tải về</a>${t === 'guong' ? '<button class="nut phu" data-lam="sangnhay">Cho nhảy</button>' : ''}</div><p class="mo">${b.ten ? an(b.ten) + '. ' : ''}${t === 'guong' ? 'Video không có tiếng, bạn thêm nhạc khi đăng.' : 'Đã lưu vào Lịch sử.'}</p>${t === 'qc' ? `<div class="x-hanh"><button class="nut phu" data-lam="quay">Dựng lại</button><button class="nut phu" data-lam="lai">Sản phẩm khác</button></div>` : ''}`;
    }
    if (t === 'qc' && s.loi.length) {
      const c = s.canh.filter(Boolean).length;
      return `${l}${o(c === 6 ? 'Đủ 6 cảnh' : c ? `Đã vẽ ${c} trên 6 cảnh` : 'Lời đã có', `<p class="mo">${c === 6 ? 'Xem kỹ sản phẩm trong từng cảnh, ưng rồi mới dựng.' : 'Sửa lời nếu cần, rồi để web vẽ.'}</p><button class="nut" data-lam="${c === 6 ? 'quay' : 've'}">${c === 6 ? 'Ưng, dựng video' : c ? 'Vẽ tiếp' : 'Vẽ 6 cảnh'}</button>${can(c === 6 ? GIU.doc : GIU.sua, c === 6 ? '' : 'Mỗi cảnh là một lần chạy.')}`)}`;
    }
    if (s.anhMac && t !== 'qc') return `${l}${khung(`<img src="${u(s.anhMac)}" alt="Người mẫu đã mặc đồ">`)}<p>Đồ đã đúng chưa? Xem kỹ hoa văn và hai bàn tay.</p><div class="x-hanh"><button class="nut" data-lam="quay">Ưng, quay video</button><button class="nut phu" data-lam="mac">Mặc lại</button></div>${can(giayQuay(s))}`;
    return l + khung(`<div class="x-cho"><b>Video sẽ hiện ở đây</b><span>${t === 'qc' ? 'Web vẽ 6 cảnh cho bạn xem trước, ưng rồi mới dựng.' : 'Web cho bạn xem ảnh mặc đồ trước, ưng rồi mới quay.'}</span></div>`, 'x-rong');
  }

  function veLam(t) {
    if (!oDang(t)) return; const s = S[t], co = document.activeElement?.dataset, y = scrollY, ho = [...document.querySelectorAll('.x-hang')].map(e => e.scrollLeft);
    chinh.innerHTML = `<h1 class="an">${TEN[t]}</h1>${the(t)}${khoHong ? '<p class="bao-loi" role="alert">Trình duyệt không cho lưu dữ liệu. Tắt chế độ ẩn danh, hoặc tải kết quả về ngay.</p>' : ''}<div class="x-hai ${s.anhMac || s.ban.length || s.loi.length || dang?.t === t || loi[t] ? 'x-co' : ''}"><div class="x-trai">${trai(t, s)}<p class="loi" id="x-loi" role="alert"></p></div><div class="x-phai">${phai(t, s)}</div></div>`;
    if (dang) chinh.querySelectorAll('[data-lam]').forEach(b => { b.disabled = true; });
    document.querySelectorAll('.x-hang').forEach((e, i) => { e.scrollLeft = ho[i] || 0; }); scrollTo(0, y);
    if (co?.dat) chinh.querySelector(`[data-dat="${co.dat}"][data-v="${CSS.escape(co.v)}"]`)?.focus({ preventScroll: true });
  }
  const nhac = m => { const e = $('#x-loi'); if (e) { e.textContent = m; e.scrollIntoView({ block: 'center' }); } };

  // ---- Việc AI ----
  async function viec(t, ten, ra, fn) {
    if (dang) return; loi[t] = null;
    dang = { t, ten, chu: 'Bắt đầu' }; veLam(t); if (innerWidth < 860) scrollTo({ top: 0, behavior: 'smooth' });
    const r = await chay({ ten: `${TEN[t]}: ${ten.toLowerCase()}`, cong: t, ra, link: '#/lam/' + t }, fn, c => { dang.chu = c; const e = $('#x-bao'); if (e && oDang(t)) e.textContent = c; });
    dang = null; if (r.loi && r.loi.loai !== 'dung') loi[t] = r.loi; await giu(t); veLam(t); return r;
  }
  const sua = (ds, lenh, op) => { op.bao('Đang dựng ảnh'); return ai.suaAnh({ anh: ds, lenh, ghep: d.ghepAnh }, op); };
  const LAM = {
    async mac(t, s) {
      if (!mon(s.do)) return nhac('Bạn chưa đưa ảnh bộ đồ'); if (t === 'nhay' && !cu(s.cu)?.clip) return nhac('Bạn chưa đưa clip nhảy mẫu'); if (!s.dongY) return nhac('Cần đánh dấu ô xác nhận trước khi chạy');
      await viec(t, 'Mặc đồ', 'anh', async op => {
        const g = anhMau(mau(s.mau)), ds = [await layBlob(g[0]), mon(s.do).anh[0], ...(g[1] ? [await layBlob(g[1])] : [])];
        const canh = t === 'guong' ? `The person stands in front of a full length mirror in ${CHO[s.cho]}, taking a mirror photo with a phone held at chest height so the face is fully visible` : `The person stands relaxed facing the camera in ${CHO[s.cho]}, arms free, nothing in the hands`;
        const b = await sua(ds, `Create a realistic vertical 9:16 full body photo of the person from the first image wearing the outfit from the second image.${g[1] ? ' The third image shows the same person from another angle.' : ''} Keep the face, hair and body shape of the person identical. Keep the color, pattern, fabric and cut of the outfit identical. ${canh}. Whole body and feet visible, adult, fully clothed, natural skin, correct hands.`, op);
        s.anhMac = await d.chuanAnh(b); s.ban = []; s.xem = 0; return s.anhMac;
      });
    },
    async quay(t, s) {
      if (t === 'qc') return dungQc(s);
      const c = cu(s.cu); if (!c) return nhac('Bạn chưa chọn cử động'); if (t === 'nhay' && !c.clip) return nhac('Bạn chưa đưa clip nhảy mẫu');
      await viec(t, 'Quay video', 'video', async op => {
        let v;
        if (c.clip) {
          op.bao('Đang cắt clip mẫu'); const g = Math.min(s.giay, Math.max(2, c.dai - s.tu)), m = await d.catClip(c.clip, s.tu, g);
          v = await ai.copyChuyenDong({ anh: s.anhMac, clip: m, giay: g }, op);
          if (t === 'nhay') { op.bao('Đang ghép nhạc của clip'); v = await d.catTieng(m, 0, g).then(a => d.datTieng(v, a)).catch(() => v); }
        } else v = await ai.anhThanhVideo({ anh: s.anhMac, giay: s.giay, tiLe: await d.tiLeAnh(s.anhMac), lenh: `Handheld phone video in a mirror. The person is trying on an outfit: ${c.lenh}.${s.sua.trim() ? ` Follow this request: ${s.sua.trim()}.` : ''} Natural smooth human motion, the face, body and clothes stay identical, no talking, no text.` }, op);
        if (t === 'guong') v = await d.tatTieng(v).catch(() => v);
        v = new Blob([v], { type: 'video/mp4' }); s.ban.push({ blob: v, ten: c.ten }); s.xem = s.ban.length - 1; return v;
      });
    },
    lai(t, s) { Object.assign(s, t === 'qc' ? { sp: null, ten: '', hay: '', loi: [], canh: [] } : { do: 0, sua: '' }, { anhMac: null, ban: [], xem: 0 }); loi[t] = null; giu(t); veLam(t); scrollTo(0, 0); },
    async sangnhay(t, s) { await mo('nhay'); Object.assign(S.nhay, { mau: s.mau, do: s.do, dongY: s.dongY, anhMac: null, ban: [], xem: 0 }); giu('nhay'); location.hash = '#/lam/nhay'; },
    viet(t, s) {
      if (!s.sp) return nhac('Bạn chưa đưa ảnh sản phẩm'); if (!s.ten.trim()) return nhac('Bạn chưa ghi tên sản phẩm'); if (!s.dongY) return nhac('Cần đánh dấu ô xác nhận trước khi chạy');
      const hoa = x => x[0].toUpperCase() + x.slice(1), y = [...s.hay.split(/[,;.\n]+/).map(x => x.trim()).filter(Boolean).map(hoa), 'Nhìn gần thì như thế này', 'Mình dùng thử cho bạn xem', 'Xem thêm một góc nữa nhé'].slice(0, 3);
      s.loi = [`Bạn đang tìm ${s.ten.trim()}?`, 'Mình mở ra xem cùng bạn nhé', ...y, 'Bạn thích thì xem link bên dưới nha']; s.canh = []; s.ban = []; giu(t); veLam(t); scrollTo(0, 0);
    },
    suaqc(t, s) { s.loi = []; s.canh = []; s.ban = []; loi[t] = null; giu(t); veLam(t); },
    ve: (t, s) => veCanh(s, [0, 1, 2, 3, 4, 5].filter(i => !s.canh[i])),
    ve1: (t, s, b) => veCanh(s, [+b.dataset.i]),
  };
  const veCanh = (s, ds) => viec('qc', 'Vẽ cảnh', null, async op => {
    const m = await layBlob(anhMau(mau(s.mau))[0]);
    for (const [k, i] of ds.entries()) {
      const bao = x => op.bao(`Cảnh ${k + 1} trên ${ds.length}. ${x}`), lenh = `${CANH[i]}. The product is ${s.ten.trim()}. Keep the product's shape, color and logo identical to its image.`;
      const b = i === 4 ? await sua([s.sp], `Create a realistic vertical 9:16 photo. ${lenh}`, { ...op, bao }) : await sua([m, s.sp], `Create a realistic vertical 9:16 photo with the person from the first image and the product from the second image. ${lenh} Keep the person's face and hair identical, adult, fully clothed, correct hands.`, { ...op, bao });
      s.canh[i] = await d.chuanAnh(b); s.ban = []; await giu('qc');
    }
    return null;
  });
  const dungQc = s => viec('qc', 'Dựng video', 'video', async op => {
    if (s.loi.some(x => !x.trim())) throw new Error('Có cảnh chưa có lời đọc');
    op.bao('Đang đọc lời'); const doc = await ai.giong({ chu: s.loi.map(x => x.trim().replace(/[.?!]*$/, m => m || '.')).join(' '), giong: s.giong }, op);
    const am = await d.catTieng(new Blob([doc], { type: 'audio/wav' }), 0, 20), { giay } = await d.doDai(am), tong = s.loi.reduce((a, x) => a + x.length + 5, 0); let dong = null, chu = '';
    if (s.cach === '1') try { dong = await ai.anhThanhVideo({ anh: s.canh[1], giay: 3, lenh: 'The person gently moves the product toward the camera and smiles, natural motion, no talking, no text.' }, op); }
      catch (e) { if (e.loai === 'dung') throw e; chu = 'Không đủ lượt quay cảnh động, web đã dùng cảnh ảnh'; }
    const ds = []; for (const [i, l] of s.loi.entries()) { if (op.tinHieu.aborted) throw Object.assign(new Error('Đã dừng'), { loai: 'dung' }); op.bao(`Đang dựng cảnh ${i + 1} trên 6`); ds.push(await d.canhPhim({ anh: s.canh[i], clip: i === 1 ? dong : null, chu: l.trim(), giay: giay * (l.length + 5) / tong, lui: i % 2 === 1 })); }
    op.bao('Đang ghép video'); const v = new Blob([await d.noiClip(ds, { w: 720, h: 1280, am })], { type: 'video/mp4' });
    s.ban.push({ blob: v, ten: chu }); s.xem = s.ban.length - 1; return v;
  });

  // ---- Kho ----
  const KHO = { mau: ['Người mẫu', ['Tất cả', 'Của tôi', 'Có sẵn']], do: ['Tủ đồ', ['Tất cả', ...NHOM_DO]], cu: ['Cử động', ['Tất cả', 'Có sẵn', 'Clip của tôi']] };
  const khongDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  function veKho(k) {
    const [, trangNay, khoNay] = location.hash.split('/'); if (trangNay !== 'kho' || (khoNay || 'mau') !== k) return; const s = S.guong, cua = K.filter(x => x.loai === k);
    const ds = (k === 'mau' ? [...cua, ...SAN] : k === 'cu' ? [...cua, ...CU_DONG.map(c => ({ ...c, san: 1, mo: 'Có sẵn' }))] : cua).filter(x => (loc === 'Tất cả' || loc === x.nhom || (loc === 'Có sẵn' ? x.san : /của tôi/i.test(loc) && !x.san)) && khongDau(x.ten).includes(khongDau(tu)));
    const m = mau(s.mau), q = mon(s.do), c = cu(s.cu) || CU_DONG[0];
    chinh.innerHTML = `<h1>Kho của bạn</h1><p class="mo">Lưu một lần, video nào cũng dùng lại được. Kho nằm trong trình duyệt này.</p><nav class="x-kt" aria-label="Các kho">${Object.entries(KHO).map(([i, [t]]) => `<a href="#/kho/${i}" ${i === k ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
    <div class="x-loc"><input type="search" id="x-tim" value="${an(tu)}" placeholder="Tìm trong kho" aria-label="Tìm trong kho">${KHO[k][1].map(x => `<button type="button" data-loc="${x}" aria-pressed="${x === loc}">${x}</button>`).join('')}</div>
    ${hop ? hopMau() : ''}<p class="loi" id="x-loi" role="alert"></p>
    <div class="x-luoi">${k === 'mau' ? `<button type="button" class="x-moi" data-hop><b>+</b>Thêm người mẫu</button>` : tep(k === 'do' ? 'khodo' : 'khocu', `<b>+</b>${k === 'do' ? 'Thêm ảnh đồ' : 'Thêm clip của tôi'}`, 'Thêm vào kho', 'x-moi', k === 'do' ? 'image/*' : 'video/*', 'multiple')}
    ${ds.map(x => `<article class="x-the ${String(s[k]) === String(x.id) ? 'x-c' : ''}"><button type="button" data-chonkho="${x.id}" aria-pressed="${String(s[k]) === String(x.id)}"><span class="x-g">${k === 'cu' ? xemCu(x) : (x.url || x.anh).map(a => `<img src="${u(a)}" alt="">`).join('')}</span><b>${an(x.ten)}</b><small>${x.mo || (k === 'mau' ? x.anh.length + ' góc' : k === 'do' ? x.nhom : x.dai.toFixed(1) + ' giây')}</small></button>${x.san ? '' : `<div class="x-viec">${k === 'do' ? `<select data-nhom="${x.id}" aria-label="Loại đồ">${NHOM_DO.map(n => `<option ${n === x.nhom ? 'selected' : ''}>${n}</option>`).join('')}</select>` : ''}<button type="button" data-ten="${x.id}">Đổi tên</button><button type="button" class="x-xoa" data-xoa="${x.id}">Xoá</button></div>`}</article>`).join('')}</div>
    ${ds.length ? '' : `<p class="trong">${tu || loc !== 'Tất cả' ? 'Không có gì khớp.' : 'Chưa có gì ở đây.'}</p>`}
    <div class="x-thanh"><a href="#/kho/mau"><img src="${u(anhMau(m)[0])}" alt=""><span><small>Người mẫu</small>${an(m.ten)}</span></a><a href="#/kho/do">${q ? `<img src="${u(q.anh[0])}" alt="">` : '<i>+</i>'}<span><small>Đồ</small>${q ? an(q.ten) : 'Chưa chọn'}</span></a><a href="#/kho/cu"><i>${xemCu(c)}</i><span><small>Cử động</small>${an(c.ten)}</span></a><a class="nut" href="#/lam/guong" data-toilam>Dùng bộ này</a></div>`;
  }
  const hopMau = () => `<form class="x-o x-hop" id="x-hop"><h2>Thêm người mẫu</h2><label>Tên<input name="ten" maxlength="30" value="${an(hop.ten)}" placeholder="Ví dụ: A"></label><div class="x-doi3">${['Trước', 'Nghiêng', 'Sau'].map((x, i) => hop.anh[i] ? `<div class="x-anh"><img src="${u(hop.anh[i])}" alt="Góc ${x.toLowerCase()}">${tep('goc' + i, 'Đổi', 'Đổi ảnh góc ' + x, 'x-doi')}</div>` : tep('goc' + i, `<b>+</b>${x}${i ? '<small>không bắt buộc</small>' : ''}`, 'Ảnh góc ' + x, 'x-trong')).join('')}</div>
    <p class="mo">Ảnh rõ mặt, một người. Chưa có ảnh thì dùng <a href="#/tao/ve-nhanvat">Vẽ nhân vật bằng mô tả</a> rồi tải về.</p><label class="cam x-cam"><input type="checkbox" name="dy" ${hop.dy ? 'checked' : ''}><span>Đây là nhân vật AI hoặc người đã đồng ý, từ 18 tuổi trở lên.</span></label><div class="x-hanh"><button class="nut">Lưu người mẫu</button><button type="button" class="nut phu" data-dong>Đóng</button></div></form>`;
  const tenFile = f => f.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Chưa đặt tên';
  const them = async x => { try { await kho.luu(x, 'kho'); } catch { khoHong = true; } K.unshift(x); return x; };
  let dem = 0; const soMoi = () => Date.now() * 10 + (dem++ % 10);
  const themDo = async f => them({ id: soMoi(), loai: 'do', ten: tenFile(f), nhom: 'Cả bộ', anh: [await d.chuanAnh(f)] });
  const themClip = async f => { if (f.size > 200e6) throw new Error('File lớn hơn 200 MB, hãy cắt bớt'); const { giay } = await d.doDai(f); if (giay < 2) throw new Error('Clip phải dài ít nhất 2 giây'); return them({ id: soMoi(), loai: 'cu', ten: tenFile(f), dai: giay, clip: new Blob([f], { type: f.type || 'video/mp4' }), anh: await d.khungHinh(f, Math.min(1, giay / 2)) }); };

  // ---- Sự kiện ----
  const trang = () => { const [, a, b] = location.hash.split('/'); return a === 'lam' && S[b] ? ['lam', b, S[b]] : a === 'kho' ? ['kho', KHO[b] ? b : 'mau', S.guong] : []; };
  const so = v => /^\d+$/.test(v) ? +v : v;
  chinh.addEventListener('click', async e => {
    const b = e.target.closest('button,[data-toilam]'), [a, t, s] = trang(); if (!b || !a) return; const x = b.dataset;
    if (a === 'lam') {
      if (x.dat) { s[x.dat] = ['mau', 'do', 'cu', 'giay', 'xem'].includes(x.dat) ? so(x.v) : x.v; if (x.dat === 'cu') s.tu = 0; giu(t); veLam(t); }
      else if (x.lam && !dang) LAM[x.lam](t, s, b);
      return;
    }
    if (x.loc) { loc = x.loc; veKho(t); }
    else if (x.chonkho) { s[t] = so(x.chonkho); if (t === 'cu') s.tu = 0; if (t !== 'cu') { s.anhMac = null; s.ban = []; } giu('guong'); const y = scrollY; veKho(t); scrollTo(0, y); }
    else if ('toilam' in x) { s.ban = []; giu('guong'); }
    else if ('hop' in x) { hop = { ten: '', anh: [] }; veKho(t); $('#x-hop input').focus(); }
    else if ('dong' in x) { hop = null; veKho(t); }
    else if (x.ten) { const m = K.find(i => i.id === +x.ten), h = b.closest('article'), n = h.querySelector('b'); const i = document.createElement('input'); i.value = m.ten; i.maxLength = 30; i.setAttribute('aria-label', 'Tên mới'); n.closest('button').after(i); i.focus(); i.select(); const xong = async () => { m.ten = i.value.trim() || m.ten; i.onblur = null; await kho.luu(m, 'kho').catch(() => {}); veKho(t); }; i.onblur = xong; i.onkeydown = k => { if (k.key === 'Enter') xong(); }; }
    else if (x.xoa) { if (!x.chac) { x.chac = 1; b.textContent = 'Bấm lần nữa để xoá'; return; } await kho.xoa(+x.xoa, 'kho'); K = K.filter(i => i.id !== +x.xoa); veKho(t); }
  });
  chinh.addEventListener('input', e => {
    const [a, t, s] = trang(), x = e.target.dataset; if (!a) return;
    if (e.target.id === 'x-tim') { tu = e.target.value; const c = e.target.selectionStart; veKho(t); const i = $('#x-tim'); i.focus(); i.setSelectionRange(c, c); }
    else if (a === 'kho') { if (hop && e.target.name === 'ten') hop.ten = e.target.value; if (hop && e.target.name === 'dy') hop.dy = e.target.checked; }
    else if (x.chu) { s[x.chu] = e.target.value; giu(t); } else if (x.loi) { s.loi[+x.loi] = e.target.value; giu(t); }
    else if ('tu' in x) { s.tu = +e.target.value; $('#x-tu').textContent = s.tu; giu(t); } else if ('dongy' in x) { s.dongY = e.target.checked; giu(t); }
  });
  chinh.addEventListener('change', async e => {
    const [a, t, s] = trang(), x = e.target.dataset, ds = [...(e.target.files || [])]; if (!a) return;
    if (x.nhom) { const m = K.find(i => i.id === +x.nhom); m.nhom = e.target.value; await kho.luu(m, 'kho').catch(() => {}); return veKho(t); }
    if (!x.tep || !ds.length) return; const k = x.tep;
    try {
      if (k === 'do') { s.do = (await themDo(ds[0])).id; s.anhMac = null; s.ban = []; }
      else if (k === 'sp') { s.sp = await d.chuanAnh(ds[0]); s.canh = []; }
      else if (k === 'clip') { s.cu = (await themClip(ds[0])).id; s.tu = 0; }
      else if (k.startsWith('goc')) hop.anh[+k[3]] = await d.chuanAnh(ds[0]);
      else for (const f of ds) await (k === 'khodo' ? themDo : themClip)(f);
      if (a === 'lam') { giu(t); veLam(t); } else veKho(t);
    } catch (l) { nhac(l.message); }
  });
  chinh.addEventListener('submit', async e => {
    if (e.target.id !== 'x-hop') return; e.preventDefault();
    if (!hop.ten.trim()) return nhac('Bạn chưa đặt tên'); if (!hop.anh[0]) return nhac('Cần ít nhất ảnh góc trước'); if (!hop.dy) return nhac('Cần đánh dấu ô xác nhận');
    const m = await them({ id: soMoi(), loai: 'mau', ten: hop.ten.trim(), anh: hop.anh.filter(Boolean) }); hop = null; S.guong.mau = m.id; S.guong.anhMac = null; S.guong.ban = []; giu('guong'); veKho('mau');
  });

  const san = taiKho();
  return {
    dau() {
      chinh.innerHTML = `<h1 class="an">Xưởng Nhịp</h1>${coKhoa() ? '' : '<p class="nhac x-nhac">Cần khoá miễn phí thì web mới quay được video. <a href="#/cai-dat">Thêm khoá, mất khoảng 3 phút</a></p>'}<div class="x-ba">${[['guong', 'guong', 'Đưa ảnh bộ đồ của shop, người mẫu mặc và tự quay trong gương.'], ['nhay', 'nhay', 'Thêm một clip nhảy, người mẫu làm theo.'], ['qc', 'coc', 'Một ảnh sản phẩm thành 6 cảnh có giọng đọc.']].map(([k, a, m]) => `<a href="#/lam/${k}"><img src="img/${a}.jpg" alt=""><div><h2>${TEN[k]}</h2><p>${m}</p><span>Làm video này</span></div></a>`).join('')}</div>`;
    },
    async lam(t) { if (!TEN[t]) return false; chinh.innerHTML = `<h1 class="an">${TEN[t]}</h1>`; await san; await mo(t); veLam(t); },
    async kho(k = 'mau') { if (!KHO[k]) return false; tu = ''; loc = 'Tất cả'; hop = null; chinh.innerHTML = '<h1>Kho của bạn</h1>'; await san; await mo('guong'); veKho(k); },
  };
}
