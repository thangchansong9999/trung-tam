/* TRUNG TÂM ĐIỀU HÀNH - giao diện.
   Mọi chữ lấy từ dữ liệu đều đi qua textContent (hàm h), không ghép vào HTML. */
'use strict';

/* ================================================================== Dựng phần tử */

function h(the, thuoc, ...con) {
  const [ten, ...lop] = the.split('.');
  const el = document.createElement(ten || 'div');
  if (lop.length) el.className = lop.join(' ');
  Object.entries(thuoc || {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') Object.entries(v).forEach(([a, b]) => el.style.setProperty(a, b));
    else if (k === 'value') el.value = v;
    else if (k in el && typeof v === 'boolean') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  });
  them(el, con);
  return el;
}
function them(el, con) {
  con.flat(5).forEach((c) => {
    if (c === null || c === undefined || c === false) return;
    el.append(c instanceof Node ? c : String(c));
  });
}
const SVG = 'http://www.w3.org/2000/svg';
function s(ten, thuoc, ...con) {
  const el = document.createElementNS(SVG, ten);
  Object.entries(thuoc || {}).forEach(([k, v]) => el.setAttribute(k, v));
  them(el, con);
  return el;
}
const ic = (ten, lop = '') => s('svg', { class: 'ic ' + lop, 'aria-hidden': 'true' }, s('use', { href: '#i-' + ten }));
const nutIc = (icon, nhan, bam, them_ = {}) => h('button.nut-ic', { type: 'button', 'aria-label': nhan, title: nhan, onclick: bam, ...them_ }, ic(icon));
const nut = (chu, bam, lop = '', icon) => h('button.nut' + (lop ? '.' + lop : ''), { type: 'button', onclick: bam }, icon && ic(icon), chu);

const hopBao = document.getElementById('bao');
function bao(chu, ms = 3200) {
  const d = h('div', null, chu);
  hopBao.replaceChildren(d);
  if (hopBao.showPopover) {
    hopBao.setAttribute('popover', 'manual');
    try { hopBao.hidePopover(); } catch (e) { /* chưa mở */ }
    hopBao.showPopover();
  }
  setTimeout(() => {
    d.remove();
    if (!hopBao.children.length && hopBao.hidePopover) try { hopBao.hidePopover(); } catch (e) { /* đã đóng */ }
  }, ms);
}
Kho.baoLoi = (c) => bao(c, 6000);

/* ================================================================== Hộp thoại và biểu mẫu */

function hopThoai(tieuDe, than, chan, dong) {
  const d = h('dialog', { 'aria-label': tieuDe },
    h('div.ht-dau', null, h('h2', null, tieuDe), nutIc('x', 'Đóng', () => d.close())),
    h('div.ht-than', null, than),
    chan && h('div.ht-chan', null, chan));
  d.addEventListener('close', () => { d.remove(); if (dong) dong(); veLaiNeuCho(); });
  d.addEventListener('mousedown', (e) => { if (e.target === d) d._nen = true; });
  d.addEventListener('click', (e) => { if (e.target === d && d._nen && !d._giu) d.close(); d._nen = false; });
  document.body.append(d);
  d.showModal();
  return d;
}

function hoi(tieuDe, chu, nhanNut, nguy = false) {
  return new Promise((ok) => {
    let kq = false;
    const d = hopThoai(tieuDe, h('p', null, chu), [
      nut('Để sau', () => d.close()),
      nut(nhanNut, () => { kq = true; d.close(); }, nguy ? 'nguy' : 'chinh')
    ], () => ok(kq));
  });
}

let demO = 0;
/** truong: { k, nhan, loai, chon, goiY, rong, batBuoc, themNut, ds } */
function taoO(t, v, doi) {
  const id = 'o' + (demO += 1);
  const goiY = t.goiY && h('p.goi-y', { id: id + 'g' }, t.goiY);
  const chung = { id, 'aria-describedby': t.goiY ? id + 'g' : null };
  if (t.loai === 'tich') {
    const i = h('input', { ...chung, type: 'checkbox', checked: v === '1', onchange: () => doi(i.checked ? '1' : '') });
    return h('div.o' + (t.rong ? '.rong' : ''), null, h('label.tich', { for: id }, i, t.nhan), goiY);
  }
  if (t.loai === 'nhieu') {
    const co = new Set(v || []);
    return h('div.o.rong', { role: 'group', 'aria-label': t.nhan }, h('span.nhan-o', null, t.nhan),
      h('div.chon-nhieu', null, t.chon.map(([ma, ten]) => {
        const b = h('button.vien-chon', { type: 'button', 'aria-pressed': String(co.has(ma)), onclick: () => {
          if (co.has(ma)) co.delete(ma); else co.add(ma);
          b.setAttribute('aria-pressed', String(co.has(ma)));
          doi([...co]);
        } }, ten);
        return b;
      })), goiY);
  }
  let i;
  if (t.loai === 'chon') {
    i = h('select.nhap', { ...chung, onchange: () => doi(i.value) }, t.chon.map((c) => {
      const [ma, ten] = Array.isArray(c) ? c : [c, c];
      return h('option', { value: ma }, ten);
    }));
    if (v && ![...i.options].some((o) => o.value === v)) i.append(h('option', { value: v }, v));
    i.value = v || i.options[0].value;
    if (!v && i.value) doi(i.value);
  } else if (t.loai === 'dai') {
    i = h('textarea.nhap', { ...chung, value: v || '', oninput: () => doi(i.value) });
  } else {
    const kieu = { so: 'text', ngay: 'date', sdt: 'tel', link: 'url', mk: 'password' }[t.loai] || 'text';
    i = h('input.nhap', {
      ...chung, type: kieu, value: v || '', autocomplete: t.tuDien || 'off', autocapitalize: t.loai ? 'off' : 'sentences', spellcheck: 'false',
      inputmode: t.loai === 'so' ? 'numeric' : null, list: t.ds ? id + 'd' : null, maxlength: t.toiDa || null,
      oninput: () => doi(t.loai === 'so' ? i.value.replace(/[^\d]/g, '') : i.value)
    });
  }
  t._el = i;
  return h('div.o' + (t.rong || t.loai === 'dai' ? '.rong' : ''), null, h('label', { for: id }, t.nhan),
    t.themNut ? h('div.o-nut', null, i, t.themNut(i, doi)) : i,
    t.ds && h('datalist', { id: id + 'd' }, t.ds.map((x) => h('option', { value: x }))), goiY);
}

/** Biểu mẫu chung cho mọi màn hình. truong có thể chứa { nhom: 'Tên', truong: [...] } để gập lại. */
function moForm({ tieuDe, moDau, truong, giaTri = {}, nutLuu = 'Lưu', luu, xoa, sauKhiVe }) {
  const v = { ...giaTri };
  let dangLuu = false;
  let daSua = false;
  const loi = h('p.loi-o', { hidden: true, role: 'alert' });
  const ve = (t) => taoO(t, v[t.k], (x) => { if (v[t.k] !== x) { v[t.k] = x; daSua = daSua || d !== undefined; } });
  let d;
  const than = h('form.ht-luoi', { novalidate: true, onsubmit: (e) => { e.preventDefault(); guiDi(); } },
    moDau && h('p.phu.rong', null, moDau),
    truong.map((t) => (t.nhom
      ? h('details.them-o.rong', { open: !!t.mo }, h('summary', null, t.nhom), h('div.ht-luoi', null, t.truong.map(ve)))
      : ve(t))),
    loi, h('button.an', { type: 'submit', tabindex: '-1', 'aria-hidden': 'true' }, 'Lưu'));
  const nl = nut(nutLuu, () => guiDi(), 'chinh');
  async function guiDi() {
    if (dangLuu) return;
    loi.hidden = true;
    const thieu = truong.flatMap((t) => t.truong || [t]).find((t) => t.batBuoc && !String(v[t.k] || '').trim());
    if (thieu) return hien('Hãy nhập "' + thieu.nhan + '".', thieu._el);
    dangLuu = nl.disabled = true;
    try {
      await luu(v);
      d._giu = false;
      d.close();
    } catch (e) {
      hien(e.message);
    } finally {
      dangLuu = nl.disabled = false;
    }
  }
  function hien(c, el) {
    loi.textContent = c;
    loi.hidden = false;
    if (el) el.focus();
    loi.scrollIntoView({ block: 'nearest' });
  }
  d = hopThoai(tieuDe, than, [
    xoa && h('button.nut.nguy', { type: 'button', style: { 'margin-right': 'auto' }, onclick: async () => { if (await xoa()) d.close(); } }, 'Xóa'),
    nut('Hủy', () => d.close()), nl]);
  // Đang nhập dở thì chạm ra ngoài không làm mất nội dung.
  than.addEventListener('input', () => (d._giu = true));
  if (sauKhiVe) sauKhiVe(than, v);
  return d;
}

/* ================================================================== Danh mục */

const TT_SIM = ['Hoạt động', 'Khóa 1 chiều', 'Khóa 2 chiều', 'Đã thu hồi', 'Ngừng dùng'];
const TT_NICK = ['Hoạt động', 'Hạn chế', 'Checkpoint', 'Khóa', 'Chưa dùng', 'Ngừng dùng'];
const KE_HOACH = ['Đăng chính', 'Đăng kèm', 'Chăm khách', 'Tạm dừng', 'Không đăng'];
const dangDung = (n) => !['Ngừng dùng', 'Chưa dùng'].includes(n.trang_thai);
const CO_SU_CO = ['Hạn chế', 'Checkpoint', 'Khóa'];
const LOAI_MAY = ['iPhone', 'Samsung', 'Mac', 'Windows', 'Máy phụ'];
const LOAI_2FA = ['', 'Không bật', 'Ứng dụng xác thực', 'SMS', 'Khóa bảo mật', 'Duyệt trên máy khác'];
const MAU_NT = { Facebook: '#1f5fbf', TikTok: '#2b2b33', YouTube: '#b3261e', Zalo: '#0b63c4', Threads: '#3a3a42', Instagram: '#a8327d', Shopee: '#b8431c', Telegram: '#1f7aa8', Gmail: '#a63a2e' };
const mauTT = (tt) => (tt === 'Hoạt động' ? 'xanh' : tt === 'Hạn chế' || tt === 'Checkpoint' ? 'vang' : tt === 'Khóa' ? 'do' : '');
const logo = (ten, mau) => h('span.logo', { 'aria-hidden': 'true', style: { background: mau || MAU_NT[ten] || '#6b6474' } }, (String(ten || '?').trim()[0] || '?').toUpperCase());
const nhanTT = (tt) => h('span.nhan' + (mauTT(tt) ? '.' + mauTT(tt) : ''), null, tt || 'Hoạt động');
const nhanKH = (k) => h('span.nhan' + ({ 'Đăng chính': '.xanh', 'Đăng kèm': '.xanh' }[k] || ''), null, k);
const tenNick = (n) => n.ten_hien_thi || n.username || 'Chưa đặt tên';
const xep = (ds, f) => [...ds].sort((a, b) => String(f(a)).localeCompare(String(f(b)), 'vi', { numeric: true }));
const dsSim = () => Kho.ds('SIM').map((x) => ({ ...x, moc: mocSim(x) })).sort((a, b) => (a.moc.con ?? 9999) - (b.moc.con ?? 9999) || a.so.localeCompare(b.so));
const nickCuaSim = (id) => xep(Kho.ds('TaiKhoan').filter((n) => n.sim_id === id), (n) => n.nen_tang + tenNick(n));
const mayCuaNick = (id) => Kho.ds('TaiKhoan_ThietBi').filter((x) => x.tai_khoan_id === id && Kho.lay('ThietBi', x.thiet_bi_id) && !Kho.lay('ThietBi', x.thiet_bi_id).da_xoa);
const chuCon = (m) => (m.con === null ? '' : m.con < 0 ? 'quá hạn ' + -m.con + ' ngày' : m.con === 0 ? 'hôm nay' : 'còn ' + m.con + ' ngày');

const DAU_MA = { Facebook: 'fb', TikTok: 'tt', YouTube: 'yt', Zalo: 'zl', Threads: 'th', Instagram: 'ig', Shopee: 'sp', Telegram: 'tg' };
/** Tạo mã link bio không trùng, ví dụ fb-thang-chan-song-alpha. */
function taoMaBio(n, daCo = new Set(Kho.ds('TaiKhoan').filter((x) => x.id !== n.id).map((x) => x.ma_bio))) {
  const gon = (t) => boDau(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32).replace(/-$/, '');
  const goc = (DAU_MA[n.nen_tang] || gon(n.nen_tang).slice(0, 8) || 'kenh') + '-' + (gon(n.ten_hien_thi) || (/^\+?[\d .]+$|@.*\./.test(n.username || '') ? '' : gon(n.username)) || 'kenh');
  let ma = goc;
  for (let i = 2; daCo.has(ma); i += 1) ma = goc + '-' + i;
  return ma;
}
const bioChinh = () => Kho.ds('Bio').find((b) => b.trang_thai !== 'Ngừng dùng' && linkSach(b.ten_mien));
const linkBio = (n) => { const b = bioChinh(); return b && n.ma_bio ? linkSach(b.ten_mien).replace(/\/$/, '') + '/?src=' + n.ma_bio : ''; };
/** Các nhóm Zalo mà kênh này đang dẫn vào. */
const nhomCuaNick = (id) => Kho.ds('KenhNhom').filter((k) => k.tai_khoan_id === id && k.trang_thai !== 'Ngừng dùng').map((k) => ({ k, n: Kho.lay('NhomZalo', k.nhom_id) })).map((x) => ({ k: x.k, n: x.n && !x.n.da_xoa ? x.n : null }));
const chuMay = (l) => (Kho.lay('ThietBi', l.thiet_bi_id) || {}).ten + (l.trinh_duyet_profile ? ' (' + l.trinh_duyet_profile + ')' : '');
const linkGon = (l) => { const u = linkSach(l); if (!u) return ''; try { return decodeURIComponent(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); } catch (e) { return u; } };
const soCuaNick = (n) => { const x = Kho.lay('SIM', n.sim_id); return x && !x.da_xoa ? x.so : ''; };
/** Phần ngắn của link để hiện trong danh sách: @ten, hoặc số id trang Facebook. */
function tenLink(l) {
  const g = linkGon(l);
  const m = g.match(/@[^/?]+/) || g.match(/profile\.php\?id=(\d+)/) || g.match(/people\/[^/]+\/(\d+)/);
  return m ? (m[1] ? 'ID ' + m[1] : m[0]) : g.replace(/^(facebook|instagram|threads|tiktok|youtube)\.com\//, '');
}

let kiemKet = null; // { chung: Map, ngan: Set }, chỉ có khi két đang mở

function canhBaoNick(n) {
  const cb = [];
  if (!dangDung(n)) return cb;
  if (CO_SU_CO.includes(n.trang_thai)) cb.push(['do', 'Đang ' + n.trang_thai.toLowerCase()]);
  const sim = n.sim_id && Kho.lay('SIM', n.sim_id);
  if (sim && !sim.da_xoa) {
    const m = mocSim(sim);
    if (m.muc === 'do') cb.push(['do', 'SIM ' + chuCon(m)]);
    else if (['Khóa 2 chiều', 'Đã thu hồi'].includes(sim.trang_thai)) cb.push(['do', 'SIM ' + sim.trang_thai.toLowerCase()]);
  }
  if (kiemKet && kiemKet.chung.has(n.id)) cb.push(['vang', 'Trùng mật khẩu với ' + (kiemKet.chung.get(n.id) - 1) + ' nick khác']);
  if (kiemKet && kiemKet.ngan.has(n.id)) cb.push(['vang', 'Mật khẩu dưới 10 ký tự']);
  if (!n.loai_2fa) cb.push(['', 'Chưa ghi 2FA']);
  else if (n.loai_2fa === 'Không bật') cb.push(['vang', 'Chưa bật 2FA']);
  if (laNgay(n.lan_doi_mk_cuoi) && cachNgay(n.lan_doi_mk_cuoi, homNay()) > 180) cb.push(['vang', 'Quá 180 ngày chưa đổi mật khẩu']);
  return cb;
}

/* ================================================================== Két: khóa, mở, copy */

let hoatDongCuoi = Date.now();
['pointerdown', 'keydown', 'scroll'].forEach((k) => addEventListener(k, () => (hoatDongCuoi = Date.now()), { capture: true, passive: true }));
setInterval(() => { if (Ket.dangMo && Date.now() - hoatDongCuoi > 5 * 60000) { Ket.khoaLai(); bao('Két đã tự khóa sau 5 phút không dùng'); } }, 5000);
let henKhoa = 0;
let lucAn = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    lucAn = Date.now();
    if (Kho.caiDat('khoa_ngay') === '1') Ket.khoaLai();
    else henKhoa = setTimeout(() => Ket.khoaLai(), 60000);
  } else {
    clearTimeout(henKhoa);
    if (Date.now() - lucAn > 60000) Ket.khoaLai();
  }
});
Ket.nghe.add(async () => {
  document.querySelectorAll('dialog[data-ket]').forEach((d) => !Ket.dangMo && d.close());
  kiemKet = null;
  ve();
  if (Ket.dangMo) {
    const kq = await Ket.kiemTra();
    if (Ket.dangMo) { kiemKet = kq; ve(); }
  }
});

const oMatKhau = (k, nhan, them_ = {}) => ({
  k, nhan, loai: 'mk', rong: true, tuDien: 'new-password', ...them_,
  themNut: (i) => {
    const b = nutIc('eye', 'Hiện mật khẩu', () => {
      const hien = i.type === 'password';
      i.type = hien ? 'text' : 'password';
      b.replaceChildren(ic(hien ? 'eye-off' : 'eye'));
      b.setAttribute('aria-label', hien ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
    return b;
  }
});

/** Trả về true khi két đã mở. Tự hỏi tạo két hoặc mật khẩu chủ khi cần. */
function canKet() {
  if (Ket.dangMo) return Promise.resolve(true);
  return new Promise((ok) => {
    const d = Ket.coKet ? formMoKet() : formTaoKet();
    d.addEventListener('close', () => setTimeout(() => ok(Ket.dangMo), 0));
  });
}
function formMoKet() {
  const t = oMatKhau('mk', 'Mật khẩu chủ', { batBuoc: true, tuDien: 'current-password', goiY: Kho.thu ? 'Bản dùng thử: trungtam-dungthu' : undefined });
  const d = moForm({
    tieuDe: 'Mở két mật khẩu', truong: [t], nutLuu: 'Mở két',
    luu: async (v) => { await Ket.mo(v.mk || ''); }
  });
  setTimeout(() => t._el.focus(), 60);
  return d;
}
function formTaoKet() {
  return moForm({
    tieuDe: 'Tạo két mật khẩu',
    moDau: 'Mật khẩu chủ mở được mọi mật khẩu khác. App không lưu và không gửi nó đi đâu, nên nếu bạn quên thì không ai lấy lại được. Hãy viết ra giấy và cất ở nơi an toàn.',
    truong: [
      oMatKhau('mk', 'Mật khẩu chủ', { batBuoc: true, goiY: 'Ít nhất 12 ký tự. Bốn, năm từ ghép lại vừa mạnh vừa dễ nhớ. Đừng dùng lại mật khẩu cũ.' }),
      oMatKhau('mk2', 'Nhập lại mật khẩu chủ', { batBuoc: true }),
      { k: 'nho', nhan: 'Tôi đã ghi lại mật khẩu chủ ở nơi an toàn', loai: 'tich', rong: true }
    ],
    nutLuu: 'Tạo két',
    luu: async (v) => {
      kiemMatKhauChu(v.mk, v.mk2);
      if (v.nho !== '1') throw new Error('Hãy ghi lại mật khẩu chủ rồi đánh dấu vào ô xác nhận.');
      await Ket.tao(v.mk);
      bao('Đã tạo két');
    }
  });
}
function kiemMatKhauChu(a, b) {
  if ((a || '').length < 12) throw new Error('Mật khẩu chủ cần ít nhất 12 ký tự.');
  if (new Set(a).size < 6) throw new Error('Mật khẩu chủ lặp quá nhiều ký tự giống nhau.');
  if (a !== b) throw new Error('Hai ô mật khẩu chủ chưa giống nhau.');
}

async function chepChu(chu) {
  try {
    await navigator.clipboard.writeText(chu);
    return true;
  } catch (e) {
    const t = h('textarea', { value: chu, readonly: true, style: { position: 'fixed', opacity: '0' } });
    (document.querySelector('dialog[open]') || document.body).append(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    t.remove();
    return ok;
  }
}
let henXoaChep = 0;
async function chep(chu, ten, biMat = false) {
  if (!chu) return bao('Chưa có ' + ten + ' để copy');
  if (!(await chepChu(chu))) return bao('Trình duyệt không cho copy. Hãy bấm giữ để chọn chữ.');
  bao(biMat ? 'Đã copy ' + ten + '. Sẽ xóa khỏi bộ nhớ tạm sau 30 giây nếu app còn mở.' : 'Đã copy ' + ten);
  clearTimeout(henXoaChep);
  if (biMat) henXoaChep = setTimeout(() => { if (document.hasFocus()) navigator.clipboard.writeText('').catch(() => {}); }, 30000);
}
async function chepMatKhau(id) {
  if (!Ket.coKet) return bao('Chưa có két mật khẩu');
  if (!(await canKet())) return;
  try { await chep((await Ket.doc(id)).mat_khau, 'mật khẩu', true); } catch (e) { bao(e.message); }
}

/* ================================================================== Biểu mẫu từng loại */

const chonMay = () => xep(Kho.ds('ThietBi'), (x) => x.ten).map((x) => [x.id, x.ten]);
const chonSim = () => dsSim().map((x) => [x.id, kieuSo(x.so) + (x.nha_mang ? ', ' + x.nha_mang : '')]);

async function xoaMuc(ten, ds, sau) {
  if (!(await hoi('Xóa ' + ten + '?', 'Mục này vào Thùng rác và khôi phục được trong 30 ngày.', 'Xóa', true))) return false;
  Kho.xoa(ds);
  bao('Đã xóa ' + ten);
  if (sau) sau();
  return true;
}

function formSim(id) {
  const x = id ? Kho.lay('SIM', id) : { trang_thai: 'Hoạt động', muc_quan_trong: 'Thường' };
  moForm({
    tieuDe: id ? 'Sửa SIM' : 'Thêm SIM', giaTri: x,
    truong: [
      { k: 'so', nhan: 'Số điện thoại', loai: 'sdt', batBuoc: true },
      { k: 'nha_mang', nhan: 'Nhà mạng', ds: ['Viettel', 'VinaPhone', 'MobiFone', 'Vietnamobile', 'Wintel', 'iTel', 'Local', 'Saymee'] },
      { k: 'ngay_khoa_1_chieu', nhan: 'Ngày khóa 1 chiều', loai: 'ngay', goiY: 'Bấm *101# hoặc xem app nhà mạng để biết hạn.' },
      { k: 'trang_thai', nhan: 'Trạng thái', loai: 'chon', chon: TT_SIM },
      { k: 'ngay_nap_cuoi', nhan: 'Nạp tiền gần nhất', loai: 'ngay' },
      { k: 'chu_ky_ngay', nhan: 'Chu kỳ duy trì (ngày)', loai: 'so', goiY: 'Chỉ dùng khi ô Ngày khóa 1 chiều để trống.' },
      { k: 'thiet_bi_id', nhan: 'Máy đang lắp', loai: 'chon', chon: [['', 'Chưa chọn'], ...chonMay()] },
      { k: 'muc_quan_trong', nhan: 'Mức quan trọng', loai: 'chon', chon: ['Thường', 'Quan trọng', 'Có thể bỏ'] },
      { nhom: 'Thêm thông tin', truong: [
        { k: 'ngay_khoa_2_chieu', nhan: 'Ngày khóa 2 chiều', loai: 'ngay' },
        { k: 'ngay_thu_hoi', nhan: 'Ngày thu hồi số', loai: 'ngay' },
        { k: 'goi_cuoc', nhan: 'Gói cước' },
        { k: 'so_du', nhan: 'Số dư (đồng)', loai: 'so' },
        { k: 'chu_so_huu', nhan: 'Người đứng tên' },
        { k: 'cccd_3_so_cuoi', nhan: '3 số cuối CCCD', loai: 'so', toiDa: 3 },
        { k: 'ghi_chu', nhan: 'Ghi chú', loai: 'dai' }
      ] }
    ],
    luu: (v) => {
      const so = soSach(v.so);
      if (!/^\+?\d{8,15}$/.test(so)) throw new Error('Số điện thoại chưa đúng.');
      const trung = Kho.ds('SIM').find((y) => y.so === so && y.id !== id);
      if (trung) throw new Error('Số này đã có trong kho SIM.');
      const moi = id || taoId();
      Kho.ghi([['SIM', moi, { ...layCot(v, x, 'SIM'), so }]]);
      bao('Đã lưu SIM');
    },
    xoa: id && (() => xoaMuc('SIM ' + kieuSo(x.so), [['SIM', id]], () => di('#/sim')))
  });
}
/** Bỏ các trường hệ thống và trường phụ trước khi ghi. */
const COT = {
  SIM: ['so', 'nha_mang', 'chu_so_huu', 'cccd_3_so_cuoi', 'thiet_bi_id', 'goi_cuoc', 'so_du', 'ngay_nap_cuoi', 'chu_ky_ngay', 'ngay_khoa_1_chieu', 'ngay_khoa_2_chieu', 'ngay_thu_hoi', 'trang_thai', 'muc_quan_trong', 'ghi_chu'],
  TaiKhoan: ['nen_tang', 'ten_hien_thi', 'username', 'link', 'sim_id', 'email_lien_ket', 'vai_tro', 'chu_de', 'trang_thai', 'loai_2fa', 'noi_cat_2fa', 'ngay_sinh', 'lan_doi_mk_cuoi', 'ghi_chu', 'loai', 'ma_bio', 'cum', 'ke_hoach', 'theo_doi'],
  ThietBi: ['ten', 'loai', 'he_dieu_hanh', 'vi_tri', 'ghi_chu'],
  Apps: ['ten', 'mo_ta', 'link', 'mau', 'nhom', 'cach_mo', 'thu_tu', 'ghim'],
  ChinhSach: ['cong_ty', 'chu_de', 'tieu_de', 'tom_tat', 'noi_dung', 'tra_loi_khach', 'tu_khoa', 'hieu_luc_tu', 'hieu_luc_den', 'nguon', 'link_goc', 'trang_thai', 'ngay_ra_soat', 'ghim'],
  Bio: ['ten', 'ten_mien', 'site_key', 'trang_thai'],
  NhomZalo: ['ten_nhom', 'link', 'so_thanh_vien', 'trang_thai', 'ghi_chu', 'loai'],
  KenhNhom: ['nhom_id', 'nen_tang', 'kenh', 'loai_noi_dung', 'ma_theo_doi', 'trang_thai', 'tai_khoan_id']
};
const layCot = (v, cu, bang) => Object.fromEntries(COT[bang].filter((c) => v[c] !== undefined).map((c) => [c, String(v[c]).trim()]));

function formDaNap(id) {
  const x = Kho.lay('SIM', id);
  const nay = homNay();
  const ck = Number(x.chu_ky_ngay) || 0;
  moForm({
    tieuDe: 'Đã nạp ' + kieuSo(x.so),
    truong: [
      { k: 'so_tien', nhan: 'Số tiền (đồng)', loai: 'so' },
      { k: 'ngay', nhan: 'Ngày nạp', loai: 'ngay', batBuoc: true },
      { k: 'han', nhan: 'Hạn khóa 1 chiều mới', loai: 'ngay', batBuoc: true, rong: true, goiY: ck ? 'Đang tính sẵn theo chu kỳ ' + ck + ' ngày. Sửa lại nếu nhà mạng báo khác.' : 'Bấm *101# để xem hạn mới sau khi nạp.' }
    ],
    giaTri: { ngay: nay, han: ck ? congNgay(nay, ck) : '' },
    nutLuu: 'Lưu lần nạp',
    luu: (v) => {
      if (v.han <= v.ngay) throw new Error('Hạn mới phải sau ngày nạp.');
      Kho.ghi([
        ['LichSuNap', taoId(), { sim_id: id, ngay: v.ngay, so_tien: v.so_tien || '', ngay_khoa_1_chieu_moi: v.han, ghi_chu: '' }],
        // Hai mốc sau tính theo hạn cũ nên xóa đi để không báo sai.
        ['SIM', id, { ngay_nap_cuoi: v.ngay, ngay_khoa_1_chieu: v.han, ngay_khoa_2_chieu: '', ngay_thu_hoi: '', trang_thai: 'Hoạt động' }]
      ]);
      bao('Đã lưu. Hạn mới: ' + kieuNgay(v.han));
    }
  });
}

function formNick(id, san = {}) {
  const x = id ? Kho.lay('TaiKhoan', id) : { trang_thai: 'Hoạt động', nen_tang: 'Facebook', ...san };
  const lk = id ? mayCuaNick(id) : [];
  const hopMay = h('div.rong.ht-luoi');
  const profile = Object.fromEntries(lk.map((l) => [l.thiet_bi_id, l.trinh_duyet_profile]));
  const veMay = (ds) => hopMay.replaceChildren(...ds.map((m) => taoO({ nhan: 'Trình duyệt/profile trên ' + (Kho.lay('ThietBi', m) || {}).ten }, profile[m], (g) => (profile[m] = g))));
  const nt = [...new Set([...NEN_TANG, ...Kho.ds('TaiKhoan').map((n) => n.nen_tang)])].filter(Boolean);
  moForm({
    tieuDe: id ? 'Sửa tài khoản' : 'Thêm tài khoản',
    giaTri: { ...x, may: lk.map((l) => l.thiet_bi_id) },
    truong: [
      { k: 'nen_tang', nhan: 'Nền tảng', batBuoc: true, ds: nt },
      { k: 'trang_thai', nhan: 'Trạng thái', loai: 'chon', chon: TT_NICK },
      { k: 'ten_hien_thi', nhan: 'Tên kênh' },
      { k: 'loai', nhan: 'Loại', ds: ['Trang', 'Trang cá nhân', 'Kênh', 'Nick', 'Cửa hàng', 'Email', 'Dịch vụ', 'Công việc', ...LOAI_TAI_CHINH] },
      { k: 'username', nhan: 'Tên đăng nhập', loai: 'text_thuong' },
      { k: 'sim_id', nhan: 'SIM đăng ký', loai: 'chon', chon: [['', 'Không gắn SIM'], ...chonSim()] },
      { k: 'email_lien_ket', nhan: 'Email liên kết', loai: 'text_thuong', ds: [...new Set(Kho.ds('TaiKhoan').map((n) => n.email_lien_ket).filter(Boolean))] },
      { k: 'link', nhan: 'Link trang', loai: 'link', rong: true },
      chonMay().length ? { k: 'may', nhan: 'Đang đăng nhập trên', loai: 'nhieu', chon: chonMay() } : { k: '_', nhan: 'Máy đang dùng', goiY: 'Thêm thiết bị ở mục Thiết bị rồi quay lại chọn.', loai: 'nhieu', chon: [] },
      { nhom: 'Kế hoạch đăng', mo: !!id, truong: [
        { k: 'cum', nhan: 'Gốc (SIM)', ds: [...new Set(Kho.ds('TaiKhoan').map((n) => n.cum).filter(Boolean))].sort(), goiY: 'Các tài khoản cùng một SIM thì ghi chung một gốc.' },
        { k: 'ke_hoach', nhan: 'Kế hoạch', loai: 'chon', chon: [['', 'Chưa có'], ...KE_HOACH.map((x) => [x, x])] },
        { k: 'chu_de', nhan: 'Dạng video', ds: ['Full face', 'Faceless', 'Brain rot'] },
        { k: 'theo_doi', nhan: 'Người theo dõi' }] },
      { nhom: 'Bảo mật và phân loại', mo: !!id, truong: [
        { k: 'loai_2fa', nhan: 'Xác thực 2 lớp', loai: 'chon', chon: LOAI_2FA.map((l) => [l, l || 'Chưa ghi']) },
        { k: 'noi_cat_2fa', nhan: 'Mã 2FA nằm ở đâu', goiY: 'Ví dụ: Google Authenticator trên iPhone. Đừng ghi mã gốc vào đây.' },
        { k: 'vai_tro', nhan: 'Vai trò', ds: ['Kênh chính', 'Kênh phụ', 'Quản lý trang', 'Quảng cáo', 'Dự phòng', 'Cá nhân', 'Clone'] },
        
        { k: 'ma_bio', nhan: 'Mã link bio riêng', loai: 'text_thuong', goiY: 'Để trống thì app tự đặt. Đừng đổi khi link đã đăng, vì số liệu cũ sẽ tách ra.' },
        { k: 'ngay_sinh', nhan: 'Ngày sinh trên tài khoản', loai: 'ngay' },
        { k: 'lan_doi_mk_cuoi', nhan: 'Đổi mật khẩu lần cuối', loai: 'ngay' },
        { k: 'ghi_chu', nhan: 'Ghi chú', loai: 'dai', goiY: 'Ghi chú này không mã hóa. Thông tin bí mật hãy để trong két.' }
      ] }
    ],
    sauKhiVe: (than, v) => {
      const o = than.querySelector('.chon-nhieu');
      if (!o || !v.may) return;
      o.closest('.o').after(hopMay);
      veMay(v.may);
      o.addEventListener('click', () => veMay(v.may));
    },
    luu: (v) => {
      if (!String(v.ten_hien_thi || '').trim() && !String(v.username || '').trim()) throw new Error('Hãy nhập tên hiển thị hoặc tên đăng nhập.');
      if (v.link && !linkSach(v.link)) throw new Error('Link trang chưa đúng.');
      const moi = id || taoId();
      const nt = chuanNenTang(v.nen_tang);
      const ma = String(v.ma_bio || '').trim().toLowerCase() || (nhomLon({ ...v, nen_tang: nt }) === 'kenh' ? taoMaBio({ ...v, id: moi, nen_tang: nt }) : '');
      if (ma && (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(ma) || ma.length > 40)) throw new Error('Mã link bio chỉ gồm chữ thường không dấu, số và dấu gạch ngang, tối đa 40 ký tự.');
      const trungMa = Kho.ds('TaiKhoan').find((y) => ma && y.id !== moi && y.ma_bio === ma);
      if (trungMa) throw new Error('Mã link bio này đang dùng cho ' + tenNick(trungMa) + '.');
      const ds = [['TaiKhoan', moi, { ...layCot(v, x, 'TaiKhoan'), nen_tang: nt, link: linkSach(v.link), ma_bio: ma }]];
      if (id && v.trang_thai !== x.trang_thai) ds.push(suKien(id, v.trang_thai, 'Đổi từ ' + (x.trang_thai || 'chưa ghi') + ' sang ' + v.trang_thai));
      const chon = v.may || [];
      lk.filter((l) => !chon.includes(l.thiet_bi_id)).forEach((l) => ds.push(['TaiKhoan_ThietBi', l.id, { da_xoa: bayGio() }]));
      chon.forEach((m) => {
        const co = lk.find((l) => l.thiet_bi_id === m);
        ds.push(['TaiKhoan_ThietBi', co ? co.id : taoId(), { tai_khoan_id: moi, thiet_bi_id: m, trinh_duyet_profile: (profile[m] || '').trim() }]);
      });
      Kho.ghi(ds);
      bao('Đã lưu tài khoản');
      if (!id) di('#/tai-khoan/' + moi);
    },
    xoa: id && (() => xoaMuc(tenNick(x), [['TaiKhoan', id]], () => di('#/tai-khoan')))
  });
}
const suKien = (id, loai, noiDung) => ['SuKienTaiKhoan', taoId(), { tai_khoan_id: id, ngay: homNay(), loai, noi_dung: noiDung }];

async function formMatKhau(id) {
  if (!(await canKet())) return;
  let cu;
  try { cu = await Ket.doc(id); } catch (e) { return bao(e.message); }
  const n = Kho.lay('TaiKhoan', id);
  const t = oMatKhau('mat_khau', 'Mật khẩu');
  const themNut = t.themNut;
  t.themNut = (i, doi) => [themNut(i), nutIc('dices', 'Tạo mật khẩu mạnh', () => { i.type = 'text'; i.value = taoMatKhau(); doi(i.value); })];
  const d = moForm({
    tieuDe: 'Mật khẩu ' + tenNick(n), giaTri: cu,
    truong: [t,
      { k: 'ma_khoi_phuc', nhan: 'Mã khôi phục', loai: 'dai', goiY: 'Các mã dự phòng do nền tảng cấp.' },
      { k: 'ghi_chu_bi_mat', nhan: 'Ghi chú bí mật', loai: 'dai' }],
    luu: async (v) => {
      const goi = { mat_khau: v.mat_khau || '', ma_khoi_phuc: v.ma_khoi_phuc || '', ghi_chu_bi_mat: v.ghi_chu_bi_mat || '' };
      const ds = [['Ket', id, await Ket.maHoa(id, goi)]];
      if (cu.mat_khau !== undefined && goi.mat_khau !== cu.mat_khau) {
        ds.push(['TaiKhoan', id, { lan_doi_mk_cuoi: homNay() }], suKien(id, 'Đổi mật khẩu', 'Cập nhật mật khẩu trong két'));
      }
      Kho.ghi(ds);
      bao('Đã cất vào két');
      kiemKet = await Ket.kiemTra();
    }
  });
  d.dataset.ket = '1';
}

function formSuKien(id) {
  moForm({
    tieuDe: 'Ghi sự kiện', giaTri: { ngay: homNay(), loai: 'Checkpoint' },
    truong: [
      { k: 'ngay', nhan: 'Ngày', loai: 'ngay', batBuoc: true },
      { k: 'loai', nhan: 'Loại', loai: 'chon', chon: ['Checkpoint', 'Hạn chế', 'Khóa', 'Mở lại', 'Đổi mật khẩu', 'Khác'] },
      { k: 'noi_dung', nhan: 'Nội dung', loai: 'dai' }],
    luu: (v) => { Kho.ghi([['SuKienTaiKhoan', taoId(), { tai_khoan_id: id, ngay: v.ngay, loai: v.loai, noi_dung: v.noi_dung || '' }]]); bao('Đã ghi sự kiện'); }
  });
}

function formMay(id) {
  const x = id ? Kho.lay('ThietBi', id) : { loai: 'iPhone' };
  moForm({
    tieuDe: id ? 'Sửa thiết bị' : 'Thêm thiết bị', giaTri: x,
    truong: [
      { k: 'ten', nhan: 'Tên gọi', batBuoc: true, goiY: 'Ví dụ: iPhone 13 chính' },
      { k: 'loai', nhan: 'Loại máy', loai: 'chon', chon: LOAI_MAY },
      { k: 'he_dieu_hanh', nhan: 'Hệ điều hành' },
      { k: 'vi_tri', nhan: 'Đang để ở đâu' },
      { k: 'ghi_chu', nhan: 'Ghi chú', loai: 'dai' }],
    luu: (v) => { Kho.ghi([['ThietBi', id || taoId(), layCot(v, x, 'ThietBi')]]); bao('Đã lưu thiết bị'); },
    xoa: id && (() => xoaMuc(x.ten, [['ThietBi', id]]))
  });
}

function formApp(id) {
  const x = id ? Kho.lay('Apps', id) : { cach_mo: 'the_moi', ghim: '1', mau: '#d6246e' };
  moForm({
    tieuDe: id ? 'Sửa app' : 'Thêm app', giaTri: x,
    truong: [
      { k: 'ten', nhan: 'Tên app', batBuoc: true },
      { k: 'nhom', nhan: 'Nhóm', ds: [...new Set(Kho.ds('Apps').map((a) => a.nhom).filter(Boolean))] },
      { k: 'link', nhan: 'Link', loai: 'link', batBuoc: true, rong: true },
      { k: 'mo_ta', nhan: 'Mô tả ngắn', rong: true },
      { k: 'cach_mo', nhan: 'Cách mở', loai: 'chon', chon: [['the_moi', 'Mở thẻ mới'], ['nhung', 'Mở ngay trong app này']], goiY: 'App cần đăng nhập Google nên chọn mở thẻ mới.' },
      { k: 'mau', nhan: 'Màu', loai: 'chon', chon: [['#d6246e', 'Hồng'], ['#257de0', 'Xanh dương'], ['#00866e', 'Xanh ngọc'], ['#6a4ce2', 'Tím'], ['#b8501c', 'Cam'], ['#6b6474', 'Xám']] },
      { k: 'ghim', nhan: 'Hiện ở Tổng quan', loai: 'tich', rong: true }],
    luu: (v) => {
      const link = linkSach(v.link);
      if (!link) throw new Error('Link chưa đúng. Link cần bắt đầu bằng https://');
      const cuoi = Math.max(0, ...Kho.ds('Apps').map((a) => Number(a.thu_tu) || 0));
      Kho.ghi([['Apps', id || taoId(), { ...layCot(v, x, 'Apps'), link, ...(id ? {} : { thu_tu: cuoi + 10 }) }]]);
      bao('Đã lưu app');
    },
    xoa: id && (() => xoaMuc(x.ten, [['Apps', id]]))
  });
}

function themNhanh() {
  const muc = [['card-sim', 'SIM', formSim], ['users-round', 'Tài khoản', formNick], ['layout-grid', 'App', formApp], ['monitor-smartphone', 'Thiết bị', formMay], ['book-open-text', 'Chính sách', formChinhSach], ['messages-square', 'Nhóm Zalo', formNhom], ['link', 'Gắn kênh với nhóm Zalo', formKenh]];
  const d = hopThoai('Thêm mới', h('div.ds', null, muc.map(([i, t, f]) => h('button.hang', { type: 'button', onclick: () => { d.close(); f(); } }, ic(i), h('span.giua', null, h('span.ten-h', null, t)), ic('chevron-right')))));
}

function timKiem() {
  const kq = h('div', { 'aria-live': 'polite' });
  const o = h('input.nhap', { type: 'search', placeholder: 'Số điện thoại, nick, email, chính sách…', 'aria-label': 'Tìm kiếm', oninput: () => veKq() });
  const d = hopThoai('Tìm kiếm', [h('div.tim', null, ic('search'), o), kq]);
  function veKq() {
    const t = boDau(o.value);
    const so = t.replace(/\D/g, '');
    if (t.length < 2) return kq.replaceChildren(h('p.phu', null, 'Gõ từ 2 ký tự trở lên.'));
    const hop = (...c) => c.some((x) => boDau(x).includes(t)) || (so.length > 2 && c.some((x) => String(x || '').replace(/\D/g, '').includes(so)));
    const ds = [
      ...dsSim().filter((x) => hop(x.so, x.nha_mang, x.chu_so_huu, x.ghi_chu)).map((x) => ['#/sim/' + x.id, 'card-sim', kieuSo(x.so), 'SIM ' + (x.nha_mang || '')]),
      ...Kho.ds('TaiKhoan').filter((x) => hop(x.nen_tang, x.ten_hien_thi, x.username, x.email_lien_ket, x.link, x.ghi_chu, x.chu_de)).map((x) => ['#/tai-khoan/' + x.id, 'users-round', tenNick(x), x.nen_tang + ' ' + (x.username || '')]),
      ...Kho.ds('NhomZalo').filter((x) => hop(x.ten_nhom, x.link)).slice(0, 8).map((x) => ['#/zalo/' + x.id, 'messages-square', x.ten_nhom, 'Nhóm Zalo']),
      ...timChinhSach(o.value).slice(0, 8).map((x) => ['#/chinh-sach/' + x.id, 'book-open-text', x.tieu_de, 'Chính sách ' + x.cong_ty]),
      ...Kho.ds('Apps').filter((x) => hop(x.ten, x.mo_ta)).map((x) => ['#/app', 'layout-grid', x.ten, 'App liên kết']),
      ...Kho.ds('ThietBi').filter((x) => hop(x.ten, x.loai)).map((x) => ['#/thiet-bi', 'monitor-smartphone', x.ten, 'Thiết bị'])
    ].slice(0, 30);
    kq.replaceChildren(ds.length ? h('div.ds', null, ds.map(([l, i, a, b]) => h('a.hang', { href: l, onclick: () => d.close() }, ic(i), h('span.giua', null, h('span.ten-h', null, a), h('span.phu', null, b)), ic('chevron-right')))) : h('p.phu', null, 'Không tìm thấy "' + o.value + '".'));
  }
  veKq();
  o.focus();
}

/* ================================================================== Tiến độ tool tạo giọng */

const Giong = { d: null, loi: '', luc: 0 };
async function taiGiong() {
  if (Kho.thu) {
    Giong.d = { updated: Date.now() / 1000 - 60, machine: { vs_on: true, busy: true }, batches: { 'Lô mẫu': { state: 'ĐANG CHẠY', done: 7, total: 12, eta: '14:35' } } };
    return;
  }
  if (!CH.VOICE_URL || Date.now() - Giong.luc < 25000) return;
  Giong.luc = Date.now();
  try {
    const r = await fetch(CH.VOICE_URL + '?t=' + Date.now(), { credentials: 'omit', cache: 'no-store' });
    if (!r.ok) throw new Error();
    Giong.d = await r.json();
    Giong.loi = '';
  } catch (e) {
    Giong.loi = navigator.onLine ? 'Chưa đọc được tiến độ từ trang tạo giọng.' : 'Đang mất mạng.';
  }
  const o = document.getElementById('giong');
  if (o) o.replaceWith(theGiong());
}
setInterval(() => { if (!document.hidden && document.getElementById('giong')) taiGiong(); }, 30000);
function theGiong() {
  const o = h('div.the', { id: 'giong' });
  const d = Giong.d;
  if (!d || !d.batches) {
    them(o, [h('p.phu', null, Giong.loi || 'Đang đọc tiến độ…')]);
    return o;
  }
  const phut = Math.max(0, Math.round((Date.now() / 1000 - Number(d.updated || 0)) / 60));
  const cu = phut > 10;
  const kieuPhut = phut < 60 ? phut + ' phút' : phut < 1440 ? Math.round(phut / 60) + ' giờ' : Math.round(phut / 1440) + ' ngày';
  const lo = Object.entries(d.batches);
  const may = d.machine || {};
  them(o, [
    cu && h('div.bao-dong', null, ic('triangle-alert'), h('div', null, 'Máy không báo về đã ' + kieuPhut + '. Có thể máy đã tắt hoặc mất mạng.')),
    lo.length ? lo.slice(-3).reverse().map(([ten, x]) => {
      const p = Number(x.total) ? Math.min(100, Math.round((100 * x.done) / x.total)) : 0;
      return h('div.lo', null,
        h('div.lo-td', null, h('b', null, ten), h('span.nhan' + (/XONG|CHẠY/.test(x.state) ? '.xanh' : /DỪNG/.test(x.state) ? '.vang' : ''), null, x.state)),
        h('div.thanh-td', { role: 'progressbar', 'aria-valuenow': p, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': ten }, h('i', { style: { width: p + '%' } })),
        h('p.phu.nho.so', null, x.done + '/' + x.total + ' tab' + (x.eta && !cu ? ', dự kiến xong ' + x.eta : '')));
    }) : h('p.phu', null, 'Chưa có lô nào đang chạy.'),
    !cu && h('p.phu.nho', { style: { 'margin-top': '10px' } }, 'Cập nhật ' + (phut < 1 ? 'vừa xong' : phut + ' phút trước') + '. VoiceStudio ' + (may.vs_on ? (may.busy ? 'đang bận' : 'đang rảnh') : 'đang tắt') + '.')
  ]);
  return o;
}

/* ================================================================== Dải hạn SIM 30 ngày */

function daiHan(ds) {
  const rong = innerWidth < 600 ? 330 : 520;
  const coHan = ds.filter((x) => x.moc.con !== null && x.moc.con <= 30);
  const x0 = 2;
  const X = (n) => x0 + (Math.max(0, Math.min(30, n)) / 30) * (rong - x0 * 2);
  const RO = 46;
  const lan = [];
  const dat = coHan.map((x) => {
    const tam = X(x.moc.con);
    const trai = Math.max(0, Math.min(rong - RO, tam - RO / 2));
    let l = lan.findIndex((p) => p + 5 <= trai);
    if (l < 0) { l = lan.length; lan.push(0); }
    lan[l] = trai + RO;
    return { x, tam, trai, l };
  });
  const cao = 14 + Math.max(1, lan.length) * 30;
  const svg = s('svg', { viewBox: `0 0 ${rong} ${cao + 32}`, role: 'group', 'aria-label': 'Hạn SIM trong 30 ngày tới' },
    s('rect', { class: 'nen-do', x: X(0), y: cao, width: X(5) - X(0), height: 8 }),
    s('rect', { class: 'nen-vang', x: X(5), y: cao, width: X(10) - X(5), height: 8 }),
    s('rect', { class: 'nen-xanh', x: X(10), y: cao, width: X(30) - X(10), height: 8 }),
    [[0, 'Hôm nay', 'start'], [5, rong < 400 ? '' : '5', 'middle'], [10, '10', 'middle'], [20, '20', 'middle'], [30, '30 ngày', 'end']].map(([n, t, a]) => [
      s('line', { class: 'vach', x1: X(n), x2: X(n), y1: cao, y2: cao + 12 }),
      s('text', { x: X(n), y: cao + 27, 'text-anchor': a }, t)]),
    // Vẽ mọi chân nối trước để chúng nằm sau các nhãn.
    dat.map(({ x, tam, l }) => s('g', { class: 'm-' + x.moc.muc }, s('line', { class: 'day-noi', x1: tam, x2: tam, y1: cao - 11 - l * 30, y2: cao }))),
    dat.map(({ x, trai, l }) => {
      const y = cao - 34 - l * 30;
      const a = s('a', { href: '#/sim/' + x.id, class: 'm-' + x.moc.muc, 'aria-label': `${kieuSo(x.so)}, ${x.moc.ten.toLowerCase()} ${chuCon(x.moc)}` });
      them(a, [
        s('path', { class: 'vien', d: `M${trai + 4} ${y}h${RO - 12}l8 8v11a4 4 0 0 1-4 4h-${RO - 8}a4 4 0 0 1-4-4v-15a4 4 0 0 1 4-4z` }),
        s('text', { x: trai + RO / 2, y: y + 16, 'text-anchor': 'middle' }, '…' + x.so.slice(-3))]);
      return a;
    }));
  const xa = ds.filter((x) => x.moc.con !== null && x.moc.con > 30).length;
  const chua = ds.filter((x) => x.moc.con === null && !['Đã thu hồi', 'Ngừng dùng'].includes(x.trang_thai)).length;
  return h('div.dai', null, svg,
    (xa || chua || !coHan.length) && h('p.phu.nho', { style: { 'margin-top': '6px' } },
      [!coHan.length && 'Không có SIM nào đến hạn trong 30 ngày tới.', xa && xa + ' SIM còn hạn trên 30 ngày.', chua && chua + ' SIM chưa có ngày hạn.'].filter(Boolean).join(' ')));
}

/* ================================================================== Các màn hình */

const dau = (tieuDe, ...phai) => h('header.dau', null, h('h1', { tabindex: '-1' }, tieuDe), phai);
const quayLai = (den, tieuDe, ...phai) => h('header.dau', null, h('a.nut-ic', { href: den, 'aria-label': 'Quay lại' }, ic('arrow-left')), h('h1', { tabindex: '-1' }, tieuDe), phai);
const khoi = (tieuDe, phai, ...than) => h('section.khoi', null, h('div.td', null, h('h2', null, tieuDe), phai), than);
const trong = (dam, chu, ...nut_) => h('div.trong', null, h('div', null, h('b', null, dam), chu), nut_.length > 0 && h('div.hang-nut', null, nut_));

const MH = {};

MH[''] = () => {
  const sims = dsSim();
  const nicks = Kho.ds('TaiKhoan');
  const viec = [];
  sims.filter((x) => x.moc.muc === 'do' || x.moc.muc === 'vang').forEach((x) => {
    const n = nickCuaSim(x.id).length;
    viec.push(h('div.hang', null, h('a.giua', { href: '#/sim/' + x.id, style: { color: 'inherit', 'text-decoration': 'none' } },
      h('span.ten-h.so', null, 'Nạp tiền ' + kieuSo(x.so)),
      h('span.phu.nho', null, h('span.nhan.' + x.moc.muc, null, chuCon(x.moc)), ' ' + x.moc.ten + ' ' + kieuNgay(x.moc.ngay).slice(0, 5) + (n ? ', gắn ' + n + ' tài khoản' : ''))),
    h('button.nut', { type: 'button', 'aria-label': 'Đã nạp ' + x.so, onclick: () => formDaNap(x.id), style: { 'margin-right': '8px' } }, 'Đã nạp')));
  });
  nicks.filter((n) => CO_SU_CO.includes(n.trang_thai)).forEach((n) => viec.push(
    h('a.hang', { href: '#/tai-khoan/' + n.id }, h('span.giua', null, h('span.ten-h', null, 'Xử lý ' + tenNick(n)), h('span.phu', null, n.nen_tang)), nhanTT(n.trang_thai), ic('chevron-right'))));
  Kho.ds('ChinhSach').filter((c) => laNgay(c.hieu_luc_tu) && c.trang_thai !== 'Hết hiệu lực' && c.ghim === '1' && cachNgay(c.hieu_luc_tu, homNay()) >= -7 && cachNgay(c.hieu_luc_tu, homNay()) <= 2).forEach((c) => viec.push(
    h('a.hang', { href: '#/chinh-sach/' + c.id }, h('span.giua', null, h('span.ten-h', null, c.tieu_de), h('span.phu.nho', null, c.cong_ty + ', áp dụng từ ' + kieuNgay(c.hieu_luc_tu))), h('span.nhan', null, 'Chính sách mới'), ic('chevron-right'))));
  if (nicks.length && !Ket.coKet) viec.push(h('button.hang', { type: 'button', onclick: formTaoKet }, h('span.giua', null, h('span.ten-h', null, 'Tạo két mật khẩu'), h('span.phu', null, 'Để cất mật khẩu dưới dạng mã hóa')), ic('chevron-right')));
  const ghim = xep(Kho.ds('Apps').filter((a) => a.ghim === '1'), (a) => a.thu_tu.padStart(6, '0'));
  const ngay = new Intl.DateTimeFormat('vi-VN', { timeZone: MUI_GIO, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  taiGiong();
  const chuaCo = !sims.length && !nicks.length && !viec.length;
  return [
    dau(ngay[0].toUpperCase() + ngay.slice(1), nutIc('search', 'Tìm kiếm', timKiem)),
    h('div.luoi2', null,
      h('div', null,
        chuaCo
          ? trong('Bắt đầu bằng dữ liệu của bạn', 'Nhập danh sách tài khoản từ Google Sheet cũ, hoặc thêm từng SIM.', h('a.nut.chinh', { href: '#/nhap' }, ic('upload'), 'Nhập từ Sheet cũ'), nut('Thêm SIM', () => formSim(), '', 'plus'))
          : khoi(viec.length ? viec.length + ' việc cần làm' : 'Việc cần làm', null, viec.length ? h('div.ds', null, viec) : h('div.the', null, h('p', null, 'Không có SIM hay tài khoản nào cần xử lý.'))),
        sims.length > 0 && khoi('Hạn SIM 30 ngày tới', h('a.nut', { href: '#/sim' }, 'Xem ' + sims.length + ' SIM'), daiHan(sims))),
      h('div', null,
        khoi('App của tôi', h('a.nut', { href: '#/app' }, 'Quản lý'), ghim.length ? h('div.ds-app', null, ghim.map((a) => theApp(a))) : trong('Chưa ghim app nào', 'Ghim app để mở nhanh từ đây.')),
        cauHinhBio() && khoi('Web bio hôm qua', h('a.nut', { href: '#/bio' }, 'Xem'), theBioHomQua()),
        khoi('Tool tạo giọng', null, theGiong())))
  ];
};

function moApp(a) {
  return a.cach_mo === 'nhung' ? { href: '#/mo/' + a.id } : { href: linkSach(a.link) || '#/app', target: '_blank', rel: 'noopener noreferrer' };
}
const theApp = (a, ...phai) => h('div.app', null,
  h('a', moApp(a), logo(a.ten, a.mau), h('span.giua', null, h('span.ten-h', null, a.ten), a.mo_ta && h('span.phu.nho', null, a.mo_ta))), phai);

let sapXep = false;
MH.app = () => {
  const ds = xep(Kho.ds('Apps'), (a) => a.thu_tu.padStart(6, '0'));
  const than = [dau('App liên kết', ds.length > 1 && nut(sapXep ? 'Xong' : 'Sắp xếp', () => { sapXep = !sapXep; ve(); }), nut('Thêm app', () => formApp(), 'chinh', 'plus'))];
  if (!ds.length) return [...than, trong('Chưa có app nào', 'Thêm link các web app bạn đang dùng để mở từ một chỗ.')];
  if (sapXep) return [...than, h('p.phu', { style: { 'margin-bottom': '10px' } }, 'Kéo tay nắm, hoặc chọn tay nắm rồi bấm phím mũi tên lên xuống.'), dsKeo(ds)];
  const nhom = [...new Set(ds.map((a) => a.nhom || 'Khác'))];
  return [...than, nhom.map((n) => [h('h2.nhom-td', null, n), h('div.ds-app', null, ds.filter((a) => (a.nhom || 'Khác') === n).map((a) => theApp(a,
    a.cach_mo === 'nhung' && h('a.nut-ic', { href: linkSach(a.link), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Mở ' + a.ten + ' trong thẻ mới' }, ic('external-link')),
    nutIc('pencil', 'Sửa ' + a.ten, () => formApp(a.id)))))])];
};
function dsKeo(ds) {
  const o = h('div.ds');
  const luu = () => Kho.ghi([...o.children].map((el, i) => ['Apps', el.dataset.id, { thu_tu: (i + 1) * 10 }]));
  ds.forEach((a) => {
    const tay = nutIc('grip-vertical', 'Di chuyển ' + a.ten, null, { onkeydown: (e) => {
      const kia = e.key === 'ArrowUp' ? hang.previousElementSibling : e.key === 'ArrowDown' ? hang.nextElementSibling : null;
      if (!kia) return;
      e.preventDefault();
      if (e.key === 'ArrowUp') hang.after(kia); else hang.before(kia);
      luu();
      const lai = oTrang.querySelector('[data-id="' + a.id + '"] .keo');
      if (lai) lai.focus();
    } });
    tay.classList.add('keo');
    const hang = h('div.hang', { 'data-id': a.id }, tay, logo(a.ten, a.mau), h('span.giua', null, h('span.ten-h', null, a.ten)));
    tay.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      tay.setPointerCapture(e.pointerId);
      hang.classList.add('dang-keo');
      // Chuyển các hàng bên cạnh, không gỡ hàng đang kéo ra khỏi trang, để ngón tay không bị mất hàng.
      const giua = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
      const di_ = (ev) => {
        while (hang.previousElementSibling && ev.clientY < giua(hang.previousElementSibling)) hang.after(hang.previousElementSibling);
        while (hang.nextElementSibling && ev.clientY > giua(hang.nextElementSibling)) hang.before(hang.nextElementSibling);
      };
      const het = () => { hang.classList.remove('dang-keo'); tay.removeEventListener('pointermove', di_); luu(); };
      tay.addEventListener('pointermove', di_);
      tay.addEventListener('pointerup', het, { once: true });
      tay.addEventListener('pointercancel', het, { once: true });
    });
    o.append(hang);
  });
  return o;
}
MH.mo = (id) => {
  const a = Kho.lay('Apps', id);
  const link = a && linkSach(a.link);
  if (!link) return khongThay('#/app');
  return [h('div.nhung', null,
    h('header', null, h('a.nut-ic', { href: '#/app', 'aria-label': 'Quay lại' }, ic('arrow-left')), h('b', null, a.ten), h('a.nut', { href: link, target: '_blank', rel: 'noopener noreferrer' }, ic('external-link'), 'Mở thẻ mới')),
    h('p.phu.nho', null, 'Nếu bên dưới trống hoặc báo lỗi, trang đó không cho nhúng. Hãy bấm "Mở thẻ mới".'),
    h('iframe', { src: link, title: a.ten, sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads', allow: 'clipboard-write' }))];
};
const khongThay = (ve_) => [quayLai(ve_, 'Không tìm thấy'), trong('Mục này không còn', 'Có thể nó đã bị xóa trên máy khác.', h('a.nut', { href: ve_ }, 'Quay lại'))];

/* ---------- SIM ---------- */
let locSim = 'tat_ca';
MH.sim = (id) => {
  if (id) return ctSim(id);
  const ds = dsSim();
  if (!ds.length) return [dau('SIM'), trong('Chưa có SIM nào', 'Thêm số điện thoại và ngày khóa 1 chiều, app sẽ nhắc bạn nạp tiền trước 5 ngày.', nut('Thêm SIM', () => formSim(), 'chinh', 'plus'))];
  const dem = { tat_ca: ds.length, can_nap: ds.filter((x) => ['do', 'vang'].includes(x.moc.muc)).length, chua_han: ds.filter((x) => x.moc.con === null).length };
  if (!dem[locSim]) locSim = 'tat_ca';
  const loc = ds.filter((x) => locSim === 'tat_ca' || (locSim === 'can_nap' ? ['do', 'vang'].includes(x.moc.muc) : x.moc.con === null));
  return [
    dau('SIM', nut('Thêm SIM', () => formSim(), 'chinh', 'plus')),
    h('div.thanh-2', { role: 'group', 'aria-label': 'Lọc SIM' }, [['tat_ca', 'Tất cả'], ['can_nap', 'Cần nạp'], ['chua_han', 'Chưa có hạn']].filter(([k]) => dem[k]).map(([k, t]) => h('button.vien-chon', { type: 'button', 'aria-pressed': String(locSim === k), onclick: () => { locSim = k; ve(); } }, t + ' ' + dem[k]))),
    h('div.ds-sim', null, loc.map(theSim))];
};
function theSim(x) {
  const n = nickCuaSim(x.id).length;
  const may = x.thiet_bi_id && Kho.lay('ThietBi', x.thiet_bi_id);
  const m = x.moc;
  return h('article.sim.s-' + m.muc, null, h('div.sim-trong', null,
    h('a.so-sim', { href: '#/sim/' + x.id, style: { color: 'inherit', 'text-decoration': 'none' } }, kieuSo(x.so)),
    h('p.phu', null, [x.nha_mang, may && !may.da_xoa && may.ten].filter(Boolean).join(', ') || 'Chưa ghi nhà mạng'),
    h('div.dem', null, m.con === null ? h('span', null, ['Đã thu hồi', 'Ngừng dùng'].includes(m.ten) ? m.ten : 'Chưa có hạn') : m.con < 0 ? [h('b', null, -m.con), h('span', null, 'ngày quá hạn')] : [h('b', null, m.con), h('span', null, 'ngày')]),
    h('div.chan', null, h('span.phu.nho', null, m.ngay ? m.ten + ' ' + kieuNgay(m.ngay) : n ? n + ' tài khoản' : 'Chưa gắn tài khoản', m.ngay && n ? h('br') : null, m.ngay && n ? n + ' tài khoản đang dùng số này' : null),
      nut('Đã nạp', () => formDaNap(x.id)))));
}
function ctSim(id) {
  const g = Kho.lay('SIM', id);
  if (!g || g.da_xoa) return khongThay('#/sim');
  const x = { ...g, moc: mocSim(g) };
  const may = x.thiet_bi_id && Kho.lay('ThietBi', x.thiet_bi_id);
  const nick = nickCuaSim(id);
  const nap = Kho.ds('LichSuNap').filter((l) => l.sim_id === id).sort((a, b) => (a.ngay < b.ngay ? 1 : -1));
  const d = [
    ['Nhà mạng', x.nha_mang], ['Trạng thái', nhanTT2(x.trang_thai)], ['Khóa 1 chiều', kieuNgay(x.ngay_khoa_1_chieu)], ['Khóa 2 chiều', kieuNgay(x.ngay_khoa_2_chieu)], ['Thu hồi số', kieuNgay(x.ngay_thu_hoi)],
    ['Nạp gần nhất', kieuNgay(x.ngay_nap_cuoi)], ['Chu kỳ', x.chu_ky_ngay && x.chu_ky_ngay + ' ngày'], ['Máy đang lắp', may && !may.da_xoa && may.ten], ['Gói cước', x.goi_cuoc], ['Số dư', kieuTien(x.so_du)],
    ['Người đứng tên', x.chu_so_huu && x.chu_so_huu + (x.cccd_3_so_cuoi ? ', CCCD đuôi ' + x.cccd_3_so_cuoi : '')], ['Mức quan trọng', x.muc_quan_trong], ['Ghi chú', x.ghi_chu]].filter((r) => r[1]);
  return [
    quayLai('#/sim', kieuSo(x.so), nutIc('copy', 'Copy số', () => chep(x.so, 'số')), nutIc('pencil', 'Sửa SIM', () => formSim(id))),
    x.moc.con !== null && x.moc.muc !== 'xanh' && h('div.bao-dong' + (x.moc.muc === 'do' ? '.b-do' : ''), null, ic('triangle-alert'), h('div', null, h('b', null, x.moc.ten + ' ' + chuCon(x.moc)), h('div', null, 'Hạn ' + kieuNgay(x.moc.ngay) + '. Nạp tiền rồi bấm "Đã nạp" để tắt nhắc.'), h('div.hang-nut', null, nut('Đã nạp', () => formDaNap(id), 'chinh', 'check')))),
    h('div.luoi2', null,
      h('div', null, khoi(nick.length ? 'Mất số này, ' + nick.length + ' tài khoản bị ảnh hưởng' : 'Tài khoản dùng số này', nut('Thêm', () => formNick(null, { sim_id: id }), '', 'plus'), nick.length ? h('div.ds', null, nick.map((n) => hangNick(n))) : h('div.the', null, h('p.phu', null, 'Chưa có tài khoản nào gắn với số này.')))),
      h('div', null,
        khoi('Thông tin', null, h('dl.ds.ct', null, d.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b))))),
        khoi('Lịch sử nạp', nut('Đã nạp', () => formDaNap(id)), nap.length ? h('div.ds', null, nap.slice(0, 24).map((l) => h('div.hang', null, h('div.giua.so', null, h('span.ten-h', null, l.so_tien ? kieuTien(l.so_tien) : 'Đã nạp'), h('span.phu', null, kieuNgay(l.ngay) + ', hạn mới ' + kieuNgay(l.ngay_khoa_1_chieu_moi)))))) : h('div.the', null, h('p.phu', null, 'Chưa ghi lần nạp nào.')))))];
}
const nhanTT2 = (t) => h('span.nhan' + (t === 'Hoạt động' ? '.xanh' : /Khóa|thu hồi/.test(t) ? '.do' : ''), null, t || 'Hoạt động');

/* ---------- Tài khoản ---------- */
const LOC_RONG = { chu: '', nen_tang: [], trang_thai: [], sim_id: [], email_lien_ket: [], may: [], canh_bao: [] };
let loc = { ...LOC_RONG };
let nhomTheo = 'nen_tang';
const TEN_NHOM_LON = { kenh: 'Kênh mạng xã hội', dich_vu: 'Email và dịch vụ', tai_chinh: 'Tài chính và giấy tờ' };
let nhomXem = 'kenh';
let kieuXem = innerWidth >= 1100 ? 'bang' : 'ds';
try { const g = JSON.parse(localStorage.getItem('ttdh.xem2') || '{}'); nhomTheo = g.nhomTheo ?? nhomTheo; kieuXem = g.kieuXem || kieuXem; } catch (e) { /* dùng mặc định */ }
const nhoXem = () => { try { localStorage.setItem('ttdh.xem2', JSON.stringify({ nhomTheo, kieuXem })); } catch (e) { /* không sao */ } };
const NHOM = [['nen_tang', 'Nền tảng'], ['ke_hoach', 'Kế hoạch đăng'], ['cum', 'Gốc SIM'], ['chu_de', 'Dạng video'], ['sim_id', 'SIM'], ['email_lien_ket', 'Email'], ['may', 'Thiết bị'], ['trang_thai', 'Trạng thái'], ['', 'Không nhóm']];

function giaTriNhom(n, k) {
  if (k === 'may') { const m = mayCuaNick(n.id).map((l) => l.thiet_bi_id); return m.length ? m : ['']; }
  if (k === 'sim_id') { const x = Kho.lay('SIM', n.sim_id); return [x && !x.da_xoa ? n.sim_id : '']; }
  return [n[k] || ''];
}
function tenGiaTri(k, v) {
  if (!v) return { sim_id: 'Không gắn SIM', email_lien_ket: 'Chưa có email', may: 'Chưa ghi thiết bị', trang_thai: 'Hoạt động', nen_tang: 'Chưa ghi nền tảng', loai: 'Chưa ghi loại', cum: 'Chưa rõ SIM', chu_de: 'Không thuộc dự án video', ke_hoach: 'Chưa có kế hoạch' }[k];
  if (k === 'sim_id') return kieuSo((Kho.lay('SIM', v) || {}).so);
  if (k === 'may') return (Kho.lay('ThietBi', v) || {}).ten;
  return v;
}
const LOC_CB = { chua_nhom: 'Chưa gắn nhóm', chua_link: 'Chưa có link trang', su_co: 'Có sự cố', chua_2fa: 'Chưa có 2FA', sim_do: 'SIM sắp khóa', mk_cu: 'Lâu chưa đổi mật khẩu', mk_chung: 'Dùng chung mật khẩu' };
const hopCb = {
  chua_nhom: (n) => nhomLon(n) === 'kenh' && dangDung(n) && !nhomCuaNick(n.id).some((x) => x.n), chua_link: (n) => nhomLon(n) === 'kenh' && dangDung(n) && n.nen_tang !== 'Zalo' && !linkSach(n.link),
  su_co: (n) => CO_SU_CO.includes(n.trang_thai), chua_2fa: (n) => !n.loai_2fa || n.loai_2fa === 'Không bật',
  sim_do: (n) => { const x = Kho.lay('SIM', n.sim_id); return !!x && !x.da_xoa && mocSim(x).muc === 'do'; },
  mk_cu: (n) => laNgay(n.lan_doi_mk_cuoi) && cachNgay(n.lan_doi_mk_cuoi, homNay()) > 180, mk_chung: (n) => !!kiemKet && kiemKet.chung.has(n.id)
};
function locNick() {
  const t = boDau(loc.chu);
  return Kho.ds('TaiKhoan').filter((n) => (!t || boDau([n.nen_tang, n.loai, n.link, n.cum, n.chu_de, n.ke_hoach, n.vai_tro, nhomCuaNick(n.id).map((x) => x.n && x.n.ten_nhom).join(' '), n.ten_hien_thi, n.username, n.email_lien_ket, n.chu_de, n.vai_tro, n.ghi_chu, (Kho.lay('SIM', n.sim_id) || {}).so].join(' ')).includes(t))
    && ['nen_tang', 'trang_thai', 'sim_id', 'email_lien_ket', 'may'].every((k) => !loc[k].length || giaTriNhom(n, k).some((v) => loc[k].includes(v)))
    && loc.canh_bao.every((k) => hopCb[k](n)));
}
const soLoc = () => ['nen_tang', 'trang_thai', 'sim_id', 'email_lien_ket', 'may', 'canh_bao'].reduce((a, k) => a + loc[k].length, 0);

function hangNick(n, chinh = false) {
  const cb = canhBaoNick(n).filter((c) => c[0]);
  const gt = nhomCuaNick(n.id).filter((x) => x.n);
  const dong = (icon, chu) => chu && h('span.dong-ic', null, ic(icon), h('span', null, chu));
  const so = soCuaNick(n);
  return h('div.hang' + (chinh ? '.hang-kenh' : ''), null, logo(n.nen_tang),
    h('a.giua', { href: '#/tai-khoan/' + n.id, style: { color: 'inherit', 'text-decoration': 'none' } },
      h('span.ten-h', null, tenNick(n)),
      h('span.phu.nho', null, [n.loai || n.nen_tang, n.link ? tenLink(n.link) : n.ten_hien_thi && n.username].filter(Boolean).join(', ')),
      chinh && [
        dong('key-round', [so && kieuSo(so), n.username !== so && n.username, n.email_lien_ket !== n.username && n.email_lien_ket].filter(Boolean).join(', ')),
        dong('monitor-smartphone', mayCuaNick(n.id).map((l) => (Kho.lay('ThietBi', l.thiet_bi_id) || {}).ten).filter((x, i, a) => a.indexOf(x) === i).join(', ')),
        dong('messages-square', gt.map((x) => x.n.ten_nhom).filter((x, i, a) => a.indexOf(x) === i).join(', '))],
      (n.ke_hoach || n.trang_thai !== 'Hoạt động' || cb.length > 0) && h('span.cum-nhan', { style: { 'margin-top': '4px', display: 'flex' } }, chinh && n.ke_hoach && nhanKH(n.ke_hoach), n.chu_de && h('span.nhan', null, n.chu_de), n.trang_thai !== 'Hoạt động' && nhanTT(n.trang_thai), cb.filter((c) => !c[1].startsWith('Đang ')).map((c) => h('span.nhan.' + c[0], null, c[1])))),
    chinh && h('div.phai', null, nhomLon(n) === 'kenh' && linkBio(n) && nutIc('link', 'Copy link bio của ' + tenNick(n), () => chep(linkBio(n), 'link bio của kênh')), Ket.coKet ? nutIc('key-round', 'Copy mật khẩu của ' + tenNick(n), () => chepMatKhau(n.id)) : n.username && nutIc('copy', 'Copy tên đăng nhập của ' + tenNick(n), () => chep(n.username, 'tên đăng nhập'))));
}
function bangNick(ds) {
  if (ds.length && ds.every((n) => nhomLon(n) !== 'kenh')) return bangKhac(ds);
  const chepNho = (chu, ten) => nutIc('copy', 'Copy ' + ten, () => chep(chu, ten));
  return h('div.cuon', { tabindex: '0', role: 'region', 'aria-label': 'Bảng kênh và tài khoản' }, h('table.bang-nick', null,
    h('thead', null, h('tr', null, ['Kênh', 'Trang cá nhân', 'Đăng nhập', 'Thiết bị', 'Nhóm cộng đồng', 'Link bio riêng'].map((t) => h('th', { scope: 'col' }, t)))),
    h('tbody', null, ds.map((n) => {
      const so = soCuaNick(n);
      const g = nhomCuaNick(n.id);
      const lb = linkBio(n);
      return h('tr', null,
        h('td', null, h('a', { href: '#/tai-khoan/' + n.id }, tenNick(n)), h('div.phu.nho', null, [n.loai || n.nen_tang, n.theo_doi && n.theo_doi + ' theo dõi'].filter(Boolean).join(', ')), h('span.cum-nhan', { style: { display: 'flex' } }, n.ke_hoach && nhanKH(n.ke_hoach), n.chu_de && h('span.nhan', null, n.chu_de), n.trang_thai !== 'Hoạt động' && nhanTT(n.trang_thai))),
        h('td', null, linkSach(n.link) ? h('a.thuong', { href: linkSach(n.link), target: '_blank', rel: 'noopener noreferrer' }, tenLink(n.link)) : h('span.phu', null, 'Chưa có link')),
        h('td', null, so && h('div.so', null, kieuSo(so)), n.username && n.username !== so && h('div', null, n.username), n.email_lien_ket && n.email_lien_ket !== n.username && h('div.phu.nho', null, n.email_lien_ket), !so && !n.username && !n.email_lien_ket && h('span.phu', null, 'Chưa ghi'),
          h('div.cum-nut', null, (n.username || so) && chepNho(n.username || so, 'tên đăng nhập'), Ket.coKet && nutIc('key-round', 'Copy mật khẩu của ' + tenNick(n), () => chepMatKhau(n.id)))),
        h('td', null, mayCuaNick(n.id).map((l) => h('div', null, chuMay(l)))),
        h('td', null, g.map((x) => h('div', null, x.k.loai_noi_dung && h('span.phu.nho', null, x.k.loai_noi_dung + ': '), x.n ? h('a.thuong', { href: '#/zalo/' + x.n.id }, x.n.ten_nhom) : h('span.phu', null, 'Chưa chọn nhóm'))), h('div.cum-nut', null, h('button.nut-chu', { type: 'button', onclick: () => (g.length === 1 ? formKenh(g[0].k.id) : formKenh(null, { tai_khoan_id: n.id })) }, g.length === 1 ? 'Đổi' : g.length ? 'Thêm' : 'Gắn nhóm'))),
        h('td', null, lb ? [h('div.nho', null, '?src=' + n.ma_bio), h('div.cum-nut', null, chepNho(lb, 'link bio'), nutIc('qr-code', 'Mã QR link bio của ' + tenNick(n), () => hopQr({ ten_nhom: 'Bio ' + tenNick(n), link: lb })))] : h('span.phu', null, 'Chưa có')));
    }))));
}
function bangKhac(ds) {
  return h('div.cuon', { tabindex: '0', role: 'region', 'aria-label': 'Bảng tài khoản' }, h('table.bang-nick.khac', null,
    h('thead', null, h('tr', null, ['Tài khoản', 'Đăng nhập', 'Thiết bị', 'Xác thực 2 lớp', 'Ghi chú'].map((t) => h('th', { scope: 'col' }, t)))),
    h('tbody', null, ds.map((n) => {
      const so = soCuaNick(n);
      const dn = n.username || so || n.email_lien_ket;
      return h('tr', null, h('td', null, h('a', { href: '#/tai-khoan/' + n.id }, tenNick(n)), h('div.phu.nho', null, n.loai || n.nen_tang), n.trang_thai !== 'Hoạt động' && nhanTT(n.trang_thai)),
        h('td', null, n.username && h('div', null, n.username), so && so !== n.username && h('div.so', null, kieuSo(so)), n.email_lien_ket && n.email_lien_ket !== n.username && h('div.phu.nho', null, n.email_lien_ket), !dn && h('span.phu', null, 'Chưa ghi'),
          h('div.cum-nut', null, dn && nutIc('copy', 'Copy tên đăng nhập của ' + tenNick(n), () => chep(dn, 'tên đăng nhập')), Ket.coKet && nutIc('key-round', 'Copy mật khẩu của ' + tenNick(n), () => chepMatKhau(n.id)))),
        h('td', null, mayCuaNick(n.id).map((l) => h('div', null, chuMay(l)))), h('td', null, n.loai_2fa || h('span.phu', null, 'Chưa ghi')), h('td.nho', null, n.ghi_chu));
    }))));
}
const soNhomLon = () => new Set(Kho.ds('TaiKhoan').map(nhomLon)).size;
const nickChuaMk = () => Kho.ds('TaiKhoan').filter((n) => n.trang_thai !== 'Ngừng dùng' && !(Kho.lay('Ket', n.id) || {}).ciphertext);
MH['tai-khoan'] = (id) => {
  if (id) return ctNick(id);
  const tong = Kho.ds('TaiKhoan').length;
  if (!tong) return [dau('Kênh và tài khoản'), trong('Chưa có tài khoản nào', 'Nhập cả danh sách từ Google Sheet cũ trong một lần, hoặc thêm từng tài khoản.', h('a.nut.chinh', { href: '#/nhap' }, ic('upload'), 'Nhập từ Sheet cũ'), nut('Thêm tài khoản', () => formNick(), '', 'plus'))];
  const o = h('div');
  const veDs = () => {
    // Đang tìm hoặc lọc thì tìm trong tất cả, để không bỏ sót tài khoản ở nhóm khác.
    const tatCa = !!loc.chu || soLoc() > 0 || soNhomLon() < 2;
    const ds = xep(locNick(), tenNick).filter((n) => tatCa || nhomLon(n) === nhomXem);
    // Ngân hàng, email mỗi nền tảng thường chỉ có một mục, nên gom theo loại cho gọn.
    const theo = nhomTheo === 'nen_tang' && !tatCa && nhomXem !== 'kenh' ? 'loai' : nhomTheo;
    const nhom = new Map();
    ds.forEach((n) => (theo ? giaTriNhom(n, theo) : ['']).forEach((g) => nhom.set(g, [...(nhom.get(g) || []), n])));
    const thuTu = [...nhom.keys()].sort((a, b) => (!a) - (!b) || (theo === 'ke_hoach' ? KE_HOACH.indexOf(a) - KE_HOACH.indexOf(b) : 0) || String(tenGiaTri(theo || 'nen_tang', a)).localeCompare(String(tenGiaTri(theo || 'nen_tang', b)), 'vi'));
    const veNhom = (x) => (kieuXem === 'bang' ? bangNick(x) : h('div.ds', null, x.map((n) => hangNick(n, true))));
    o.replaceChildren();
    them(o, [tatCa && ds.length < tong && h('p.phu', { role: 'status' }, 'Đang hiện ' + ds.length + ' trên ' + tong + ' tài khoản.'),
      !ds.length ? trong('Không có tài khoản nào khớp', 'Thử bỏ bớt điều kiện lọc.', nut('Bỏ hết bộ lọc', () => { loc = { ...LOC_RONG }; ve(); }))
        : thuTu.map((g) => [theo && h('h2.nhom-td', null, tenGiaTri(theo, g), h('span', null, nhom.get(g).length + ' tài khoản')), veNhom(nhom.get(g))])]);
  };
  const tim = h('input.nhap', { type: 'search', placeholder: 'Tìm tên, email, số…', 'aria-label': 'Tìm trong tài khoản', value: loc.chu, id: 'tim-nick', oninput: () => { loc.chu = tim.value; veDs(); } });
  const chonNhom = h('select.nhap', { 'aria-label': 'Nhóm theo', onchange: () => { nhomTheo = chonNhom.value; nhoXem(); veDs(); } }, NHOM.map(([k, t]) => h('option', { value: k }, k ? 'Nhóm theo ' + (k === 'sim_id' ? t : t[0].toLowerCase() + t.slice(1)) : t)));
  chonNhom.value = nhomTheo;
  const boLuu = JSON.parse(Kho.caiDat('bo_loc') || '[]');
  const dem = (k) => Kho.ds('TaiKhoan').filter((n) => nhomLon(n) === k).length;
  if (!dem(nhomXem)) nhomXem = Object.keys(TEN_NHOM_LON).find(dem) || 'kenh';
  const chuaCat = nickChuaMk().length;
  veDs();
  return [
    dau('Kênh và tài khoản', nut('Thêm', () => formNick(), 'chinh', 'plus')),
    h('div.thanh-loc', null, h('div.tim', null, ic('search'), tim), nut(soLoc() ? 'Lọc (' + soLoc() + ')' : 'Lọc', formLoc, '', 'list-filter')),
    soNhomLon() > 1 && h('div.thanh-2', { role: 'group', 'aria-label': 'Nhóm tài khoản' }, Object.entries(TEN_NHOM_LON).filter(([k]) => dem(k)).map(([k, t]) => h('button.vien-chon', { type: 'button', 'aria-pressed': String(nhomXem === k), onclick: () => { nhomXem = k; ve(); } }, t + ' ' + dem(k)))),
    chuaCat > 0 && h('a.the.dong-nhac', { href: '#/mat-khau' }, ic('key-round'), h('span', null, chuaCat + ' tài khoản chưa có mật khẩu trong két. '), h('b', null, 'Điền nhanh')),
    h('div.thanh-2', null, chonNhom,
      h('button.vien-chon', { type: 'button', 'aria-pressed': String(kieuXem === 'bang'), onclick: () => { kieuXem = kieuXem === 'bang' ? 'ds' : 'bang'; nhoXem(); ve(); } }, 'Xem dạng bảng'),
      boLuu.map((b) => h('button.vien-chon', { type: 'button', onclick: () => { loc = { ...LOC_RONG, ...b.loc }; ve(); } }, b.ten)),
      Ket.coKet && nut(Ket.dangMo ? 'Khóa két' : 'Mở két', () => (Ket.dangMo ? Ket.khoaLai() : formMoKet()), '', Ket.dangMo ? 'lock-open' : 'lock')),
    o];
};
function formLoc() {
  const tat = Kho.ds('TaiKhoan');
  const lua = (k) => {
    const dem = new Map();
    tat.forEach((n) => giaTriNhom(n, k).forEach((v) => dem.set(v, (dem.get(v) || 0) + 1)));
    return xep([...dem.keys()], (v) => tenGiaTri(k, v)).map((v) => [v, tenGiaTri(k, v) + ' ' + dem.get(v)]);
  };
  const boLuu = JSON.parse(Kho.caiDat('bo_loc') || '[]');
  moForm({
    tieuDe: 'Lọc tài khoản', giaTri: { ...loc, ten: '' }, nutLuu: 'Áp dụng',
    truong: [
      { k: 'nen_tang', nhan: 'Nền tảng', loai: 'nhieu', chon: lua('nen_tang') }, { k: 'trang_thai', nhan: 'Trạng thái', loai: 'nhieu', chon: lua('trang_thai') },
      { k: 'canh_bao', nhan: 'Cần chú ý', loai: 'nhieu', chon: Object.entries(LOC_CB).filter(([k]) => k !== 'mk_chung' || kiemKet), goiY: Ket.coKet && !kiemKet ? 'Mở két để lọc thêm tài khoản dùng chung mật khẩu.' : null },
      { k: 'sim_id', nhan: 'SIM', loai: 'nhieu', chon: lua('sim_id') }, { k: 'may', nhan: 'Thiết bị', loai: 'nhieu', chon: lua('may') }, { k: 'email_lien_ket', nhan: 'Email', loai: 'nhieu', chon: lua('email_lien_ket') },
      { k: 'ten', nhan: 'Lưu bộ lọc này với tên', rong: true, goiY: 'Để trống nếu không cần lưu.' },
      boLuu.length > 0 && { k: 'bo', nhan: 'Xóa bộ lọc đã lưu', loai: 'nhieu', chon: boLuu.map((b) => [b.ten, b.ten]) }].filter(Boolean),
    luu: (v) => {
      loc = Object.fromEntries(Object.keys(LOC_RONG).map((k) => [k, v[k]]));
      let moi = boLuu.filter((b) => !(v.bo || []).includes(b.ten));
      const ten = String(v.ten || '').trim();
      if (ten) moi = [...moi.filter((b) => b.ten !== ten), { ten, loc: { ...loc, chu: '' } }];
      if (JSON.stringify(moi) !== JSON.stringify(boLuu)) Kho.ghi([['CaiDat', 'bo_loc', { gia_tri: JSON.stringify(moi) }]]);
      ve();
    }
  });
}

function ctNick(id) {
  const n = Kho.lay('TaiKhoan', id);
  if (!n || n.da_xoa) return khongThay('#/tai-khoan');
  const sim = Kho.lay('SIM', n.sim_id);
  const may = mayCuaNick(id);
  const cb = canhBaoNick(n);
  const sk = Kho.ds('SuKienTaiKhoan').filter((x) => x.tai_khoan_id === id).sort((a, b) => (a.ngay + a.tao_luc < b.ngay + b.tao_luc ? 1 : -1));
  const d = [
    ['Tên đăng nhập', n.username, n.username && nutIc('copy', 'Copy tên đăng nhập', () => chep(n.username, 'tên đăng nhập'))],
    ['Trạng thái', nhanTT(n.trang_thai)],
    ['SIM đăng ký', sim && !sim.da_xoa && h('a', { href: '#/sim/' + sim.id }, kieuSo(sim.so)), sim && !sim.da_xoa && nutIc('copy', 'Copy số', () => chep(sim.so, 'số'))],
    ['Email liên kết', n.email_lien_ket, n.email_lien_ket && nutIc('copy', 'Copy email', () => chep(n.email_lien_ket, 'email'))],
    ['Link', linkSach(n.link) && h('a', { href: linkSach(n.link), target: '_blank', rel: 'noopener noreferrer' }, n.link.replace(/^https?:\/\/(www\.)?/, ''))],
    ['Thiết bị', may.length > 0 && may.map((l) => h('div', null, tenGiaTri('may', l.thiet_bi_id), l.trinh_duyet_profile && h('span.phu', null, ', ' + l.trinh_duyet_profile)))],
    ['Xác thực 2 lớp', n.loai_2fa && n.loai_2fa + (n.noi_cat_2fa ? ', ' + n.noi_cat_2fa : '')],
    ['Gốc (SIM)', n.cum], ['Dạng video', n.chu_de], ['Kế hoạch đăng', n.ke_hoach], ['Người theo dõi', n.theo_doi], ['Vai trò', n.vai_tro], ['Ngày sinh', kieuNgay(n.ngay_sinh)], ['Đổi mật khẩu', kieuNgay(n.lan_doi_mk_cuoi)], ['Ghi chú', n.ghi_chu]].filter((r) => r[1]);
  return [
    quayLai('#/tai-khoan', tenNick(n), nutIc('pencil', 'Sửa tài khoản', () => formNick(id))),
    h('div.cum-nhan', { style: { 'margin-bottom': '16px' } }, h('span.nhan', null, n.nen_tang), n.loai && h('span.nhan', null, n.loai), cb.map((c) => h('span.nhan' + (c[0] ? '.' + c[0] : ''), null, c[1]))),
    h('div.luoi2', null,
      h('div', null, khoi('Mật khẩu', null, oKet(id)), khoi('Thông tin', nut('Sửa', () => formNick(id)), h('dl.ds.ct', null, d.map(([a, b, c]) => h('div', null, h('dt', null, a), h('dd', null, b), c))))),
      h('div', null,
        nhomLon(n) === 'kenh' && khoi('Nhóm cộng đồng', nut('Gắn nhóm', () => formKenh(null, { tai_khoan_id: id }), '', 'plus'), nhomCuaNick(id).length
          ? h('div.ds', null, nhomCuaNick(id).map(({ k, n: g }) => h('div.hang', null, h('div.giua', null, g ? h('a.ten-h', { href: '#/zalo/' + g.id }, g.ten_nhom) : h('span.ten-h', null, 'Chưa chọn nhóm'), k.loai_noi_dung && h('span.phu.nho', null, k.loai_noi_dung)), h('div.phai', null, g && g.link && nutIc('copy', 'Copy link ' + g.ten_nhom, () => chep(g.link, 'link nhóm')), nutIc('pencil', 'Đổi nhóm', () => formKenh(k.id))))))
          : h('div.the', null, h('p.phu', null, 'Kênh này chưa gắn với nhóm Zalo nào.'))),
        nhomLon(n) === 'kenh' && khoi('Link bio riêng', null, theLinkBio(n)),
        khoi('Lịch sử', nut('Ghi sự kiện', () => formSuKien(id), '', 'plus'), sk.length ? h('div.ds', null, sk.slice(0, 50).map((x) => h('div.hang', null, h('div.giua', null, h('span.ten-h', null, x.loai), h('span.phu', null, kieuNgay(x.ngay) + (x.noi_dung ? '. ' + x.noi_dung : ''))), nutIc('trash-2', 'Xóa sự kiện', () => xoaMuc('sự kiện', [['SuKienTaiKhoan', x.id]]))))) : h('div.the', null, h('p.phu', null, 'Chưa có sự kiện. App tự ghi khi bạn đổi trạng thái hoặc mật khẩu.')))))];
}
/** Link bio của riêng kênh này và số khách nó mang về trong 30 ngày. */
function theLinkBio(n) {
  const l = linkBio(n);
  if (!l) return h('div.the', null, h('p.phu', { style: { 'margin-bottom': '10px' } }, bioChinh() ? 'Kênh này chưa có mã link bio.' : 'Chưa có trang bio nào trong phần Web bio.'), bioChinh() && nut('Tạo link bio', () => { Kho.ghi([['TaiKhoan', n.id, { ma_bio: taoMaBio(n) }]]); bao('Đã tạo link bio'); }, 'chinh', 'link'));
  const so = h('p.phu', { style: { 'margin-top': '12px' } });
  if (cauHinhBio()) {
    so.textContent = 'Đang tải số liệu…';
    layBio('', congNgay(homNay(), -29), homNay()).then((d) => {
      const m = (d.ma || []).find((x) => x.ma === n.ma_bio);
      so.textContent = m ? '30 ngày qua: ' + kieuSoTron(m.khach) + ' khách từ kênh này, ' + kieuSoTron(m.khach_nhap) + ' khách có nhấp (CTR ' + kieuPt(phanTram(m.khach_nhap, m.khach)) + ').' : '30 ngày qua chưa có khách nào vào từ link này.';
    }).catch((e) => { so.textContent = e.message; });
  } else so.textContent = 'Nối thống kê ở mục Web bio để đếm khách từ link này.';
  return h('div.the', null, h('p.nho.phu', null, 'Dán link này vào phần giới thiệu và bài đăng của kênh:'), h('code.ma', null, l), h('div.hang-nut', { style: { 'margin-top': '10px' } }, nut('Copy link bio', () => chep(l, 'link bio của kênh'), 'chinh', 'copy'), nut('Mã QR', () => hopQr({ ten_nhom: 'Bio ' + tenNick(n), link: l }), '', 'qr-code')), so);
}
function oKet(id) {
  const dong = Kho.lay('Ket', id);
  const co = dong && !dong.da_xoa && dong.ciphertext;
  if (!Ket.coKet) return trong('Chưa có két mật khẩu', 'Két mã hóa mật khẩu ngay trên máy bạn. Google Sheet chỉ thấy chuỗi ký tự vô nghĩa.', nut('Tạo két', formTaoKet, 'chinh', 'lock'));
  if (!co) return h('div.the', null, h('p.phu', { style: { 'margin-bottom': '12px' } }, 'Chưa cất mật khẩu cho tài khoản này.'), nut('Thêm mật khẩu', () => formMatKhau(id), 'chinh', 'key-round'));
  if (!Ket.dangMo) return h('div.the', null, h('p.phu', { style: { 'margin-bottom': '12px' } }, 'Mật khẩu đang được khóa trong két.'), h('div.hang-nut', null, nut('Mở két', formMoKet, 'chinh', 'lock'), nut('Copy mật khẩu', () => chepMatKhau(id), '', 'copy')));
  const o = h('dl.ds.ct', null, h('div', null, h('dt', null, 'Đang mở…'), h('dd')));
  Ket.doc(id).then((v) => {
    o.replaceChildren();
    const dongKet = (nhan, gt, ten) => {
      if (!gt) return null;
      const chu = h('dd.mk', { style: { 'white-space': 'pre-wrap' } }, '••••••••••');
      let hien = false;
      const b = nutIc('eye', 'Hiện ' + ten, () => { hien = !hien; chu.textContent = hien ? gt : '••••••••••'; b.replaceChildren(ic(hien ? 'eye-off' : 'eye')); b.setAttribute('aria-label', (hien ? 'Ẩn ' : 'Hiện ') + ten); });
      return h('div', null, h('dt', null, nhan), chu, h('div.phai', { style: { display: 'flex' } }, b, nutIc('copy', 'Copy ' + ten, () => chep(gt, ten, true))));
    };
    them(o, [dongKet('Mật khẩu', v.mat_khau, 'mật khẩu'), dongKet('Mã khôi phục', v.ma_khoi_phuc, 'mã khôi phục'), dongKet('Ghi chú bí mật', v.ghi_chu_bi_mat, 'ghi chú bí mật')]);
    if (!o.children.length) them(o, [h('div', null, h('dt', null, 'Mật khẩu'), h('dd.phu', null, 'Đang để trống'))]);
  }).catch((e) => o.replaceChildren(h('div', null, h('dt', null, 'Lỗi'), h('dd', null, e.message))));
  return [o, h('div.hang-nut', { style: { 'margin-top': '10px' } }, nut('Sửa mật khẩu', () => formMatKhau(id), '', 'pencil'), nut('Khóa két', () => Ket.khoaLai(), '', 'lock'))];
}

/* ---------- Thiết bị ---------- */
MH['thiet-bi'] = () => {
  const ds = xep(Kho.ds('ThietBi'), (x) => x.ten);
  const icon = { iPhone: 'smartphone', Samsung: 'smartphone', 'Máy phụ': 'smartphone', Mac: 'laptop', Windows: 'monitor' };
  return [quayLai('#/them', 'Thiết bị', nut('Thêm', () => formMay(), 'chinh', 'plus')),
    ds.length ? h('div.ds', null, ds.map((x) => {
      const soSim = Kho.ds('SIM').filter((y) => y.thiet_bi_id === x.id).length;
      const soNick = new Set(Kho.ds('TaiKhoan_ThietBi').filter((l) => l.thiet_bi_id === x.id && !(Kho.lay('TaiKhoan', l.tai_khoan_id) || { da_xoa: '1' }).da_xoa).map((l) => l.tai_khoan_id)).size;
      return h('div.hang', null, ic(icon[x.loai] || 'monitor-smartphone'), h('div.giua', null, h('span.ten-h', null, x.ten), h('span.phu', null, x.loai + ', ' + soSim + ' SIM, ' + soNick + ' tài khoản' + (x.vi_tri ? ', để ở ' + x.vi_tri : ''))),
        h('div.phai', null, soNick > 0 && nut('Xem nick', () => { loc = { ...LOC_RONG, may: [x.id] }; di('#/tai-khoan'); }), nutIc('pencil', 'Sửa ' + x.ten, () => formMay(x.id))));
    })) : trong('Chưa có thiết bị nào', 'Thêm iPhone, Samsung, Mac, Windows của bạn để biết nick nào đang nằm trên máy nào.', nut('Thêm thiết bị', () => formMay(), 'chinh', 'plus'))];
};

/* ---------- Thư viện chính sách ---------- */
const CTCK = ['VPBankS', 'VPS', 'MBS', 'TCBS', 'SSI', 'VNDIRECT'];
const CTCK_CHINH = ['VPBankS', 'VPS', 'MBS', 'TCBS'];
const CHU_DE = ['Bán giải chấp', 'Margin', 'Xin hoãn', 'Thông báo', 'Phí và lãi suất', 'Mở tài khoản', 'Nộp rút tiền', 'Giao dịch', 'Quy trình môi giới', 'Hoa hồng, đãi ngộ', 'Khác'];
const TT_CS = ['Đang áp dụng', 'Cần xác minh', 'Hết hiệu lực'];
let locCs = { chu: '', cong_ty: '', chu_de: '' };

/** Mọi từ trong câu tìm đều phải có mặt. Khớp ở tiêu đề xếp trước, rồi từ khóa, rồi nội dung. */
function timChinhSach(chu, ds = Kho.ds('ChinhSach')) {
  const tu = boDau(chu).split(/\s+/).filter(Boolean);
  if (!tu.length) return xep(ds, (c) => (c.ghim === '1' ? '0' : '1') + c.tieu_de);
  return ds.map((c) => {
    const [a, b, d] = [boDau(c.tieu_de + ' ' + c.cong_ty), boDau(c.tu_khoa + ' ' + c.chu_de + ' ' + c.tom_tat), boDau(c.noi_dung + ' ' + c.tra_loi_khach)];
    let diem = 0;
    const du = tu.every((t) => { const x = a.includes(t) ? 5 : b.includes(t) ? 3 : d.includes(t) ? 1 : 0; diem += x; return x > 0; });
    return { c, diem: du ? diem + (c.trang_thai === 'Hết hiệu lực' ? -20 : 0) : null };
  }).filter((x) => x.diem !== null).sort((x, y) => y.diem - x.diem).map((x) => x.c);
}
const ttCs = (c) => {
  const nay = homNay();
  if (c.trang_thai === 'Hết hiệu lực' || (laNgay(c.hieu_luc_den) && c.hieu_luc_den < nay)) return ['Hết hiệu lực', ''];
  if (c.trang_thai === 'Cần xác minh') return ['Cần xác minh', 'vang'];
  if (laNgay(c.hieu_luc_tu) && c.hieu_luc_tu > nay) return ['Áp dụng từ ' + kieuNgay(c.hieu_luc_tu), 'vang'];
  return ['Đang áp dụng', 'xanh'];
};
const nhanCs = (c) => { const [t, m] = ttCs(c); return h('span.nhan' + (m ? '.' + m : ''), null, t); };

/** Văn bản đơn giản: "## " tiêu đề, "- " gạch đầu dòng, "1. " đánh số, "| a | b |" bảng (dòng đầu là tiêu đề). */
function veNoiDung(chu) {
  const o = h('div.van-ban');
  const dong = String(chu || '').split('\n');
  for (let i = 0; i < dong.length; i += 1) {
    const d = dong[i].trim();
    const gom = (re) => { const x = []; while (i < dong.length && re.test(dong[i].trim())) { x.push(dong[i].trim()); i += 1; } i -= 1; return x; };
    if (!d) continue;
    if (/^#+ /.test(d)) o.append(h('h3', null, d.replace(/^#+ /, '')));
    else if (/^\|.*\|$/.test(d)) {
      const b = gom(/^\|.*\|$/).map((x) => x.slice(1, -1).split('|').map((y) => y.trim())).filter((x) => !x.every((y) => /^:?-+:?$/.test(y)));
      o.append(h('div.cuon', { tabindex: '0', role: 'region', 'aria-label': 'Bảng' }, h('table', null, h('thead', null, h('tr', null, b[0].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', null, b.slice(1).map((r) => h('tr', null, r.map((x) => h('td', null, x))))))));
    } else if (/^[-•] /.test(d)) o.append(h('ul', null, gom(/^[-•] /).map((x) => h('li', null, x.slice(2)))));
    else if (/^\d+\. /.test(d)) o.append(h('ol', null, gom(/^\d+\. /).map((x) => h('li', null, x.replace(/^\d+\. /, '')))));
    else o.append(h('p', null, d));
  }
  return o;
}

MH['chinh-sach'] = (id) => {
  if (id) return ctChinhSach(id);
  const tat = Kho.ds('ChinhSach');
  const dem = (ct) => tat.filter((c) => c.cong_ty === ct).length;
  const ct = [...new Set([...CTCK_CHINH, ...tat.map((c) => c.cong_ty)])].filter(Boolean);
  const o = h('div');
  const veDs = () => {
    const ds = timChinhSach(locCs.chu, tat.filter((c) => (!locCs.cong_ty || c.cong_ty === locCs.cong_ty) && (!locCs.chu_de || c.chu_de === locCs.chu_de)));
    const hang = (c) => h('a.hang', { href: '#/chinh-sach/' + c.id }, h('span.giua', null, h('span.ten-h', null, c.tieu_de), h('span.phu.nho', null, c.tom_tat), h('span.cum-nhan', { style: { display: 'flex', 'margin-top': '6px' } }, h('span.nhan', null, c.cong_ty), ttCs(c)[0] !== 'Đang áp dụng' && nhanCs(c))), ic('chevron-right'));
    o.replaceChildren();
    if (!ds.length) {
      const cty = locCs.cong_ty;
      them(o, [cty && !dem(cty) ? trong('Chưa có chính sách của ' + cty, 'Thêm từng mục, hoặc gửi tài liệu cho Claude tổng hợp rồi nhập gói vào đây.', nut('Thêm chính sách', () => formChinhSach(null, { cong_ty: cty }), 'chinh', 'plus'), nutNhapGoi())
        : trong('Không tìm thấy', 'Thử từ khác, ví dụ: force sell, đáo hạn, xin hoãn.', nut('Bỏ bộ lọc', () => { locCs = { chu: '', cong_ty: '', chu_de: '' }; ve(); }))]);
    } else if (locCs.chu.trim()) them(o, [h('p.phu', { role: 'status', style: { 'margin-bottom': '8px' } }, ds.length + ' kết quả'), h('div.ds', null, ds.map(hang))]);
    else {
      const cd = [...new Set([...CHU_DE, ...ds.map((c) => c.chu_de || 'Khác')])];
      them(o, cd.map((k) => { const x = ds.filter((c) => (c.chu_de || 'Khác') === k); return x.length > 0 && [h('h2.nhom-td', null, k, h('span', null, x.length + ' mục')), h('div.ds', null, x.map(hang))]; }));
    }
  };
  const tim = h('input.nhap', { type: 'search', id: 'tim-cs', placeholder: 'Khách hỏi gì? Ví dụ: mấy giờ bị bán', 'aria-label': 'Tìm chính sách', value: locCs.chu, oninput: () => { locCs.chu = tim.value; veDs(); } });
  const chonCd = h('select.nhap', { 'aria-label': 'Chủ đề', onchange: () => { locCs.chu_de = chonCd.value; veDs(); } }, h('option', { value: '' }, 'Mọi chủ đề'), [...new Set(tat.map((c) => c.chu_de).filter(Boolean))].map((k) => h('option', { value: k }, k)));
  chonCd.value = locCs.chu_de;
  veDs();
  return [
    dau('Thư viện chính sách', nut('Thêm', () => formChinhSach(null, { cong_ty: locCs.cong_ty }), 'chinh', 'plus')),
    h('div.thanh-loc', null, h('div.tim', null, ic('search'), tim)),
    h('div.thanh-2', { role: 'group', 'aria-label': 'Lọc theo công ty' }, h('button.vien-chon', { type: 'button', 'aria-pressed': String(!locCs.cong_ty), onclick: () => { locCs.cong_ty = ''; ve(); } }, 'Tất cả ' + tat.length),
      ct.map((k) => h('button.vien-chon', { type: 'button', 'aria-pressed': String(locCs.cong_ty === k), onclick: () => { locCs.cong_ty = k; ve(); } }, k + ' ' + dem(k))), tat.length > 0 && chonCd),
    o, tat.length > 0 && h('div.hang-nut', { style: { 'margin-top': '20px' } }, nutNhapGoi())];
};
function ctChinhSach(id) {
  const c = Kho.lay('ChinhSach', id);
  if (!c || c.da_xoa) return khongThay('#/chinh-sach');
  const lq = Kho.ds('ChinhSach').filter((x) => x.id !== id && x.chu_de === c.chu_de).slice(0, 6);
  const [tt] = ttCs(c);
  const d = [['Công ty', c.cong_ty], ['Trạng thái', nhanCs(c)], ['Áp dụng từ', kieuNgay(c.hieu_luc_tu)], ['Áp dụng đến', kieuNgay(c.hieu_luc_den)], ['Nguồn', c.nguon], ['Tài liệu gốc', linkSach(c.link_goc) && h('a', { href: linkSach(c.link_goc), target: '_blank', rel: 'noopener noreferrer' }, 'Mở tài liệu')], ['Rà soát gần nhất', kieuNgay(c.ngay_ra_soat)]].filter((r) => r[1]);
  return [
    quayLai('#/chinh-sach', c.tieu_de, nutIc('pencil', 'Sửa chính sách', () => formChinhSach(id))),
    tt === 'Hết hiệu lực' && h('div.bao-dong.b-do', null, ic('triangle-alert'), h('div', null, h('b', null, 'Chính sách này đã hết hiệu lực'), h('div', null, 'Đừng dùng để trả lời khách.'))),
    tt === 'Cần xác minh' && h('div.bao-dong', null, ic('triangle-alert'), h('div', null, h('b', null, 'Cần xác minh trước khi nói với khách'))),
    h('p.tom-tat', null, c.tom_tat),
    h('div.luoi2', null,
      h('div', null,
        c.tra_loi_khach && khoi('Trả lời khách', nut('Copy', () => chep(c.tra_loi_khach, 'câu trả lời'), '', 'copy'), h('div.the.tra-loi', null, c.tra_loi_khach)),
        c.noi_dung && khoi('Chi tiết', null, veNoiDung(c.noi_dung))),
      h('div', null, khoi('Thông tin', null, h('dl.ds.ct', null, d.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
        h('div.hang-nut', { style: { 'margin-top': '10px' } }, nut('Đã rà soát hôm nay', () => { Kho.ghi([['ChinhSach', id, { ngay_ra_soat: homNay() }]]); bao('Đã ghi ngày rà soát'); }, '', 'check'))),
      lq.length > 0 && khoi('Cùng chủ đề', null, h('div.ds', null, lq.map((x) => h('a.hang', { href: '#/chinh-sach/' + x.id }, h('span.giua', null, h('span.ten-h', null, x.tieu_de), h('span.phu.nho', null, x.cong_ty)), ic('chevron-right')))))))];
}
function formChinhSach(id, san = {}) {
  const x = id ? Kho.lay('ChinhSach', id) : { trang_thai: 'Đang áp dụng', ngay_ra_soat: homNay(), ...san };
  moForm({
    tieuDe: id ? 'Sửa chính sách' : 'Thêm chính sách', giaTri: x,
    truong: [
      { k: 'cong_ty', nhan: 'Công ty', batBuoc: true, ds: [...new Set([...CTCK, ...Kho.ds('ChinhSach').map((c) => c.cong_ty)])] },
      { k: 'chu_de', nhan: 'Chủ đề', ds: [...new Set([...CHU_DE, ...Kho.ds('ChinhSach').map((c) => c.chu_de)])].filter(Boolean) },
      { k: 'tieu_de', nhan: 'Tiêu đề', batBuoc: true, rong: true },
      { k: 'tom_tat', nhan: 'Tóm tắt một, hai câu', loai: 'dai' },
      { k: 'noi_dung', nhan: 'Chi tiết', loai: 'dai', goiY: 'Đầu dòng gõ ## để làm tiêu đề, - để gạch đầu dòng, | cột 1 | cột 2 | để kẻ bảng.' },
      { k: 'tra_loi_khach', nhan: 'Câu trả lời khách', loai: 'dai', goiY: 'Viết sẵn để copy gửi khách.' },
      { k: 'hieu_luc_tu', nhan: 'Áp dụng từ ngày', loai: 'ngay' }, { k: 'hieu_luc_den', nhan: 'Áp dụng đến ngày', loai: 'ngay' },
      { k: 'trang_thai', nhan: 'Trạng thái', loai: 'chon', chon: TT_CS }, { k: 'nguon', nhan: 'Nguồn', goiY: 'Tên tài liệu, số trang.' },
      { k: 'link_goc', nhan: 'Link tài liệu gốc', loai: 'link', rong: true },
      { k: 'tu_khoa', nhan: 'Từ khóa để tìm', rong: true, goiY: 'Những từ khách hay dùng, cách nhau bằng dấu phẩy.' },
      { k: 'ghim', nhan: 'Ghim lên đầu', loai: 'tich', rong: true }],
    luu: (v) => {
      if (v.link_goc && !linkSach(v.link_goc)) throw new Error('Link tài liệu gốc chưa đúng.');
      if (String(v.noi_dung || '').length > 19000) throw new Error('Phần chi tiết quá dài. Hãy tách thành nhiều mục.');
      const moi = id || taoId();
      Kho.ghi([['ChinhSach', moi, { ...layCot(v, x, 'ChinhSach'), link_goc: linkSach(v.link_goc) }]]);
      bao('Đã lưu chính sách');
      if (!id) di('#/chinh-sach/' + moi);
    },
    xoa: id && (() => xoaMuc('chính sách này', [['ChinhSach', id]], () => di('#/chinh-sach')))
  });
}
function nutNhapGoi() {
  const tep = h('input.an', { type: 'file', accept: '.json,application/json', id: 'tep-goi', onchange: async () => {
    const f = tep.files[0];
    if (!f) return;
    try {
      const g = JSON.parse(await f.text());
      if (g.loai !== 'trung-tam/chinh-sach' || !Array.isArray(g.muc)) throw new Error();
      const ds = g.muc.filter((c) => c && /^[A-Za-z0-9_-]{1,64}$/.test(c.id) && c.tieu_de && c.cong_ty).map((c) => ['ChinhSach', c.id, { ...layCot(c, null, 'ChinhSach'), link_goc: linkSach(c.link_goc), da_xoa: '' }]);
      const cu = ds.filter(([, id]) => Kho.lay('ChinhSach', id)).length;
      if (await hoi('Nhập ' + ds.length + ' chính sách?', cu ? cu + ' mục đã có sẽ được cập nhật theo gói này, kể cả phần bạn tự sửa. ' + (ds.length - cu) + ' mục là mới.' : 'Tất cả đều là mục mới.', 'Nhập')) { Kho.ghi(ds); bao('Đã nhập ' + ds.length + ' chính sách'); }
    } catch (e) { bao('File này không phải gói chính sách.', 5000); }
    tep.value = '';
  } });
  return [h('label.nut', { for: 'tep-goi' }, ic('upload'), 'Nhập gói chính sách'), tep];
}

/* ---------- Web bio: thống kê ---------- */
const cauHinhBio = () => { if (Kho.thu) return { sheet: 'thu', api: 'https://script.google.com/macros/s/ban-dung-thu/exec' }; try { const c = JSON.parse(Kho.caiDat('bio') || 'null'); return c && c.sheet ? c : null; } catch (e) { return null; } };
let locBio = { site: '', ky: '7', tu: '', den: '' };
let xemNut = 'ra_ngoai';
const KhoBio = { nho: {}, dang: {} };
const kieuSoTron = (n) => new Intl.NumberFormat('vi-VN').format(n);
const phanTram = (a, b) => (b ? (100 * a) / b : 0);
const kieuPt = (x) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(x) + '%';

async function layBio(site, tu, den, moi = false) {
  const k = [site, tu, den].join('|');
  const co = KhoBio.nho[k];
  if (co && !moi && Date.now() - co.t < 300000) return co.d;
  if (!KhoBio.dang[k]) {
    KhoBio.dang[k] = (Kho.thu ? Promise.resolve(bioMau(tu, den)) : goiApi('bio_so_lieu', { site, tu, den, moi }))
      .then((d) => { KhoBio.nho[k] = { t: Date.now(), d }; May.ghi({ bio: { k, d } }); return d; })
      .finally(() => delete KhoBio.dang[k]);
  }
  return KhoBio.dang[k];
}
function kyBio() {
  const nay = homNay();
  if (locBio.ky === 'tuy') return [locBio.tu, locBio.den];
  if (locBio.ky === 'nay') return [nay, nay];
  return [congNgay(nay, 1 - Number(locBio.ky)), nay];
}

/** So với kỳ trước. Không có mốc so sánh thì nói rõ, không hiện 0%. */
function soVoiTruoc(nay, truoc, donVi = '%') {
  if (truoc === null || truoc === undefined) return h('span.phu.nho', null, 'Chưa có số kỳ trước');
  if (donVi === 'điểm') { const d = nay - truoc; return h('span.nho', null, Math.abs(d) < 0.05 ? 'Bằng kỳ trước' : (d > 0 ? 'Tăng ' : 'Giảm ') + new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(Math.abs(d)) + ' điểm %'); }
  if (!truoc) return h('span.phu.nho', null, nay ? 'Kỳ trước chưa có' : 'Kỳ trước cũng bằng 0');
  const p = Math.round(((nay - truoc) / truoc) * 100);
  return h('span.nho', null, p === 0 ? 'Bằng kỳ trước' : (p > 0 ? 'Tăng ' : 'Giảm ') + Math.abs(p) + '% so với kỳ trước');
}
const oSo = (nhan, so, duoi, giai) => h('div.o-so', null, h('dt', null, nhan), h('dd', null, h('b', null, so), duoi, giai && h('span.phu.nho', null, giai)));

/** Biểu đồ đường lượt xem và khách theo ngày, chung một trục. */
function bieuDoNgay(ds) {
  const o = h('div.bd');
  const chu = h('div.bd-chu', null, [['xem', 'Lượt xem'], ['khach', 'Khách']].map(([k, t]) => h('span', null, h('i.vet-' + k), t)));
  const khung = h('div.bd-khung');
  const goiY = h('div.bd-goi', { hidden: true });
  them(o, [chu, khung]);
  const ve_ = () => {
    const W = Math.max(280, khung.clientWidth || 600);
    const H = 210;
    const L = 38;
    const R = 12;
    const T = 10;
    const D = 26;
    const max = Math.max(1, ...ds.map((d) => d.xem));
    const buoc = (() => { const b = max / 4; const m = 10 ** Math.floor(Math.log10(Math.max(1, b))); return Math.max(1, [1, 2, 5, 10].map((x) => x * m).find((x) => x >= b)); })();
    const tran = Math.ceil(max / buoc) * buoc;
    const X = (i) => L + (ds.length === 1 ? 0.5 : i / (ds.length - 1)) * (W - L - R);
    const Y = (v) => T + (1 - v / tran) * (H - T - D);
    const duong = (k) => ds.map((d, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(d[k]).toFixed(1)).join('');
    const vach = [];
    for (let v = 0; v <= tran; v += buoc) vach.push(v);
    const cachNhan = Math.max(1, Math.ceil(ds.length / Math.max(2, Math.floor((W - L) / 62))));
    const kim = s('line', { class: 'bd-kim', y1: T, y2: H - D, x1: 0, x2: 0, visibility: 'hidden' });
    const cham = ['xem', 'khach'].map((k) => s('circle', { class: 'bd-cham c-' + k, r: 4.5, visibility: 'hidden' }));
    const svg = s('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', tabindex: '0', 'aria-label': `Lượt xem và khách từ ${kieuNgay(ds[0].ngay)} đến ${kieuNgay(ds[ds.length - 1].ngay)}. Dùng phím mũi tên để xem từng ngày.` },
      vach.map((v) => [s('line', { class: 'bd-luoi', x1: L, x2: W - R, y1: Y(v), y2: Y(v) }), s('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end' }, kieuSoTron(v))]),
      ds.map((d, i) => ((ds.length - 1 - i) % cachNhan === 0 ? s('text', { x: X(i), y: H - 6, 'text-anchor': i === ds.length - 1 && ds.length > 1 ? 'end' : i === 0 && ds.length > 1 ? 'start' : 'middle' }, kieuNgay(d.ngay).slice(0, 5)) : null)),
      kim, s('path', { class: 'bd-duong d-khach', d: duong('khach') }), s('path', { class: 'bd-duong d-xem', d: duong('xem') }), cham);
    let dang = -1;
    const chi = (i) => {
      dang = Math.max(0, Math.min(ds.length - 1, i));
      const d = ds[dang];
      kim.setAttribute('x1', X(dang)); kim.setAttribute('x2', X(dang)); kim.setAttribute('visibility', 'visible');
      [['xem', cham[0]], ['khach', cham[1]]].forEach(([k, c]) => { c.setAttribute('cx', X(dang)); c.setAttribute('cy', Y(d[k])); c.setAttribute('visibility', 'visible'); });
      goiY.replaceChildren(h('div.phu.nho', null, kieuNgay(d.ngay)), h('div', null, h('i.vet-xem'), h('b', null, kieuSoTron(d.xem)), ' lượt xem'), h('div', null, h('i.vet-khach'), h('b', null, kieuSoTron(d.khach)), ' khách'), h('div', null, h('i'), h('b', null, kieuSoTron(d.nhap)), ' lượt nhấp'));
      goiY.hidden = false;
      const w = goiY.offsetWidth;
      goiY.style.left = Math.max(0, Math.min(W - w, X(dang) + (X(dang) > W / 2 ? -w - 12 : 12))) + 'px';
    };
    const tat = () => { dang = -1; goiY.hidden = true; kim.setAttribute('visibility', 'hidden'); cham.forEach((c) => c.setAttribute('visibility', 'hidden')); };
    svg.addEventListener('pointermove', (e) => chi(Math.round(((e.clientX - svg.getBoundingClientRect().left - L) / (W - L - R)) * (ds.length - 1))));
    svg.addEventListener('pointerdown', (e) => chi(Math.round(((e.clientX - svg.getBoundingClientRect().left - L) / (W - L - R)) * (ds.length - 1))));
    svg.addEventListener('pointerleave', tat);
    svg.addEventListener('blur', tat);
    svg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); chi(dang < 0 ? ds.length - 1 : dang + (e.key === 'ArrowRight' ? 1 : -1)); } if (e.key === 'Escape') tat(); });
    khung.replaceChildren(svg, goiY);
  };
  let rong = 0;
  new ResizeObserver(() => { if (khung.clientWidth && khung.clientWidth !== rong) { rong = khung.clientWidth; ve_(); } }).observe(khung);
  return o;
}
/** Thanh ngang: tên, số, thanh. Số luôn hiện bằng chữ nên không cần rê chuột. */
function thanhNgang(ds, tong, donVi) {
  const max = Math.max(1, ...ds.map((d) => d.so));
  return h('div.the.thanh-ds', null, ds.map((d) => h('div', null,
    h('div.thanh-nhan', null, h('span', null, d.ten, d.phu && h('span.phu.nho', null, d.phu)), h('span.so', null, h('b', null, kieuSoTron(d.so)), h('span.phu.nho', null, ' ' + (d.sauSo || kieuPt(phanTram(d.so, tong)) + (donVi || '')))))
    , h('div.thanh-nen', null, h('i', { style: { width: Math.max(1, (100 * d.so) / max) + '%' } })))));
}
const TEN_LINK = [[/zalo\.me\/g\//, 'Nhóm Zalo'], [/zalo/, 'Zalo cá nhân'], [/youtu/, 'YouTube'], [/facebook|fb\.com/, 'Facebook'], [/tiktok/, 'TikTok'], [/threads/, 'Threads'], [/instagram/, 'Instagram'], [/shopee/, 'Shopee'], [/^tel:/, 'Gọi điện'], [/^mailto:/, 'Gửi email']];
function tenDich(link, ten) {
  if (!link) return ten;
  const nhom = /zalo\.me\/g\//.test(link) && Kho.ds('NhomZalo').find((n) => linkSach(n.link).replace(/^https?:\/\//, '') === link);
  if (nhom) return 'Zalo: ' + nhom.ten_nhom;
  const t = TEN_LINK.find(([re]) => re.test(link));
  return t ? t[1] : link;
}

function theBioHomQua() {
  const n = congNgay(homNay(), -1);
  const o = h('div.the', null, h('p.phu', null, 'Đang tải…'));
  layBio('', n, n).then((d) => {
    o.replaceChildren(d.tong.xem || d.tong.nhap
      ? h('dl.o-so-3', null, oSo('Lượt xem', kieuSoTron(d.tong.xem)), oSo('Khách', kieuSoTron(d.tong.khach)), oSo('Lượt nhấp', kieuSoTron(d.tong.nhap)))
      : h('p.phu', null, 'Hôm qua chưa ghi nhận lượt xem nào.'));
  }).catch((e) => o.replaceChildren(h('p.phu', null, e.message)));
  return o;
}

MH.bio = (id) => {
  if (id === 'cai-dat') return caiDatBio();
  const site = Kho.ds('Bio').filter((b) => b.trang_thai !== 'Ngừng dùng');
  const nutCd = h('a.nut', { href: '#/bio/cai-dat' }, ic('settings'), 'Cài đặt bio');
  if (!cauHinhBio()) return [dau('Web bio', nutCd), trong('Chưa nối thống kê', 'Cần nối với Sheet thống kê bio và gắn mã đếm vào trang bio thì mới có số liệu.', h('a.nut.chinh', { href: '#/bio/cai-dat' }, 'Bắt đầu nối'))];
  if (locBio.site && !site.some((b) => b.site_key === locBio.site)) locBio.site = '';
  const o = h('div.bio-kq');
  const chonSite = h('select.nhap', { 'aria-label': 'Chọn trang bio', onchange: () => { locBio.site = chonSite.value; tai(); } }, h('option', { value: '' }, 'Tất cả bio'), site.map((b) => h('option', { value: b.site_key }, b.ten)));
  chonSite.value = locBio.site;
  const KY = [['nay', 'Hôm nay'], ['7', '7 ngày'], ['30', '30 ngày'], ['90', '90 ngày']];
  const tai = async (moi = false) => {
    const [tu, den] = kyBio();
    o.classList.add('mo');
    if (!o.children.length) o.append(h('p.phu', null, 'Đang tải số liệu…'));
    try {
      const d = await layBio(locBio.site, tu, den, moi === true);
      if (kyBio().join() === [tu, den].join()) veBio(o, d, tu, den);
    } catch (e) {
      const cu = await May.doc('bio');
      const dung = cu && cu.k === [locBio.site, tu, den].join('|');
      if (dung) veBio(o, cu.d, tu, den);
      else o.replaceChildren();
      o.prepend(h('div.bao-dong', null, ic('cloud-off'), h('div', null, e.message + (dung ? ' Đang hiện số liệu lần trước.' : ''), h('div.hang-nut', null, nut('Thử lại', () => tai()), e.ma === 'CHUA_NOI_BIO' && nutCd))));
    }
    o.classList.remove('mo');
  };
  tai();
  return [
    dau('Web bio', nutIc('refresh-cw', 'Tải số mới nhất', () => tai(true)), nutCd),
    h('div.thanh-2', { role: 'group', 'aria-label': 'Khoảng thời gian' },
      KY.map(([k, t]) => h('button.vien-chon', { type: 'button', 'aria-pressed': String(locBio.ky === k), onclick: () => { locBio.ky = k; ve(); } }, t)),
      h('button.vien-chon', { type: 'button', 'aria-pressed': String(locBio.ky === 'tuy'), onclick: formKyBio }, locBio.ky === 'tuy' ? kieuNgay(locBio.tu).slice(0, 5) + ' đến ' + kieuNgay(locBio.den).slice(0, 5) : 'Chọn ngày'), site.length > 1 && chonSite),
    o];
};
function formKyBio() {
  const nay = homNay();
  moForm({
    tieuDe: 'Chọn khoảng ngày', nutLuu: 'Xem', giaTri: { tu: locBio.tu || congNgay(nay, -13), den: locBio.den || nay }, moDau: 'Số liệu chi tiết được giữ trong 100 ngày.',
    truong: [{ k: 'tu', nhan: 'Từ ngày', loai: 'ngay', batBuoc: true }, { k: 'den', nhan: 'Đến ngày', loai: 'ngay', batBuoc: true }],
    luu: (v) => {
      if (v.tu > v.den) throw new Error('Ngày bắt đầu phải trước ngày kết thúc.');
      if (v.den > nay) throw new Error('Ngày kết thúc không thể sau hôm nay.');
      if (cachNgay(v.tu, nay) > 99) throw new Error('Chỉ xem được trong 100 ngày gần nhất.');
      locBio = { ...locBio, ky: 'tuy', tu: v.tu, den: v.den };
      ve();
    }
  });
}
function veBio(o, d, tu, den) {
  const t = d.tong;
  const tr = d.truoc || {};
  const ctr = phanTram(t.khach_nhap, t.khach);
  const ctrTr = tr.khach ? phanTram(tr.khach_nhap, tr.khach) : null;
  o.replaceChildren();
  if (!t.xem && !t.nhap) return them(o, [trong('Chưa có lượt xem nào trong khoảng này', 'Nếu bạn vừa gắn mã đếm, hãy mở trang bio bằng máy khác rồi bấm tải lại ở đây.', h('a.nut', { href: '#/bio/cai-dat' }, 'Kiểm tra mã đếm'))]);
  const raNgoai = (l) => !/^\//.test(l);
  const veNut = () => {
    const theoDich = xemNut === 'ra_ngoai';
    const ds = theoDich ? d.dich.filter((x) => raNgoai(x.link)) : xemNut === 'trong_trang' ? d.dich.filter((x) => !raNgoai(x.link)) : d.nut;
    const dong = ds.map((x) => ({ ten: xemNut === 'tung_nut' ? x.ten : tenDich(x.link, x.ten), phu: xemNut === 'tung_nut' ? x.vi_tri + ', tới ' + tenDich(x.link, x.link) : null, so: x.khach, sauSo: 'khách, CTR ' + kieuPt(phanTram(x.khach, t.khach)) + ', ' + kieuSoTron(x.nhap) + ' lượt' }));
    oNut.replaceChildren(h('div.thanh-2', { role: 'group', 'aria-label': 'Cách xem nút' }, [['ra_ngoai', 'Link ra ngoài'], ['trong_trang', 'Sang trang con'], ['tung_nut', 'Từng nút']].map(([k, n]) => h('button.vien-chon', { type: 'button', 'aria-pressed': String(xemNut === k), onclick: () => { xemNut = k; veNut(); } }, n))),
      dong.length ? thanhNgang(dong) : h('div.the', null, h('p.phu', null, 'Chưa có lượt nhấp nào ở nhóm này.')));
  };
  const oNut = h('div');
  veNut();
  const phanBo = (ds) => thanhNgang(ds.map((x) => ({ ten: x.ten, so: x.khach })), t.khach);
  them(o, [
    h('dl.o-so-4', null,
      oSo('Lượt xem trang', kieuSoTron(t.xem), soVoiTruoc(t.xem, tr.xem)),
      oSo('Khách', kieuSoTron(t.khach), soVoiTruoc(t.khach, tr.khach)),
      oSo('Lượt nhấp', kieuSoTron(t.nhap), soVoiTruoc(t.nhap, tr.nhap)),
      oSo('CTR', kieuPt(ctr), soVoiTruoc(ctr, ctrTr, 'điểm'), kieuSoTron(t.khach_nhap) + ' khách có nhấp ÷ ' + kieuSoTron(t.khach) + ' khách')),
    d.ngay.length > 1 && khoi('Theo ngày', null, h('div.the', null, bieuDoNgay(d.ngay),
      h('details.them-o', null, h('summary', null, 'Xem bảng số'), h('div.cuon', { tabindex: '0', role: 'region', 'aria-label': 'Bảng số theo ngày' }, h('table', null, h('thead', null, h('tr', null, ['Ngày', 'Lượt xem', 'Khách', 'Lượt nhấp'].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', null, [...d.ngay].reverse().map((n) => h('tr', null, h('td.so', null, kieuNgay(n.ngay)), h('td.so', null, kieuSoTron(n.xem)), h('td.so', null, kieuSoTron(n.khach)), h('td.so', null, kieuSoTron(n.nhap)))))))))),
    khoi('Khách đến từ kênh nào', null, bangKenhBio(d.ma || [])),
    khoi('Khách nhấp vào đâu', null, oNut),
    h('div.luoi-bang', null,
      khoi('Khách đến từ đâu', null, phanBo(d.nguon)),
      khoi('Thiết bị', null, phanBo(d.thiet_bi), h('p.phu.nho', { style: { 'margin-top': '8px' } }, d.he.map((x) => x.ten + ' ' + kieuPt(phanTram(x.khach, t.khach))).join(', '))),
      khoi('Trang được xem', null, thanhNgang(d.trang.map((x) => ({ ten: x.ten === '/' ? 'Trang chủ' : x.ten, so: x.xem })), t.xem)),
      d.chien_dich.length > 0 && khoi('Theo link gắn mã', null, phanBo(d.chien_dich))),
    h('p.phu.nho', { style: { 'margin-top': '20px' } }, 'Khách được tính theo trình duyệt: một người dùng hai máy là hai khách. Tính tới ' + kieuLuc(d.luc) + '.')]);
}
function bangKenhBio(ma) {
  const nick = new Map(Kho.ds('TaiKhoan').map((n) => [n.ma_bio, n]));
  if (!ma.length) return h('div.the', null, h('p.phu', null, 'Chưa có khách nào vào bằng link bio riêng. Lấy link ở từng kênh trong mục Kênh và tài khoản, rồi dán vào kênh đó.'));
  return h('div.cuon', { tabindex: '0', role: 'region', 'aria-label': 'Khách theo kênh' }, h('table', null, h('thead', null, h('tr', null, ['Kênh', 'Khách', 'Lượt xem', 'Khách có nhấp', 'CTR'].map((t) => h('th', { scope: 'col' }, t)))),
    h('tbody', null, ma.map((m) => { const n = nick.get(m.ma); return h('tr', null, h('td', null, n ? [h('a', { href: '#/tai-khoan/' + n.id }, tenNick(n)), h('div.phu.nho', null, [n.nen_tang, n.loai].filter(Boolean).join(', '))] : [m.ma, h('div.phu.nho', null, 'Mã này không có trong danh sách kênh')]), [m.khach, m.xem, m.khach_nhap].map((v) => h('td.so', null, kieuSoTron(v))), h('td.so', null, kieuPt(phanTram(m.khach_nhap, m.khach)))); }))));
}
/** Số liệu giả cho bản dùng thử. */
function bioMau(tu, den) {
  const ngay = [];
  for (let n = tu; n <= den; n = congNgay(n, 1)) { const x = 60 + ((Date.parse(n) / 864e5) * 37) % 55; ngay.push({ ngay: n, xem: Math.round(x), khach: Math.round(x * 0.62), nhap: Math.round(x * 0.31) }); }
  const c = (k) => ngay.reduce((a, d) => a + d[k], 0);
  const K = Math.round(c('khach') * 0.86);
  const p = (x) => Math.round(K * x);
  const n = (ten, vi_tri, link, x) => ({ ten, vi_tri, link, khach: p(x), nhap: Math.round(p(x) * 1.2) });
  const nut_ = [n('Tham gia nhóm miễn phí', 'Đầu trang', 'zalo.me/g/0sqvbojg7ihbepybdgma', 0.14), n('Mở tài khoản', 'Menu', '/mo-tai-khoan', 0.11), n('TikTok', 'kenh', 'tiktok.com/@kenhmau', 0.08), n('YouTube', 'kenh', 'youtube.com/@kenhmau', 0.05), n('Gọi điện', 'lien-he', 'tel:0900000000', 0.02)];
  return { ok: true, luc: bayGio(), tong: { xem: c('xem'), khach: K, nhap: c('nhap'), khach_nhap: p(0.31) }, truoc: { xem: Math.round(c('xem') * 0.88), khach: Math.round(K * 0.91), nhap: Math.round(c('nhap') * 0.8), khach_nhap: Math.round(p(0.31) * 0.84) }, ngay, nut: nut_, dich: nut_,
    trang: [{ ten: '/', xem: Math.round(c('xem') * 0.7), khach: p(0.9) }, { ten: '/mo-tai-khoan', xem: Math.round(c('xem') * 0.2), khach: p(0.2) }, { ten: '/blog', xem: Math.round(c('xem') * 0.1), khach: p(0.1) }],
    nguon: [{ ten: 'Facebook', khach: p(0.41) }, { ten: 'TikTok', khach: p(0.29) }, { ten: 'Trực tiếp', khach: p(0.18) }, { ten: 'Zalo', khach: p(0.12) }], thiet_bi: [{ ten: 'Điện thoại', khach: p(0.86) }, { ten: 'Máy tính', khach: p(0.14) }], he: [{ ten: 'iOS', khach: p(0.45) }, { ten: 'Android', khach: p(0.41) }, { ten: 'Windows', khach: p(0.14) }], chien_dich: [], ma: Kho.ds('TaiKhoan').filter((x) => x.ma_bio).slice(0, 4).map((x, i) => ({ ma: x.ma_bio, xem: p(0.2 - i * 0.045), khach: p(0.16 - i * 0.035), nhap: p(0.07 - i * 0.015), khach_nhap: p(0.06 - i * 0.013) })) };
}

function caiDatBio() {
  const c = cauHinhBio();
  const ds = Kho.ds('Bio');
  const goc = location.protocol.startsWith('http') && !window.CHI_DUNG_THU ? DangNhap.diaChi() : 'https://thangchansong9999.github.io/trung-tam/';
  const ma = (b) => '<script defer src="' + goc + 'dem.js" data-site="' + b.site_key + '" data-api="' + c.api + '"></' + 'script>';
  return [quayLai('#/bio', 'Cài đặt bio', nut('Thêm bio', () => formBio(), 'chinh', 'plus')),
    khoi('Máy chủ thống kê', nut(c ? 'Sửa' : 'Nối', formNoiBio), h('div.the', null, h('p', null, c ? 'Đã nối với Sheet thống kê bio.' : 'Chưa nối. Cần link Google Sheet thống kê và địa chỉ /exec của nó.'))),
    khoi('Các trang bio', null, ds.length ? h('div.ds', null, ds.map((b) => h('div.hang.hang-cao', null, h('div.giua', null, h('span.ten-h', null, b.ten), h('span.phu.nho', null, b.ten_mien.replace(/^https?:\/\//, '') + (b.trang_thai === 'Ngừng dùng' ? ', ngừng đếm' : '')),
      c && b.trang_thai !== 'Ngừng dùng' && [h('code.ma', null, ma(b)), h('span.hang-nut', { style: { display: 'flex', 'margin-top': '8px' } }, nut('Copy mã đếm', () => chep(ma(b), 'mã đếm'), '', 'copy'), nut('Tạo link gắn mã', () => formUtm(b), '', 'link'), linkSach(b.ten_mien) && h('a.nut', { href: linkSach(b.ten_mien).replace(/\/$/, '') + '/?khongdem=1', target: '_blank', rel: 'noopener noreferrer' }, 'Không đếm máy này'))]),
    nutIc('pencil', 'Sửa ' + b.ten, () => formBio(b.id))))) : trong('Chưa có trang bio nào', 'Thêm trang bio để lấy mã đếm.', nut('Thêm bio', () => formBio(), 'chinh', 'plus'))),
    khoi('Cách gắn', null, h('div.the', null, h('ol.buoc', null, h('li', null, 'Copy mã đếm của đúng trang bio.'), h('li', null, 'Dán vào mã nguồn trang bio, ngay trước thẻ đóng </body>. Mỗi trang con cũng cần có mã này.'), h('li', null, 'Bấm "Không đếm máy này" trên từng máy của bạn, để lượt xem của chính bạn không bị tính.'))))];
}
function formNoiBio() {
  const c = cauHinhBio() || {};
  moForm({
    tieuDe: 'Nối máy chủ thống kê', giaTri: { sheet: c.sheet ? 'https://docs.google.com/spreadsheets/d/' + c.sheet + '/edit' : '', api: c.api || '' },
    truong: [{ k: 'sheet', nhan: 'Link Google Sheet thống kê bio', loai: 'link', rong: true, batBuoc: true }, { k: 'api', nhan: 'Địa chỉ ứng dụng web (kết thúc bằng /exec)', loai: 'link', rong: true, batBuoc: true }],
    luu: async (v) => {
      const id = (String(v.sheet).match(/\/d\/([\w-]{20,})/) || [])[1];
      if (!id) throw new Error('Link Google Sheet chưa đúng.');
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(v.api.trim())) throw new Error('Địa chỉ phải có dạng https://script.google.com/macros/s/…/exec');
      if (v.api.trim() === CH.API_URL) throw new Error('Đây là địa chỉ máy chủ chính. Cần địa chỉ của Sheet thống kê bio.');
      Kho.ghi([['CaiDat', 'bio', { gia_tri: JSON.stringify({ sheet: id, api: v.api.trim() }) }]]);
      KhoBio.nho = {};
      bao('Đã nối thống kê bio');
    }
  });
}
function formBio(id) {
  const x = id ? Kho.lay('Bio', id) : { trang_thai: 'Đang dùng' };
  moForm({
    tieuDe: id ? 'Sửa trang bio' : 'Thêm trang bio', giaTri: x,
    truong: [{ k: 'ten', nhan: 'Tên gọi', batBuoc: true, rong: true }, { k: 'ten_mien', nhan: 'Địa chỉ trang', loai: 'link', batBuoc: true, rong: true }, { k: 'trang_thai', nhan: 'Trạng thái', loai: 'chon', chon: ['Đang dùng', 'Ngừng dùng'] }],
    luu: (v) => {
      const l = linkSach(v.ten_mien);
      if (!l) throw new Error('Địa chỉ trang chưa đúng.');
      Kho.ghi([['Bio', id || taoId(), { ...layCot(v, x, 'Bio'), ten_mien: l, ...(id ? {} : { site_key: 'bio-' + [...crypto.getRandomValues(new Uint8Array(5))].map((b) => b.toString(16).padStart(2, '0')).join('') }) }]]);
      bao('Đã lưu trang bio');
    },
    xoa: id && (() => xoaMuc(x.ten, [['Bio', id]]))
  });
}
function formUtm(b) {
  const kq = h('div.rong');
  const gon = (t) => boDau(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const d = moForm({
    tieuDe: 'Link gắn mã theo kênh', moDau: 'Mỗi nơi đăng dùng một link riêng, app sẽ biết khách đến từ bài nào.', nutLuu: 'Copy link', giaTri: { nguon: 'Facebook' },
    truong: [{ k: 'nguon', nhan: 'Đăng ở đâu', loai: 'chon', chon: ['Facebook', 'TikTok', 'YouTube', 'Zalo', 'Threads', 'Instagram', 'Telegram', 'Khác'] }, { k: 'kieu', nhan: 'Loại nội dung', ds: ['Bài viết', 'Video', 'Link bio', 'Quảng cáo', 'Bình luận'] }, { k: 'dich', nhan: 'Tên chiến dịch hoặc bài đăng', rong: true, goiY: 'Ví dụ: video giải chấp 29-12' }],
    sauKhiVe: (than, v) => {
      than.append(kq);
      const ve_ = () => { v._link = linkSach(b.ten_mien).replace(/\/$/, '') + '/?utm_source=' + gon(v.nguon) + (v.kieu ? '&utm_medium=' + gon(v.kieu) : '') + (v.dich ? '&utm_campaign=' + gon(v.dich) : ''); kq.replaceChildren(h('code.ma', null, v._link)); };
      than.addEventListener('input', () => setTimeout(ve_, 0)); than.addEventListener('change', () => setTimeout(ve_, 0)); ve_();
    },
    luu: async (v) => { await chep(v._link, 'link'); }
  });
  return d;
}

/* ---------- Nhóm Zalo ---------- */
const LOAI_NHOM = ['Khách VIP', 'Kích sale', 'Cộng đồng'];
const loaiNhom = (ds) => [...LOAI_NHOM, ''].map((t) => [t || 'Chưa phân loại', ds.filter((n) => (LOAI_NHOM.includes(n.loai) ? n.loai : '') === t).sort((a, b) => Number(b.so_thanh_vien || 0) - Number(a.so_thanh_vien || 0))]).filter(([, d]) => d.length);
const TT_NHOM = ['Đang dùng', 'Đã đầy', 'Cần kiểm tra link', 'Ngừng dùng'];
const mauNhom = (t) => (t === 'Đã đầy' ? 'do' : t === 'Cần kiểm tra link' ? 'vang' : '');
const kenhCuaNhom = (id) => Kho.ds('KenhNhom').filter((k) => k.nhom_id === id && k.trang_thai !== 'Ngừng dùng');
const nickCuaKenh = (k) => { const n = k.tai_khoan_id && Kho.lay('TaiKhoan', k.tai_khoan_id); return n && !n.da_xoa ? n : null; };
const ntKenh = (k) => (nickCuaKenh(k) || k).nen_tang;
const tenK = (k) => { const n = nickCuaKenh(k); return n ? tenNick(n) : k.kenh; };
const tenKenh = (k) => [ntKenh(k), tenK(k), k.loai_noi_dung].filter(Boolean).join(', ');
let xemZalo = 'kenh';
MH.zalo = (id) => {
  if (id) return ctNhom(id);
  const nhom = xep(Kho.ds('NhomZalo'), (n) => n.ten_nhom);
  const kenh = Kho.ds('KenhNhom');
  const dauTrang = dau('Nhóm Zalo', nut('Thêm', () => (xemZalo === 'kenh' ? formKenh() : formNhom()), 'chinh', 'plus'));
  if (!nhom.length && !kenh.length) return [dauTrang, trong('Chưa có nhóm nào', 'Thêm nhóm Zalo và link mời, rồi ghi kênh nào đang dẫn vào nhóm đó.', nut('Thêm nhóm', () => formNhom(), 'chinh', 'plus'))];
  const chung = nhom.filter((n) => kenhCuaNhom(n.id).length > 1);
  const ktra = nhom.filter((n) => n.trang_thai === 'Cần kiểm tra link');
  const nt = [...new Set(kenh.map(ntKenh))];
  const roi = kenh.filter((k) => !nickCuaKenh(k) && k.nen_tang !== 'Web bio');
  return [dauTrang,
    h('div.thanh-2', { role: 'group', 'aria-label': 'Cách xem' }, [['kenh', 'Theo kênh'], ['nhom', 'Theo nhóm']].map(([k, t]) => h('button.vien-chon', { type: 'button', 'aria-pressed': String(xemZalo === k), onclick: () => { xemZalo = k; ve(); } }, t))),
    ktra.length > 0 && h('div.bao-dong', null, ic('triangle-alert'), h('div', null, h('b', null, ktra.length + ' nhóm cần kiểm tra link'), h('div', null, ktra.map((n, i) => [i ? ', ' : '', h('a', { href: '#/zalo/' + n.id }, n.ten_nhom)])))),
    chung.length > 0 && h('div.bao-dong.b-tin', null, ic('info'), h('div', null, h('b', null, chung.length + ' nhóm đang dùng cho nhiều kênh'), h('div', null, 'Với các nhóm này bạn không biết kênh nào kéo được người vào: ', chung.map((n, i) => [i ? ', ' : '', h('a', { href: '#/zalo/' + n.id }, n.ten_nhom + ' (' + kenhCuaNhom(n.id).length + ')')]), '.'))),
    xemZalo === 'kenh' && roi.length > 0 && Kho.ds('TaiKhoan').length > 0 && h('p.phu', { style: { 'margin-bottom': '4px' } }, roi.length + ' kênh chưa gắn với tài khoản nào. Bấm bút chì ở từng dòng để chọn.'),
    xemZalo === 'kenh'
      ? nt.map((p) => [h('h2.nhom-td', null, p, h('span', null, kenh.filter((k) => ntKenh(k) === p).length + ' kênh')), h('div.ds', null, kenh.filter((k) => ntKenh(k) === p).map((k) => {
        const n = k.nhom_id && Kho.lay('NhomZalo', k.nhom_id);
        const co = n && !n.da_xoa;
        return h('div.hang', null, logo(ntKenh(k)), h('div.giua', null, h('span.ten-h', null, [tenK(k), k.loai_noi_dung].filter(Boolean).join(', ')), co ? h('a.nho', { href: '#/zalo/' + n.id }, n.ten_nhom) : h('span.phu.nho', null, 'Chưa gắn nhóm'), !nickCuaKenh(k) && k.nen_tang !== 'Web bio' && h('span.phu.nho', null, 'Chưa gắn với tài khoản nào'), co && n.trang_thai !== 'Đang dùng' && h('span.cum-nhan', { style: { display: 'flex', 'margin-top': '4px' } }, h('span.nhan.' + mauNhom(n.trang_thai), null, n.trang_thai))),
          h('div.phai', null, co && n.link && nutIc('copy', 'Copy link ' + n.ten_nhom, () => chep(n.link, 'link nhóm')), co && n.link && nutIc('qr-code', 'Mã QR ' + n.ten_nhom, () => hopQr(n)), nutIc('pencil', 'Sửa kênh ' + tenKenh(k), () => formKenh(k.id))));
      }))])
      : loaiNhom(nhom).map(([t, ds]) => [h('h2.nhom-td', null, t, h('span', null, ds.length + ' nhóm, ' + kieuSoTron(ds.reduce((a, n) => a + Number(n.so_thanh_vien || 0), 0)) + ' thành viên')), h('div.ds', null, ds.map((n) => h('a.hang', { href: '#/zalo/' + n.id }, h('span.giua', null, h('span.ten-h', null, n.ten_nhom), h('span.phu.nho', null, (n.so_thanh_vien ? kieuSoTron(Number(n.so_thanh_vien)) + ' thành viên, ' : '') + (kenhCuaNhom(n.id).length ? kenhCuaNhom(n.id).length + ' kênh dẫn vào' : 'chưa có kênh dẫn vào'))), n.trang_thai !== 'Đang dùng' && h('span.nhan.' + (mauNhom(n.trang_thai) || 'xam'), null, n.trang_thai), ic('chevron-right'))))])];
};
function ctNhom(id) {
  const n = Kho.lay('NhomZalo', id);
  if (!n || n.da_xoa) return khongThay('#/zalo');
  const k = kenhCuaNhom(id);
  return [quayLai('#/zalo', n.ten_nhom, nutIc('pencil', 'Sửa nhóm', () => formNhom(id))),
    h('p.phu', { style: { 'margin-bottom': '12px' } }, [n.loai || 'Chưa phân loại', n.so_thanh_vien && kieuSoTron(Number(n.so_thanh_vien)) + ' thành viên'].filter(Boolean).join(', ')),
    n.trang_thai !== 'Đang dùng' && h('div.bao-dong' + (n.trang_thai === 'Đã đầy' ? '.b-do' : ''), null, ic('triangle-alert'), h('div', null, h('b', null, n.trang_thai), n.ghi_chu && h('div', null, n.ghi_chu), h('div.hang-nut', null, n.trang_thai === 'Cần kiểm tra link' && nut('Link đã đúng', () => { Kho.ghi([['NhomZalo', id, { trang_thai: 'Đang dùng' }]]); bao('Đã xác nhận link'); }, 'chinh', 'check'), k.length > 0 && n.trang_thai !== 'Cần kiểm tra link' && nut('Đổi sang nhóm khác', () => formDoiNhom(id), 'chinh', 'replace')))),
    h('div.luoi2', null,
      h('div', null, khoi('Kênh dẫn vào nhóm này', nut('Thêm kênh', () => formKenh(null, { nhom_id: id }), '', 'plus'),
        k.length ? h('div.ds', null, k.map((x) => h('div.hang', null, logo(ntKenh(x)), h('div.giua', null, nickCuaKenh(x) ? h('a.ten-h', { href: '#/tai-khoan/' + x.tai_khoan_id }, tenK(x)) : h('span.ten-h', null, tenK(x)), h('span.phu.nho', null, [ntKenh(x), x.loai_noi_dung].filter(Boolean).join(', '))), nutIc('pencil', 'Sửa kênh', () => formKenh(x.id))))) : h('div.the', null, h('p.phu', null, 'Chưa có kênh nào.')),
        k.length > 0 && h('div.hang-nut', { style: { 'margin-top': '10px' } }, nut(k.length > 1 ? 'Đổi cả ' + k.length + ' kênh sang nhóm khác' : 'Đổi kênh này sang nhóm khác', () => formDoiNhom(id), '', 'replace')))),
      h('div', null, khoi('Link mời', null, n.link ? h('div.the.qr-khung', null, veQr(n.link), h('code.ma', null, n.link), h('div.hang-nut', null, nut('Copy link', () => chep(n.link, 'link nhóm'), 'chinh', 'copy'), h('a.nut', { href: linkSach(n.link), target: '_blank', rel: 'noopener noreferrer' }, ic('external-link'), 'Mở nhóm'), !window.CHI_DUNG_THU && nut('Tải QR', () => taiQr(n), '', 'download'))) : h('div.the', null, h('p.phu', { style: { 'margin-bottom': '10px' } }, 'Chưa có link mời.'), nut('Thêm link', () => formNhom(id), 'chinh'))),
        n.ghi_chu && n.trang_thai === 'Đang dùng' && khoi('Ghi chú', null, h('div.the', null, n.ghi_chu))))];
}
function formNhom(id) {
  const x = id ? Kho.lay('NhomZalo', id) : { trang_thai: 'Đang dùng' };
  moForm({
    tieuDe: id ? 'Sửa nhóm Zalo' : 'Thêm nhóm Zalo', giaTri: x,
    truong: [{ k: 'ten_nhom', nhan: 'Tên nhóm', batBuoc: true, rong: true }, { k: 'loai', nhan: 'Loại nhóm', loai: 'chon', chon: [['', 'Chưa phân loại'], ...LOAI_NHOM.map((t) => [t, t])] }, { k: 'link', nhan: 'Link mời', loai: 'link', rong: true, goiY: 'Dạng https://zalo.me/g/…' }, { k: 'trang_thai', nhan: 'Trạng thái', loai: 'chon', chon: TT_NHOM }, { k: 'so_thanh_vien', nhan: 'Số thành viên', loai: 'so' }, { k: 'ghi_chu', nhan: 'Ghi chú', loai: 'dai' }],
    luu: (v) => {
      const l = linkSach(v.link);
      if (v.link && !/^https:\/\/([\w-]+\.)?zalo\.me\//.test(l)) throw new Error('Link nhóm Zalo phải bắt đầu bằng https://zalo.me/');
      const trung = l && Kho.ds('NhomZalo').find((n) => n.id !== id && linkSach(n.link) === l);
      if (trung) throw new Error('Link này đang là của "' + trung.ten_nhom + '".');
      const moi = id || taoId();
      Kho.ghi([['NhomZalo', moi, { ...layCot(v, x, 'NhomZalo'), link: l }]]);
      bao('Đã lưu nhóm');
      if (!id) di('#/zalo/' + moi);
    },
    xoa: id && (() => xoaMuc('nhóm ' + x.ten_nhom, [['NhomZalo', id]], () => di('#/zalo')))
  });
}
const chonNhom = () => xep(Kho.ds('NhomZalo'), (n) => n.ten_nhom).map((n) => [n.id, n.ten_nhom + (n.trang_thai !== 'Đang dùng' ? ' (' + n.trang_thai.toLowerCase() + ')' : '')]);
function formKenh(id, san = {}) {
  const x = id ? Kho.lay('KenhNhom', id) : { trang_thai: 'Đang dùng', ...san };
  const co = (k) => [...new Set(Kho.ds('KenhNhom').map((y) => y[k]).filter(Boolean))];
  const nick = xep(Kho.ds('TaiKhoan').filter((n) => nhomLon(n) === 'kenh'), (n) => n.nen_tang + tenNick(n)).map((n) => [n.id, n.nen_tang + ': ' + tenNick(n) + (n.link ? ' (' + tenLink(n.link).slice(0, 34) + ')' : '')]);
  moForm({
    tieuDe: id ? 'Sửa kênh dẫn vào nhóm' : 'Gắn kênh với nhóm Zalo', giaTri: x,
    truong: [
      { k: 'tai_khoan_id', nhan: 'Kênh', loai: 'chon', rong: true, chon: [['', 'Kênh khác (tự nhập tên bên dưới)'], ...nick] },
      { k: 'nhom_id', nhan: 'Dẫn vào nhóm', loai: 'chon', rong: true, chon: [['', 'Chưa gắn nhóm'], ...chonNhom()] },
      { k: 'loai_noi_dung', nhan: 'Loại nội dung', ds: [...new Set(['Bài viết', 'Video ngắn', 'Video dài', 'Quảng cáo', ...co('loai_noi_dung')])], goiY: 'Để trống nếu cả kênh dùng chung một nhóm.' },
      { k: 'trang_thai', nhan: 'Trạng thái', loai: 'chon', chon: ['Đang dùng', 'Ngừng dùng'] },
      { nhom: 'Tên kênh tự nhập', mo: !!id && !x.tai_khoan_id, truong: [
        { k: 'nen_tang', nhan: 'Nền tảng', ds: [...new Set(['Facebook', 'TikTok', 'YouTube', 'Zalo', 'Threads', 'Instagram', 'Web bio', ...co('nen_tang')])] },
        { k: 'kenh', nhan: 'Trang hoặc nick', ds: co('kenh') }] }],
    luu: (v) => {
      const n = v.tai_khoan_id && Kho.lay('TaiKhoan', v.tai_khoan_id);
      if (!n && (!String(v.nen_tang || '').trim() || !String(v.kenh || '').trim())) throw new Error('Hãy chọn kênh, hoặc tự nhập nền tảng và tên.');
      Kho.ghi([['KenhNhom', id || taoId(), { ...layCot(v, x, 'KenhNhom'), ...(n ? { nen_tang: n.nen_tang, kenh: tenNick(n) } : {}) }]]);
      bao('Đã lưu');
    },
    xoa: id && (() => xoaMuc('kênh ' + tenKenh(x), [['KenhNhom', id]]))
  });
}
function formDoiNhom(id) {
  const k = kenhCuaNhom(id);
  const khac = chonNhom().filter(([m]) => m !== id);
  if (!khac.length) return bao('Chưa có nhóm nào khác để đổi sang.');
  moForm({
    tieuDe: 'Đổi nhóm cho ' + k.length + ' kênh', moDau: 'App chỉ đổi trong danh mục. Bạn vẫn cần sửa link ở từng nơi đã đăng: ' + k.map(tenKenh).join('; ') + '.', nutLuu: 'Đổi nhóm',
    truong: [{ k: 'moi', nhan: 'Nhóm thay thế', loai: 'chon', chon: khac, rong: true }, { k: 'ngung', nhan: 'Đánh dấu nhóm cũ là ngừng dùng', loai: 'tich', rong: true }],
    luu: (v) => {
      const cu = Object.fromEntries(k.map((x) => [x.id, x.nhom_id]));
      Kho.ghi([...k.map((x) => ['KenhNhom', x.id, { nhom_id: v.moi }]), ...(v.ngung === '1' ? [['NhomZalo', id, { trang_thai: 'Ngừng dùng' }]] : [])]);
      bao('Đã đổi ' + Object.keys(cu).length + ' kênh');
      di('#/zalo/' + v.moi);
    }
  });
}
function maTranQr(chu) {
  const q = qrcode(0, 'M');
  q.addData(chu);
  q.make();
  return q;
}
function veQr(chu) {
  const q = maTranQr(chu);
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return s('svg', { class: 'qr', viewBox: `0 0 ${n + 8} ${n + 8}`, role: 'img', 'aria-label': 'Mã QR của ' + chu, 'shape-rendering': 'crispEdges' }, s('rect', { width: n + 8, height: n + 8, fill: '#fff' }), s('path', { d, fill: '#000' }));
}
const hopQr = (n) => hopThoai(n.ten_nhom, h('div.qr-khung', null, veQr(n.link), h('code.ma', null, n.link)), [nut('Copy link', () => chep(n.link, 'link nhóm')), !window.CHI_DUNG_THU && nut('Tải QR', () => taiQr(n), 'chinh', 'download')]);
function taiQr(n) {
  const q = maTranQr(n.link);
  const m = q.getModuleCount();
  const o = 16;
  const c = h('canvas', { width: (m + 8) * o, height: (m + 8) * o });
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#000';
  for (let y = 0; y < m; y += 1) for (let x = 0; x < m; x += 1) if (q.isDark(y, x)) g.fillRect((x + 4) * o, (y + 4) * o, o, o);
  c.toBlob((b) => {
    const u = URL.createObjectURL(b);
    const a = h('a', { href: u, download: 'QR ' + n.ten_nhom.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() + '.png' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  });
}

/* ---------- Nhập từ Sheet cũ ---------- */
let nhap = null;
const TEN_COT = { nen_tang: 'Nền tảng', thiet_bi: 'Thiết bị', ten: 'Tên', username: 'Tên đăng nhập', mat_khau: 'Mật khẩu', link: 'Link', ghi_chu: 'Ghi chú' };
MH.nhap = () => {
  const dauTrang = quayLai('#/them', 'Nhập từ Sheet cũ');
  if (!nhap) {
    const o = h('textarea.nhap', { placeholder: 'Dán vào đây…', 'aria-label': 'Dữ liệu dán từ Google Sheet', style: { 'min-height': '160px' }, spellcheck: 'false' });
    const doc = (chu) => {
      const bang = tachBang(chu).filter((d) => d.some(Boolean));
      if (bang.length < 2) return bao('Cần ít nhất dòng tiêu đề và một dòng dữ liệu.');
      const nc = nhanCot(bang);
      if (nc.dong < 0) return bao('Không thấy dòng tiêu đề. Hãy copy cả dòng có chữ Nền tảng, Mật khẩu.', 6000);
      nhap = { dong: bang.slice(nc.dong + 1), tieuDe: bang[nc.dong], cot: nc.cot, dien: true, taoSim: true, ghiChuKet: true };
      ve();
    };
    const tep = h('input.an', { type: 'file', accept: '.csv,.tsv,.txt,text/csv', id: 'tep-csv', onchange: async () => { if (tep.files[0]) doc(await tep.files[0].text()); } });
    return [dauTrang,
      h('ol.buoc', { style: { 'margin-bottom': '18px' } }, h('li', null, 'Mở Google Sheet cũ, tab "Danh mục TT đăng nhập".'), h('li', null, 'Bấm Ctrl+A (Mac: Cmd+A) rồi copy.'), h('li', null, 'Dán vào ô bên dưới. Bạn xem lại trước khi lưu.')),
      h('div.o', null, o),
      h('div.hang-nut', { style: { margin: '12px 0 20px' } }, nut('Đọc dữ liệu', () => doc(o.value), 'chinh'), h('label.nut', { for: 'tep-csv' }, ic('upload'), 'Hoặc chọn file CSV'), tep),
      h('p.phu', null, 'Mật khẩu được mã hóa ngay trên máy này. Google Sheet mới chỉ nhận bản đã mã hóa.')];
  }
  const kq = chuanBiNhap();
  const chonCot = (k) => {
    const c = h('select.nhap', { 'aria-label': 'Cột ' + TEN_COT[k], onchange: () => { if (c.value === '') delete nhap.cot[k]; else nhap.cot[k] = Number(c.value); ve(); } }, h('option', { value: '' }, 'Bỏ qua'), nhap.tieuDe.map((t, i) => h('option', { value: String(i) }, t || 'Cột ' + (i + 1))));
    c.value = k in nhap.cot ? String(nhap.cot[k]) : '';
    return h('div.o', null, h('span.nhan-o', null, TEN_COT[k]), c);
  };
  const tich = (k, chu) => { const i = h('input', { type: 'checkbox', checked: nhap[k], onchange: () => { nhap[k] = i.checked; ve(); } }); return h('label.tich', null, i, chu); };
  return [dauTrang,
    h('div.bao-dong.b-tin', null, ic('info'), h('div', null, h('b', null, kq.nick.length || kq.them.length ? tieuNhap(kq, 'Sẽ ') : 'Không có gì mới để nhập'), h('div', null, [kq.may.length && kq.may.length + ' thiết bị mới', kq.sim.length && kq.sim.length + ' SIM mới', kq.coMk && kq.coMk + ' mật khẩu vào két', kq.them.length > 0 && kq.them.length + ' tài khoản có sẵn được thêm mật khẩu', kq.trung && 'gộp ' + kq.trung + ' dòng trùng tài khoản', kq.bo && 'bỏ qua ' + kq.bo + ' dòng trống'].filter(Boolean).join(', ') || 'Xem lại bảng bên dưới.'))),
    khoi('Ghép cột', null, h('div.the.ht-luoi', null, Object.keys(TEN_COT).map(chonCot))),
    khoi('Tùy chọn', null, h('div.the', null, tich('dien', 'Ô Thiết bị, Nền tảng để trống thì lấy theo dòng trên (do gộp ô)'), tich('taoSim', 'Tên đăng nhập là số điện thoại thì tạo SIM và gắn vào'), tich('ghiChuKet', 'Cất cột Ghi chú vào két (nên bật nếu ghi chú có mã khôi phục)'))),
    kq.nick.length > 0 && khoi('Xem trước', null, h('div.cuon', { tabindex: '0', role: 'region', 'aria-label': 'Xem trước dữ liệu' }, h('table', null, h('thead', null, h('tr', null, ['Nền tảng', 'Tên', 'Tên đăng nhập', 'Mật khẩu', 'Thiết bị'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, kq.nick.slice(0, 50).map((n) => h('tr', null, h('td', null, n.nen_tang), h('td', null, n.ten_hien_thi), h('td', null, n.username), h('td', null, n.mk ? '••••••' : 'Không có'), h('td', null, n.may)))))),
    kq.nick.length > 50 && h('p.phu', null, 'và ' + (kq.nick.length - 50) + ' dòng nữa')),
    h('div.hang-nut', { style: { 'margin-top': '20px' } }, (kq.nick.length > 0 || kq.them.length > 0) && nut(tieuNhap(kq), chayNhap, 'chinh'), nut('Chọn dữ liệu khác', () => { nhap = null; ve(); }))];
};
/** Đưa link về một dạng chung để so hai link có cùng một trang không. */
function khoaLink(l) {
  let g = linkGon(l).toLowerCase().normalize('NFC').replace(/^(m|web|mbasic)\.facebook/, 'facebook').replace(/^threads\.net/, 'threads.com');
  const id = g.match(/^facebook\.com\/(?:profile\.php\?(?:.*&)?id=|people\/[^/]+\/)(\d+)/);
  if (id) return 'fb|' + id[1];
  g = g.replace(/[?#].*$/, '').replace(/\/$/, '');
  // Link chung như youtube.com/feed/you không chỉ ra kênh nào.
  return !g.includes('/') || /^youtube\.com\/(feed|account|channel_switcher)|^studio\./.test(g) ? '' : g;
}
/** Tìm tài khoản đã có ứng với một dòng: ưu tiên link, rồi tên đăng nhập, cuối cùng mới tới tên (chỉ khi không thể nhầm). */
function timNickTrung(ds, r) {
  const kl = khoaLink(r.link);
  const cung = ds.filter((n) => boDau(n.nen_tang) === boDau(r.nen_tang));
  const theoLink = kl && cung.find((n) => khoaLink(n.link) === kl);
  if (theoLink) return theoLink;
  const khongTraiLink = cung.filter((n) => !kl || !khoaLink(n.link));
  const u = boDau(r.username).replace(/^@/, '');
  const theoTen = u && khongTraiLink.filter((n) => [n.username, soCuaNick(n), n.email_lien_ket, n.so].some((x) => x && boDau(x).replace(/^@/, '') === u));
  if (theoTen && theoTen.length === 1) return theoTen[0];
  if (theoTen && theoTen.length > 1) return theoTen.find((n) => boDau(n.ten_hien_thi) === boDau(r.ten_hien_thi)) || null;
  const t = boDau(r.ten_hien_thi);
  const cungTen = t ? khongTraiLink.filter((n) => boDau(n.ten_hien_thi) === t && (!u || !n.username)) : [];
  return cungTen.length === 1 && cung.filter((n) => boDau(n.ten_hien_thi) === t).length === 1 ? cungTen[0] : null;
}
const tieuNhap = (kq, truoc = '') => { const c = truoc + (kq.nick.length ? 'nhập ' + kq.nick.length + ' tài khoản' : 'cất ' + kq.them.length + ' mật khẩu vào két'); return c[0].toUpperCase() + c.slice(1); };
function chuanBiNhap() {
  const { cot, dong } = nhap;
  const o = (d, k) => (k in cot ? (d[cot[k]] || '').trim() : '');
  const kq = { nick: [], may: [], sim: [], them: [], coMk: 0, trung: 0, bo: 0 };
  const themMk = new Map();
  let truoc = { thiet_bi: '', nen_tang: '' };
  const daCo = Kho.ds('TaiKhoan');
  const mayCo = new Set(Kho.ds('ThietBi').map((x) => boDau(x.ten)));
  const simCo = new Set(Kho.ds('SIM').map((x) => x.so));
  dong.forEach((d) => {
    let may = o(d, 'thiet_bi');
    let nt = o(d, 'nen_tang');
    if (nhap.dien) {
      may = may || truoc.thiet_bi;
      nt = nt || truoc.nen_tang;
    }
    truoc = { thiet_bi: may, nen_tang: nt };
    const u = o(d, 'username');
    const t = o(d, 'ten');
    const mk = o(d, 'mat_khau');
    if (!u && !t && !mk && !o(d, 'link')) { kq.bo += 1; return; }
    nt = chuanNenTang(nt) || 'Khác';
    const so = laSoVN(u) ? soSach(u) : '';
    const username = so || u;
    const ten = t || (u ? '' : nt);
    may = may.replace(/\s+/g, ' ');
    const r = { nen_tang: nt, ten_hien_thi: ten, username, mk, link: linkSach(o(d, 'link')), ghi_chu: o(d, 'ghi_chu'), may, so, email_lien_ket: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u) ? u.toLowerCase() : '' };
    // Cùng một tài khoản ghi ở nhiều dòng (nhiều máy): gộp lại, chỉ lấy thêm mật khẩu còn thiếu.
    const moi = timNickTrung(kq.nick, r);
    if (moi) {
      kq.trung += 1;
      if (mk && !moi.mk) { moi.mk = mk; kq.coMk += 1; } else if (mk && mk !== moi.mk && !moi.khac.includes(mk)) moi.khac.push(mk);
      if (may && !moi.mays.some((x) => boDau(x) === boDau(may))) { moi.mays.push(may); if (!mayCo.has(boDau(may))) { mayCo.add(boDau(may)); kq.may.push(may); } }
      return;
    }
    const cu = timNickTrung(daCo, r);
    if (cu) {
      kq.trung += 1;
      const k = Kho.lay('Ket', cu.id);
      if (!mk || (k && k.ciphertext && !k.da_xoa)) return;
      const c = themMk.get(cu.id);
      if (!c) { themMk.set(cu.id, { id: cu.id, mk, khac: [] }); kq.coMk += 1; } else if (c.mk !== mk && !c.khac.includes(mk)) c.khac.push(mk);
      return;
    }
    if (may && !mayCo.has(boDau(may))) { mayCo.add(boDau(may)); kq.may.push(may); }
    if (so && nhap.taoSim && !simCo.has(so)) { simCo.add(so); kq.sim.push(so); }
    if (mk) kq.coMk += 1;
    kq.nick.push({ ...r, mays: may ? [may] : [], khac: [] });
  });
  kq.them = [...themMk.values()];
  return kq;
}
/** Hai dòng của cùng tài khoản ghi mật khẩu khác nhau: giữ cả hai để bạn tự thử. */
const chuKhac = (ds) => (ds.length ? 'Sheet cũ còn ghi mật khẩu khác: ' + ds.join(' ; ') : '');
async function chayNhap() {
  const kq = chuanBiNhap();
  if (!kq.nick.length && !kq.them.length) return bao('Không có tài khoản hay mật khẩu mới để nhập.');
  const canMa = kq.them.length > 0 || kq.nick.some((n) => n.mk || (nhap.ghiChuKet && n.ghi_chu));
  if (canMa && !(await canKet())) return bao('Cần mở két để cất mật khẩu.');
  const ds = [];
  const maMay = new Map(Kho.ds('ThietBi').map((x) => [boDau(x.ten), x.id]));
  const maSim = new Map(Kho.ds('SIM').map((x) => [x.so, x.id]));
  kq.may.forEach((t) => {
    const id = taoId();
    const b = boDau(t);
    maMay.set(b, id);
    ds.push(['ThietBi', id, { ten: t, loai: /iphone|\bip\b/.test(b) ? 'iPhone' : /samsung|\bss\b|galaxy/.test(b) ? 'Samsung' : /mac/.test(b) ? 'Mac' : /win|laptop|pc|may tinh/.test(b) ? 'Windows' : 'Máy phụ' }]);
  });
  kq.sim.forEach((so) => { const id = taoId(); maSim.set(so, id); ds.push(['SIM', id, { so, trang_thai: 'Hoạt động', muc_quan_trong: 'Thường' }]); });
  for (const n of kq.nick) {
    const id = taoId();
    const ketGhiChu = nhap.ghiChuKet && n.ghi_chu;
    ds.push(['TaiKhoan', id, { nen_tang: n.nen_tang, ten_hien_thi: n.ten_hien_thi, username: n.username, link: n.link, sim_id: (n.so && maSim.get(n.so)) || '', email_lien_ket: n.email_lien_ket, trang_thai: 'Hoạt động', ghi_chu: ketGhiChu ? '' : n.ghi_chu }]);
    n.mays.forEach((m) => ds.push(['TaiKhoan_ThietBi', taoId(), { tai_khoan_id: id, thiet_bi_id: maMay.get(boDau(m)), trinh_duyet_profile: '' }]));
    if (n.mk || ketGhiChu) ds.push(['Ket', id, await Ket.maHoa(id, { mat_khau: n.mk, ma_khoi_phuc: '', ghi_chu_bi_mat: [ketGhiChu && n.ghi_chu, chuKhac(n.khac)].filter(Boolean).join('\n') })]);
  }
  for (const x of kq.them) ds.push(['Ket', x.id, await Ket.maHoa(x.id, { mat_khau: x.mk, ma_khoi_phuc: '', ghi_chu_bi_mat: chuKhac(x.khac) })]);
  // Đặt sẵn mã link bio cho từng kênh mới, bảo đảm không trùng nhau.
  const maCo = new Set(Kho.ds('TaiKhoan').map((n) => n.ma_bio));
  ds.filter((d) => d[0] === 'TaiKhoan' && nhomLon(d[2]) === 'kenh').forEach((d) => { d[2].ma_bio = taoMaBio(d[2], maCo); maCo.add(d[2].ma_bio); });
  Kho.ghi(ds);
  nhap = null;
  if (Ket.dangMo) kiemKet = await Ket.kiemTra();
  // Đổi trang sẽ đóng mọi hộp thoại, nên chờ đổi xong mới mở lời nhắc.
  await new Promise((ok) => { addEventListener('hashchange', ok, { once: true }); di('#/tai-khoan'); });
  hopThoai(tieuNhap(kq, 'Đã '), [
    h('p', null, 'Còn việc quan trọng: Sheet cũ vẫn chứa mật khẩu chưa mã hóa, kể cả trong lịch sử phiên bản.'),
    h('ol.buoc', null, h('li', null, 'Chờ dòng "Đã đồng bộ" hiện ở menu, rồi mở thử vài mật khẩu trong app để chắc chắn đã đúng.'), h('li', null, 'Xóa hẳn file Sheet cũ, sau đó xóa cả trong Thùng rác của Google Drive.'), h('li', null, 'Đổi mật khẩu các tài khoản quan trọng, vì Sheet cũ từng mở công khai.'))]);
}

/* ---------- Hồ sơ tài khoản trên Google Sheet ---------- */
let ketQuaHoSo = null;
MH['ho-so'] = () => {
  const o = h('div', null, h('div.the', null, h('p.phu', null, 'Đang kiểm tra…')));
  const chay = async (b, viec, dang) => {
    b.disabled = true;
    const cu = b.lastChild.textContent;
    b.lastChild.textContent = dang;
    try {
      await Kho.dongBo();
      const r = await goiApi(viec);
      ketQuaHoSo = viec === 'nap_phieu' ? r : r.nap;
      await Kho.dongBo();
      bao(viec === 'nap_phieu' ? 'Đã nạp hồ sơ' : 'Đã làm mới hồ sơ');
      ve();
    } catch (e) { bao(e.message, 6000); b.disabled = false; b.lastChild.textContent = cu; }
  };
  goiApi('tinh_trang').then((t) => {
    o.replaceChildren();
    const nutTao = nut(t.phieu ? 'Làm mới hồ sơ' : 'Tạo hồ sơ', () => chay(nutTao, 'tao_phieu', 'Đang làm, khoảng 1 phút…'), t.phieu ? '' : 'chinh', 'refresh-cw');
    const nutNap = nut('Nạp hồ sơ vào app', () => chay(nutNap, 'nap_phieu', 'Đang nạp…'), 'chinh', 'download');
    them(o, [
      ketQuaHoSo && h('div.bao-dong.' + (ketQuaHoSo.luu_y.length ? 'b-vang' : 'b-tin'), { style: { 'margin-bottom': '16px' } }, ic('info'), h('div', null, h('b', null, 'Đã sửa ' + ketQuaHoSo.sua + ', thêm ' + ketQuaHoSo.them + ' mục từ hồ sơ'), ketQuaHoSo.luu_y.map((x) => h('div', null, x)))),
      h('div.the', null, h('ol.buoc', null, h('li', null, 'Mở hồ sơ và điền các ô màu vàng.'), h('li', null, 'Quay lại đây bấm "Nạp hồ sơ vào app". Ô để trống không làm mất dữ liệu đang có.'), h('li', null, 'Mật khẩu không ghi vào hồ sơ. Điền ở mục Điền mật khẩu nhanh.')),
        h('div.hang-nut', { style: { 'margin-top': '14px' } }, t.phieu && h('a.nut', { href: t.phieu, target: '_blank', rel: 'noopener noreferrer' }, ic('external-link'), 'Mở hồ sơ'), t.phieu && nutNap, nutTao)),
      khoi('Mật khẩu', null, h('div.ds', null, hangDi('#/mat-khau', 'key-round', 'Điền mật khẩu nhanh', nickChuaMk().length + ' tài khoản chưa có mật khẩu trong két'), hangDi('#/nhap', 'upload', 'Nhập từ Sheet cũ', 'Dán cả bảng danh mục đăng nhập')))]);
  }).catch((e) => { o.replaceChildren(h('div.the', null, h('p', null, e.message))); });
  return [quayLai('#/them', 'Hồ sơ tài khoản'), o];
};

/* ---------- Điền mật khẩu nhanh ---------- */
// Chỉ nằm trong bộ nhớ của trang này, xóa ngay khi cất xong hoặc rời trang.
let mkNhanh = null;
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/mat-khau')) mkNhanh = null; });
MH['mat-khau'] = () => {
  mkNhanh = mkNhanh || { gt: {}, them: {}, roi: [], dan: false };
  const ds = nickChuaMk();
  const td = quayLai('#/ho-so', 'Điền mật khẩu nhanh');
  if (!ds.length) return [td, trong('Đã đủ mật khẩu', 'Mọi tài khoản đang dùng đều có mật khẩu trong két.', h('a.nut', { href: '#/ket' }, 'Mở két'))];
  const gan = (n, m) => {
    const t = mkNhanh.them[n.id] = mkNhanh.them[n.id] || { mk: [], ma: [], dn: [] };
    m.mk.forEach((x) => !t.mk.includes(x) && t.mk.push(x));
    t.ma.push(...m.ma.filter((x) => !t.ma.includes(x)));
    t.dn.push(...m.dn.filter((x) => !t.dn.includes(x) && ![n.username, soCuaNick(n), n.email_lien_ket].some((v) => v && gonDn(v) === gonDn(x))));
    if (!mkNhanh.gt[n.id] && t.mk.length) mkNhanh.gt[n.id] = t.mk[0];
  };
  const oDan = h('textarea.nhap', { 'aria-label': 'Ghi chép mật khẩu', placeholder: 'Dán ghi chép mật khẩu của bạn vào đây…', spellcheck: 'false', autocomplete: 'off', style: { 'min-height': '130px' } });
  const ghep = () => {
    const tat = Kho.ds('TaiKhoan');
    const biet = new Set(tat.flatMap((n) => [n.username, (linkSach(n.link) || '').replace(/\/$/, '').split('/').pop()]).filter((x) => x && x.length > 3).map((x) => gonDn(x)));
    const muc = docGhiChep(oDan.value, (x) => biet.has(gonDn(x)));
    if (!muc.length) return bao('Chưa thấy mật khẩu nào trong phần vừa dán.');
    mkNhanh.roi = [];
    let so = 0;
    muc.forEach((m) => {
      const n = timNickGhiChep(m, tat, soCuaNick);
      if (n && ds.includes(n)) { gan(n, m); so += 1; } else if (!n) mkNhanh.roi.push(m);
    });
    oDan.value = '';
    mkNhanh.dan = true;
    bao('Đã ghép ' + so + ' mục, ' + mkNhanh.roi.length + ' mục cần bạn chọn');
    ve();
  };
  const coGi = (n) => !!mkNhanh.gt[n.id] || ((mkNhanh.them[n.id] || { ma: [] }).ma.length > 0);
  const demNut = h('span');
  const veDem = () => { const k = ds.filter(coGi).length; demNut.textContent = k ? 'Cất ' + k + ' mật khẩu vào két' : 'Chưa điền mật khẩu nào'; nutCat.disabled = !k; nutCat.hidden = !k; };
  const nutCat = h('button.nut.chinh', { type: 'button', onclick: async () => {
    const chon = ds.filter(coGi);
    const giu = mkNhanh;
    if (!(await canKet())) return bao('Cần mở két để cất mật khẩu.');
    nutCat.disabled = true;
    const ghi = [];
    for (const n of chon) {
      const t = giu.them[n.id] || { mk: [], ma: [], dn: [] };
      const mk = giu.gt[n.id] || '';
      const khac = t.mk.filter((x) => x !== mk);
      ghi.push(['Ket', n.id, await Ket.maHoa(n.id, { mat_khau: mk, ma_khoi_phuc: t.ma.join('\n'), ghi_chu_bi_mat: [t.dn.length && 'Tên đăng nhập đầy đủ: ' + t.dn.join(' ; '), khac.length && 'Mật khẩu khác trong ghi chép: ' + khac.join(' ; ')].filter(Boolean).join('\n') })]);
    }
    Kho.ghi(ghi);
    chon.forEach((n) => { delete giu.gt[n.id]; delete giu.them[n.id]; });
    mkNhanh = giu;
    if (Ket.dangMo) kiemKet = await Ket.kiemTra();
    bao('Đã cất ' + chon.length + ' mật khẩu vào két');
    ve();
  } }, ic('lock'), demNut);
  const dongNick = (n) => {
    const t = mkNhanh.them[n.id];
    const i = h('input.nhap', { type: 'password', autocomplete: 'new-password', spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'Mật khẩu của ' + tenNick(n), value: mkNhanh.gt[n.id] || '', oninput: () => { mkNhanh.gt[n.id] = i.value; veDem(); } });
    const mat = nutIc('eye', 'Hiện mật khẩu của ' + tenNick(n), () => { const hien = i.type === 'password'; i.type = hien ? 'text' : 'password'; mat.replaceChildren(ic(hien ? 'eye-off' : 'eye')); });
    const khac = t && t.mk.length > 1 && h('button.nut-chu', { type: 'button', onclick: () => { const v = t.mk[(t.mk.indexOf(i.value) + 1) % t.mk.length]; i.value = v; mkNhanh.gt[n.id] = v; khac.textContent = chuKhacMk(); veDem(); } });
    const chuKhacMk = () => 'Mật khẩu ' + (t.mk.indexOf(i.value) + 1 || '?') + '/' + t.mk.length + ', đổi';
    if (khac) khac.textContent = chuKhacMk();
    const so = soCuaNick(n);
    return h('div.hang.hang-mk', null, logo(n.nen_tang), h('div.giua', null, h('span.ten-h', null, tenNick(n)), h('span.phu.nho', null, [n.nen_tang, n.username || (so && kieuSo(so)) || n.email_lien_ket].filter(Boolean).join(', ')), t && t.ma.length > 0 && h('span.phu.nho', null, 'Kèm ' + t.ma.length + ' mã khôi phục')), h('div.o-mk', null, i, mat, khac));
  };
  const chonNick = (m, k) => {
    const s = h('select.nhap', { 'aria-label': 'Mục ' + (k + 1) + ' thuộc tài khoản nào', onchange: () => { const n = Kho.lay('TaiKhoan', s.value); if (!n) return; gan(n, m); mkNhanh.roi.splice(k, 1); ve(); } }, h('option', { value: '' }, 'Chọn tài khoản'), xep(ds, (n) => n.nen_tang + tenNick(n)).map((n) => h('option', { value: n.id }, n.nen_tang + ': ' + tenNick(n))));
    return h('div.hang.hang-mk', null, h('div.giua', null, h('span.ten-h', null, [m.nt || 'Chưa rõ nền tảng', m.ten].filter(Boolean).join(', ')), h('span.phu.nho', null, (m.dn.join(', ') || 'Không ghi tên đăng nhập') + '. ' + m.mk.length + ' mật khẩu')), h('div.o-mk', null, s, nutIc('x', 'Bỏ mục này', () => { mkNhanh.roi.splice(k, 1); ve(); })));
  };
  veDem();
  const oNut = h('div.thanh-cat', null, nutCat);
  return [td,
    h('div.the', null, h('p', { style: { 'margin-bottom': '10px' } }, 'Dán cả ghi chép vào đây, app tự ghép mật khẩu với từng tài khoản. Bạn xem lại rồi mới cất. Mọi thứ xử lý ngay trên máy này.'), oDan, h('div.hang-nut', { style: { 'margin-top': '10px' } }, nut('Ghép tự động', ghep, 'chinh'))),
    mkNhanh.roi.length > 0 && khoi('Cần bạn chọn', null, h('div.ds', null, mkNhanh.roi.map(chonNick))),
    Object.entries(TEN_NHOM_LON).map(([k, t]) => { const x = xep(ds.filter((n) => nhomLon(n) === k), (n) => (mkNhanh.them[n.id] ? '0' : '1') + n.nen_tang + tenNick(n)); return x.length > 0 && khoi(t, h('span.phu', null, x.length + ' tài khoản'), h('div.ds', null, x.map(dongNick))); }),
    oNut];
};

/* ---------- Thêm, Két, Cài đặt, Thùng rác ---------- */
const hangDi = (den, icon, ten, phu) => h('a.hang', { href: den }, ic(icon), h('span.giua', null, h('span.ten-h', null, ten), phu && h('span.phu', null, phu)), ic('chevron-right'));
MH.them = () => [dau('Thêm', nutIc('search', 'Tìm kiếm', timKiem)),
  h('div.ds', null, hangDi('#/sim', 'card-sim', 'SIM', Kho.ds('SIM').length + ' số'), hangDi('#/zalo', 'messages-square', 'Nhóm Zalo theo kênh', Kho.ds('NhomZalo').length + ' nhóm, ' + Kho.ds('KenhNhom').length + ' kênh'), hangDi('#/chinh-sach', 'book-open-text', 'Thư viện chính sách', Kho.ds('ChinhSach').length + ' mục của ' + new Set(Kho.ds('ChinhSach').map((x) => x.cong_ty)).size + ' công ty'), hangDi('#/app', 'layout-grid', 'App liên kết', Kho.ds('Apps').length + ' app'), hangDi('#/ket', 'lock', 'Két mật khẩu', !Ket.coKet ? 'Chưa tạo' : Ket.dangMo ? 'Đang mở' : 'Đang khóa'), hangDi('#/thiet-bi', 'monitor-smartphone', 'Thiết bị', Kho.ds('ThietBi').length + ' máy'), hangDi('#/ho-so', 'list-filter', 'Hồ sơ tài khoản', 'Điền trên Google Sheet rồi nạp vào app'), hangDi('#/mat-khau', 'key-round', 'Điền mật khẩu nhanh'), hangDi('#/nhap', 'upload', 'Nhập từ Sheet cũ'), hangDi('#/thung-rac', 'trash-2', 'Thùng rác'), hangDi('#/cai-dat', 'settings', 'Cài đặt', 'Telegram, thiết bị đăng nhập, giao diện')),
  h('div.the', { style: { 'margin-top': '16px', padding: '4px' } }, oDongBo())];

function taiVe(ten, chu) {
  const u = URL.createObjectURL(new Blob([chu], { type: 'application/json' }));
  const a = h('a', { href: u, download: ten });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 10000);
}
MH.ket = () => {
  const td = quayLai('#/them', 'Két mật khẩu');
  const soMuc = Kho.ds('Ket').filter((k) => !(Kho.lay('TaiKhoan', k.id) || { da_xoa: '1' }).da_xoa).length;
  if (!Ket.coKet) return [td, trong('Chưa có két', 'Két mã hóa mật khẩu ngay trên máy bạn. Google Sheet và máy chủ không đọc được.', nut('Tạo két', formTaoKet, 'chinh', 'lock'), nut('Khôi phục từ bản sao lưu', formKhoiPhuc))];
  return [td,
    h('div.the', null, h('p', { style: { 'margin-bottom': '12px' } }, 'Đang cất mật khẩu của ' + soMuc + ' tài khoản. Két tự khóa sau 5 phút không dùng, hoặc 1 phút sau khi bạn rời app.'), h('div.hang-nut', null, Ket.dangMo ? nut('Khóa két ngay', () => Ket.khoaLai(), 'chinh', 'lock') : nut('Mở két', formMoKet, 'chinh', 'lock'))),
    kiemKet && khoi('Kiểm tra mật khẩu', null, h('div.ds', null,
      kiemKet.chung.size ? [...kiemKet.chung.keys()].map((id) => Kho.lay('TaiKhoan', id)).filter(Boolean).map((n) => hangNick(n)) : h('div.hang', null, h('div.giua', null, 'Không có mật khẩu nào dùng chung.')))),
    khoi('Tùy chọn', null, h('div.the', null, tichCaiDat('khoa_ngay', 'Khóa két ngay khi rời app', 'An toàn hơn, nhưng phải nhập lại mật khẩu chủ mỗi lần chuyển qua app khác.'))),
    khoi('Sao lưu', null, h('div.ds', null,
      !window.CHI_DUNG_THU && h('button.hang', { type: 'button', onclick: () => { taiVe('sao-luu-ket-' + homNay() + '.json', Ket.saoLuu()); bao('Đã tải bản sao lưu. File vẫn mã hóa, cần mật khẩu chủ để mở.', 5000); } }, ic('download'), h('span.giua', null, h('span.ten-h', null, 'Tải bản sao lưu đã mã hóa'), h('span.phu', null, 'Cất ở USB hoặc máy khác'))),
      h('button.hang', { type: 'button', onclick: formKhoiPhuc }, ic('upload'), h('span.giua', null, h('span.ten-h', null, 'Khôi phục từ bản sao lưu'))),
      h('button.hang', { type: 'button', onclick: formDoiChu }, ic('key-round'), h('span.giua', null, h('span.ten-h', null, 'Đổi mật khẩu chủ'))),
      h('button.hang', { type: 'button', onclick: formQuenChu }, ic('shield-alert'), h('span.giua', null, h('span.ten-h', null, 'Quên mật khẩu chủ'), h('span.phu', null, 'Xóa két và làm lại từ đầu')))))];
};
function tichCaiDat(k, nhan, goiY) {
  return taoO({ loai: 'tich', nhan, goiY }, Kho.caiDat(k), (v) => { Kho.ghi([['CaiDat', k, { gia_tri: v }]]); });
}
function formDoiChu() {
  moForm({
    tieuDe: 'Đổi mật khẩu chủ',
    truong: [oMatKhau('cu', 'Mật khẩu chủ hiện tại', { batBuoc: true, tuDien: 'current-password' }), oMatKhau('mk', 'Mật khẩu chủ mới', { batBuoc: true, goiY: 'Ít nhất 12 ký tự.' }), oMatKhau('mk2', 'Nhập lại mật khẩu mới', { batBuoc: true })],
    luu: async (v) => { kiemMatKhauChu(v.mk, v.mk2); await Ket.doiMatKhau(v.cu, v.mk); bao('Đã đổi mật khẩu chủ. Bản sao lưu cũ vẫn mở bằng mật khẩu cũ.', 6000); }
  });
}
function formQuenChu() {
  moForm({
    tieuDe: 'Xóa két và làm lại',
    moDau: 'Không có cách nào mở két khi quên mật khẩu chủ. Bạn có thể xóa mọi mật khẩu trong két để tạo két mới. Danh sách tài khoản vẫn giữ nguyên. Nếu có bản sao lưu với mật khẩu chủ còn nhớ, hãy khôi phục sau khi tạo két mới.',
    truong: [{ k: 'x', nhan: 'Gõ XOA KET để xác nhận', rong: true, batBuoc: true }], nutLuu: 'Xóa két',
    luu: (v) => {
      if (boDau(v.x) !== 'xoa ket') throw new Error('Chữ xác nhận chưa đúng.');
      Ket.khoaLai();
      Kho.ghi([...Kho.ds('Ket').map((k) => ['Ket', k.id, { ciphertext: '', iv: '', da_xoa: bayGio() }]), ['CaiDat', 'ket', { gia_tri: '' }]]);
      bao('Đã xóa két');
    }
  });
}
async function formKhoiPhuc() {
  if (!(await canKet())) return;
  let chu = '';
  const tep = h('input.nhap', { type: 'file', accept: '.json,application/json', 'aria-label': 'File sao lưu', onchange: async () => { chu = tep.files[0] ? await tep.files[0].text() : ''; } });
  moForm({
    tieuDe: 'Khôi phục két', moDau: 'Mật khẩu trong bản sao lưu sẽ ghi đè mật khẩu hiện có của cùng tài khoản.',
    truong: [oMatKhau('mk', 'Mật khẩu chủ lúc tạo bản sao lưu', { batBuoc: true, tuDien: 'current-password' })], nutLuu: 'Khôi phục',
    sauKhiVe: (than) => than.prepend(h('div.o.rong', null, h('span.nhan-o', null, 'File sao lưu'), tep)),
    luu: async (v) => { if (!chu) throw new Error('Hãy chọn file sao lưu.'); const so = await Ket.khoiPhuc(chu, v.mk); kiemKet = await Ket.kiemTra(); bao('Đã khôi phục ' + so + ' mục'); }
  });
}

MH['cai-dat'] = () => {
  const oTg = h('div.the', null, h('p.phu', null, 'Đang kiểm tra…'));
  const oPh = h('div.ds', null, h('div.hang', null, h('span.phu', null, 'Đang tải…')));
  const loiO = (o, f) => (e) => { o.replaceChildren(h('p.phu', { style: { padding: '8px' } }, e.message)); if (e.ma === 'MANG') o.append(nut('Thử lại', f)); };
  const taiTg = () => goiApi('tinh_trang').then((t) => {
    oTg.replaceChildren();
    them(oTg, [
      t.chat ? h('p', null, 'Đang gửi tới ', h('b', null, t.chat), ' qua bot @' + t.bot + '.') : h('p', null, 'Chưa kết nối Telegram. Báo cáo sáng đang gửi qua email của tài khoản chủ.'),
      !t.tu_dong && h('p.loi-o', null, 'Báo cáo tự động chưa bật. Mở Google Sheet, menu Trung tâm, chọn "Bật lại báo cáo mỗi sáng".'),
      t.lan_gui && h('p.phu', null, 'Lần gần nhất ' + kieuLuc(t.lan_gui.luc) + ': ' + t.lan_gui.kq + '.'),
      h('div.hang-nut', { style: { margin: '12px 0 4px' } }, nut(t.chat ? 'Đổi bot' : 'Kết nối Telegram', () => noiTelegram(taiTg), t.chat ? '' : 'chinh', 'send'),
        nut('Gửi thử ngay', async (e) => { const b = e.currentTarget; b.disabled = true; try { const r = await goiApi('tg_gui_thu'); bao(r.qua === 'telegram' ? 'Đã gửi, xem Telegram' : 'Đã gửi qua email'); taiTg(); } catch (er) { bao(er.message, 6000); } b.disabled = false; }),
        t.bot && nut('Ngắt', async () => { if (await hoi('Ngắt Telegram?', 'Báo cáo sáng sẽ chuyển sang gửi qua email.', 'Ngắt', true)) { try { await goiApi('tg_ngat'); taiTg(); } catch (er) { bao(er.message); } } }, 'nguy')),
      tichCaiDat('chi_bao_khi_co_viec', 'Chỉ gửi khi có việc cần làm', 'Khi tắt, app vẫn gửi tin ngắn mỗi sáng để bạn biết nó đang chạy.')]);
  }).catch(loiO(oTg, taiTg));
  const taiPh = () => goiApi('ds_phien').then((r) => {
    oPh.replaceChildren(...r.ds.map((p) => h('div.hang', null, h('div.giua', null, h('span.ten-h', null, p.thiet_bi + (p.la_may_nay ? ' (máy này)' : '')), h('span.phu', null, p.email + ', dùng lần cuối ' + kieuLuc(p.lan_cuoi))),
      !p.la_may_nay && nut('Đăng xuất', async () => { try { await goiApi('thu_hoi_phien', { id: p.id }); bao('Đã đăng xuất ' + p.thiet_bi); taiPh(); } catch (e) { bao(e.message); } }, 'nguy'))));
  }).catch(loiO(oPh, taiPh));
  taiTg();
  taiPh();
  let nay = '';
  try { nay = localStorage.getItem('ttdh.nen') || ''; } catch (e) { nay = ''; }
  const oNen = taoO({ loai: 'chon', nhan: 'Nền', chon: [['', 'Theo máy'], ['sang', 'Sáng'], ['toi', 'Tối']] }, nay, (v) => { try { localStorage.setItem('ttdh.nen', v); } catch (e) { /* không lưu được thì chỉ dùng lần này */ } datNen(v); });
  return [quayLai('#/them', 'Cài đặt'),
    h('div.luoi2', null,
      h('div', null, khoi('Báo cáo mỗi sáng, khoảng 7:00', null, oTg), khoi('Thiết bị đang đăng nhập', null, oPh)),
      h('div', null, khoi('Giao diện', null, h('div.the', null, oNen)),
        khoi('Dữ liệu', null, h('div.ds', null,
          h('button.hang', { type: 'button', onclick: async () => { await Kho.dongBo(true); bao(Kho.trangThai === 'nghi' ? 'Đã tải lại toàn bộ' : Kho.loiCuoi); } }, ic('refresh-cw'), h('span.giua', null, h('span.ten-h', null, 'Tải lại toàn bộ'), h('span.phu', null, 'Dùng khi bạn vừa sửa tay trong Google Sheet'))),
          hangDi('#/thung-rac', 'trash-2', 'Thùng rác'),
          h('button.hang', { type: 'button', onclick: dangXuat }, ic('log-out'), h('span.giua', null, h('span.ten-h', null, 'Đăng xuất'), h('span.phu', null, Kho.phien ? Kho.phien.email : ''))))),
        h('p.phu.nho', { style: { 'margin-top': '16px' } }, 'Phiên bản ' + PHIEN_BAN + ', giai đoạn 2.')))];
};
async function dangXuat() {
  const n = Kho.cho.length;
  if (!(await hoi('Đăng xuất?', n ? 'Còn ' + n + ' thay đổi chưa gửi lên Google. Đăng xuất bây giờ sẽ mất các thay đổi đó.' : 'Dữ liệu lưu trên máy này sẽ được xóa. Dữ liệu trong Google Sheet vẫn còn.', 'Đăng xuất', true))) return;
  try { if (!Kho.thu) await goiApi('dang_xuat'); } catch (e) { /* vẫn xóa trên máy */ }
  Ket.khoaLai();
  await May.xoaHet();
  try { sessionStorage.removeItem('ttdh.thu'); } catch (e) { /* không sao */ }
  location.replace(DangNhap.diaChi());
}
function noiTelegram(sau) {
  moForm({
    tieuDe: 'Kết nối Telegram',
    truong: [{ k: 'token', nhan: 'Token của bot', loai: 'mk', rong: true, batBuoc: true, goiY: 'Dạng 123456789:AAE… do BotFather gửi.' }], nutLuu: 'Tiếp tục',
    sauKhiVe: (than) => than.prepend(h('ol.buoc.rong', null, h('li', null, 'Trong Telegram, tìm @BotFather (có dấu tích xanh), gửi /newbot và đặt tên cho bot.'), h('li', null, 'Copy token BotFather gửi lại, dán vào ô dưới.'), h('li', null, 'Mở bot vừa tạo và bấm Start.'))),
    luu: async (v) => {
      const r = await goiApi('tg_luu_bot', { token: v.token });
      const o = h('div');
      const tim = async () => {
        o.replaceChildren(h('p.phu', null, 'Đang tìm…'));
        try {
          const { ds } = await goiApi('tg_tim_chat');
          o.replaceChildren(ds.length ? h('div.ds', null, ds.map((c) => h('button.hang', { type: 'button', onclick: async () => { try { await goiApi('tg_chon_chat', c); bao('Đã kết nối Telegram'); d.close(); sau(); } catch (e) { bao(e.message, 6000); } } }, ic('send'), h('span.giua', null, h('span.ten-h', null, c.ten), h('span.phu', null, 'Bấm để nhận báo cáo tại đây')), ic('chevron-right')))) : h('p', null, 'Chưa thấy tin nhắn nào. Mở @' + r.bot + ', bấm Start rồi bấm Tìm lại.'));
        } catch (e) { o.replaceChildren(h('p.loi-o', null, e.message)); }
      };
      const d = hopThoai('Chọn nơi nhận', [h('p', null, 'Mở bot ', h('a', { href: 'https://t.me/' + r.bot, target: '_blank', rel: 'noopener noreferrer' }, '@' + r.bot), ', bấm Start, rồi chọn đúng tên của bạn. Nếu thấy tên lạ, đừng chọn.'), o], [nut('Tìm lại', tim, 'chinh')], sau);
      tim();
    }
  });
}

MH['thung-rac'] = () => {
  const loai = { TaiKhoan: ['Tài khoản', tenNick], SIM: ['SIM', (x) => kieuSo(x.so)], Apps: ['App', (x) => x.ten], ThietBi: ['Thiết bị', (x) => x.ten], ChinhSach: ['Chính sách', (x) => x.tieu_de], NhomZalo: ['Nhóm Zalo', (x) => x.ten_nhom], KenhNhom: ['Kênh', (x) => x.nen_tang + ' ' + x.kenh], Bio: ['Web bio', (x) => x.ten], SuKienTaiKhoan: ['Sự kiện', (x) => x.loai + ' ' + kieuNgay(x.ngay)] };
  const ds = Object.keys(loai).flatMap((b) => Kho.tatCa(b).filter((x) => x.da_xoa).map((x) => ({ b, x }))).sort((p, q) => (p.x.da_xoa < q.x.da_xoa ? 1 : -1));
  return [quayLai('#/them', 'Thùng rác'), ds.length ? [h('p.phu', { style: { 'margin-bottom': '12px' } }, 'Mục trong này tự xóa hẳn sau 30 ngày.'), h('div.ds', null, ds.map(({ b, x }) => h('div.hang', null, h('div.giua', null, h('span.ten-h', null, loai[b][1](x)), h('span.phu', null, loai[b][0] + ', xóa ' + kieuLuc(x.da_xoa))), nut('Khôi phục', () => { Kho.ghi([[b, x.id, { da_xoa: '' }]]); bao('Đã khôi phục'); }, '', 'undo-2'))))] : trong('Thùng rác trống', 'Mục bạn xóa sẽ nằm ở đây 30 ngày.')];
};

/* ================================================================== Khung, điều hướng, đồng bộ */

const gocApp = document.getElementById('app');
let oTrang = null;
let henVe = false;
const di = (h_) => { if (location.hash === h_) ve(); else location.hash = h_; };
const duong = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);

function oDongBo() {
  const n = Kho.dangCho;
  const [icon, chu, lop] = Kho.thu ? ['info', 'Dữ liệu mẫu, không đồng bộ', '']
    : Kho.trangThai === 'dang' ? ['refresh-cw', n ? 'Đang gửi ' + n + ' thay đổi…' : 'Đang đồng bộ…', '']
      : Kho.trangThai === 'het_phien' || !Kho.phien ? ['log-out', 'Cần đăng nhập lại để đồng bộ', 'loi']
        : Kho.trangThai === 'loi' || !navigator.onLine ? ['cloud-off', (n ? n + ' thay đổi chưa đồng bộ. ' : 'Chưa đồng bộ. ') + (navigator.onLine ? Kho.loiCuoi : 'Đang mất mạng.'), 'loi']
          : ['cloud', Kho.lanDongBo ? 'Đã đồng bộ ' + kieuLuc(Kho.lanDongBo) : 'Chưa đồng bộ', ''];
  return h('button.dongbo' + (lop ? '.' + lop : ''), { type: 'button', 'data-dongbo': '1', onclick: () => (Kho.phien ? Kho.dongBo() : dangNhapLai()) }, ic(icon, Kho.trangThai === 'dang' && !Kho.thu ? 'xoay' : ''), h('span', null, chu));
}
async function dangNhapLai() {
  if (Kho.thu) return;
  try { await DangNhap.batDau(); } catch (e) { bao(e.message); }
}
function khung() {
  const MUC = [['', 'house', 'Tổng quan'], ['tai-khoan', 'users-round', 'Kênh và tài khoản'], ['sim', 'card-sim', 'SIM'], ['bio', 'chart-column', 'Web bio'], ['zalo', 'messages-square', 'Nhóm Zalo'], ['chinh-sach', 'book-open-text', 'Thư viện chính sách'], ['app', 'layout-grid', 'App liên kết'], ['ket', 'lock', 'Két mật khẩu'], ['thiet-bi', 'monitor-smartphone', 'Thiết bị'], ['ho-so', 'list-filter', 'Hồ sơ tài khoản'], ['cai-dat', 'settings', 'Cài đặt']];
  const DUOI = [['', 'house', 'Tổng quan'], ['tai-khoan', 'users-round', 'Tài khoản'], null, ['bio', 'chart-column', 'Bio'], ['them', 'ellipsis', 'Thêm']];
  oTrang = h('main.trang', { id: 'trang' });
  gocApp.replaceChildren();
  them(gocApp, [
    Kho.thu && h('div.thu', null, h('span', null, 'Đang dùng thử với dữ liệu mẫu. Đừng nhập mật khẩu thật.'), nut(window.CHI_DUNG_THU ? 'Làm lại từ đầu' : 'Thoát', dangXuatThu)),
    h('div.khung', null,
      h('nav.ben', { 'aria-label': 'Menu chính' }, h('div.ten', null, 'Trung tâm điều hành'), MUC.map(([k, i, t]) => h('a.muc', { href: '#/' + k, 'data-muc': k }, ic(i), t)),
        h('div.day', null, h('button.muc', { type: 'button', onclick: themNhanh }, ic('plus'), 'Thêm mới'), h('button.muc', { type: 'button', onclick: timKiem }, ic('search'), 'Tìm kiếm'), h('div', { id: 'db-ben' }))),
      oTrang),
    h('nav.duoi', { 'aria-label': 'Menu dưới' }, DUOI.map((m) => (m ? h('a', { href: '#/' + m[0], 'data-muc': m[0] }, ic(m[1]), m[2]) : h('button.cong', { type: 'button', 'aria-label': 'Thêm mới', onclick: themNhanh }, h('span', null, ic('plus'))))))]);
}
const TRONG_THEM = ['them', 'sim', 'zalo', 'chinh-sach', 'app', 'mo', 'ket', 'thiet-bi', 'nhap', 'thung-rac', 'cai-dat'];
let duongCu = null;
function ve() {
  if (!oTrang) return;
  if (document.querySelector('dialog[open]')) { henVe = true; return; }
  henVe = false;
  const [k, id] = duong();
  const doiTrang = location.hash !== duongCu;
  duongCu = location.hash;
  // Đang nhúng app thì không dựng lại, để không tải lại trang bên trong.
  if (!doiTrang && k === 'mo') return veDongBo();
  if (doiTrang && k !== 'nhap') nhap = null;
  const dangTim = document.activeElement && /^tim-/.test(document.activeElement.id) ? [document.activeElement.id, document.activeElement.selectionStart] : null;
  const cuon = scrollY;
  oTrang.replaceChildren();
  const f = Object.prototype.hasOwnProperty.call(MH, k) ? MH[k] : MH[''];
  them(oTrang, [baoDauTrang(), !Kho.thu && !Kho.lanDongBo ? lanDau() : f(id)]);
  gocApp.querySelectorAll('[data-muc]').forEach((a) => {
    const m = a.dataset.muc;
    const dung = m === k || (m === 'them' && TRONG_THEM.includes(k)) || (m === 'app' && k === 'mo');
    if (dung) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  veDongBo();
  if (doiTrang) {
    scrollTo(0, 0);
    const t = oTrang.querySelector('h1');
    if (t) { t.focus({ preventScroll: true }); document.title = t.textContent + ' | Trung tâm điều hành'; }
  } else {
    scrollTo(0, cuon);
    if (dangTim !== null) { const o = document.getElementById(dangTim[0]); if (o) { o.focus(); o.setSelectionRange(dangTim[1], dangTim[1]); } }
  }
}
/** Lần đầu mở trên máy này: chưa có dữ liệu thì không hiện màn hình trống gây hiểu lầm. */
function lanDau() {
  if (Kho.trangThai === 'loi') return [dau('Chưa tải được dữ liệu'), trong(Kho.loiCuoi, 'Kiểm tra mạng rồi thử lại.', nut('Thử lại', () => Kho.dongBo(), 'chinh', 'refresh-cw'))];
  return [dau('Đang tải dữ liệu'), h('p.phu', null, 'Lần đầu trên máy này có thể mất vài giây.')];
}
function veLaiNeuCho() { if (henVe) ve(); }
function veDongBo() {
  document.querySelectorAll('[data-dongbo]').forEach((x) => x.replaceWith(oDongBo()));
  const b = document.getElementById('db-ben');
  if (b && !b.firstChild) b.append(oDongBo());
}
function baoDauTrang() {
  const xd = Kho.xungDot;
  return [
    xd.length > 0 && h('div.bao-dong', null, ic('triangle-alert'), h('div', null, h('b', null, xd.length + ' mục bị sửa trên hai máy'), h('div', null, 'Chọn bản muốn giữ.'), h('div.hang-nut', null, nut('Xem và chọn', () => formXungDot(xd[0]))))),
    !Kho.thu && !Kho.phien && h('div.bao-dong', null, ic('cloud-off'), h('div', null, h('b', null, 'Phiên đăng nhập đã hết hạn'), h('div', null, 'Bạn vẫn xem được dữ liệu trên máy. Đăng nhập lại để đồng bộ.'), h('div.hang-nut', null, nut('Đăng nhập lại', dangNhapLai, 'chinh')))),
    !navigator.onLine && Kho.dangCho > 0 && h('div.bao-dong', null, ic('cloud-off'), h('div', null, Kho.dangCho + ' thay đổi chưa đồng bộ. App sẽ tự gửi khi có mạng.'))];
}
const NHAN_TRUONG = { so: 'Số', nha_mang: 'Nhà mạng', ngay_khoa_1_chieu: 'Khóa 1 chiều', ngay_khoa_2_chieu: 'Khóa 2 chiều', ngay_thu_hoi: 'Thu hồi số', ngay_nap_cuoi: 'Nạp gần nhất', trang_thai: 'Trạng thái', ten_hien_thi: 'Tên hiển thị', username: 'Tên đăng nhập', ghi_chu: 'Ghi chú', ten: 'Tên', link: 'Link', da_xoa: 'Đã xóa', email_lien_ket: 'Email', nen_tang: 'Nền tảng', so_du: 'Số dư', goi_cuoc: 'Gói cước', chu_ky_ngay: 'Chu kỳ', thu_tu: 'Thứ tự', loai_2fa: 'Xác thực 2 lớp', lan_doi_mk_cuoi: 'Ngày đổi mật khẩu' };
function formXungDot(t) {
  const tren = (Kho.goc[t.bang] || {})[t.id] || {};
  const ten = t.bang === 'Ket' ? 'Mật khẩu của ' + tenNick(Kho.lay('TaiKhoan', t.id) || {}) : t.bang === 'SIM' ? 'SIM ' + kieuSo(tren.so) : t.bang === 'CaiDat' ? 'Cài đặt chung' : t.bang === 'ChinhSach' ? tren.tieu_de : tenNick({ ...tren, username: tren.username || tren.ten || tren.ten_nhom || tren.kenh });
  const gon = (c, v) => (t.bang === 'Ket' || t.bang === 'CaiDat' ? 'Nội dung khác nhau' : c === 'da_xoa' ? (v ? 'Đã xóa' : 'Còn') : laNgay(v) ? kieuNgay(v) : c.endsWith('_id') ? 'Mục khác' : v || 'Để trống');
  const cot = t.bang === 'Ket' ? ['ciphertext'] : t.lech || Object.keys(t.dat);
  const d = hopThoai(ten, h('div.cuon', null, h('table', null, h('thead', null, h('tr', null, ['', 'Máy này', 'Máy khác'].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', null, cot.map((c) => h('tr', null, h('td', null, t.bang === 'Ket' ? 'Mật khẩu' : NHAN_TRUONG[c] || c), h('td', null, gon(c, t.dat[c])), h('td', null, gon(c, String(tren[c] || '')))))))),
    [nut('Giữ bản máy khác', () => { Kho.giaiXungDot(t, false); d.close(); }), nut('Giữ bản máy này', () => { Kho.giaiXungDot(t, true); d.close(); }, 'chinh')]);
}

function datNen(chon) {
  let c = typeof chon === 'string' ? chon : '';
  try { c = localStorage.getItem('ttdh.nen') || c; } catch (e) { /* theo máy */ }
  if (!c && window.CHI_DUNG_THU) c = { dark: 'toi', light: 'sang' }[document.documentElement.dataset.theme] || '';
  const toi = c === 'toi' || (!c && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.toi = toi ? '1' : '';
  document.querySelector('meta[name="theme-color"]').content = toi ? '#0f0c13' : '#f5f3f8';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', datNen);

/* ================================================================== Đăng nhập và dùng thử */

function manDangNhap(loi) {
  const caiXong = CH.API_URL && CH.CLIENT_ID;
  oTrang = null;
  gocApp.replaceChildren(h('main.cua', null,
    h('img', { src: 'icons/icon-192.png', alt: '', width: 72, height: 72 }),
    h('h1', null, 'Trung tâm điều hành'),
    h('p.phu', null, 'SIM, tài khoản, mật khẩu và các app của bạn ở một chỗ.'),
    loi && h('p.loi-o', { role: 'alert' }, loi),
    !caiXong && h('div.bao-dong', null, ic('info'), h('div', null, h('b', null, 'App chưa nối với máy chủ'), h('div', null, 'Điền hai dòng trong file config.js theo hướng dẫn cài đặt. Trong lúc đó bạn có thể dùng thử.'))),
    caiXong && DangNhap.trongApp() && h('div.bao-dong', null, ic('triangle-alert'), h('div', null, 'Google không cho đăng nhập trong trình duyệt của Facebook, Zalo, TikTok. Hãy mở trang này bằng Safari hoặc Chrome.')),
    caiXong && nut('Đăng nhập bằng Google', async (e) => { e.currentTarget.disabled = true; await dangNhapLai(); }, 'chinh.rong'),
    nut('Dùng thử với dữ liệu mẫu', async () => { try { sessionStorage.setItem('ttdh.thu', '1'); } catch (e) { /* không sao */ } await moThu(); }, 'rong')));
}
async function dangXuatThu() {
  Ket.khoaLai();
  await May.xoaHet();
  try { sessionStorage.removeItem('ttdh.thu'); } catch (e) { /* không sao */ }
  location.hash = '';
  location.reload();
}
async function moThu() {
  Kho.thu = true;
  May.ten = 'trung-tam-dung-thu';
  May.db = null;
  await Kho.nap();
  if (!Kho.ds('SIM').length && !Kho.ds('TaiKhoan').length) await napMau();
  if (!Kho.tatCa('NhomZalo').length) Kho.ghi(Object.entries(window.NAP_SAN_MAU || {}).flatMap(([b, ds]) => ds.map((c) => [b, c.id, layCot(c, null, b)])));
  if (!Kho.tatCa('ChinhSach').length) Kho.ghi((window.CHINH_SACH_MAU || []).map((c) => ['ChinhSach', c.id, layCot(c, null, 'ChinhSach')]));
  vaoApp();
}
async function napMau() {
  const n = homNay();
  const id = {};
  const m = (k) => (id[k] = id[k] || taoId());
  const ds = [
    ...[['ip', 'iPhone chính', 'iPhone'], ['ss', 'Samsung A54', 'Samsung'], ['mac', 'MacBook', 'Mac'], ['win', 'Laptop Windows', 'Windows']].map(([k, ten, loai]) => ['ThietBi', m(k), { ten, loai }]),
    ...[['s1', '0912000101', 'VinaPhone', 3, 'ip', 'Quan trọng'], ['s2', '0987000202', 'Viettel', 8, 'ss', 'Thường'], ['s3', '0355000303', 'Viettel', 21, 'ss', 'Thường'], ['s4', '0793000404', 'MobiFone', -1, 'ss', 'Thường'], ['s5', '0522000505', 'Vietnamobile', 64, 'ip', 'Có thể bỏ']].map(([k, so, nm, con, may, qt]) => ['SIM', m(k), { so, nha_mang: nm, ngay_khoa_1_chieu: congNgay(n, con), ngay_nap_cuoi: congNgay(n, con - 60), chu_ky_ngay: 60, thiet_bi_id: m(may), trang_thai: 'Hoạt động', muc_quan_trong: qt, chu_so_huu: 'Nguyễn Văn Mẫu', cccd_3_so_cuoi: '123' }]),
    ...[['a1', 'Facebook', 'Kênh Mẫu Chính', 'kenhmau.chinh', 's1', 'mau.chinh@example.com', 'Hoạt động', 'Ứng dụng xác thực', 20, ['ip', 'mac']],
      ['a2', 'TikTok', 'Kênh Mẫu Video', 'kenhmau.video', 's1', 'mau.chinh@example.com', 'Checkpoint', 'SMS', 220, ['ip']],
      ['a3', 'YouTube', 'Kênh Mẫu Dài', 'mau.chinh@example.com', '', 'mau.chinh@example.com', 'Hoạt động', 'Ứng dụng xác thực', 90, ['mac']],
      ['a4', 'Zalo', 'Nick Zalo số 2', '0987000202', 's2', '', 'Hoạt động', 'Không bật', 40, ['ss']],
      ['a5', 'Threads', 'Kênh Mẫu Mới', 'kenhmau.moi', 's3', 'mau.phu@example.com', 'Hạn chế', '', 10, ['ss', 'win']],
      ['a6', 'Shopee', 'Shop Mẫu', '0793000404', 's4', 'mau.phu@example.com', 'Hoạt động', 'SMS', 200, ['win']]].flatMap(([k, nt, ten, u, sim, em, tt, fa, doi, may]) => [
      ['TaiKhoan', m(k), { nen_tang: nt, ten_hien_thi: ten, username: u, sim_id: sim ? m(sim) : '', email_lien_ket: em, trang_thai: tt, loai: nt === 'Facebook' ? 'Trang' : 'Kênh', ma_bio: 'mau-' + k, link: 'https://example.com/@' + u.split('@')[0], loai_2fa: fa, noi_cat_2fa: fa === 'Ứng dụng xác thực' ? 'Google Authenticator trên iPhone' : '', lan_doi_mk_cuoi: congNgay(n, -doi) }],
      ...may.map((x) => ['TaiKhoan_ThietBi', taoId(), { tai_khoan_id: m(k), thiet_bi_id: m(x), trinh_duyet_profile: x === 'win' ? 'Chrome, profile Mẫu 2' : '' }])]),
    ['SuKienTaiKhoan', taoId(), { tai_khoan_id: m('a2'), ngay: congNgay(n, -1), loai: 'Checkpoint', noi_dung: 'Yêu cầu xác minh qua SMS' }],
    ['LichSuNap', taoId(), { sim_id: m('s1'), ngay: congNgay(n, -57), so_tien: '50000', ngay_khoa_1_chieu_moi: congNgay(n, 3), ghi_chu: '' }],
    ...[['Sổ Thu Chi', 'Thu chi cá nhân', 'https://thangchansong9999.github.io/so-thu-chi/#dash', '#d6246e', 'Tài chính'], ['Quản lý khách hàng', 'Danh sách và chăm sóc khách', 'https://script.google.com/', '#257de0', 'Công việc'], ['Tiến độ tạo giọng', 'Tool giọng đọc trên laptop Windows', 'https://thangchansong9999.github.io/voice-tien-do/', '#00866e', 'Công việc'], ['Web bio', 'Trang giới thiệu', 'https://thangchansong.vercel.app/', '#6a4ce2', 'Kênh']].map(([ten, mo_ta, link, mau, nhom], i) => ['Apps', taoId(), { ten, mo_ta, link, mau, nhom, cach_mo: 'the_moi', thu_tu: (i + 1) * 10, ghim: '1' }])];
  Kho.ghi(ds);
  await Ket.tao('trungtam-dungthu');
  Kho.ghi([['Ket', m('a1'), await Ket.maHoa(m('a1'), { mat_khau: 'Mau-Rieng-7788!', ma_khoi_phuc: '1111 2222\n3333 4444', ghi_chu_bi_mat: '' })], ['Ket', m('a2'), await Ket.maHoa(m('a2'), { mat_khau: 'mau12345', ma_khoi_phuc: '', ghi_chu_bi_mat: '' })], ['Ket', m('a6'), await Ket.maHoa(m('a6'), { mat_khau: 'mau12345', ma_khoi_phuc: '', ghi_chu_bi_mat: '' })]]);
  Ket.khoaLai();
}

function vaoApp() {
  khung();
  duongCu = null;
  ve();
  Kho.dongBo();
}

async function batDau() {
  datNen();
  Kho.nghe.add(ve);
  addEventListener('hashchange', () => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); ve(); });
  addEventListener('online', () => { ve(); Kho.dongBo(); });
  addEventListener('offline', ve);
  addEventListener('keydown', (e) => { if (e.key === '/' && oTrang && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); timKiem(); } });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !oTrang || Kho.thu) return;
    // Thẻ khác có thể đã ghi dữ liệu trên máy trong lúc thẻ này bị ẩn.
    if (!Kho._dang) { await Kho.nap(); ve(); }
    if (Kho.phien) Kho.dongBo();
  });
  setInterval(() => { if (!document.hidden && Kho.phien && !Kho.thu && navigator.onLine) Kho.dongBo(); }, 120000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.CHI_DUNG_THU) navigator.serviceWorker.register('sw.js').catch(() => {});

  let thu = false;
  try { thu = sessionStorage.getItem('ttdh.thu') === '1'; } catch (e) { thu = false; }
  if (thu || window.CHI_DUNG_THU) return moThu();

  await Kho.nap();
  try {
    await DangNhap.nhanVe();
  } catch (e) {
    if (!Kho.lanDongBo) return manDangNhap(e.message);
    bao(e.message, 6000);
  }
  if (Kho.phien || Kho.lanDongBo) return vaoApp();
  manDangNhap();
}
batDau().catch((e) => { console.error(e); gocApp.replaceChildren(h('main.cua', null, h('h1', null, 'Không mở được app'), h('p', null, 'Hãy tải lại trang. Nếu vẫn lỗi, gửi dòng này cho người hỗ trợ: ' + e.message), nut('Tải lại', () => location.reload(), 'chinh'))); });
