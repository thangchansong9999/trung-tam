/* TRUNG TÂM ĐIỀU HÀNH - phần lõi: lưu trên máy, đồng bộ, đăng nhập, két mã hóa, tính hạn SIM, đọc CSV.
   File này không đụng tới giao diện. */
'use strict';

const CH = window.CAU_HINH || {};
const PHIEN_BAN = '2.3.0';

/* ------------------------------------------------------------------ Tiện ích */

const MUI_GIO = 'Asia/Ho_Chi_Minh';
const homNay = () => new Intl.DateTimeFormat('en-CA', { timeZone: MUI_GIO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const bayGio = () => new Date().toISOString();
const laNgay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const kieuNgay = (s) => (laNgay(s) ? s.split('-').reverse().join('/') : '');
const congNgay = (ngay, so) => {
  const p = ngay.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + so)).toISOString().slice(0, 10);
};
const cachNgay = (tu, den) => Math.round((Date.parse(den + 'T00:00:00Z') - Date.parse(tu + 'T00:00:00Z')) / 86400000);
const kieuLuc = (iso) => {
  if (!iso) return '';
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: MUI_GIO, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute} ngày ${p.day}/${p.month}`;
};
const kieuTien = (s) => (s === '' || s === undefined || isNaN(Number(s)) ? String(s || '') : new Intl.NumberFormat('vi-VN').format(Number(s)) + 'đ');
const boDau = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
const taoId = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''));
const linkSach = (s) => {
  const t = String(s || '').trim();
  if (!t) return '';
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : 'https://' + t);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch (e) {
    return '';
  }
};
/** Chuẩn hóa số điện thoại Việt Nam: +84 912 345 678 thành 0912345678. */
const soSach = (s) => {
  let t = String(s || '').replace(/[\s.\-()]/g, '');
  if (/^\+84\d{9}$/.test(t)) t = '0' + t.slice(3);
  else if (/^84\d{9}$/.test(t)) t = '0' + t.slice(2);
  else if (/^[35789]\d{8}$/.test(t)) t = '0' + t;
  return t;
};
const laSoVN = (s) => /^0[35789]\d{8}$/.test(soSach(s));
const kieuSo = (s) => (/^0\d{9}$/.test(s) ? s.slice(0, 4) + ' ' + s.slice(4, 7) + ' ' + s.slice(7) : String(s || ''));

/* ------------------------------------------------------------------ Hạn SIM
   Công thức này trùng với hàm mocSim_ trong Code.gs. Sửa một nơi thì sửa cả hai. */

function mocSim(sim, nay = homNay()) {
  let ten = 'Khóa 1 chiều';
  let ngay = '';
  const tt = sim.trang_thai || 'Hoạt động';
  if (tt === 'Đã thu hồi' || tt === 'Ngừng dùng') return { ten: tt, ngay: '', con: null, muc: 'xam' };
  if (tt === 'Khóa 1 chiều') {
    ten = 'Khóa 2 chiều';
    ngay = laNgay(sim.ngay_khoa_2_chieu) ? sim.ngay_khoa_2_chieu : '';
  } else if (tt === 'Khóa 2 chiều') {
    ten = 'Thu hồi số';
    ngay = laNgay(sim.ngay_thu_hoi) ? sim.ngay_thu_hoi : '';
  } else if (laNgay(sim.ngay_khoa_1_chieu)) {
    ngay = sim.ngay_khoa_1_chieu;
  } else if (laNgay(sim.ngay_nap_cuoi) && Number(sim.chu_ky_ngay) > 0) {
    ngay = congNgay(sim.ngay_nap_cuoi, Math.round(Number(sim.chu_ky_ngay)));
  }
  if (!ngay) return { ten, ngay: '', con: null, muc: 'xam' };
  const con = cachNgay(nay, ngay);
  return { ten, ngay, con, muc: con <= 5 ? 'do' : con <= 10 ? 'vang' : 'xanh' };
}

/* ------------------------------------------------------------------ Lưu trên máy (IndexedDB) */

const May = {
  ten: 'trung-tam',
  db: null,
  nho: new Map(), // dùng khi trình duyệt chặn IndexedDB
  async mo() {
    if (this.db || this.hong) return this.db;
    try {
      this.db = await new Promise((ok, loi) => {
        const r = indexedDB.open(this.ten, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => loi(r.error);
        r.onblocked = () => loi(new Error('blocked'));
      });
    } catch (e) {
      this.hong = true;
    }
    return this.db;
  },
  async doc(k) {
    const db = await this.mo();
    if (!db) return this.nho.get(k);
    return new Promise((ok, loi) => {
      const r = db.transaction('kv').objectStore('kv').get(k);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => loi(r.error);
    });
  },
  async ghi(cap) {
    const db = await this.mo();
    if (!db) {
      Object.entries(cap).forEach(([k, v]) => this.nho.set(k, v));
      return;
    }
    await new Promise((ok, loi) => {
      const t = db.transaction('kv', 'readwrite');
      Object.entries(cap).forEach(([k, v]) => t.objectStore('kv').put(v, k));
      t.oncomplete = ok;
      t.onerror = () => loi(t.error);
    });
  },
  async xoaHet() {
    this.nho.clear();
    const db = await this.mo();
    if (!db) return;
    await new Promise((ok) => {
      const t = db.transaction('kv', 'readwrite');
      t.objectStore('kv').clear();
      t.oncomplete = ok;
      t.onerror = ok;
    });
  }
};

/* ------------------------------------------------------------------ Gọi máy chủ */

class LoiApi extends Error {
  constructor(ma, chu) {
    super(chu);
    this.ma = ma;
  }
}

async function goiApi(viec, duLieu = {}) {
  if (Kho.thu) throw new LoiApi('THU', 'Chức năng này cần app thật, bản dùng thử không có.');
  const dung = new AbortController();
  const hen = setTimeout(() => dung.abort(), /phieu/.test(viec) ? 180000 : 45000);
  let kq;
  try {
    // text/plain để trình duyệt không gửi yêu cầu dò CORS, vì Apps Script không trả lời loại đó.
    const ph = await fetch(CH.API_URL, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ viec, phien: Kho.phien ? Kho.phien.ma : undefined, ...duLieu }),
      signal: dung.signal
    });
    kq = await ph.json();
  } catch (e) {
    throw new LoiApi('MANG', navigator.onLine ? 'Không liên lạc được với máy chủ.' : 'Đang mất mạng.');
  } finally {
    clearTimeout(hen);
  }
  if (!kq.ok) throw new LoiApi(kq.ma || 'LOI', kq.loi || 'Máy chủ gặp lỗi.');
  return kq;
}

/* ------------------------------------------------------------------ Kho dữ liệu và đồng bộ
   goc : bản mới nhất của máy chủ. cho : các thay đổi chưa gửi.
   Màn hình luôn hiện "goc" có phủ "cho" lên trên. */

const TEN_BANG = ['Apps', 'ThietBi', 'SIM', 'LichSuNap', 'TaiKhoan', 'TaiKhoan_ThietBi', 'Ket', 'SuKienTaiKhoan', 'ChinhSach', 'Bio', 'NhomZalo', 'KenhNhom', 'CaiDat'];

const Kho = {
  thu: false,
  goc: {},
  cho: [],
  rev: '',
  phien: null,
  lanDongBo: '',
  trangThai: 'nghi', // nghi | dang | loi | het_phien
  loiCuoi: '',
  nghe: new Set(),
  _dem: {},

  doi() {
    this._dem = {};
    this.nghe.forEach((f) => f());
  },

  async nap() {
    const [goc, cho, rev, phien, lan] = await Promise.all(['goc', 'cho', 'rev', 'phien', 'lan'].map((k) => May.doc(k)));
    this.goc = goc || {};
    // App vừa thêm bảng mới mà máy này chưa có thì phải tải lại đầy đủ.
    const thieu = TEN_BANG.some((b) => !this.goc[b]);
    TEN_BANG.forEach((b) => (this.goc[b] = this.goc[b] || {}));
    this.cho = (cho || []).map((t) => ({ ...t, gui: false }));
    this.rev = thieu ? '' : rev || '';
    this.phien = phien || null;
    this.lanDongBo = lan || '';
    this._dem = {};
  },

  luu() {
    return May.ghi({ goc: this.goc, cho: this.cho, rev: this.rev, phien: this.phien, lan: this.lanDongBo });
  },

  _phu(bang) {
    if (!this._dem[bang]) {
      const m = new Map(Object.entries(this.goc[bang] || {}));
      this.cho.forEach((t) => {
        if (t.bang === bang) m.set(t.id, { tao_luc: t.luc, da_xoa: '', ...(m.get(t.id) || {}), ...t.dat, id: t.id });
      });
      this._dem[bang] = m;
    }
    return this._dem[bang];
  },
  tatCa(bang) {
    return [...this._phu(bang).values()];
  },
  ds(bang) {
    return this.tatCa(bang).filter((d) => !d.da_xoa);
  },
  lay(bang, id) {
    return this._phu(bang).get(id) || null;
  },
  caiDat(id) {
    const d = this.lay('CaiDat', id);
    return d && !d.da_xoa ? d.gia_tri : '';
  },

  /** Ghi nhiều thay đổi cùng lúc: [[bảng, id, {cột: giá trị}], ...] */
  ghi(dsThayDoi) {
    dsThayDoi.forEach(([bang, id, dat]) => {
      const nay = this.lay(bang, id);
      const dat2 = {};
      const cu = {};
      Object.entries(dat).forEach(([c, v]) => {
        const moi = v === null || v === undefined ? '' : String(v);
        const truoc = nay ? String(nay[c] ?? '') : '';
        if (!nay || moi !== truoc) {
          dat2[c] = moi;
          cu[c] = truoc;
        }
      });
      if (nay && !Object.keys(dat2).length) return;
      const dang = [...this.cho].reverse().find((t) => t.bang === bang && t.id === id);
      if (dang && !dang.gui) {
        Object.entries(dat2).forEach(([c, v]) => {
          if (!(c in dang.dat)) dang.cu[c] = cu[c];
          dang.dat[c] = v;
        });
      } else {
        this.cho.push({ bang, id, dat: dat2, cu, luc: bayGio(), gui: false });
      }
      this._dem[bang] = null;
    });
    this.luu();
    this.doi();
    this.henDongBo(600);
  },
  xoa(ds) {
    const luc = bayGio();
    this.ghi(ds.map(([b, id]) => [b, id, { da_xoa: luc }]));
  },

  get xungDot() {
    return this.cho.filter((t) => t.xung_dot);
  },
  get dangCho() {
    return this.cho.filter((t) => !t.xung_dot).length;
  },
  giaiXungDot(t, giuCuaToi) {
    const tren = (this.goc[t.bang] || {})[t.id] || {};
    if (giuCuaToi) {
      Object.keys(t.dat).forEach((c) => (t.cu[c] = String(tren[c] ?? '')));
      delete t.xung_dot;
      delete t.lech;
    } else {
      this.cho = this.cho.filter((x) => x !== t);
    }
    this.luu();
    this.doi();
    this.henDongBo(100);
  },

  henDongBo(ms) {
    clearTimeout(this._hen);
    this._hen = setTimeout(() => this.dongBo(), ms);
  },

  async dongBo(tatCa = false) {
    if (this._dang) {
      this._lai = true;
      return this._dang;
    }
    this._dang = this._dongBo(tatCa).finally(() => {
      this._dang = null;
      if (this._lai) {
        this._lai = false;
        this.henDongBo(300);
      }
    });
    return this._dang;
  },

  async _dongBo(tatCa) {
    if (this.thu) {
      // Bản dùng thử: coi như máy chủ nhận ngay.
      this.cho.forEach((t) => {
        const cu = this.goc[t.bang][t.id] || { id: t.id, tao_luc: t.luc, da_xoa: '' };
        this.goc[t.bang][t.id] = { ...cu, ...t.dat, sua_luc: bayGio() };
      });
      this.cho = [];
      await this.luu();
      this.doi();
      return;
    }
    if (!this.phien || !CH.API_URL) return;
    this.trangThai = 'dang';
    this.doi();
    try {
      if (tatCa) this.rev = '';
      let gui = this.cho.filter((t) => !t.xung_dot).slice(0, 300);
      while (gui.length) {
        gui.forEach((t) => (t.gui = true));
        const kq = await goiApi('day', { thay_doi: gui.map(({ bang, id, dat, cu }) => ({ bang, id, dat, cu })) });
        let hong = 0;
        gui.forEach((t, i) => {
          const k = kq.kq[i] || { kq: 'sai' };
          if (k.dong) this.goc[t.bang][t.id] = k.dong;
          if (k.kq === 'xung_dot') {
            t.xung_dot = true;
            t.lech = k.cot;
            t.gui = false;
          } else {
            if (k.kq === 'sai') hong += 1;
            this.cho = this.cho.filter((x) => x !== t);
          }
        });
        if (kq.rev_truoc === this.rev) this.rev = kq.rev;
        await this.luu();
        if (hong) this.baoLoi(hong + ' thay đổi bị máy chủ từ chối vì dữ liệu không hợp lệ hoặc quá dài.');
        gui = this.cho.filter((t) => !t.xung_dot).slice(0, 300);
      }
      const kq = await goiApi('keo', { rev: this.rev });
      if (!kq.khong_doi) {
        TEN_BANG.forEach((b) => (this.goc[b] = Object.fromEntries((kq.du_lieu[b] || []).map((d) => [d.id, d]))));
      }
      this.rev = kq.rev;
      this.lanDongBo = bayGio();
      this.trangThai = 'nghi';
      this.loiCuoi = '';
      await this.luu();
    } catch (e) {
      this.cho.forEach((t) => (t.gui = false));
      this.trangThai = e.ma === 'HET_PHIEN' ? 'het_phien' : 'loi';
      this.loiCuoi = e.message;
      if (e.ma === 'HET_PHIEN') this.phien = null;
      await this.luu();
      if (e.ma === 'BAN') this.henDongBo(5000);
      if (!(e instanceof LoiApi)) console.error(e);
    }
    this.doi();
  },
  baoLoi() {}
};

/* ------------------------------------------------------------------ Đăng nhập Google (chuyển trang + PKCE) */

const b64url = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ngauNhien = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));

const DangNhap = {
  diaChi: () => location.origin + location.pathname.replace(/index\.html$/, ''),
  /** Trình duyệt nằm trong Facebook, Zalo, TikTok... bị Google chặn đăng nhập. */
  trongApp: () => /FBAN|FBAV|Instagram|Zalo|BytedanceWebview|musical_ly|Line\//i.test(navigator.userAgent),
  tenMay() {
    const ua = navigator.userAgent;
    const may = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /SM-|Samsung/i.test(ua) ? 'Samsung' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Máy khác';
    const tb = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'trình duyệt khác';
    return may + ', ' + tb;
  },
  async batDau() {
    const verifier = ngauNhien(48);
    const state = ngauNhien(18);
    const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
    localStorage.setItem('ttdh.pkce', JSON.stringify({ verifier, state, luc: Date.now() }));
    const q = new URLSearchParams({
      client_id: CH.CLIENT_ID,
      redirect_uri: this.diaChi(),
      response_type: 'code',
      scope: 'openid email profile',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state,
      prompt: 'select_account'
    });
    location.assign((CH.AUTH_URL || 'https://accounts.google.com/o/oauth2/v2/auth') + '?' + q);
  },
  /** Trả true nếu trang vừa được Google chuyển về và đăng nhập xong. */
  async nhanVe() {
    const q = new URLSearchParams(location.search);
    if (!q.has('state') || !(q.has('code') || q.has('error'))) return false;
    history.replaceState(null, '', this.diaChi() + location.hash);
    const luu = JSON.parse(localStorage.getItem('ttdh.pkce') || 'null');
    localStorage.removeItem('ttdh.pkce');
    if (q.get('error')) throw new Error(q.get('error') === 'access_denied' ? 'Bạn đã hủy đăng nhập.' : 'Google không cho đăng nhập. Hãy thử lại.');
    if (!luu || luu.state !== q.get('state') || Date.now() - luu.luc > 900000) throw new Error('Lần đăng nhập này đã quá lâu. Hãy bấm đăng nhập lại.');
    const kq = await goiApi('dang_nhap', { code: q.get('code'), redirect_uri: this.diaChi(), code_verifier: luu.verifier, thiet_bi: this.tenMay() });
    Kho.phien = { ma: kq.phien, email: kq.email, ten: kq.ten };
    await Kho.luu();
    return true;
  }
};

/* ------------------------------------------------------------------ Két mật khẩu
   Khóa dữ liệu (DEK) ngẫu nhiên mã hóa từng mục. Mật khẩu chủ chỉ dùng để bọc DEK.
   Máy chủ chỉ thấy: salt, DEK đã bọc, và các chuỗi đã mã hóa. */

const VONG_BAM = 600000;
const NHAN_BOC = 'trung-tam/ket/v1';
const sangB64 = (u8) => {
  let s = '';
  for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192));
  return btoa(s);
};
const tuB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const byte = (s) => new TextEncoder().encode(s);

const Ket = {
  khoa: null,
  nghe: new Set(),
  get coKet() {
    return !!Kho.caiDat('ket');
  },
  get dangMo() {
    return !!this.khoa;
  },
  async _kek(matKhau, salt, vong) {
    const g = await crypto.subtle.importKey('raw', byte(matKhau.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: vong }, g, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async _boc(raw, matKhau) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const kek = await this._kek(matKhau, salt, VONG_BAM);
    const boc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: byte(NHAN_BOC) }, kek, raw);
    return JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA-256', vong: VONG_BAM, salt: sangB64(salt), iv: sangB64(iv), boc: sangB64(new Uint8Array(boc)) });
  },
  /** Mở bọc, trả DEK thô. Sai mật khẩu chủ thì ném lỗi. */
  async _moBoc(meta, matKhau) {
    const m = JSON.parse(meta);
    const kek = await this._kek(matKhau, tuB64(m.salt), m.vong);
    try {
      return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: tuB64(m.iv), additionalData: byte(NHAN_BOC) }, kek, tuB64(m.boc)));
    } catch (e) {
      throw new Error('Mật khẩu chủ chưa đúng.');
    }
  },
  _nhapDek: (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']),

  async tao(matKhau) {
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const meta = await this._boc(raw, matKhau);
    this.khoa = await this._nhapDek(raw);
    raw.fill(0);
    Kho.ghi([['CaiDat', 'ket', { gia_tri: meta, da_xoa: '' }]]);
    this.nghe.forEach((f) => f());
  },
  async mo(matKhau) {
    const raw = await this._moBoc(Kho.caiDat('ket'), matKhau);
    this.khoa = await this._nhapDek(raw);
    raw.fill(0);
    this.nghe.forEach((f) => f());
  },
  khoaLai() {
    if (!this.khoa) return;
    this.khoa = null;
    this.nghe.forEach((f) => f());
  },
  async doiMatKhau(cu, moi) {
    const raw = await this._moBoc(Kho.caiDat('ket'), cu);
    const meta = await this._boc(raw, moi);
    raw.fill(0);
    Kho.ghi([['CaiDat', 'ket', { gia_tri: meta }]]);
  },
  /** id tài khoản được gắn vào chuỗi mã hóa, nên không tráo được mật khẩu của nick này sang nick khác. */
  async maHoa(id, obj, khoa = this.khoa) {
    if (!khoa) throw new Error('Két đang khóa.');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: byte(id) }, khoa, byte(JSON.stringify(obj)));
    return { ciphertext: sangB64(new Uint8Array(c)), iv: sangB64(iv), phien_ban: '1', da_xoa: '' };
  },
  async giaiMa(id, dong, khoa = this.khoa) {
    if (!khoa) throw new Error('Két đang khóa.');
    if (!dong || dong.da_xoa || !dong.ciphertext) return {};
    try {
      const r = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: tuB64(dong.iv), additionalData: byte(id) }, khoa, tuB64(dong.ciphertext));
      return JSON.parse(new TextDecoder().decode(r));
    } catch (e) {
      throw new Error('Không giải mã được mục này. Dữ liệu có thể đã bị sửa trong Sheet.');
    }
  },
  doc(id) {
    return this.giaiMa(id, Kho.lay('Ket', id));
  },
  /** Tìm mật khẩu dùng chung và mật khẩu ngắn. Chỉ giữ lại id, không giữ mật khẩu. */
  async kiemTra() {
    const nhom = new Map();
    const ngan = new Set();
    for (const tk of Kho.ds('TaiKhoan')) {
      const d = Kho.lay('Ket', tk.id);
      if (!d || d.da_xoa) continue;
      let mk = '';
      try {
        mk = (await this.giaiMa(tk.id, d)).mat_khau || '';
      } catch (e) {
        continue;
      }
      if (!mk) continue;
      if (mk.length < 10) ngan.add(tk.id);
      nhom.set(mk, [...(nhom.get(mk) || []), tk.id]);
    }
    const chung = new Map();
    nhom.forEach((ids) => ids.length > 1 && ids.forEach((id) => chung.set(id, ids.length)));
    return { chung, ngan };
  },
  saoLuu() {
    const co = new Set(Kho.ds('TaiKhoan').map((t) => t.id));
    return JSON.stringify({
      loai: 'trung-tam/sao-luu-ket', v: 1, luc: bayGio(), ket: JSON.parse(Kho.caiDat('ket')),
      tai_khoan: Kho.ds('TaiKhoan').map(({ id, nen_tang, ten_hien_thi, username, link, email_lien_ket }) => ({ id, nen_tang, ten_hien_thi, username, link, email_lien_ket })),
      muc: Kho.ds('Ket').filter((k) => co.has(k.id)).map(({ id, ciphertext, iv }) => ({ id, ciphertext, iv }))
    }, null, 1);
  },
  /** Khôi phục: giải mã bằng mật khẩu chủ của bản sao lưu rồi mã hóa lại bằng két hiện tại. */
  async khoiPhuc(chuoi, matKhau) {
    let b;
    try {
      b = JSON.parse(chuoi);
    } catch (e) {
      b = {};
    }
    if (b.loai !== 'trung-tam/sao-luu-ket' || !b.ket || !Array.isArray(b.muc)) throw new Error('File này không phải bản sao lưu két.');
    const raw = await this._moBoc(JSON.stringify(b.ket), matKhau);
    const khoaCu = await this._nhapDek(raw);
    raw.fill(0);
    const ds = [];
    for (const m of b.muc) {
      const tk = (b.tai_khoan || []).find((t) => t.id === m.id);
      if (!tk) continue;
      const nay = Kho.lay('TaiKhoan', m.id);
      if (!nay) ds.push(['TaiKhoan', m.id, { nen_tang: tk.nen_tang, ten_hien_thi: tk.ten_hien_thi, username: tk.username, link: tk.link, email_lien_ket: tk.email_lien_ket, trang_thai: 'Hoạt động' }]);
      else if (nay.da_xoa) ds.push(['TaiKhoan', m.id, { da_xoa: '' }]);
      ds.push(['Ket', m.id, await this.maHoa(m.id, await this.giaiMa(m.id, m, khoaCu))]);
    }
    Kho.ghi(ds);
    return b.muc.length;
  }
};

function taoMatKhau(dai = 18) {
  const bo = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '!@#$%*-_=+?'];
  const chon = (s) => {
    // Bỏ phần dư để mọi ký tự có xác suất bằng nhau.
    const tran = 256 - (256 % s.length);
    let b;
    do b = crypto.getRandomValues(new Uint8Array(1))[0]; while (b >= tran);
    return s[b % s.length];
  };
  for (;;) {
    const mk = Array.from({ length: dai }, () => chon(bo.join(''))).join('');
    if (bo.every((n) => [...mk].some((c) => n.includes(c)))) return mk;
  }
}

/* ------------------------------------------------------------------ Đọc CSV hoặc ô dán từ Google Sheet */

function tachBang(chu) {
  const s = chu.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const dau = s.slice(0, 5000);
  const dem = (c) => dau.split(c).length;
  const ngan = dau.includes('\t') ? '\t' : dem(';') > dem(',') ? ';' : ',';
  const bang = [];
  let dong = [];
  let o = '';
  let trong = false;
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (trong) {
      if (c === '"' && s[i + 1] === '"') { o += '"'; i += 1; }
      else if (c === '"') trong = false;
      else o += c;
    } else if (c === '"' && o === '') trong = true;
    else if (c === ngan) { dong.push(o); o = ''; }
    else if (c === '\n') { dong.push(o); bang.push(dong); dong = []; o = ''; }
    else o += c;
  }
  if (o !== '' || dong.length) { dong.push(o); bang.push(dong); }
  return bang.map((d) => d.map((x) => x.trim()));
}

const NHAN_COT = [
  ['mat_khau', /mat khau|password|^pass|^mk$/],
  ['username', /dang nhap|user|email|sdt|so dien thoai|tai khoan/],
  ['nen_tang', /nen tang|ung dung|platform/],
  ['thiet_bi', /may|thiet bi|device/],
  ['link', /link|url|duong dan/],
  ['ghi_chu', /ghi chu|note/],
  ['ten', /^ten|^name|hien thi/]
];

/** Tìm dòng tiêu đề trong 10 dòng đầu và ghép cột. */
function nhanCot(bang) {
  let tot = { dong: -1, cot: {}, so: 0 };
  bang.slice(0, 10).forEach((d, i) => {
    const cot = {};
    d.forEach((o, j) => {
      const t = boDau(o);
      const hop = t && t.length < 60 && NHAN_COT.find(([k, re]) => !(k in cot) && re.test(t));
      if (hop) cot[hop[0]] = j;
    });
    const so = Object.keys(cot).length;
    if (so > tot.so) tot = { dong: i, cot, so };
  });
  return tot.so >= 2 ? tot : { dong: -1, cot: {}, so: 0 };
}

const NEN_TANG = ['Facebook', 'TikTok', 'YouTube', 'Zalo', 'Threads', 'Instagram', 'Shopee', 'Telegram', 'Gmail', 'iCloud', 'Microsoft', 'X (Twitter)', 'Website', 'Phần mềm, tool', 'Khác'];
const TU_NEN_TANG = [['Facebook', /facebook|^fb\b|fanpage|meta/], ['TikTok', /tik ?tok|^tt$/], ['YouTube', /you ?tube|^yt$/], ['Zalo', /zalo/], ['Threads', /thread/], ['Instagram', /insta|^ig$/], ['Shopee', /shopee/], ['Telegram', /tele/], ['Gmail', /gmail|google|^mail$/], ['X (Twitter)', /twitter|^x$/]];
const NT_KENH = ['Facebook', 'Instagram', 'Threads', 'TikTok', 'YouTube', 'Zalo', 'Shopee', 'Telegram'];
const LOAI_TAI_CHINH = ['Ngân hàng', 'Chứng khoán', 'Giấy tờ nhà nước'];
/** Nhóm lớn của tài khoản. Phải giống hàm nhomLon_ ở máy chủ. */
const nhomLon = (n) => (LOAI_TAI_CHINH.includes(n.loai) ? 'tai_chinh' : NT_KENH.includes(n.nen_tang) ? 'kenh' : 'dich_vu');
const chuanNenTang = (s) => {
  const t = boDau(s);
  const h = t && TU_NEN_TANG.find(([, re]) => re.test(t));
  return h ? h[0] : String(s || '').trim();
};

/* ------------------------------------------------------------------
   Đọc ghi chép mật khẩu dạng chữ tự do. Chạy hoàn toàn trên máy này.
   ------------------------------------------------------------------ */

const DAU_MUC = [['VNeID', /^v ?neid/], ['eTax Mobile', /e-?tax/], ['VPBankS', /vpbanks/], ['VPBank', /vp ?bank/], ['Outlook VPS', /outlook/], ['VPS', /\bvps\b/], ['VIB', /\bvib\b/],
  ['VCBS', /\bvcbs\b/], ['TCBS', /\btcbs\b/], ['MBS', /\bmbs\b/], ['MB Bank', /\bmb( ?bank)?\b/], ['BIDV', /\bbidv\b/], ['HSC', /\bhsc\b/], ['SSI', /\bssi\b/], ['DNSE', /\bdnse\b/], ['Vietcombank', /vietcombank|\bvcb\b/],
  ['Techcombank', /techcombank|\btcb\b/], ['iCloud', /icloud|apple id/], ['Onesec', /onesec/], ['Samsung', /samsung/], ['Microsoft', /microsoft/], ['Vercel', /vercel/], ...TU_NEN_TANG];
const chuanMail = (s) => { const m = boDau(s).replace(/\.$/, '').match(/^([^\s@]+)@([^\s@]+)$/); if (!m) return ''; const mien = m[2] === 'gmail' ? 'gmail.com' : m[2]; return (mien === 'gmail.com' ? m[1].replace(/\./g, '') : m[1]) + '@' + mien; };
const gonDn = (s) => chuanMail(s) || (laSoVN(s) ? soSach(s) : boDau(s).replace(/^@/, ''));

/** Tách ghi chép thành từng mục {nt, ten, dn[], mk[], ma[]}. biet(chữ) cho biết chữ đó có phải tên đăng nhập đã có trong app. */
function docGhiChep(chu, biet = () => false) {
  const muc = [];
  let nt = '';
  let ht = null;
  let ten = '';
  let truocTrong = true;
  let truocDn = false;
  const moi = () => { ht = { nt, ten, dn: [], mk: [], ma: [] }; ten = ''; muc.push(ht); return ht; };
  const themMk = (v) => { const m = ht || moi(); if (!m.mk.includes(v)) m.mk.push(v); };
  String(chu || '').split(/\r?\n/).forEach((goc) => {
    let d = goc.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim().replace(/^["“”]+|["“”]+$/g, '').trim();
    if (!d) { truocTrong = true; truocDn = false; if (ht && ht.mk.length) ht = null; return; }
    const lienDn = truocDn && !truocTrong;
    truocTrong = false;
    truocDn = false;
    const t = boDau(d);
    if (/xac thuc|authentic|^ma khoi phuc|devnull/.test(t)) return;
    d = d.replace(/^mk ?\d* l[ầa]n /i, '');
    if (/^[0-9a-f]{8}-[0-9a-f]{8}$/i.test(d) || /^\d{4} \d{4}$/.test(d)) { const m = ht || muc[muc.length - 1]; if (m) { m.ma.push(d); ht = m; } return; }
    const nhan = d.match(/^(pass|password|mk|m[ậa]t kh[ẩa]u)\s*[:=]\s*(\S+)$/i);
    if (nhan) { themMk(nhan[2]); return; }
    const laDn = () => {
      if (/^[a-z0-9][a-z0-9.]*\.gmail\.com$/i.test(d)) return d.replace(/\.gmail\.com$/i, '@gmail.com');
      if (/^[^\s@]+@[a-z0-9-]+(\.[a-z]{2,})+$/i.test(d) || /^[a-z0-9.]+@gmail\.?$/i.test(d)) return d.replace(/@gmail\.?$/i, '@gmail.com');
      if (laSoVN(d) || /^\d{12}$/.test(d) || /^\d{3}[CF][A-Z0-9]{6}$/i.test(d) || /^[A-Z]\d{5}$/.test(d) || biet(d)) return d;
      return /^[a-z][a-z0-9]*(\.[a-z0-9]+)+$/.test(d) && !(ht && ht.dn.length && !ht.mk.length) ? d : '';
    };
    const dn = laDn();
    if (dn) {
      if (!ht || ht.mk.length || (ht.dn.length && !lienDn)) moi();
      ht.dn.push(dn);
      truocDn = true;
      return;
    }
    // Đầu mục như "BIDV", "Tài khoản VPS", có thể kèm mật khẩu sau dấu hai chấm.
    const [dau, ...sau] = d.split(/\s*:\s*/);
    const h = !/\d{4,}|[@*#$!]/.test(dau) && dau.split(' ').length <= 6 && DAU_MUC.find(([, re]) => re.test(boDau(dau)));
    if (h) {
      nt = h[0];
      ht = null;
      ten = '';
      const con = sau.join(':').trim();
      if (con && !/\s/.test(con)) themMk(con);
      return;
    }
    if (/\s/.test(d)) { if (!/\d/.test(d)) { ht = null; ten = d; } return; }
    if (d.length < 4) return;
    if (!ht && ten && !muc.some((m) => m.ten === ten)) moi();
    themMk(d);
  });
  return muc.filter((m) => m.mk.length || m.ma.length);
}

/** Tìm tài khoản trong app ứng với một mục ghi chép. Chỉ trả về khi chắc chắn là một tài khoản. */
function timNickGhiChep(m, ds, soCua) {
  const duoi = (n) => (String(n.username || '').match(/đuôi ([A-Za-z0-9]{3,})/) || [])[1];
  const hop = (n) => m.dn.some((x) => {
    const g = gonDn(x);
    const dd = duoi(n);
    return [n.username, soCua(n), n.nen_tang === 'Gmail' ? '' : n.email_lien_ket].some((v) => v && gonDn(v) === g) || (dd && x.toUpperCase().endsWith(dd.toUpperCase())) || boDau(n.link || '').replace(/\/$/, '').endsWith('/' + g);
  });
  const cung = ds.filter((n) => n.nen_tang === m.nt);
  if (m.dn.length) {
    const a = cung.filter(hop);
    if (a.length === 1) return a[0];
    if (a.length > 1) return null;
    const b = ds.filter((n) => duoi(n) && hop(n));
    return b.length === 1 ? b[0] : null;
  }
  const theoTen = m.ten ? ds.filter((n) => boDau(n.ten_hien_thi).includes(boDau(m.ten))) : [];
  if (m.ten) return theoTen.length === 1 ? theoTen[0] : null;
  return cung.length === 1 ? cung[0] : null;
}
