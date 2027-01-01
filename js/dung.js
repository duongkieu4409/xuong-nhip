// Cắt, ghép, trộn tiếng, dựng video chữ. Tất cả chạy trên máy người dùng, không tốn lượt AI.
import { FFmpeg } from '../vendor/ffmpeg/index.js';
const LOI = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/ffmpeg-core';
let may, so = 0, hang = Promise.resolve();

async function mo() {
  if (may) return may;
  const ve = async (u, t) => { const r = await fetch(u); if (!r.ok) throw new Error('Không tải được bộ dựng video'); return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: t })); };
  const m = new FFmpeg();
  await m.load({ coreURL: await ve(LOI + '.js', 'text/javascript'), wasmURL: await ve(LOI + '.wasm', 'application/wasm') });
  return (may = m);
}
// file: [[tên, Blob|chuỗi]], trả về Blob. Mỗi lần chỉ chạy một lệnh.
function chay(file, lenh, ra, loai) {
  const viec = hang.then(async () => {
    const m = await mo(); let nhat = [];
    const ghi = ({ message }) => { nhat.push(message); if (nhat.length > 30) nhat.shift(); };
    m.on('log', ghi);
    try {
      for (const [t, b] of file) await m.writeFile(t, typeof b === 'string' ? b : new Uint8Array(await b.arrayBuffer()));
      if (await m.exec(lenh.concat(ra)) !== 0) throw new Error('Dựng video lỗi: ' + nhat.slice(-3).join(' ').slice(0, 250));
      return new Blob([await m.readFile(ra)], { type: loai });
    } finally { m.off('log', ghi); for (const t of [...file.map(x => x[0]), ra]) await m.deleteFile(t).catch(() => {}); }
  });
  hang = viec.catch(() => {});
  return viec;
}
const X264 = ['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];

export function doDai(b) {
  return new Promise((ok, loi) => {
    const v = document.createElement(b.type.startsWith('audio') ? 'audio' : 'video'), u = URL.createObjectURL(b);
    v.preload = 'metadata';
    v.onloadedmetadata = () => {
      const xong = () => { const kq = { giay: v.duration, w: v.videoWidth || 0, h: v.videoHeight || 0 }; URL.revokeObjectURL(u); ok(kq); };
      if (isFinite(v.duration)) return xong();
      v.ondurationchange = () => isFinite(v.duration) && xong(); v.currentTime = 1e7;
    };
    v.onerror = () => { URL.revokeObjectURL(u); loi(new Error('Không đọc được file này, hãy thử MP4 hoặc MP3')); };
    v.src = u;
  });
}
// Cắt một đoạn và thu nhỏ để gửi lên AI nhanh hơn
export async function catClip(b, tu, giay) {
  const n = 'v' + so++;
  return chay([[n, b]], ['-ss', String(tu), '-i', n, '-t', String(giay), '-vf', "scale='if(gt(iw,ih),-2,min(720,iw))':'if(gt(iw,ih),min(720,ih),-2)',fps=30", ...X264, '-c:a', 'aac'], n + '.mp4', 'video/mp4');
}
export async function catTieng(b, tu, giay) {
  const n = 'a' + so++;
  return chay([[n, b]], ['-ss', String(tu), '-i', n, '-t', String(giay), '-vn', '-ac', '2', '-ar', '44100'], n + '.wav', 'audio/wav');
}
export const layTieng = b => catTieng(b, 0, 60);
// Ghép nối các clip về cùng khung hình. Tiếng lấy từ `am` nếu có, không thì bỏ.
export async function noiClip(ds, { w = 576, h = 1024, am } = {}) {
  const n = ds.map(() => 'n' + so++), a = 'a' + so++;
  const loc = n.map((_, i) => `[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,fps=30[v${i}]`).join(';') + ';' + n.map((_, i) => `[v${i}]`).join('') + `concat=n=${n.length}:v=1:a=0[v]`;
  return chay([...ds.map((b, i) => [n[i], b]), ...(am ? [[a, am]] : [])], [...n.flatMap(x => ['-i', x]), ...(am ? ['-i', a] : []), '-filter_complex', loc, '-map', '[v]', ...(am ? ['-map', `${n.length}:a:0`, '-c:a', 'aac', '-shortest'] : []), ...X264], 'ra' + so++ + '.mp4', 'video/mp4');
}
// Đặt tiếng mới lên video. Video ngắn hơn thì lặp hình cho đủ.
export async function datTieng(v, am) {
  const n = 'v' + so++, a = 'a' + so++, { giay } = await doDai(am);
  return chay([[n, v], [a, am]], ['-stream_loop', '-1', '-i', n, '-i', a, '-map', '0:v:0', '-map', '1:a:0', '-t', giay.toFixed(2), ...X264, '-c:a', 'aac'], 'ra' + so++ + '.mp4', 'video/mp4');
}
// AI làm nét luôn trả gấp đôi, nên thu về đúng cỡ người dùng chọn
export async function vuaKho(b, canh) {
  const { w, h } = await doDai(b); if (Math.min(w, h) <= canh) return b;
  const n = 'v' + so++;
  return chay([[n, b]], ['-i', n, '-vf', w > h ? `scale=-2:${canh}` : `scale=${canh}:-2`, ...X264, '-c:a', 'copy'], n + '.mp4', 'video/mp4');
}
export const imLang = giay => chay([], ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', String(giay)], 'im' + so++ + '.wav', 'audio/wav');

export async function chuanAnh(b, max = 1280) {
  const u = URL.createObjectURL(b);
  try {
    const i = new Image(); i.src = u;
    await i.decode().catch(() => { throw new Error('Không đọc được ảnh này, hãy thử JPG hoặc PNG'); });
    const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    return await raBlob(c, 'image/jpeg');
  } finally { URL.revokeObjectURL(u); }
}
const raBlob = (c, t = 'image/png') => new Promise((ok, loi) => c.toBlob(b => b ? ok(b) : loi(new Error('Không tạo được ảnh')), t, 0.93));
export const tiLeGan = r => r > 1.25 ? '16:9' : r < 0.8 ? '9:16' : '1:1';
export async function tiLeAnh(b) { const i = await createImageBitmap(b); const r = i.width / i.height; i.close(); return tiLeGan(r); }

export async function ghepAnh(ds) {
  const m = await Promise.all(ds.map(b => createImageBitmap(b))), h = 1024, c = document.createElement('canvas');
  const w = m.map(i => Math.round(i.width * h / i.height)); c.width = w.reduce((a, b) => a + b, 0); c.height = h;
  let x = 0; m.forEach((i, k) => { c.getContext('2d').drawImage(i, x, 0, w[k], h); x += w[k]; });
  return raBlob(c, 'image/jpeg');
}
export function khungHinh(b, luc = 0) {
  return new Promise((ok, loi) => {
    const v = document.createElement('video'), u = URL.createObjectURL(b);
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onloadeddata = () => { v.currentTime = luc < 0 ? Math.max(0, v.duration + luc) : Math.max(0.01, luc); };
    v.onseeked = () => { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); URL.revokeObjectURL(u); raBlob(c, 'image/jpeg').then(ok, loi); };
    v.onerror = () => { URL.revokeObjectURL(u); loi(new Error('Không đọc được video')); };
    v.src = u; v.load();
  });
}

// Bài viết thành video: mỗi cụm chữ một khung hình, thời lượng chia theo số chữ
export async function videoChu({ tieuDe, bai, kenh, mau, anh = [], am }) {
  const W = 720, H = 1280, { giay } = await doDai(am);
  const cum = [];
  for (const cau of bai.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*/g) || [bai]) {
    let d = '';
    for (const t of cau.trim().split(' ')) { if ((d + ' ' + t).length > 58) { cum.push(d.trim()); d = ''; } d += ' ' + t; }
    if (d.trim()) cum.push(d.trim());
  }
  const canh = [{ chu: tieuDe, to: true }, ...cum.map(chu => ({ chu }))], tong = canh.reduce((a, c) => a + c.chu.length + 6, 0);
  const hinh = await Promise.all(anh.map(b => createImageBitmap(b)));
  await document.fonts.ready;
  const file = [], ds = [], g0 = 'c' + so++;
  for (const [k, c] of canh.entries()) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = mau[0]; x.fillRect(0, 0, W, H);
    const im = hinh.length ? hinh[Math.min(hinh.length - 1, Math.floor(k * hinh.length / canh.length))] : null;
    if (im) {
      const s = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s);
      const g = x.createLinearGradient(0, H * .35, 0, H); g.addColorStop(0, mau[0] + '00'); g.addColorStop(.55, mau[0] + 'e6'); g.addColorStop(1, mau[0]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    } else { x.fillStyle = mau[1]; x.globalAlpha = .16; x.beginPath(); x.arc(W * (k % 2 ? .1 : .9), H * .2, 330, 0, 7); x.fill(); x.globalAlpha = 1; }
    const co = c.to ? 72 : 54; x.font = `800 ${co}px "Be Vietnam Pro", sans-serif`; x.textBaseline = 'top';
    const dong = []; let d = '';
    for (const t of c.chu.split(' ')) { if (x.measureText(d + t).width > W - 120) { dong.push(d); d = ''; } d += t + ' '; } dong.push(d);
    let y = im ? H - 250 - dong.length * co * 1.28 : (H - dong.length * co * 1.28) / 2;
    x.fillStyle = mau[1]; x.fillRect(60, y - 42, 84, 10); x.fillStyle = '#fff';
    for (const t of dong) { x.fillText(t.trim(), 60, y); y += co * 1.28; }
    if (kenh) { x.font = '600 30px "Be Vietnam Pro", sans-serif'; x.fillStyle = mau[1]; x.fillText(kenh, 60, 70); }
    x.fillStyle = mau[1]; x.fillRect(0, H - 12, W * (k + 1) / canh.length, 12);
    const t = `${g0}_${k}.png`; file.push([t, await raBlob(cv)]); ds.push(`file '${t}'\nduration ${(giay * (c.chu.length + 6) / tong).toFixed(3)}`);
  }
  file.push([g0 + '.txt', ds.join('\n') + `\nfile '${file.at(-1)[0]}'\n`], [g0 + 'a', am]);
  return chay(file, ['-f', 'concat', '-safe', '0', '-i', g0 + '.txt', '-i', g0 + 'a', '-vf', 'fps=15', '-t', giay.toFixed(2), ...X264, '-c:a', 'aac'], g0 + '.mp4', 'video/mp4');
}

// Một cảnh quảng cáo: clip hoặc ảnh phóng dần, kèm chữ ở dưới
export async function canhPhim({ anh, clip, giay, chu = '', lui = false }) {
  const W = 720, H = 1280, c = document.createElement('canvas'), x = c.getContext('2d'), k = so++; c.width = W; c.height = H;
  if (chu) {
    await document.fonts.ready; x.font = '800 50px "Be Vietnam Pro", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'top'; x.lineJoin = 'round';
    const dong = []; let d = ''; for (const t of chu.split(' ')) { if (d && x.measureText(d + ' ' + t).width > W - 110) { dong.push(d); d = t; } else d = d ? d + ' ' + t : t; } dong.push(d);
    let y = H - 250 - dong.length * 64; for (const t of dong) { x.lineWidth = 12; x.strokeStyle = '#120c25'; x.strokeText(t, W / 2, y); x.fillStyle = '#fff'; x.fillText(t, W / 2, y); y += 64; }
  }
  const n = Math.max(1, Math.round(giay * 25)), vao = clip ? ['-stream_loop', '-1', '-i', 'h' + k] : ['-i', 'h' + k];
  const hinh = clip ? `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=25[b]` : `[0:v]scale=864:1536:force_original_aspect_ratio=increase,crop=864:1536,zoompan=z='${lui ? `1.12-0.12*on/${n}` : `1+0.12*on/${n}`}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${n}:s=${W}x${H}:fps=25[b]`;
  return chay([['h' + k, clip || anh], [`c${k}.png`, await raBlob(c)]], [...vao, '-i', `c${k}.png`, '-filter_complex', hinh + ';[b][1:v]overlay,setsar=1[v]', '-map', '[v]', '-t', (n / 25).toFixed(2), ...X264, '-an'], `canh${k}.mp4`, 'video/mp4');
}
export const tatTieng = async v => { const n = 't' + so++; return chay([[n, v]], ['-i', n, '-c:v', 'copy', '-an'], n + '.mp4', 'video/mp4'); };
