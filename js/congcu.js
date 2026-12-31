// Danh mục công cụ. Mỗi công cụ khai báo ô nhập và cách chạy.
import { ai, luotNhanh, luotCopy, luotNoi } from './ai.js';
import * as d from './dung.js';

const anh = (k = 'anh', nhan = 'Ảnh nhân vật', them) => ({ k, t: 'anh', nhan, can: true, ...them });
const clip = (nhan = 'Video mẫu') => ({ k: 'clip', t: 'clip', nhan, can: true });
const am = (nhan = 'File âm thanh', them) => ({ k: 'am', t: 'am', nhan, can: true, ...them });
const chu = (k, nhan, goi, them) => ({ k, t: 'dai', nhan, goi, can: true, ...them });
const chon = (k, nhan, ds, mac) => ({ k, t: 'chon', nhan, ds, mac: mac ?? ds[0][0] });
const giay = (ds, mac) => ({ k: 'giay', t: 'giay', nhan: 'Thời lượng', ds, mac: mac ?? ds[0] });
const tu = { k: 'tu', t: 'so', nhan: 'Bắt đầu lấy từ giây thứ', mac: 0 };
const net = chon('net', 'Độ nét', [['', 'Giữ nguyên'], ['1080', 'Làm nét, tối đa Full HD (tốn thêm lượt)']]);
const tiLe = chon('tiLe', 'Khung hình', [['9:16', 'Dọc 9:16'], ['16:9', 'Ngang 16:9'], ['1:1', 'Vuông 1:1']]);
export const NGON_NGU = [['Vietnamese', 'Tiếng Việt'], ['English', 'English'], ['Japanese', '日本語'], ['Chinese', '中文'], ['Korean', '한국어'], ['Thai', 'ไทย'], ['Indonesian', 'Bahasa Indonesia'], ['Spanish', 'Español']];
const ngonNgu = chon('ngonNgu', 'Ngôn ngữ lời thoại', NGON_NGU);
const giong = chon('giong', 'Giọng đọc', [['nu-tre', 'Nữ trẻ'], ['nu-cao', 'Nữ trẻ, giọng cao'], ['nu-tram', 'Nữ trung niên, trầm'], ['nam-tre', 'Nam trẻ'], ['nam-tram', 'Nam trung niên, trầm'], ['nam-gia', 'Nam lớn tuổi']]);
const mauGiong = { k: 'mau', t: 'am', nhan: 'Giọng mẫu của bạn (không bắt buộc, 6 đến 30 giây)' };

const LOI = {
  Vietnamese: s => `Hàng vừa về tới nơi, mình mở hộp luôn cho mọi người xem nhé. Đây là ${s}, cầm trên tay thấy rất chắc chắn. Bạn nào thích thì xem link bên dưới nha.`,
  English: s => `My package just arrived, so let's open it together. This is the ${s}, and it feels really solid in my hands. Check the link below if you like it.`,
  Japanese: s => `届いたばかりなので、さっそく開けてみます。こちらが${s}です。手に取るとしっかりしています。気になる方は下のリンクを見てください。`,
  Chinese: s => `刚收到快递，我们一起来打开看看。这就是${s}，拿在手里很有质感。喜欢的朋友可以看下面的链接。`,
  Korean: s => `방금 도착해서 바로 열어 볼게요. 이게 바로 ${s}인데, 손에 들어 보니 아주 탄탄해요. 마음에 드시면 아래 링크를 확인해 주세요.`,
  Thai: s => `ของเพิ่งมาถึง มาเปิดกล่องดูด้วยกันเลยค่ะ นี่คือ ${s} จับแล้วรู้สึกแข็งแรงดีมาก ใครสนใจดูลิงก์ด้านล่างได้เลย`,
  Indonesian: s => `Paketnya baru sampai, ayo kita buka bersama. Ini dia ${s}, terasa kokoh di tangan. Kalau suka, cek tautan di bawah ya.`,
  Spanish: s => `Acaba de llegar mi paquete, vamos a abrirlo juntos. Este es ${s}, y se siente muy firme en la mano. Si te gusta, mira el enlace de abajo.`,
};
const loiThoai = v => (v.loi || '').trim() && v.loi.trim().toLowerCase() !== 'auto' ? v.loi.trim() : LOI[v.ngonNgu](v.ten.trim());

// ---- Các bước dùng chung ----
const cat = (v, o) => { o.bao('Đang cắt video mẫu'); return d.catClip(v.clip, v.tu || 0, v.giay); };
async function hoanThien(r, v, o, tieng) {
  if (v.net) { o.bao('Đang làm nét'); r = await d.vuaKho(await ai.netVideo({ clip: r }, o), +v.net); }
  if (tieng) { o.bao('Đang ghép tiếng gốc'); r = await d.catTieng(tieng, 0, v.giay).then(a => d.datTieng(r, a)).catch(() => r); }
  return r;
}
async function copy(v, o, them) {
  const c = await cat(v, o);
  return hoanThien(await ai.copyChuyenDong({ anh: v.anh, clip: c, giay: v.giay, dep: v.dep, ...them }, o), v, o, c);
}
const luotCopyChung = v => v.dep ? luotCopy(v.giay) : luotNhanh(v.giay);
const doc = async (v, loi, toiDa, o) => {
  o.bao('Đang đọc lời thoại');
  const a = await ai.giong({ chu: loi, ngonNgu: v.ngonNgu, mau: v.mau, giong: v.giong }, o);
  const w = await d.catTieng(new Blob([a], { type: 'audio/wav' }), 0, toiDa);
  return w;
};
const sua = (ds, lenh, o, kieu) => { o.bao('Đang dựng ảnh'); return ai.suaAnh({ anh: ds, lenh, kieu, ghep: d.ghepAnh }, o); };
const noi = async (a, w, lenh, o) => { o.bao('Đang làm video'); return ai.noiTheo({ anh: a, am: w, lenh, tiLe: await d.tiLeAnh(a), giay: (await d.doDai(w)).giay }, o); };
const dongAnh = async (a, lenh, s, o) => noi(a, await d.imLang(s), lenh, o);

async function banHang(v, o, boi) {
  const w = await doc(v, loiThoai(v), v.giay, o);
  const a = await sua([v.anh, v.sp], `The person from the first image is presenting the product from the second image (${v.ten}). ${boi}. Keep the person's face, hair and clothes identical, keep the product's shape, color and logo identical. Vertical 9:16 realistic photo.`, o);
  return hoanThien(await noi(a, w, `The person talks to the camera in a friendly way while showing the product, lips moving in sync with the speech, natural hand gestures, steady camera.`, o), v, o);
}
const oBan = [anh(), anh('sp', 'Ảnh sản phẩm'), { k: 'ten', t: 'chu', nhan: 'Tên sản phẩm', goi: 'Ví dụ: giày búp bê da lộn', can: true },
  chu('loi', 'Lời thoại', 'Để trống thì web tự viết theo mẫu', { can: false }), ngonNgu, giong, mauGiong, giay([10, 15]), net];

const T = [];
const them = (id, ten, mo, nhom, ra, vao, o, luot, chay, x = {}) => T.push({ id, ten, mo, nhom, ra, vao, o, luot, chay, ...x });

// 1. Copy chuyển động
them('copy-anh', 'Copy chuyển động, nền từ ảnh', 'Nhân vật trong ảnh làm theo động tác của video mẫu, giữ nguyên nền của ảnh.', ['moi', 'nhay'], 'video', ['nguoi', 'nhay'],
  [anh('anh', 'Ảnh mẫu'), clip(), tu, giay([5, 10], 5), net], luotCopyChung, (v, o) => copy(v, o), { nguoi: 1, haiMuc: 1 });
// 2. Unbox
them('unbox', 'Mở hộp sản phẩm góc nhìn thứ nhất', 'Đưa ảnh nhân vật và ảnh sản phẩm, web dựng cảnh hai tay mở hộp kèm lời giới thiệu.', ['moi', 'ban'], 'video', ['nguoi', 'hop'], oBan, () => 120, async (v, o) => {
  const w = await doc(v, loiThoai(v), v.giay, o);
  const a = await sua([v.anh, v.sp], `First-person POV vertical 9:16 photo. We look down at the hands of the person from the first image, wearing the same sleeves and outfit, face not visible. The hands lift the product from the second image (${v.ten}) out of an open cardboard box with tissue paper. Keep the product's shape, color and logo identical. Realistic phone photo, soft indoor light.`, o);
  return hoanThien(await noi(a, w, 'First-person point of view. The hands slowly lift the product out of the box, turn it to show the sides and details, then hold it closer to the camera. No face visible. Steady handheld phone camera.', o), v, o);
}, { nguoi: 1 });
// 3. Còn lại của nhóm chuyển động
them('copy-2nguoi', 'Copy chuyển động cho 2 người', 'Ảnh có hai người, video mẫu cũng có hai người nhảy.', ['nhay'], 'video', ['doi', 'nhay'], [anh('anh', 'Ảnh có 2 người'), clip(), tu, giay([3, 5]), net], v => luotCopy(v.giay), (v, o) => copy(v, o, { nguoi: 2 }), { nguoi: 1 });
them('thay-nhanvat', 'Thay nhân vật, giữ nền video', 'Nhân vật trong ảnh đứng vào chỗ người trong video, giữ bối cảnh và đồ vật của video.', ['nhay', 'moi'], 'video', ['nguoi', 'phim'], [anh(), clip('Video gốc'), tu, giay([5, 10]), net], luotCopyChung, (v, o) => copy(v, o, { nen: 'video' }), { nguoi: 1, haiMuc: 1 });
them('thay-do-video', 'Thay trang phục trong video', 'Đưa ảnh bộ đồ, người trong video mặc bộ đó và giữ nguyên gương mặt.', ['ban', 'nhay'], 'video', ['ao', 'phim'], [anh('do', 'Ảnh trang phục'), clip('Video gốc'), tu, giay([5, 10]), net], v => luotNhanh(v.giay) + 40, async (v, o) => {
  const c = await cat(v, o), k = await d.khungHinh(c);
  const a = await sua([k, v.do], 'Dress the person in the first image in the outfit from the second image. Keep the face, hair, body, pose and background identical. Fully clothed, realistic.', o);
  return hoanThien(await ai.copyChuyenDong({ anh: a, clip: c, giay: v.giay, nen: 'video' }, o), v, o, c);
}, { nguoi: 1, nguoiLon: 1 });
them('quang-cao', 'Làm lại video quảng cáo với nhân vật khác', 'Nhân vật của bạn diễn lại video quảng cáo mẫu, giữ sản phẩm trên tay.', ['ban'], 'video', ['nguoi', 'phim'], [anh(), clip('Video quảng cáo mẫu'), tu, giay([5, 10]), net], luotCopyChung, (v, o) => copy(v, o, { nen: 'video' }), { nguoi: 1, haiMuc: 1, quyen: 1 });
them('review-do', 'Người mẫu giới thiệu trang phục theo video mẫu', 'Người trong ảnh xoay người, tạo dáng giống video mẫu.', ['ban'], 'video', ['nguoi', 'ao'], [anh('anh', 'Ảnh người mẫu đang mặc đồ'), clip(), tu, giay([5, 10]), net], luotCopyChung, (v, o) => copy(v, o), { nguoi: 1, haiMuc: 1 });
them('bieu-cam', 'Nói và biểu cảm theo video mẫu', 'Ảnh chân dung nói, cười, liếc mắt giống người trong video, giữ tiếng gốc.', ['noi'], 'video', ['mat', 'noi'], [anh('anh', 'Ảnh chân dung'), clip('Video người nói'), tu, giay([5, 10]), net], luotCopyChung, (v, o) => copy(v, o), { nguoi: 1, haiMuc: 1 });
for (const n of [2, 3, 4, 5, 6, 8]) them('bien-hinh-' + n, `Biến hình ${n} ảnh theo video`, `Nhân vật đổi lần lượt ${n} ảnh theo mốc giây bạn đặt, động tác lấy từ video mẫu.`, ['bienhinh'], 'video', ['nguoi', 'doi'],
  [...Array.from({ length: n }, (_, i) => [anh('anh' + i, `Ảnh ${i + 1}`), ...(i < n - 1 ? [{ k: 'moc' + i, t: 'so', nhan: `Giây chuyển sang ảnh ${i + 2}`, mac: (i + 1) * 2 }] : [])]).flat(), clip(), chon('nen', 'Giữ nền', [['anh', 'Nền của ảnh'], ['video', 'Nền của video']]), { k: 'het', t: 'so', nhan: 'Kết thúc ở giây thứ', mac: n * 2 }],
  () => n * 50 + 40, async (v, o) => {
    const moc = [0, ...Array.from({ length: n - 1 }, (_, i) => +v['moc' + i]), +v.het];
    if (moc.some((m, i) => i && m - moc[i - 1] < 0.5)) throw new Error('Các mốc giây phải tăng dần và cách nhau ít nhất 0,5 giây');
    const dai = (await d.doDai(v.clip)).giay;
    if (+v.het > dai + .1) throw new Error(`Video mẫu chỉ dài ${dai.toFixed(1)} giây, hãy giảm mốc kết thúc`);
    const ds = [];
    for (let i = 0; i < n; i++) {
      const s = moc[i + 1] - moc[i], o2 = { ...o, bao: t => o.bao(`Ảnh ${i + 1}/${n}: ${t}`) };
      const c = await d.catClip(v.clip, moc[i], s);
      ds.push(await ai.copyChuyenDong({ anh: v['anh' + i], clip: c, giay: s, nen: v.nen }, o2));
    }
    o.bao('Đang ghép các đoạn');
    const t = await d.tiLeAnh(await d.khungHinh(ds[0])), [w, h] = t === '16:9' ? [1024, 576] : t === '1:1' ? [768, 768] : [576, 1024];
    return d.noiClip(ds, { w, h, am: await d.catTieng(v.clip, 0, +v.het).catch(() => null) });
  }, { nguoi: 1 });

// 4. Bán hàng
const NGANH = [['Mọi sản phẩm', 'Bright cozy living room'], ['Thời trang', 'Modern clothing boutique, the product is worn or held up'], ['Gia dụng', 'Clean modern home kitchen'], ['Đồ ăn vặt', 'Colorful cozy snack table'], ['Hàng tiêu dùng', 'Tidy home shelf'], ['Mỹ phẩm', 'Vanity table with soft beauty light'], ['Mẹ và bé', 'Soft pastel nursery room, no children visible'], ['Đồ công nghệ', 'Tech desk with a clean setup'], ['Phụ kiện thời trang', 'Elegant boutique counter'], ['Giày dép', 'Shoe store, the shoes held up to the camera'], ['Đồ trang trí', 'Stylish decorated living room'], ['Đồ dùng học tập', 'Neat study desk with books'], ['Thực phẩm bổ sung', 'Bright kitchen with fruit, no medical claims'], ['Đồ chơi', 'Playful living room with toys, no children visible'], ['Xe cộ', 'Car showroom, the person stands next to the vehicle'], ['Phụ kiện thú cưng', 'Living room with a friendly dog beside']];
NGANH.forEach(([t, b], i) => them('ban-' + i, 'Bán hàng: ' + t, 'Nhân vật cầm sản phẩm và nói lời giới thiệu, khớp miệng.', ['ban'], 'video', ['nguoi', 'hop'], oBan, () => 120, (v, o) => banHang(v, o, b), { nguoi: 1 }));

// 5. Tạo video
them('anh-video', 'Tạo video từ ảnh và mô tả', 'Mô tả chuyển động, lời thoại đặt trong ngoặc kép. AI tự sinh cả tiếng.', ['tao', 'moi'], 'video', ['anh', 'chu'], [anh('anh', 'Ảnh gốc'), chu('lenh', 'Mô tả chuyển động', 'Ví dụ: cô gái quay lại nhìn máy quay và mỉm cười, tóc bay nhẹ'), giay([5, 8, 10]), net], () => 150,
  async (v, o) => hoanThien(await ai.anhThanhVideo({ anh: v.anh, lenh: v.lenh, giay: v.giay, tiLe: await d.tiLeAnh(v.anh) }, o), v, o), { nguoi: 1 });
them('chu-video', 'Tạo video từ mô tả', 'Chỉ cần viết cảnh bạn muốn. Web vẽ khung đầu rồi cho chuyển động.', ['tao'], 'video', ['chu', 'phim'], [chu('lenh', 'Mô tả cảnh', 'Ví dụ: tàu shinkansen chạy qua cánh đồng hoa cải, núi Phú Sĩ phía sau'), tiLe, giay([5, 8, 10]), net], () => 150, async (v, o) => {
  o.bao('Đang vẽ khung đầu'); const a = await ai.veAnh({ lenh: v.lenh, tiLe: v.tiLe }, o);
  return hoanThien(await ai.anhThanhVideo({ anh: a, lenh: v.lenh, giay: v.giay, tiLe: v.tiLe }, o), v, o);
});
for (const [id, ten, mo, lenh] of [['dau-cuoi', 'Nối ảnh đầu và ảnh cuối', 'AI tạo chuyển động đi từ ảnh thứ nhất sang ảnh thứ hai.', ''], ['bien-dau-cuoi', 'Biến hình từ ảnh đầu sang ảnh cuối', 'Người hoặc vật trong ảnh đầu biến thành ảnh cuối.', 'Smooth magical transformation from the first look into the second look, quick spin transition. ']])
  them(id, ten, mo, id === 'dau-cuoi' ? ['tao'] : ['tao', 'bienhinh'], 'video', ['anh', 'anh'], [anh('anh', 'Ảnh đầu'), anh('cuoi', 'Ảnh cuối'), chu('lenh', 'Mô tả chuyển động', 'Ví dụ: máy quay lùi ra xa, nhân vật xoay một vòng', { can: false }), giay([3, 5, 8]), net], () => 150,
    async (v, o) => hoanThien(await ai.anhThanhVideo({ anh: v.anh, anhCuoi: v.cuoi, lenh: lenh + (v.lenh || 'Natural smooth motion between the two frames'), giay: v.giay, tiLe: await d.tiLeAnh(v.anh) }, o), v, o), { nguoi: 1 });
for (const n of [1, 2, 4, 6]) them('tao-dang-' + n, `Tự tạo dáng từ ${n} ảnh`, `Mỗi ảnh thành một cảnh 5 giây, web tự nối lại thành video ${n * 5} giây.`, ['tao', 'ban'], 'video', ['anh', 'nguoi'],
  [...Array.from({ length: n }, (_, i) => anh('anh' + i, 'Ảnh ' + (i + 1))), chu('loi', 'Lời thuyết minh', 'Để trống nếu không cần giọng đọc', { can: false }), ngonNgu, giong, mauGiong], () => n * 67, async (v, o) => {
    const ds = []; for (let i = 0; i < n; i++) ds.push(await dongAnh(v['anh' + i], 'The model poses naturally like in a fashion shoot, gentle turn and small steps, looks at the camera, slow cinematic camera move.', 5, { ...o, bao: t => o.bao(`Ảnh ${i + 1}/${n}: ${t}`) }));
    const w = v.loi?.trim() ? await doc(v, v.loi, n * 5, o) : null;
    return d.noiClip(ds, { am: w && await d.catTieng(w, 0, n * 5) });
  }, { nguoi: 1 });

// 6. Hát, nói, giọng
for (const [id, ten, mo, nh, lenh] of [
  ['nhay-nhac', 'Nhảy theo nhạc', 'Đưa một ảnh và một bản nhạc, nhân vật nhảy theo.', 'Nhạc nền', 'The person dances energetically to the beat of the music, full body rhythm, smiling, steady camera. '],
  ['hat', 'Hát theo bài hát', 'Nhân vật trong ảnh hát theo bài bạn đưa.', 'Bài hát', 'The person sings the song with emotion, lips moving in sync with the vocals. '],
  ['nhac-cu', 'Chơi nhạc cụ và hát', 'Nhân vật vừa chơi nhạc cụ vừa hát theo bài.', 'Bài hát', 'The person plays a musical instrument and sings the song with emotion, lips in sync. '],
  ['podcast', 'Nói theo file âm thanh', 'Dùng cho podcast, bán hàng: nhân vật nói theo file, có cử chỉ và biểu cảm.', 'File lời nói', 'The person talks to the camera, lips moving in sync with the speech, natural gestures. ']])
  them(id, ten, mo, id === 'nhay-nhac' ? ['noi', 'nhay'] : ['noi'], 'video', ['nguoi', 'nhac'], [anh(), am(nh), tu, chu('lenh', 'Mô tả thêm', 'Ví dụ: đứng trên sân khấu, ánh đèn xanh', { can: false }), giay([5, 10, 15], 10), net], v => luotNoi(v.giay),
    async (v, o) => { o.bao('Đang cắt âm thanh'); return hoanThien(await noi(v.anh, await d.catTieng(v.am, v.tu || 0, v.giay), lenh + (v.lenh || ''), o), v, o); }, { nguoi: 1, quyen: 1 });
them('anh-noi', 'Ảnh nói theo lời bạn viết', 'Viết lời thoại, chọn giọng có sẵn hoặc đưa giọng mẫu.', ['noi', 'moi'], 'video', ['mat', 'chu'], [anh(), chu('loi', 'Lời thoại', 'Xin chào mọi người, hôm nay mình kể một chuyện nhỏ ở Nhật.'), ngonNgu, giong, mauGiong, giay([10, 15]), net], v => Math.max(60, luotNoi(v.giay)),
  async (v, o) => hoanThien(await noi(v.anh, await doc(v, v.loi, v.giay, o), 'The person talks to the camera, lips moving in sync with the speech, natural gestures and expression.', o), v, o), { nguoi: 1, giongMau: 1 });
const nhep = async (v, a, o) => { o.bao('Đang khớp miệng'); return ai.nhepMieng({ clip: await d.catClip(v.clip, v.tu || 0, Math.min(v.giay, (await d.doDai(a)).giay)), am: a }, o); };
them('nhep-video', 'Khớp miệng video theo âm thanh mới', 'Thay tiếng cho video người nói, miệng khớp với tiếng mới.', ['noi', 'ban'], 'video', ['phim', 'nhac'], [clip('Video người nói'), tu, am('Âm thanh mới'), giay([5, 10, 15, 20])], v => Math.max(60, 20 + 3 * v.giay), async (v, o) => nhep(v, await d.catTieng(v.am, 0, v.giay), o), { nguoi: 1, quyen: 1 });
them('nhep-video-chu', 'Đổi lời thoại cho video', 'Viết lời mới, web đọc bằng giọng bạn chọn rồi khớp miệng.', ['noi', 'ban'], 'video', ['phim', 'chu'], [clip('Video người nói'), tu, chu('loi', 'Lời thoại mới', 'Viết lời nhân vật sẽ nói'), ngonNgu, giong, mauGiong, giay([10, 15, 20])], v => Math.max(60, 20 + 3 * v.giay), async (v, o) => nhep(v, await doc(v, v.loi, v.giay, o), o), { nguoi: 1, giongMau: 1 });
them('mv', 'Làm MV từ video', 'Người trong video hát theo bài hát mới.', ['noi', 'nhac'], 'video', ['phim', 'nhac'], [clip(), tu, am('Bài hát'), giay([10, 15, 20])], v => Math.max(60, 20 + 3 * v.giay), async (v, o) => nhep(v, await d.catTieng(v.am, 0, v.giay), o), { nguoi: 1, quyen: 1 });
them('clone', 'Nhân bản giọng nói', 'Đọc nội dung bằng giọng trong file mẫu 6 đến 30 giây.', ['am', 'noi'], 'am', ['nhac', 'chu'], [chu('loi', 'Nội dung cần đọc', 'Viết nội dung cần đọc'), am('Giọng mẫu', { k: 'mau' }), ngonNgu], () => 90, (v, o) => ai.giong({ chu: v.loi, mau: v.mau, ngonNgu: v.ngonNgu }, o), { giongMau: 1 });
them('doc-chu', 'Đọc văn bản thành giọng nói', 'Chọn giọng có sẵn, 8 ngôn ngữ.', ['am'], 'am', ['chu', 'noi'], [chu('loi', 'Nội dung cần đọc', 'Viết nội dung cần đọc'), ngonNgu, giong], () => 60, (v, o) => ai.giong({ chu: v.loi, giong: v.giong, ngonNgu: v.ngonNgu }, o));
them('doi-giong', 'Đổi chất giọng cho video', 'Giữ nguyên hình và lời, chỉ đổi sang chất giọng mẫu.', ['am', 'ban'], 'video', ['phim', 'noi'], [clip('Video gốc'), am('Giọng mẫu')], () => 60, async (v, o) => { o.bao('Đang tách tiếng'); const a = await d.layTieng(v.clip); o.bao('Đang đổi giọng'); return d.datTieng(v.clip, await ai.doiGiong({ am: a, mau: v.am }, o)); }, { giongMau: 1 });

// 7. Nhạc
const hat = chon('gioi', 'Giọng hát', [['female', 'Giọng nữ'], ['male', 'Giọng nam']]), daiNhac = giay([30, 60, 120], 60);
them('tao-nhac', 'Viết nhạc cho lời bài hát', 'Đưa lời và thể loại, AI hát thành bài.', ['nhac', 'am'], 'am', ['chu', 'nhac'], [chu('loi', 'Lời bài hát', '[verse]\nDòng lời thứ nhất\n[chorus]\nĐiệp khúc'), { k: 'the', t: 'chu', nhan: 'Thể loại', goi: 'pop ballad, piano, buồn nhẹ', can: true }, hat, daiNhac], () => 60, (v, o) => ai.nhac({ loi: v.loi, theLoai: v.the, gioi: v.gioi, giay: v.giay }, o));
const PC = [['Remix', 'remix, dance, upbeat'], ['Lãng mạn', 'romantic, soft, warm'], ['Lo-fi', 'lo-fi, chill beat, vinyl'], ['Drill', 'drill, dark, 808 bass'], ['Rock', 'rock, electric guitar, energetic'], ['EDM', 'edm, big room, synth'], ['Hip hop', 'hip hop, boom bap'], ['Chill', 'chill, relaxed, mellow'], ['K-pop', 'k-pop, catchy, bright'], ['Buồn', 'sad, emotional, slow'], ['Thất tình', 'heartbreak ballad, melancholic'], ['Cô đơn', 'lonely, ambient, slow'], ['Cảm xúc', 'deep emotional, strings'], ['Piano ballad', 'piano ballad'], ['Acoustic', 'acoustic guitar, intimate'], ['Nhạc cà phê', 'cafe jazz, bossa nova'], ['Nhạc học tập', 'study beats, calm, focus'], ['Nhạc ngủ', 'sleep music, soft, ambient'], ['Nhạc thiền', 'meditation, relax, ambient'], ['TikTok', 'viral tiktok, catchy hook, dance'], ['Phonk', 'phonk, cowbell, drift'], ['Latin', 'latin, reggaeton'], ['Cyberpunk', 'cyberpunk, dark synth'], ['Giao hưởng', 'orchestral, epic, opera'], ['Điện ảnh', 'cinematic, epic score'], ['Jazz', 'jazz, swing, saxophone'], ['Ấn Độ', 'indian, bollywood, tabla']];
them('cover', 'Phối lại bài hát theo phong cách', `Đưa bài gốc và lời, chọn một trong ${PC.length} phong cách.`, ['nhac', 'am'], 'am', ['nhac', 'nhac'], [am('Bài gốc', { k: 'goc' }), chu('loi', 'Lời bài hát', 'Mỗi câu một dòng'), chon('the', 'Phong cách', PC.map(([a, b]) => [b, a])), hat, daiNhac], () => 60, (v, o) => ai.nhac({ loi: v.loi, theLoai: v.the, gioi: v.gioi, giay: v.giay, goc: v.goc }, o), { quyen: 1 });

// 8. Ảnh
const suaTool = (id, ten, mo, vao, o, lenh, x = {}, kieu) => them(id, ten, mo, ['anh', ...(x.nhom || [])], 'anh', vao, o, () => 120, (v, op) => sua(o.filter(f => f.t === 'anh').map(f => v[f.k]).filter(Boolean), typeof lenh === 'function' ? lenh(v) : lenh, op, kieu), x);
suaTool('thu-do', 'Mặc thử trang phục', 'Người mẫu trong ảnh mặc bộ đồ bạn đưa.', ['nguoi', 'ao'], [anh('anh', 'Ảnh người mẫu'), anh('do', 'Ảnh trang phục')], 'Dress the person in the first image in the outfit from the second image. Fit it naturally to the body. Keep the face, hair, body shape, pose and background identical. Fully clothed, realistic photo.', { nguoi: 1, nguoiLon: 1, nhom: ['ban'] });
suaTool('mau-sp', 'Người mẫu cầm sản phẩm', 'Ghép nhân vật với sản phẩm thành ảnh quảng cáo.', ['nguoi', 'hop'], [anh(), anh('sp', 'Ảnh sản phẩm')], 'The person from the first image holds and presents the product from the second image, commercial photo. Keep the face, hair, clothes and the product identical.', { nguoi: 1, nhom: ['ban'] });
suaTool('sua-lenh', 'Sửa ảnh bằng câu lệnh', 'Viết điều muốn sửa, nên viết tiếng Anh để AI hiểu đúng hơn.', ['anh', 'chu'], [anh('anh', 'Ảnh gốc'), chu('lenh', 'Muốn sửa gì', 'Ví dụ: change the wall color to light blue')], v => v.lenh, { nguoi: 1 });
suaTool('nen-anh', 'Đổi nền ảnh', 'Đặt người vào nền mới và chỉnh ánh sáng cho khớp.', ['nguoi', 'anh'], [anh(), anh('nen', 'Ảnh nền mới')], 'Place the person from the first image into the background of the second image. Match lighting, shadows and perspective. Keep the person identical.', { nguoi: 1 });
suaTool('thay-anh', 'Thay nhân vật trong ảnh', 'Nhân vật mới đứng vào chỗ người trong ảnh gốc, giữ bối cảnh.', ['nguoi', 'doi'], [anh('goc', 'Ảnh gốc'), anh('anh', 'Nhân vật mới')], 'Replace the whole person in the first image with the person from the second image, same place and pose. Keep the scene and lighting of the first image.', { nguoi: 1 });
suaTool('da-that', 'Sửa da nhựa', 'Trả lại lỗ chân lông và chi tiết da cho ảnh AI quá mịn.', ['mat', 'anh'], [anh('anh', 'Ảnh cần sửa')], 'Make the skin look natural and realistic with subtle pores and fine texture. Keep the face, identity, pose, clothes and background identical.', { nguoi: 1 }, 'Ultra-Realistic-Portrait');
suaTool('da-that-manh', 'Sửa da nhựa, mức mạnh', 'Dùng khi ảnh AI trông như tượng sáp.', ['mat', 'anh'], [anh('anh', 'Ảnh cần sửa')], 'Transform into a hyper-realistic photo with real skin pores, fine hair, natural imperfections and natural light. Keep identity, pose, clothes and background identical.', { nguoi: 1 }, 'Hyper-Realistic-Portrait');
them('net-anh', 'Làm nét ảnh', 'Tăng chi tiết và độ phân giải của ảnh.', ['anh', 'net'], 'anh', ['anh', 'net'], [anh('anh', 'Ảnh cần làm nét')], () => 100, (v, o) => ai.netAnh({ anh: v.anh }, o));
them('ve-nhanvat', 'Vẽ nhân vật bằng mô tả', 'Tạo người mẫu AI riêng để dùng cho các công cụ khác.', ['anh', 'moi'], 'anh', ['chu', 'nguoi'], [chu('lenh', 'Mô tả nhân vật', 'Ví dụ: a 28-year-old Vietnamese woman, short hair, beige coat, full body, white studio'), tiLe], () => 60, (v, o) => ai.veAnh({ lenh: v.lenh + ', adult, fully clothed, realistic photo', tiLe: v.tiLe }, o));

// 9. Video khác
them('net-video', 'Làm nét video', 'Tăng độ phân giải gấp đôi, tối đa Full HD hoặc 2K.', ['net', 'tao'], 'video', ['phim', 'net'], [clip('Video cần làm nét'), chon('canh', 'Độ phân giải', [['1080', 'Full HD'], ['1440', '2K']])], () => 60, async (v, o) => d.vuaKho(await ai.netVideo({ clip: v.clip }, o), +v.canh));
them('nen-video', 'Đổi nền video', 'Giữ người và sản phẩm, thay phông nền bằng ảnh của bạn.', ['tao', 'ban'], 'video', ['phim', 'anh'], [anh('nen', 'Nền mới'), clip('Video gốc'), tu, giay([5, 10])], () => 60, async (v, o) => { const c = await cat(v, o); o.bao('Đang tách nền'); return ai.doiNenVideo({ clip: c, nen: v.nen }, o); }, { quyen: 1 });
them('ghep-doan', 'Nối nhiều đoạn video', 'Nối các đoạn đã làm ở nhiều ngày thành một video dài. Chạy trên máy bạn, không tốn lượt.', ['tao'], 'video', ['phim', 'phim'], [...[1, 2, 3, 4].map(i => ({ k: 'c' + i, t: 'clip', nhan: 'Đoạn ' + i, can: i < 3 })), { k: 'am', t: 'am', nhan: 'Nhạc nền chung (không có thì video không tiếng)' }, tiLe], () => 0, async (v, o) => {
  const ds = [v.c1, v.c2, v.c3, v.c4].filter(Boolean); o.bao('Đang nối'); let t = 0; for (const c of ds) t += (await d.doDai(c)).giay;
  const [w, h] = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [960, 960] }[v.tiLe];
  return d.noiClip(ds, { w, h, am: v.am && await d.catTieng(v.am, 0, t) });
});
const CD = [['Chung', '#14213d', '#ffd166'], ['Tài chính', '#0b2b26', '#7ee0a1'], ['Tin tức', '#2b0d13', '#ff6b6b'], ['Sức khỏe', '#0d2c33', '#6fe3e1'], ['Truyền cảm hứng', '#33200b', '#ffb454'], ['Giải trí', '#2a0f33', '#ff8ad4'], ['Giáo dục', '#12234a', '#8fc1ff'], ['Công nghệ', '#101820', '#5ce1ff'], ['Ẩm thực', '#33160b', '#ff9e64'], ['Du lịch', '#0b2b3a', '#8be9c1'], ['Tâm linh', '#231536', '#d9b8ff']];
them('bai-viet', 'Biến bài viết thành video', `Dán bài viết, web đọc và dựng video dọc có chữ chạy theo. Có ${CD.length} bộ màu theo chủ đề.`, ['chuvideo', 'moi'], 'video', ['chu', 'phim'],
  [{ k: 'tieu', t: 'chu', nhan: 'Tiêu đề', goi: 'Hiện ở cảnh đầu', can: true }, chu('loi', 'Nội dung bài', 'Khoảng 150 đến 200 từ cho video 60 giây'), { k: 'kenh', t: 'chu', nhan: 'Tên kênh (không bắt buộc)' }, chon('mauSac', 'Chủ đề', CD.map((c, i) => [String(i), c[0]])), ngonNgu, giong, mauGiong, ...[1, 2, 3].map(i => ({ k: 'a' + i, t: 'anh', nhan: `Ảnh ${i} (không bắt buộc)` }))], () => 60, async (v, o) => {
    o.bao('Đang đọc bài'); const w = await ai.giong({ chu: v.tieu + '. ' + v.loi, ngonNgu: v.ngonNgu, giong: v.giong, mau: v.mau }, o);
    o.bao('Đang dựng hình'); return d.videoChu({ tieuDe: v.tieu, bai: v.loi, kenh: v.kenh, mau: CD[+v.mauSac].slice(1), anh: [v.a1, v.a2, v.a3].filter(Boolean), am: new Blob([w], { type: 'audio/wav' }) });
  }, { giongMau: 1 });

// 10. Bắt trend: không dùng clip của ai, mỗi trend là một cảnh dựng bằng mô tả
const TR = [['Quạt trần', 'sitting in a retro room under a spinning ceiling fan', 'The ceiling fan spins, the person looks up then at the camera, light flickers, slow zoom in'], ['Lái xe', 'sitting in the driver seat of a parked classic car, stylish outfit', 'The person turns the wheel, glances at the camera and smiles, wind in the hair'], ['Thảm đỏ', 'standing on a red carpet with camera flashes, elegant evening outfit', 'The person walks on the red carpet, turns and poses, camera flashes'], ['Vắt chân', 'sitting on a leather armchair in a luxury office, suit', 'The person crosses their legs and leans back confidently, slow push in'], ['Nàng thơ', 'in a sunny flower field, flowing modest dress', 'The person walks through flowers, dress moving in the wind, soft sunlight'], ['Thang cuốn', 'on a mall escalator, smart outfit', 'The escalator moves up, the person turns to the camera'], ['Sân khấu', 'on a concert stage with blue and purple lights', 'The person dances to the beat on stage, lights sweeping'], ['Xem bóng đá', 'in a football stadium crowd wearing a red football shirt', 'The person cheers and claps as the crowd celebrates'], ['Tàu điện', 'standing in a Japanese train by the window', 'City lights pass outside the window, the person looks out then at the camera'], ['Sút bóng', 'on a football pitch in a sports kit with a ball', 'The person runs and kicks the ball, slow motion'], ['Bắt tay', 'in a neon street at night, streetwear', 'The person does a cool handshake gesture toward the camera'], ['Đường phố Bắc Kinh', 'in an old Beijing hutong street, streetwear', 'The person walks toward the camera with confident steps, handheld camera'], ['Kỵ binh', 'as a general in full ancient armor on a horse, thousands of cavalry behind', 'The general raises a hand, the cavalry charges behind, dust and wind']];
TR.forEach(([t, a, l], i) => them('trend-' + i, 'Trend ' + t, 'Đưa một ảnh, web dựng cảnh rồi cho nhân vật diễn.', ['trend'], 'video', ['nguoi', 'phim'], [anh(), am('Nhạc trend (không bắt buộc)', { can: false }), giay([5, 8, 10])], () => 120, async (v, o) => {
  const s = await sua([v.anh], `Put this person ${a}. Keep the face and hair identical. Fully clothed, realistic vertical 9:16 cinematic photo.`, o);
  return noi(s, v.am ? await d.catTieng(v.am, 0, v.giay) : await d.imLang(v.giay), l, o);
}, { nguoi: 1 }));

export const CONG_CU = T;
export const tim = id => T.find(t => t.id === id);
export const NHOM = [['tat', 'Tất cả'], ['trend', 'Bắt trend'], ['moi', 'Hay dùng'], ['nhay', 'Copy chuyển động'], ['bienhinh', 'Biến hình'], ['ban', 'Bán hàng'], ['noi', 'Hát và nói'], ['tao', 'Tạo video'], ['anh', 'Ảnh'], ['am', 'Giọng nói'], ['nhac', 'Nhạc'], ['net', 'Làm nét'], ['chuvideo', 'Bài viết thành video']];
