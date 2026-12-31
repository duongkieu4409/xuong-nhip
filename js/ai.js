// Lõi gọi AI miễn phí trên Hugging Face ZeroGPU. Chạy ngay trong trình duyệt, không qua máy chủ riêng.
import { Client, handle_file } from '../vendor/gradio.js';

let khoa = '';
export const datKhoa = k => { khoa = (k || '').trim(); ketNoi.clear(); };
const ketNoi = new Map();

export class LoiAI extends Error {
  constructor(msg, loai) { super(msg); this.loai = loai; }
}

export function dichLoi(e) {
  if (e instanceof LoiAI) return e;
  const m = String(e?.message || e?.original_msg || e || 'Lỗi không rõ');
  if (/quota|exceeded your|ZeroGPU runs/i.test(m)) return new LoiAI('Hết lượt máy miễn phí hôm nay. ' + (khoa ? 'Lượt mới có sau 24 giờ kể từ lần dùng đầu, hoặc chọn video ngắn hơn.' : 'Dán khoá Hugging Face miễn phí ở mục Cài đặt để có 5 phút mỗi ngày (chưa có khoá chỉ được 2 phút).') + ` [${m.slice(0, 160)}]`, 'het-luot');
  if (/token|unauthori|401|403/i.test(m)) return new LoiAI('Khoá Hugging Face không đúng hoặc đã bị thu hồi. Kiểm tra lại ở mục Cài đặt.', 'khoa');
  if (/not found|paused|build|runtime|sleep|metadata could not|config|fetch|network|connect/i.test(m)) return new LoiAI('AI này đang tắt hoặc mất mạng, thử lại sau ít phút. [' + m.slice(0, 160) + ']', 'mang');
  return new LoiAI(m.slice(0, 400), 'khac');
}

async function noi(space) {
  if (!ketNoi.has(space)) {
    const p = Client.connect(space, { ...(khoa ? { token: khoa } : {}), events: ['data', 'status'] });
    ketNoi.set(space, p);
    p.catch(() => ketNoi.delete(space));
  }
  return ketNoi.get(space);
}

export async function goi(space, api, du_lieu, { bao = () => {}, tinHieu } = {}) {
  let viec;
  const dung = () => { try { viec?.cancel(); } catch {} };
  try {
    bao('Đang nối tới AI');
    const c = await noi(space);
    if (tinHieu?.aborted) throw new LoiAI('Đã dừng', 'dung');
    viec = c.submit(api, du_lieu);
    tinHieu?.addEventListener('abort', dung, { once: true });
    let kq;
    for await (const s of viec) {
      if (tinHieu?.aborted) throw new LoiAI('Đã dừng', 'dung');
      if (s.type === 'data') kq = s.data;
      if (s.type === 'status') {
        if (s.stage === 'error') throw new Error(s.message || 'AI báo lỗi');
        const pt = s.progress_data?.at?.(-1);
        if (s.stage === 'pending') bao(s.position > 0 ? `Đang xếp hàng, còn ${s.position} người phía trước` : 'Đang chờ máy trống');
        else if (s.stage === 'generating' || pt) bao('AI đang làm' + (pt?.progress ? ` ${Math.round(pt.progress * 100)}%` : ''));
      }
    }
    if (tinHieu?.aborted) throw new LoiAI('Đã dừng', 'dung');
    if (!kq) throw new Error('AI không trả kết quả');
    return kq;
  } catch (e) { throw dichLoi(e); }
  finally { tinHieu?.removeEventListener('abort', dung); }
}

// Tìm đường dẫn file ở mọi kiểu trả về của Gradio
export function layLink(x) {
  if (!x) return null;
  if (typeof x === 'string') return /^https?:/.test(x) ? x : null;
  if (Array.isArray(x)) { for (const i of x) { const l = layLink(i); if (l) return l; } return null; }
  return x.url || layLink(x.video) || layLink(x.image) || layLink(x.value) || null;
}
export async function taiVe(x) {
  const l = layLink(x);
  if (!l) throw new LoiAI('AI không trả về file', 'khac');
  let r = await fetch(l);
  if (!r.ok && khoa) r = await fetch(l, { headers: { Authorization: 'Bearer ' + khoa } });
  if (!r.ok) throw new LoiAI('Không tải được kết quả (' + r.status + ')', 'mang');
  return r.blob();
}
const f = b => (b ? handle_file(b) : null);
const video = b => (b ? { video: handle_file(b), subtitles: null } : null);

export const KHUNG = { '9:16': [576, 1024], '16:9': [1024, 576], '1:1': [768, 768] };

// Số giây máy AI giữ trước khi chạy, theo công thức công khai của SCAIL-2
export function luotCopy(giay, net = '512p') {
  const [w, h] = net === '704p' ? [1280, 704] : [896, 512];
  const n = Math.max(5, Math.round(giay * 16));
  let t = 10 + 0.09 * n;
  for (let i = 0; i < n; i += 76) {
    const k = Math.min(81, n - i), tok = (1.25 * (Math.floor((k - 1) / 4) + 1) + 1) * w * h / 256;
    t += 6 * tok * (1.25e-4 + 1.86e-9 * tok) + 2 + 0.065 * k * w * h / 450000;
  }
  return Math.ceil((t * 1.15 + 10) / 5) * 5 * 2;
}

// Bản Nhanh: công thức công khai của Wan 2.2 Animate, bản Low Res, 30 hình mỗi giây
export function luotNhanh(giay) {
  const n = Math.round(giay * 30), t = 2 + 0.12 * n + Math.ceil((n - 1) / 76) * 16;
  return Math.ceil((t * 1.25 + 10) / 5) * 5 * 2;
}
export function luotNoi(giay) { return 2 * Math.ceil(1.5 * (14 + 0.15 * 0.459 * giay * 24)); } // máy xlarge tính gấp đôi

const sangChu = b => new Promise((ok, loi) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = loi; r.readAsDataURL(b); });

// Thử lần lượt. Chỉ chuyển sang AI dự phòng khi AI trước hỏng, không phải khi hết lượt.
async function lanLuot(cach, o) {
  let cuoi;
  for (const [i, c] of cach.entries()) {
    if (o?.tinHieu?.aborted) throw new LoiAI('Đã dừng', 'dung');
    try { if (i) o?.bao?.('AI thứ nhất đang hỏng, chuyển sang AI dự phòng'); return await c(); }
    catch (e) { cuoi = dichLoi(e); if (['het-luot', 'khoa', 'dung'].includes(cuoi.loai)) throw cuoi; }
  }
  throw cuoi;
}

const scail = (v, o) => goi('alexnasa/SCAIL-2-ZEROGPU', '/animate_scene', {
  input_video: f(v.clip), ref_image: f(v.anh), mode: v.nen === 'video' ? 'Character Swap' : 'Pose Retarget', resolution: '512p',
  max_duration_s: v.giay, prompt: v.lenh || '', characters: v.nguoi > 1 ? '2 Characters' : '1 Character', subject: 'person. character.',
  relight: true, seed: 0, randomize_seed: true }, o).then(d => taiVe(d[0]));
const wanNhanh = (v, o) => goi('alexnasa/Wan2.2-Animate-ZEROGPU', '/animate_scene', {
  input_video: f(v.clip), max_duration_s: Math.max(2, v.giay), edited_frame: f(v.anh),
  rc_str: v.nen === 'video' ? 'Character Swap' : 'Pose Retarget', resolution_choice: 'Low Res' }, o).then(d => taiVe(d[0]));

export const ai = {
  // nen: 'anh' giữ nền của ảnh, 'video' giữ nền của video
  copyChuyenDong(v, o) {
    v = { giay: 5, nen: 'anh', nguoi: 1, ...v };
    if (v.nguoi > 1) return scail(v, o);
    return lanLuot(v.dep ? [() => scail(v, o), () => wanNhanh(v, o)] : [() => wanNhanh(v, o), () => scail(v, o)], o);
  },
  suaAnh({ anh, lenh, kieu = 'Anything2Real', ghep }, o) {
    return lanLuot([
      async () => {
        const d = await goi('prithivMLmods/Qwen-Image-Edit-2511-LoRAs-Fast', '/edit_image', {
          images_b64_json: JSON.stringify(await Promise.all(anh.map(sangChu))), prompt: lenh, lora_adapter: kieu,
          seed: 0, randomize_seed: true, guidance_scale: 1, steps: 4 }, o);
        const r = d[0];
        if (r?.status === 'blocked') throw new LoiAI('AI từ chối yêu cầu này vì lý do an toàn.', 'dung');
        if (!r?.image) throw new Error('AI không trả ảnh');
        return (await fetch(r.image)).blob();
      },
      async () => taiVe((await goi('black-forest-labs/FLUX.1-Kontext-Dev', '/infer', {
        input_image: f(anh.length > 1 ? await ghep(anh) : anh[0]), prompt: lenh, seed: 0, randomize_seed: true, guidance_scale: 2.5, steps: 28 }, o))[0]),
    ], o);
  },
  veAnh({ lenh, tiLe = '9:16' }, o) {
    const [w, h] = KHUNG[tiLe];
    return lanLuot([
      async () => taiVe((await goi('mrfakename/Z-Image-Turbo', '/generate_image', { prompt: lenh, height: h, width: w, num_inference_steps: 9, seed: 42, randomize_seed: true }, o))[0]),
      async () => taiVe((await goi('Tongyi-MAI/Z-Image-Turbo', '/generate', { prompt: lenh, resolution: '1024x1024 ( 1:1 )', seed: 42, steps: 8, shift: 3, random_seed: true, gallery_images: [] }, o))[0]),
    ], o);
  },
  // Video từ ảnh đầu (và ảnh cuối), AI tự sinh cả tiếng nếu không đưa âm thanh
  anhThanhVideo({ anh, anhCuoi, am, lenh, giay = 5, tiLe = '9:16' }, o) {
    const [w, h] = KHUNG[tiLe];
    const ltx = async () => taiVe((await goi('linoyts/LTX-2-3-First-Last-Frame', '/generate_video', {
      first_image: f(anh), last_image: f(anhCuoi), input_audio: f(am), prompt: lenh, duration: Math.min(10, giay),
      enhance_prompt: false, seed: 10, randomize_seed: true, height: h, width: w }, o))[0]);
    const wan = async () => taiVe((await goi('r3gm/wan2-2-fp8da-aoti-preview', '/generate_video', {
      input_image: f(anh), last_image: f(anhCuoi), prompt: lenh, duration_seconds: Math.min(10, giay), frame_multiplier: 16, randomize_seed: true }, o)).slice(0, 2));
    return lanLuot(am ? [ltx] : [ltx, wan], o);
  },
  // Ảnh cử động khớp với file âm thanh, dài bằng âm thanh (1 đến 15 giây)
  noiTheo({ anh, am, lenh, tiLe = '9:16', giay = 10 }, o) {
    return lanLuot([
      async () => taiVe((await goi('naicoi/ltx25-image-audio-to-video', '/generate', { image: f(anh), audio: f(am), prompt: lenh || null, aspect_ratio: tiLe, resolution: '512p', seed: null, loras: null }, o))[0]),
      () => ai.anhThanhVideo({ anh, am, lenh, tiLe, giay }, o),
    ], o);
  },
  async nhepMieng({ clip, am }, o) {
    return taiVe((await goi('Metadavid/musetalk-lipsync', '/generate', { video_path: video(clip), audio_path: f(am) }, o))[0]);
  },
  async giong({ chu, ngonNgu = 'Vietnamese', mau, giong = 'nu-tre', nhanh = 1 }, o) {
    const chung = { text: chu, lang: ngonNgu, ns: 32, gs: 2, dn: true, sp: nhanh, du: null, pp: true, po: true };
    const [g, t, c] = GIONG[giong] || GIONG['nu-tre'];
    const d = mau
      ? await goi('k2-fsa/OmniVoice', '/_clone_fn', { ...chung, ref_aud: f(mau), ref_text: '', instruct: '' }, o)
      : await goi('k2-fsa/OmniVoice', '/_design_fn', { ...chung, param_9: g, param_10: t, param_11: c, param_12: 'Auto', param_13: 'Auto', param_14: 'Auto' }, o);
    return taiVe(d[0]);
  },
  async doiGiong({ am, mau }, o) {
    return taiVe((await goi('hugging-apps/meanvc2-voice-conversion', '/convert', { source_audio: f(am), reference_audio: f(mau), seed: 0 }, o))[0]);
  },
  async nhac({ loi, theLoai, gioi = 'female', giay = 60, goc }, o) {
    return taiVe((await goi('ACE-Music/ACE-Step', '/__call__', {
      audio_duration: giay, prompt: `${theLoai}, ${gioi} vocals`, lyrics: loi, infer_step: 27, guidance_scale: 15, manual_seeds: null, oss_steps: null,
      audio2audio_enable: !!goc, ref_audio_strength: 0.5, ref_audio_input: f(goc) }, o))[0]);
  },
  netAnh({ anh }, o) {
    return lanLuot([
      async () => taiVe((await goi('bbqhan/SeedVR2-3B-Image-Upscale', '/upscale_image', { image_path: f(anh), seed: 666, cfg_scale: 1 }, o)).slice(1)),
      () => ai.suaAnh({ anh: [anh], lenh: 'Upscale this picture to 4K resolution, keep everything identical', kieu: 'Upscaler' }, o),
    ], o);
  },
  async netVideo({ clip }, o) { return taiVe((await goi('naicoi/relayvsr-x2-video-upscaler', '/upscale', { video: f(clip), target_short_edge: null, seed: null }, o))[0]); },
  async doiNenVideo({ clip, nen }, o) {
    const d = await goi('innova-ai/video-background-removal', '/fn', { vid: video(clip), bg_type: 'Image', bg_image: f(nen), bg_video: null, color: '#00FF00', fps: 0, video_handling: 'slow_down', fast_mode: true, max_workers: 10 }, o);
    return taiVe(d[1]);
  },
};

// giới tính, tuổi, độ cao: đúng tên lựa chọn của OmniVoice
export const GIONG = {
  'nu-tre': ['Female / 女', 'Young Adult / 青年', 'Auto'], 'nu-cao': ['Female / 女', 'Young Adult / 青年', 'High Pitch / 高音调'],
  'nu-tram': ['Female / 女', 'Middle-aged / 中年', 'Low Pitch / 低音调'], 'nam-tre': ['Male / 男', 'Young Adult / 青年', 'Auto'],
  'nam-tram': ['Male / 男', 'Middle-aged / 中年', 'Low Pitch / 低音调'], 'nam-gia': ['Male / 男', 'Elderly / 老年', 'Auto'],
};
