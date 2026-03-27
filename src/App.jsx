import { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import EmojiPicker from 'emoji-picker-react';
import './App.css';

const MENU_TABS = [
  { id: 'tongquan', name: '📊 Tổng quan' },
  { id: 'giaodich', name: '📝 Giao dịch' },
  { id: 'quy', name: '🏦 Quỹ' },
  { id: 'muctieu', name: '🎯 Mục tiêu' },
  { id: 'khac', name: '⚙️ Khác' }
];

const COLORS_CHI = ['#ff9a9e', '#fecfef', '#a1c4fd', '#c2e9fb', '#fbc2eb'];
const COLORS_THU = ['#8be0d7', '#a18cd1', '#fbc2eb', '#84fab0', '#8fd3f4'];
const formatTien = (val) => String(val).replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const CustomBarTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const [nam, thang] = label.split('-');
    return (
      <div className="bg-white p-4 shadow-lg" style={{ borderRadius: '24px', border: 'none', minWidth: '220px' }}>
        <p className="fw-bold text-dark mb-3 text-center" style={{ fontSize: '1.1rem' }}>Tháng {thang}/{nam}</p>
        <div className="d-flex justify-content-between mb-2 fw-bold" style={{ color: '#EF4444' }}>
          <span>Tổng Chi:</span> <span>{payload.find(p => p.dataKey === 'chi')?.value.toLocaleString('vi-VN')} đ</span>
        </div>
        <div className="d-flex justify-content-between fw-bold" style={{ color: '#10B981' }}>
          <span>Tổng Thu:</span> <span>{payload.find(p => p.dataKey === 'thu')?.value.toLocaleString('vi-VN')} đ</span>
        </div>
      </div>
    );
  }
  return null;
};

const CustomPieTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-white p-3 shadow-lg d-flex align-items-center gap-2" style={{ borderRadius: '16px', border: 'none' }}>
        <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: data.payload.fill }}></div>
        <span className="fw-bold text-secondary">{data.name}:</span>
        <span className="fw-bold" style={{ color: data.payload.fill, fontSize: '1.1rem' }}>{data.value.toLocaleString('vi-VN')} đ</span>
      </div>
    );
  }
  return null;
};

function App() {
  const homNay = new Date().toISOString().split('T')[0];
  const thangHienTai = homNay.substring(0, 7);
  const namHienTai = homNay.substring(0, 4);

  const [trangHienTai, setTrangHienTai] = useState('tongquan'); 
  const [thangLoc, setThangLoc] = useState(thangHienTai);
  
  // Nút gạt Biểu đồ ở Tổng quan
  const [chartView, setChartView] = useState('thang'); 

  const [danhSachGD, setDanhSachGD] = useState([]);
  const [tenNhap, setTenNhap] = useState('');
  const [tienNhap, setTienNhap] = useState('');
  const [loaiNhap, setLoaiNhap] = useState('');
  const [ngayNhap, setNgayNhap] = useState(homNay);
  const [kieuGD, setKieuGD] = useState('chi'); 
  
  const [bolocKieuGD, setBolocKieuGD] = useState('tatca'); 
  const [sortKey, setSortKey] = useState('ngay'); 
  const [sortDesc, setSortDesc] = useState(true);

  const [danhSachDM, setDanhSachDM] = useState([]);
  const [loaiDMLoc, setLoaiDMLoc] = useState('chi');
  const [hienFormDM, setHienFormDM] = useState(false);
  const [tenDMMoi, setTenDMMoi] = useState('');
  const [iconDMMoi, setIconDMMoi] = useState('🏷️');
  const [hienPicker, setHienPicker] = useState(false);

  const [danhSachNS, setDanhSachNS] = useState([]);
  const [loaiNS, setLoaiNS] = useState('');
  const [tienNS, setTienNS] = useState('');

  const [danhSachMT, setDanhSachMT] = useState([]);
  const [hienFormMT, setHienFormMT] = useState(false);
  const [tenMT, setTenMT] = useState('');
  const [tienMT, setTienMT] = useState('');
  const [mucTieuDangNap, setMucTieuDangNap] = useState(null);
  const [soTienNap, setSoTienNap] = useState('');

  const [hienDatePicker, setHienDatePicker] = useState(false);
  const [namView, setNamView] = useState(Number(namHienTai));
  const [moCaiDatDM, setMoCaiDatDM] = useState(false);

  const layDuLieuTuFirebase = async () => {
    try {
      const dataGD = await getDocs(collection(db, "giaodich"));
      const tamGD = []; dataGD.forEach((doc) => tamGD.push({ id: doc.id, ...doc.data() })); setDanhSachGD(tamGD);

      const dataDM = await getDocs(collection(db, "danhmuc"));
      let tamDM = []; dataDM.forEach((doc) => tamDM.push({ id: doc.id, ...doc.data() }));
      if (tamDM.length === 0) {
        const danhMucMacDinh = [
          { ten: 'Ăn uống', loai: 'chi', icon: '🍲' }, { ten: 'Chi tiêu', loai: 'chi', icon: '🛍️' },
          { ten: 'Đi lại', loai: 'chi', icon: '🛵' }, { ten: 'Lương', loai: 'thu', icon: '💰' }
        ];
        for (let dm of danhMucMacDinh) {
          const docRef = await addDoc(collection(db, "danhmuc"), dm);
          tamDM.push({ id: docRef.id, ...dm });
        }
      }
      setDanhSachDM(tamDM);

      const dataNS = await getDocs(collection(db, "ngansach"));
      const tamNS = []; dataNS.forEach((doc) => tamNS.push({ id: doc.id, ...doc.data() })); setDanhSachNS(tamNS);

      const dataMT = await getDocs(collection(db, "muctieu"));
      const tamMT = []; dataMT.forEach((doc) => tamMT.push({ id: doc.id, ...doc.data() })); setDanhSachMT(tamMT);

      const dmChi = tamDM.filter(dm => dm.loai === 'chi' || !dm.loai);
      if (dmChi.length > 0) { if (!loaiNhap) setLoaiNhap(dmChi[0].ten); if (!loaiNS) setLoaiNS(dmChi[0].ten); }
    } catch (error) { console.error("Lỗi:", error); }
  };
  useEffect(() => { layDuLieuTuFirebase(); }, []);

  const thayDoiNgay = (donVi, giaTri) => {
    const current = new Date(ngayNhap);
    if (donVi === 'd') current.setDate(current.getDate() + giaTri);
    if (donVi === 'm') current.setMonth(current.getMonth() + giaTri);
    if (donVi === 'y') current.setFullYear(current.getFullYear() + giaTri);
    setNgayNhap(current.toISOString().split('T')[0]);
  };

  const handleSortClick = (key) => {
    if (sortKey === key) setSortDesc(!sortDesc);
    else { setSortKey(key); setSortDesc(true); }
  };

  const handleLuuGiaoDich = async () => {
    const tienChuan = Number(tienNhap.replace(/\./g, ''));
    if (!tienChuan || !loaiNhap || !ngayNhap) return alert("Vui lòng nhập đủ Số tiền và Ngày!");
    const tenGDThucTe = tenNhap.trim() === '' ? loaiNhap : tenNhap;
    let soTienThucTe = Math.abs(tienChuan);
    if (kieuGD === 'chi') soTienThucTe *= -1;

    await addDoc(collection(db, "giaodich"), { ten: tenGDThucTe, soTien: soTienThucTe, loai: loaiNhap, ngay: ngayNhap });
    layDuLieuTuFirebase(); setTenNhap(''); setTienNhap(''); setNgayNhap(homNay);
  };
  const handleXoaGiaoDich = async (id) => { if(window.confirm("Xóa khoản này?")) { await deleteDoc(doc(db, "giaodich", id)); layDuLieuTuFirebase(); } };
  const handleThemDanhMuc = async () => { if (!tenDMMoi) return; await addDoc(collection(db, "danhmuc"), { ten: tenDMMoi, loai: loaiDMLoc, icon: iconDMMoi }); layDuLieuTuFirebase(); setTenDMMoi(''); setHienFormDM(false); };
  const handleXoaDanhMuc = async (id) => { if(window.confirm("Xóa danh mục?")) { await deleteDoc(doc(db, "danhmuc", id)); layDuLieuTuFirebase(); } };
  const handleLuuNganSach = async () => { const t = Number(tienNS.replace(/\./g, '')); if (!loaiNS || !t) return; await setDoc(doc(db, "ngansach", `${thangLoc}_${loaiNS}`), { thang: thangLoc, loai: loaiNS, soTien: t }); layDuLieuTuFirebase(); setTienNS(''); };
  const handleXoaNganSach = async (id) => { await deleteDoc(doc(db, "ngansach", id)); layDuLieuTuFirebase(); };
  const handleLuuMucTieu = async () => { const t = Number(tienMT.replace(/\./g, '')); if (!tenMT || !t) return; await addDoc(collection(db, "muctieu"), { ten: tenMT, soTien: t, daTichLuy: 0 }); layDuLieuTuFirebase(); setTenMT(''); setTienMT(''); setHienFormMT(false); };
  const xacNhanNapTienMT = async () => { const t = Number(soTienNap.replace(/\./g, '')); if (t > 0 && mucTieuDangNap) { await updateDoc(doc(db, "muctieu", mucTieuDangNap.id), { daTichLuy: mucTieuDangNap.daTichLuy + t }); layDuLieuTuFirebase(); setMucTieuDangNap(null); setSoTienNap(''); } };
  const handleXoaMucTieu = async (id) => { await deleteDoc(doc(db, "muctieu", id)); layDuLieuTuFirebase(); };

  const dmHienThiTrongForm = danhSachDM.filter(dm => dm.loai === kieuGD || !dm.loai);
  const danhMucHienThi = danhSachDM.filter(dm => dm.loai === loaiDMLoc || (!dm.loai && loaiDMLoc === 'chi'));
  const nganSachTrongThang = danhSachNS.filter(ns => ns.thang === thangLoc);
  
  // Dữ liệu hiển thị
  const namHienTaiToView = thangLoc.split('-')[0];
  const giaoDichTrongThang = danhSachGD.filter(gd => gd?.ngay && gd.ngay.startsWith(thangLoc || ''));
  const giaoDichTrongNam = danhSachGD.filter(gd => gd?.ngay && gd.ngay.startsWith(namHienTaiToView || '')); 
  
  let giaoDichHienThiTabGD = giaoDichTrongThang.filter(gd => {
    if (bolocKieuGD === 'thu') return gd.soTien > 0;
    if (bolocKieuGD === 'chi') return gd.soTien < 0;
    return true;
  });
  
  giaoDichHienThiTabGD.sort((a, b) => {
    if (sortKey === 'ngay') {
      const timeA = new Date(a.ngay).getTime();
      const timeB = new Date(b.ngay).getTime();
      return sortDesc ? timeB - timeA : timeA - timeB;
    } else if (sortKey === 'tien') {
      return sortDesc ? b.soTien - a.soTien : a.soTien - b.soTien;
    }
    return 0;
  });

  const tongThu = giaoDichTrongThang.filter(gd => (gd?.soTien || 0) > 0).reduce((sum, gd) => sum + gd.soTien, 0);
  const tongChi = giaoDichTrongThang.filter(gd => (gd?.soTien || 0) < 0).reduce((sum, gd) => sum + Math.abs(gd.soTien), 0);
  const tongThuAll = danhSachGD.filter(gd => (gd?.soTien || 0) > 0).reduce((sum, gd) => sum + gd.soTien, 0);
  const tongChiAll = danhSachGD.filter(gd => (gd?.soTien || 0) < 0).reduce((sum, gd) => sum + Math.abs(gd.soTien), 0);
  const soDuHienTai = tongThuAll - tongChiAll;

  const duLieuChi = giaoDichTrongThang.filter(gd => (gd?.soTien || 0) < 0).reduce((ketQua, gd) => {
    const index = ketQua.findIndex(item => item.name === (gd?.loai || 'Khác'));
    if (index >= 0) ketQua[index].value += Math.abs(gd.soTien);
    else ketQua.push({ name: gd?.loai || 'Khác', value: Math.abs(gd.soTien) });
    return ketQua;
  }, []);

  // Tính toán dữ liệu đường cho biểu đồ năm
  const thongKeCacThang = giaoDichTrongNam.reduce((ketQua, gd) => {
    const thangGD = gd.ngay.substring(0, 7); 
    if (!ketQua[thangGD]) ketQua[thangGD] = { thang: thangGD, thu: 0, chi: 0 };
    if (gd.soTien > 0) ketQua[thangGD].thu += gd.soTien;
    else if (gd.soTien < 0) ketQua[thangGD].chi += Math.abs(gd.soTien);
    return ketQua;
  }, {});
  const duLieuBieuDoDuong = Object.values(thongKeCacThang).sort((a, b) => a.thang.localeCompare(b.thang));

  const activeIndex = MENU_TABS.findIndex(t => t.id === trangHienTai);

  return (
    <div className="container py-4 mb-5">
      {/* MODAL NẠP TIỀN */}
      {mucTieuDangNap && (
        <div className="modal-backdrop-custom">
          <div className="modal-content-custom">
            <h5 className="fw-bold mb-1 text-center text-secondary">Nạp tiền vào</h5>
            <h3 className="text-center text-primary fw-bold mb-4">{mucTieuDangNap.ten}</h3>
            <div className="mb-4">
              <label className="form-label text-muted small fw-bold">Số tiền muốn nạp (VNĐ)</label>
              <input type="text" className="form-control text-center fw-bold text-success shadow-sm" autoFocus value={soTienNap} onChange={(e) => setSoTienNap(formatTien(e.target.value))} style={{borderRadius: '24px', height: '56px', fontSize: '1.2rem'}} />
            </div>
            <div className="d-flex gap-3">
              <button className="btn btn-outline-gray w-50" style={{borderRadius: '20px', height: '50px'}} onClick={() => {setMucTieuDangNap(null); setSoTienNap('');}}>Hủy</button>
              <button className="btn btn-outline-theme w-50" style={{borderRadius: '20px', height: '50px'}} onClick={xacNhanNapTienMT} disabled={!soTienNap}><span>✔️</span> Xác nhận</button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER LOGO */}
      <div className="text-center mb-4 mt-2">
        <img src="/logo.png" alt="Spendwise Logo" style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', marginBottom: '10px', boxShadow: '0 8px 20px rgba(0,0,0,0.1)' }} />
        <h2 className="fw-bold mb-0" style={{background: '-webkit-linear-gradient(45deg, #ff758c, #8be0d7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '1px'}}>SPENDWISE</h2>
        <p className="text-muted small fw-bold mt-1">Quản lý tài chính cá nhân</p>
      </div>

      <div className="d-flex justify-content-center w-100 position-relative z-3">
        <ul className="nav nav-tabs mb-4 w-100" style={{ maxWidth: '800px' }}>
          <div className="sliding-pill d-none d-md-block" style={{ transform: `translateX(${activeIndex * 100}%)` }}></div>
          {MENU_TABS.map((tab) => (
            <li className="nav-item" key={tab.id}>
              <a className={`nav-link fw-bold text-center w-100 ${trangHienTai === tab.id ? 'active' : ''}`} onClick={() => setTrangHienTai(tab.id)} style={{cursor: 'pointer'}}>
                {tab.name}
              </a>
            </li>
          ))}
        </ul>
      </div>

      {/* DATE PICKER TỔNG (ĐÃ FIX: LUÔN LÀ THÁNG) */}
      {(trangHienTai === 'tongquan' || trangHienTai === 'giaodich' || trangHienTai === 'quy') && (
        <div className="d-flex justify-content-center mb-4 position-relative z-2">
          <div className="d-inline-flex align-items-center bg-white shadow-sm px-4 py-2" style={{borderRadius: '30px', cursor: 'pointer'}} onClick={() => setHienDatePicker(true)}>
            <span className="fw-bold text-secondary me-2">Thời gian:</span>
            {/* Luôn hiển thị Tháng */}
            <span className="fw-bold fs-5" style={{color: '#ff758c'}}>Tháng {thangLoc.split('-')[1]}/{thangLoc.split('-')[0]} ▾</span>
          </div>
          
          {hienDatePicker && (
            <>
              <div className="date-picker-overlay" onClick={() => setHienDatePicker(false)}></div>
              <div className="date-picker-popup">
                <div className="d-flex justify-content-between align-items-center mb-3 px-2">
                  <button className="circle-btn" onClick={() => setNamView(namView - 1)}>❮</button>
                  <span className="fw-bold text-primary fs-5">Năm {namView}</span>
                  <button className="circle-btn" onClick={() => setNamView(namView + 1)}>❯</button>
                </div>
                {/* ĐÃ FIX: Lưới GRID khôi phục mọng nước */}
                <div className="month-grid">
                  {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => { 
                    const t = `${namView}-${String(m).padStart(2, '0')}`; 
                    return <button key={m} className={`month-btn ${thangLoc === t ? 'active' : ''}`} onClick={() => { setThangLoc(t); setHienDatePicker(false); }}>T{m}</button> 
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <div className="tab-content" key={trangHienTai}>

        {/* --- TAB 1: TỔNG QUAN --- */}
        {trangHienTai === 'tongquan' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="d-flex align-items-center gap-3">
                <img src="/logo.png" alt="Avatar" style={{width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #fff', boxShadow: '0 4px 15px rgba(0,0,0,0.1)'}} />
                <div>
                  <h4 className="fw-bold mb-0 text-dark">Chào Quang Nguyễn! 👋</h4>
                  <span className="text-muted small">Tóm tắt tài chính tháng này.</span>
                </div>
              </div>
            </div>

            <div className="row g-3 mb-4">
              <div className="col-md-3">
                <div className="card p-4 border-0 shadow-sm h-100" style={{borderRadius: '24px', backgroundColor: soDuHienTai >= 0 ? '#10B981' : '#EF4444', transition: '0.3s'}}>
                  <div className="d-flex align-items-center mb-3">
                    <span className="bg-white rounded-circle d-flex align-items-center justify-content-center me-2" style={{width:'28px', height:'28px', fontSize: '0.9rem'}}>🏦</span>
                    <span className="small fw-bold text-white opacity-75">Số dư hiện tại</span>
                  </div>
                  <h3 className="fw-bold mb-0 text-white">{soDuHienTai >= 0 ? soDuHienTai.toLocaleString('vi-VN') : soDuHienTai.toLocaleString('vi-VN')} đ</h3>
                </div>
              </div>
              <div className="col-md-3">
                <div className="card p-4 border-0 shadow-sm h-100 bg-white" style={{borderRadius: '24px'}}>
                  <div className="d-flex align-items-center mb-3">
                    <span className="bg-light rounded-circle d-flex align-items-center justify-content-center me-2" style={{width:'28px', height:'28px', fontSize: '0.9rem'}}>📈</span>
                    <span className="small fw-bold text-muted">Thu nhập tháng này</span>
                  </div>
                  <h3 className="fw-bold mb-0 text-dark">+{tongThu.toLocaleString('vi-VN')} đ</h3>
                </div>
              </div>
              <div className="col-md-3">
                <div className="card p-4 border-0 shadow-sm h-100 bg-white" style={{borderRadius: '24px'}}>
                  <div className="d-flex align-items-center mb-3">
                    <span className="bg-light rounded-circle d-flex align-items-center justify-content-center me-2" style={{width:'28px', height:'28px', fontSize: '0.9rem'}}>📉</span>
                    <span className="small fw-bold text-muted">Chi tiêu tháng này</span>
                  </div>
                  <h3 className="fw-bold mb-0 text-danger">-{tongChi.toLocaleString('vi-VN')} đ</h3>
                </div>
              </div>
              <div className="col-md-3">
                <div className="card p-4 border-0 shadow-sm h-100 bg-white" style={{borderRadius: '24px'}}>
                  <div className="d-flex align-items-center mb-3">
                    <span className="bg-light rounded-circle d-flex align-items-center justify-content-center me-2" style={{width:'28px', height:'28px', fontSize: '0.9rem'}}>🎯</span>
                    <span className="small fw-bold text-muted">Tiết kiệm tháng này</span>
                  </div>
                  <h3 className="fw-bold mb-0" style={{color: (tongThu - tongChi) >= 0 ? '#3B82F6' : '#EF4444'}}>
                    {(tongThu - tongChi) > 0 ? "+" : ""}{(tongThu - tongChi).toLocaleString('vi-VN')} đ
                  </h3>
                </div>
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-5">
                <div className="card p-4 border-0 shadow-sm h-100 bg-white" style={{borderRadius: '24px'}}>
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <h5 className="fw-bold mb-0 text-dark">Phân tích</h5>
                    <div className="filter-pill-container">
                      <button className={`filter-pill-btn ${chartView === 'thang' ? 'active-all' : ''}`} onClick={() => setChartView('thang')}>Tháng</button>
                      <button className={`filter-pill-btn ${chartView === 'nam' ? 'active-all' : ''}`} onClick={() => setChartView('nam')}>Năm</button>
                    </div>
                  </div>

                  {chartView === 'thang' ? (
                    duLieuChi.length === 0 ? (
                      <div className="d-flex h-100 align-items-center justify-content-center text-muted pb-5">Chưa có chi tiêu tháng này</div>
                    ) : (
                      <div style={{height: '260px'}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={duLieuChi} cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={5} dataKey="value" stroke="none">
                              {duLieuChi.map((e,i)=><Cell key={i} fill={COLORS_CHI[i%5]} />)}
                            </Pie>
                            <Tooltip content={<CustomPieTooltip />} />
                            <Legend verticalAlign="bottom" height={36} iconType="circle"/>
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    )
                  ) : (
                    duLieuBieuDoDuong.length === 0 ? (
                      <div className="d-flex h-100 align-items-center justify-content-center text-muted pb-5">Chưa có dữ liệu năm nay</div>
                    ) : (
                      <div style={{height: '260px', marginLeft: '-20px'}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={duLieuBieuDoDuong} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f2f6" />
                            <XAxis dataKey="thang" tickFormatter={t=>`T${t.split('-')[1]}`} tick={{fill: '#b2bec3', fontSize: 11, fontWeight: 600}} axisLine={false} tickLine={false} dy={10} />
                            <YAxis tickFormatter={v=>v>=1000000?(v/1000000)+'Tr':(v/1000)+'k'} tick={{fill: '#b2bec3', fontSize: 11}} axisLine={false} tickLine={false} />
                            <Tooltip content={<CustomBarTooltip />} cursor={{ stroke: 'rgba(0,0,0,0.05)', strokeWidth: 30 }} />
                            <Legend verticalAlign="bottom" height={20} iconType="circle" wrapperStyle={{paddingTop: '20px', paddingLeft: '20px'}}/>
                            <Line type="monotone" dataKey="thu" name="Tổng Thu" stroke="#10B981" strokeWidth={4} dot={{ r: 4, fill: '#10B981', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6, strokeWidth: 0 }} />
                            <Line type="monotone" dataKey="chi" name="Tổng Chi" stroke="#EF4444" strokeWidth={4} dot={{ r: 4, fill: '#EF4444', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6, strokeWidth: 0 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="col-md-7">
                <div className="card p-4 border-0 shadow-sm h-100 bg-white" style={{borderRadius: '24px'}}>
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <h5 className="fw-bold mb-0">Giao dịch gần đây</h5>
                    <button className="btn btn-outline-theme rounded-pill px-4 py-2" style={{fontSize: '0.85rem'}} onClick={() => setTrangHienTai('giaodich')}><span>➕</span> Thêm giao dịch</button>
                  </div>
                  
                  <div className="table-responsive">
                    <table className="table custom-table text-center w-100 align-middle mb-0">
                      <thead>
                        <tr className="text-muted">
                          <th>Ngày</th>
                          <th>Mô tả</th>
                          <th>Danh mục</th>
                          <th>Số tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {giaoDichTrongThang.slice(0, 5).length === 0 ? (
                          <tr><td colSpan="4" className="text-center py-4 text-muted border-0">Chưa có giao dịch.</td></tr>
                        ) : (
                          giaoDichTrongThang.slice(0, 5).map((gd) => (
                            <tr key={gd.id}>
                              <td className="text-secondary fw-bold">{gd.ngay.split('-').reverse().join('/')}</td>
                              <td className="fw-bold text-dark text-center">{gd.ten}</td>
                              <td>
                                <span className="badge px-3 py-2 shadow-sm" style={{
                                  backgroundColor: gd.soTien > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', 
                                  color: gd.soTien > 0 ? '#10B981' : '#EF4444', 
                                  borderRadius: '10px'
                                }}>
                                  {gd.loai}
                                </span>
                              </td>
                              <td className="fw-bold fs-6" style={{color: gd.soTien > 0 ? '#10B981' : '#EF4444'}}>
                                {gd.soTien > 0 ? "+" : ""}{gd.soTien.toLocaleString('vi-VN')} đ
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  {giaoDichTrongThang.length > 5 && (
                    <div className="text-center mt-3">
                      <span className="text-primary fw-bold small py-2 px-4 rounded-pill" style={{background: 'rgba(59, 130, 246, 0.1)', cursor: 'pointer'}} onClick={() => setTrangHienTai('giaodich')}>Xem tất cả →</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 2: GIAO DỊCH --- */}
        {trangHienTai === 'giaodich' && (
          <div className="row">
            <div className="col-lg-4 mb-4">
              <div className="card p-4 shadow-sm border-0" style={{borderRadius: '24px'}}>
                <h5 className="fw-bold mb-4 text-center">Tạo giao dịch mới</h5>
                
                <div className="mb-4 d-flex justify-content-center custom-radio">
                  <div>
                    <input type="radio" id="radioChi" name="kieu" checked={kieuGD === 'chi'} onChange={() => setKieuGD('chi')} />
                    <label htmlFor="radioChi" className="label-chi shadow-sm">KHOẢN CHI</label>
                  </div>
                  <div>
                    <input type="radio" id="radioThu" name="kieu" checked={kieuGD === 'thu'} onChange={() => setKieuGD('thu')} />
                    <label htmlFor="radioThu" className="label-thu shadow-sm">KHOẢN THU</label>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label text-muted small fw-bold">Ngày giao dịch</label>
                  <div className="d-flex justify-content-between align-items-center bg-white shadow-sm p-2" style={{borderRadius: '20px', border: '1px solid #dfe6e9', height: '56px'}}>
                    <div className="d-flex align-items-center gap-1">
                      <button className="circle-btn" onClick={() => thayDoiNgay('d', -1)}>❮</button>
                      <span className="fw-bold fs-5 text-primary" style={{width: '35px', textAlign: 'center'}}>{ngayNhap.split('-')[2]}</span>
                      <button className="circle-btn" onClick={() => thayDoiNgay('d', 1)}>❯</button>
                    </div>
                    <span className="text-muted fw-bold">/</span>
                    <div className="d-flex align-items-center gap-1">
                      <button className="circle-btn" onClick={() => thayDoiNgay('m', -1)}>❮</button>
                      <span className="fw-bold fs-5 text-primary" style={{width: '35px', textAlign: 'center'}}>{ngayNhap.split('-')[1]}</span>
                      <button className="circle-btn" onClick={() => thayDoiNgay('m', 1)}>❯</button>
                    </div>
                    <span className="text-muted fw-bold">/</span>
                    <div className="d-flex align-items-center gap-1">
                      <button className="circle-btn" onClick={() => thayDoiNgay('y', -1)}>❮</button>
                      <span className="fw-bold fs-5 text-primary" style={{width: '55px', textAlign: 'center'}}>{ngayNhap.split('-')[0]}</span>
                      <button className="circle-btn" onClick={() => thayDoiNgay('y', 1)}>❯</button>
                    </div>
                  </div>
                </div>

                <div className="mb-3"><label className="form-label text-muted small fw-bold">Số tiền (VNĐ)</label><input type="text" className="form-control fw-bold text-primary shadow-sm" value={tienNhap} onChange={(e) => setTienNhap(formatTien(e.target.value))} style={{borderRadius: '16px', height: '50px', fontSize: '1.1rem'}} /></div>
                <div className="mb-3"><label className="form-label text-muted small fw-bold">Danh mục</label><select className="form-select shadow-sm fw-bold" value={loaiNhap} onChange={(e) => setLoaiNhap(e.target.value)} style={{borderRadius: '16px', height: '50px', color: '#576574'}}><option value="">-- Chọn --</option>{dmHienThiTrongForm.map(dm => <option key={dm.id} value={dm.ten}>{dm.icon} {dm.ten}</option>)}</select></div>
                <div className="mb-4"><label className="form-label text-muted small fw-bold">Ghi chú</label><input type="text" className="form-control shadow-sm" value={tenNhap} onChange={(e) => setTenNhap(e.target.value)} style={{borderRadius: '16px', height: '50px'}} /></div>
                
                <button onClick={handleLuuGiaoDich} className="btn btn-outline-theme w-100 shadow-sm" style={{borderRadius: '20px', height: '56px'}} disabled={dmHienThiTrongForm.length === 0}><span>💾</span> LƯU GIAO DỊCH</button>
              </div>
            </div>

            <div className="col-lg-8">
              <div className="card p-4 overflow-auto shadow-sm border-0 bg-white" style={{borderRadius: '24px'}}>
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
                  <h5 className="fw-bold mb-3 mb-md-0">Lịch sử giao dịch</h5>
                  <div className="d-flex flex-wrap gap-2 align-items-center">
                    <div className="filter-pill-container">
                      <button className={`filter-pill-btn ${bolocKieuGD === 'tatca' ? 'active-all' : ''}`} onClick={() => setBolocKieuGD('tatca')}>Tất cả</button>
                      <button className={`filter-pill-btn ${bolocKieuGD === 'thu' ? 'active-thu' : ''}`} onClick={() => setBolocKieuGD('thu')}>Thu</button>
                      <button className={`filter-pill-btn ${bolocKieuGD === 'chi' ? 'active-chi' : ''}`} onClick={() => setBolocKieuGD('chi')}>Chi</button>
                    </div>
                  </div>
                </div>

                <table className="table custom-table text-center w-100 align-middle">
                  <thead>
                    <tr className="text-muted">
                      <th className="pb-3" style={{cursor: 'pointer', userSelect: 'none'}} onClick={() => handleSortClick('ngay')} title="Sắp xếp theo ngày">
                        Ngày {sortKey === 'ngay' && <span className="badge bg-light text-dark ms-1 rounded-pill">{sortDesc ? '↓' : '↑'}</span>}
                      </th>
                      <th className="pb-3 text-center">Mô tả</th>
                      <th className="pb-3">Danh mục</th>
                      <th className="pb-3" style={{cursor: 'pointer', userSelect: 'none'}} onClick={() => handleSortClick('tien')} title="Sắp xếp theo số tiền">
                        Số tiền {sortKey === 'tien' && <span className="badge bg-light text-dark ms-1 rounded-pill">{sortDesc ? '↓' : '↑'}</span>}
                      </th>
                      <th className="pb-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {giaoDichHienThiTabGD.length === 0 ? <tr><td colSpan="5" className="text-muted py-5 text-center border-0">Không tìm thấy giao dịch nào.</td></tr> : giaoDichHienThiTabGD.map((gd) => (
                      <tr key={gd.id}>
                        <td className="text-secondary fw-bold">{gd.ngay.split('-').reverse().join('/')}</td>
                        <td className="fw-bold text-dark text-center">{gd.ten}</td>
                        <td>
                          <span className="badge px-3 py-2 shadow-sm" style={{
                            backgroundColor: gd.soTien > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', 
                            color: gd.soTien > 0 ? '#10B981' : '#EF4444', 
                            borderRadius: '10px'
                          }}>
                            {gd.loai}
                          </span>
                        </td>
                        <td className="fw-bold fs-6" style={{color: gd.soTien > 0 ? '#10B981' : '#EF4444'}}>
                          {gd.soTien > 0 ? "+" : ""}{gd.soTien.toLocaleString('vi-VN')} đ
                        </td>
                        <td><button onClick={() => handleXoaGiaoDich(gd.id)} className="btn btn-sm btn-light text-danger p-2 shadow-sm" style={{borderRadius: '50%'}}>🗑️</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 3: QUỸ --- */}
        {trangHienTai === 'quy' && (
          <div className="row">
            <div className="col-lg-4 mb-4">
              <div className="card p-4 shadow-sm border-0" style={{borderRadius: '24px'}}>
                <h5 className="fw-bold text-center mb-4">Thiết lập Quỹ chi tiêu</h5>
                <div className="mb-3"><label className="form-label text-muted small fw-bold">Chọn Danh mục</label><select className="form-select shadow-sm fw-bold" value={loaiNS} onChange={(e) => setLoaiNS(e.target.value)} style={{borderRadius: '16px', height: '50px', color: '#576574'}}>{danhSachDM.filter(dm => dm.loai === 'chi').map(dm => <option key={dm.id} value={dm.ten}>{dm.icon} {dm.ten}</option>)}</select></div>
                <div className="mb-4"><label className="form-label text-muted small fw-bold">Giới hạn Quỹ (VNĐ)</label><input type="text" className="form-control text-primary fw-bold shadow-sm" value={tienNS} onChange={(e) => setTienNS(formatTien(e.target.value))} style={{borderRadius: '16px', height: '50px'}} /></div>
                <button onClick={handleLuuNganSach} className="btn btn-outline-theme w-100" style={{borderRadius: '16px', height: '50px'}}><span>🎯</span> CẬP NHẬT QUỸ</button>
              </div>
            </div>
            
            <div className="col-lg-8">
              <div className="card p-4 shadow-sm border-0" style={{borderRadius: '24px'}}>
                <h5 className="fw-bold mb-4">Trạng thái các Quỹ trong tháng</h5>
                <div className="row g-3">
                  {nganSachTrongThang.length === 0 && <p className="text-muted">Chưa có quỹ nào được thiết lập cho tháng này.</p>}
                  {nganSachTrongThang.map(ns => { const daChi = giaoDichTrongThang.filter(gd => gd.loai === ns.loai && gd.soTien < 0).reduce((sum, gd) => sum + Math.abs(gd.soTien), 0); const phanTram = Math.min((daChi / ns.soTien) * 100, 100); let mauThanh = phanTram > 85 ? "#EF4444" : phanTram > 50 ? "#F59E0B" : "#10B981"; return (<div className="col-md-6" key={ns.id}><div className="p-4 border rounded-4 bg-white shadow-sm" style={{borderRadius: '20px'}}><div className="d-flex justify-content-between mb-3"><span className="fw-bold text-dark fs-5">{ns.loai}</span><span className="bg-light rounded-circle text-danger d-flex align-items-center justify-content-center shadow-sm" onClick={() => handleXoaNganSach(ns.id)} style={{ cursor: 'pointer', width:'28px', height:'28px' }}>✖</span></div><div className="d-flex justify-content-between fw-bold mb-2"><span style={{color: mauThanh}}>{daChi.toLocaleString('vi-VN')} đ</span><span className="text-secondary">/ {ns.soTien.toLocaleString('vi-VN')} đ</span></div><div className="progress shadow-sm" style={{ height: '12px', borderRadius: '10px', backgroundColor: '#f1f2f6' }}><div className="progress-bar progress-bar-striped progress-bar-animated" style={{ width: `${phanTram}%`, backgroundColor: mauThanh, transition: 'all 0.5s ease' }}></div></div></div></div>);})}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 4: MỤC TIÊU --- */}
        {trangHienTai === 'muctieu' && (
          <div className="row">
            <div className="col-12 mb-4 d-flex justify-content-between align-items-center">
              <h4 className="fw-bold mb-0 text-primary">🎯 Mục tiêu tiết kiệm</h4>
              <button className="btn btn-outline-theme shadow-sm rounded-pill px-4 py-2" onClick={() => setHienFormMT(!hienFormMT)}>
                {hienFormMT ? '✖ Đóng' : '➕ Thêm Mục tiêu'}
              </button>
            </div>
            {hienFormMT && (<div className="col-12 mb-4"><div className="card p-4 border-0 shadow-sm" style={{borderRadius: '24px'}}><div className="row g-3"><div className="col-md-5"><label className="form-label text-muted small fw-bold">Tên mục tiêu</label><input type="text" className="form-control shadow-sm" value={tenMT} onChange={(e) => setTenMT(e.target.value)} style={{borderRadius: '16px', height: '50px'}}/></div><div className="col-md-5"><label className="form-label text-muted small fw-bold">Số tiền cần đạt (VNĐ)</label><input type="text" className="form-control text-primary fw-bold shadow-sm" value={tienMT} onChange={(e) => setTienMT(formatTien(e.target.value))} style={{borderRadius: '16px', height: '50px'}}/></div><div className="col-md-2 d-flex align-items-end"><button className="btn btn-outline-theme w-100 shadow-sm" style={{borderRadius: '16px', height: '50px'}} onClick={handleLuuMucTieu}><span>💾</span> LƯU</button></div></div></div></div>)}
            {danhSachMT.map(mt => { const pt = Math.min((mt.daTichLuy / mt.soTien) * 100, 100); let mau = pt > 85 ? "#ff758c" : pt > 50 ? "#fba1c8" : "#8be0d7"; return (<div className="col-md-6 col-lg-4 mb-4" key={mt.id}><div className="card p-4 h-100 shadow-sm border-0 position-relative" style={{borderRadius: '24px'}}><button onClick={() => handleXoaMucTieu(mt.id)} className="btn btn-sm position-absolute top-0 end-0 m-3 text-danger rounded-circle bg-light p-2 shadow-sm" style={{width:'32px', height:'32px', display:'flex', alignItems:'center', justifyContent:'center'}}>✖</button><h5 className="fw-bold text-dark mb-4 text-center mt-2">{mt.ten}</h5><div className="d-flex justify-content-between small fw-bold mb-2"><span className="text-success fs-6">{mt.daTichLuy.toLocaleString('vi-VN')} đ</span><span className="text-secondary">{mt.soTien.toLocaleString('vi-VN')} đ</span></div><div className="progress mb-4 shadow-sm" style={{ height: '20px', borderRadius: '20px', backgroundColor: '#f1f2f6' }}><div className="progress-bar progress-bar-striped progress-bar-animated text-dark fw-bold" style={{ width: `${pt}%`, backgroundColor: mau, transition: 'all 0.5s ease' }}>{pt >= 10 ? `${pt.toFixed(0)}%` : ''}</div></div><button className="btn btn-outline-theme mt-auto" onClick={() => setMucTieuDangNap(mt)} style={{borderRadius: '16px', height: '50px'}}><span>➕</span> Nạp Tiền</button>{pt >= 100 && <span className="badge mt-3 p-2 text-white shadow-sm" style={{backgroundColor: '#10B981', borderRadius: '12px', fontSize: '0.9rem'}}>🎉 Đã hoàn thành!</span>}</div></div>); })}
          </div>
        )}

        {/* --- TAB 5: KHÁC --- */}
        {trangHienTai === 'khac' && (
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <h4 className="fw-bold mb-4 text-center">Cài đặt Hệ thống</h4>
              <div className="list-group shadow-sm border-0" style={{borderRadius: '24px', overflow: 'hidden'}}>
                <button className="list-group-item list-group-item-action d-flex justify-content-between align-items-center p-4 border-bottom" onClick={() => setMoCaiDatDM(!moCaiDatDM)} style={{cursor: 'pointer'}}>
                  <div className="fw-bold fs-5"><span className="me-3">📁</span> Quản lý Danh mục</div><span className="text-muted fw-bold">{moCaiDatDM ? '▲' : '▼'}</span>
                </button>
                {moCaiDatDM && (
                  <div className="p-4 bg-light border-bottom">
                    <div className="d-flex justify-content-center mb-4 custom-radio">
                        <div><input type="radio" id="radioChiDM" name="kieuDM" checked={loaiDMLoc === 'chi'} onChange={() => setLoaiDMLoc('chi')} /><label htmlFor="radioChiDM" className="label-chi shadow-sm">Khoản Chi</label></div>
                        <div><input type="radio" id="radioThuDM" name="kieuDM" checked={loaiDMLoc === 'thu'} onChange={() => setLoaiDMLoc('thu')} /><label htmlFor="radioThuDM" className="label-thu shadow-sm">Khoản Thu</label></div>
                    </div>
                    {hienFormDM && (
                      <div className="alert bg-white shadow-sm border mb-4" style={{borderRadius: '24px'}}>
                        <h6 className="fw-bold text-center mb-3">Thêm danh mục mới</h6>
                        <div className="row g-2 justify-content-center position-relative">
                          <div className="col-3 col-md-2"><div className="d-flex justify-content-center align-items-center bg-white border shadow-sm" style={{width: '50px', height: '50px', borderRadius: '16px', border: '1px solid #dfe6e9', cursor: 'pointer', margin: '0 auto'}} onClick={() => setHienPicker(!hienPicker)}><span style={{fontSize: '1.5rem'}}>{iconDMMoi}</span></div>{hienPicker && (<div className="position-absolute z-3 shadow" style={{ top: '100%', left: 0, marginTop: '5px' }}><EmojiPicker onEmojiClick={(emoji) => { setIconDMMoi(emoji.emoji); setHienPicker(false); }} width={300} height={400} /></div>)}</div>
                          <div className="col-9 col-md-5"><input type="text" className="form-control shadow-sm fw-bold text-center" placeholder="Tên danh mục..." value={tenDMMoi} onChange={(e) => setTenDMMoi(e.target.value)} style={{borderRadius: '16px', height: '50px'}} /></div>
                          <div className="col-12 col-md-3 d-flex gap-2 mt-2 mt-md-0">
                            <button className="btn btn-outline-theme w-100 shadow-sm" style={{borderRadius: '16px', height: '50px'}} onClick={handleThemDanhMuc}><span>💾</span> LƯU</button>
                            <button className="btn btn-outline-gray w-100 shadow-sm" style={{borderRadius: '16px', height: '50px'}} onClick={() => setHienFormDM(false)}>HỦY</button>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="row g-3">
                      {danhMucHienThi.map(dm => (<div className="col-4 col-md-3" key={dm.id}><div className="card h-100 p-3 d-flex flex-column align-items-center justify-content-center shadow-sm position-relative border-0" style={{background: 'rgba(255,255,255,0.9)', aspectRatio: '1/1', borderRadius: '24px'}}><button onClick={() => handleXoaDanhMuc(dm.id)} className="btn btn-sm position-absolute top-0 end-0 m-1 text-danger border-0 bg-transparent fw-bold">✖</button><div className="d-flex justify-content-center align-items-center mb-2 bg-white" style={{width: '50px', height: '50px', borderRadius: '16px', border: '1px solid #dfe6e9', boxShadow: '0 4px 10px rgba(0,0,0,0.05)'}}><span style={{fontSize: '1.5rem'}}>{dm.icon}</span></div><span className="small fw-bold text-center text-secondary lh-sm">{dm.ten}</span></div></div>))}
                      <div className="col-4 col-md-3"><div className="card h-100 p-3 d-flex flex-column align-items-center justify-content-center shadow-sm border-0" style={{background: 'rgba(255,255,255,0.5)', aspectRatio: '1/1', borderRadius: '24px', border: '2px dashed #b2bec3', cursor: 'pointer'}} onClick={() => setHienFormDM(true)}><div className="d-flex justify-content-center align-items-center mb-2" style={{width: '50px', height: '50px', borderRadius: '16px', border: '2px dashed #b2bec3', backgroundColor: 'rgba(255,255,255,0.4)'}}><span className="fs-3 text-muted">+</span></div><span className="small fw-bold text-muted text-center">Thêm mới</span></div></div>
                    </div>
                  </div>
                )}
                <button className="list-group-item list-group-item-action d-flex justify-content-between align-items-center p-4 border-bottom"><div className="fw-bold text-muted fs-5"><span className="me-3">🌙</span> Giao diện Tối (Sắp ra mắt)</div><span className="text-muted fw-bold">▶</span></button>
                <button className="list-group-item list-group-item-action d-flex justify-content-between align-items-center p-4"><div className="fw-bold text-muted fs-5"><span className="me-3">📄</span> Xuất báo cáo Excel</div><span className="text-muted fw-bold">▶</span></button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;