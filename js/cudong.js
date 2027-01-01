// Cử động có sẵn: câu tả cho AI và hình người nhỏ tự vẽ để xem trước.
// Tư thế: [ngang, to nhỏ, xoay người, tay trái (vai, khuỷu), tay phải (vai, khuỷu), chân trái (hông, gối), chân phải, nghiêng đầu]
const D = [0, 1, 1, 12, 8, -12, -8, 6, 0, -6, 0, 0], t = (...o) => o.reduce((a, [i, v]) => (a[i] = v, a), [...D]);
export const CU_DONG = [
  { id: 'toi', ten: 'Bước tới gần gương', lenh: 'she takes two slow relaxed steps toward the mirror, then stops and smiles', p: [t([1, .8]), t([1, .9], [7, 22], [9, -14], [10, -18]), t([1, 1], [7, 12], [8, -18], [9, -22]), t([1, 1.12]), t([1, 1.12], [11, 8])] },
  { id: 'eo', ten: 'Cười, tay đặt lên eo', lenh: 'she smiles and gently rests one hand on her waist, shifting her weight to one hip', p: [t(), t([3, 50], [4, -105], [0, 3]), t([3, 50], [4, -105], [0, 3], [11, 9]), t()] },
  { id: 'nghieng', ten: 'Nghiêng người khoe dáng', lenh: 'she slowly turns her body to a three quarter side angle to show the fit of the outfit, then turns back to the front', p: [t(), t([2, .45], [3, 20]), t([2, .45], [11, 8]), t(), t([2, -.45]), t()] },
  { id: 'lui', ten: 'Lùi ra cho thấy cả bộ', lenh: 'she takes two small steps backward so the full outfit from head to shoes is visible, then stands still and smiles', p: [t([1, 1.15]), t([1, 1.02], [7, 18], [9, -12]), t([1, .9], [7, 10], [9, -18]), t([1, .8]), t([1, .8], [11, -7])] },
  { id: 'xoay', ten: 'Xoay một vòng', lenh: 'she makes one slow full turn on the spot, showing the front, the side and the back of the outfit, and ends facing the front', p: [t(), t([2, .1]), t([2, -1]), t([2, -.1]), t(), t()] },
  { id: 'vuot', ten: 'Vuốt nhẹ vạt áo', lenh: 'she looks down and gently smooths the fabric of her outfit with one hand, then looks up and smiles', p: [t(), t([5, -40], [6, 95], [11, 10]), t([5, -18], [6, 45], [11, 10]), t([5, -40], [6, 95]), t()] },
  { id: 'ngang', ten: 'Đi ngang qua', lenh: 'she walks slowly across the frame from left to right with a natural stride, glancing at the camera', p: [t([0, -26], [2, .4], [7, 26], [9, -24]), t([0, -9], [2, .4], [7, -20], [9, 22]), t([0, 9], [2, .4], [7, 26], [9, -24]), t([0, 26], [2, .4], [7, -20], [9, 22])] },
  { id: 'vay', ten: 'Vẫy tay chào', lenh: 'she raises one hand and waves hello in a friendly way, then lowers it', p: [t(), t([5, -125], [6, -40]), t([5, -125], [6, -5]), t([5, -125], [6, -40]), t([5, -125], [6, -5]), t()] },
];
const di = (x, y, d, g) => [x + Math.sin(g * Math.PI / 180) * d, y + Math.cos(g * Math.PI / 180) * d];
function ve(p) {
  const [nx, s, w, a1, a2, b1, b2, l1, l2, r1, r2, dau] = p, v = 13 * w, h = 8 * w, L = (x, y, d1, g1, d2, g2) => { const m = di(x, y, d1, g1), c = di(...m, d2, g1 + g2); return `M${x} ${y}L${m.map(n => n.toFixed(1))}L${c.map(n => n.toFixed(1))}`; };
  return `<g transform="translate(${60 + nx} 88) scale(${s})"><g transform="rotate(${dau} 0 -42)"><circle cx="0" cy="-54" r="10"/>${w < 0 ? '' : `<path d="M${4 * w - 3} -53v1M${4 * w + 3} -53v1"/>`}</g><path class="than" d="M${-v} -38L${v} -38L${h} 4L${-h} 4Z"/><path d="${L(v, -36, 20, a1, 18, a2)}${L(-v, -36, 20, b1, 18, b2)}${L(h * .7, 4, 24, l1, 24, l2)}${L(-h * .7, 4, 24, r1, 24, r2)}"/></g>`;
}
export const hinhCu = id => { const c = CU_DONG.find(x => x.id === id); return `<svg class="x-nguoi" viewBox="0 0 120 150" data-cu="${id}" aria-hidden="true">${ve(c.p[1])}</svg>`; };
const yen = matchMedia('(prefers-reduced-motion:reduce)');
let truoc = 0;
requestAnimationFrame(function chay(g) {
  requestAnimationFrame(chay); if (yen.matches || g - truoc < 40) return; truoc = g;
  for (const e of document.querySelectorAll('svg[data-cu]')) {
    const { p } = CU_DONG.find(x => x.id === e.dataset.cu), n = p.length, k = (g / 850) % n, i = Math.floor(k), f = k - i, m = f * f * (3 - 2 * f), a = p[i], b = p[(i + 1) % n];
    e.innerHTML = ve(a.map((x, j) => x + (b[j] - x) * m));
  }
});
