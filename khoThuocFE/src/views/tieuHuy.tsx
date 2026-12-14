import { useState, useEffect } from "react";
import api from "../services/api";
import { useAuthStore } from "../context/useAuthStore";
import { formatDate, getTodayLocal } from "../utils/customFunction";
import AddBtn from "../components/common/addBtn";
import ReloadBtn from "../components/common/reloadBtn";
import { showSuccess, showError } from "../utils/notify";
import { Printer } from "lucide-react";

export default function PhieuTieuHuyView() {
  const authStore = useAuthStore();
  const [danhSachPhieu, setDanhSachPhieu] = useState<any[]>([]);
  const [danhSachThuoc, setDanhSachThuoc] = useState<any[]>([]);
  const [danhSachLo, setDanhSachLo] = useState<any[]>([]);
  const [danhSachTaiKhoan, setDanhSachTaiKhoan] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPhieu, setSelectedPhieu] = useState<any | null>(null);
  const [chiTietPhieu, setChiTietPhieu] = useState<any[]>([]);

  // Form tạo mới
  const [masterForm, setMasterForm] = useState({
    maphieutieuhuy: "",
    ngaylap: getTodayLocal(),
  });

  const [chiTietData, setChiTietData] = useState<any[]>([]);

  // Form cập nhật (GPP)
  const [gppForm, setGppForm] = useState({
    lydo_quyetdinh: "",
    thoigian_dukien: "",
    phuongtieuhuy: "taicho",
    donvi_xuly: "",
    nguoichungkien: "",
  });

  useEffect(() => {
    getData();
  }, []);

  const getData = async () => {
    setIsLoading(true);
    try {
      const isKhoOrSales = authStore.user?.vaitro !== 'Admin';
      const [resPhieu, resThuoc, resLo, resTK]: any = await Promise.all([
        api.get("/phieutieuhuy"),
        api.get("/thuoc"),
        api.get("/lothuoc"),
        isKhoOrSales ? Promise.resolve({ data: [] }) : api.get("/taikhoan").catch(() => ({ data: [] }))
      ]);
      setDanhSachPhieu(resPhieu.data || []);
      setDanhSachThuoc(resThuoc.data || []);
      setDanhSachLo(resLo.data || []);
      setDanhSachTaiKhoan(resTK.data || []);
    } catch (error) {
      console.error("Lỗi tải dữ liệu:", error);
      showError("Lỗi tải dữ liệu");
    } finally {
      setIsLoading(false);
    }
  };

  const getThuocOptionsForRow = (item: any) => {
    if (item.malo) {
      const selectedLo = danhSachLo.find((lo) => lo.malo === Number(item.malo) || String(lo.malo) === String(item.malo));
      if (selectedLo) {
        return danhSachThuoc.filter((t) => String(t.mathuoc) === String(selectedLo.mathuoc));
      }
    }
    // Filter out drugs that don't have any lots with tonkhadung > 0
    return danhSachThuoc.filter(t => 
      danhSachLo.some(lo => String(lo.mathuoc) === String(t.mathuoc) && Number(lo.tonkhadung) > 0)
    );
  };

  const getLoOptionsForRow = (mathuoc: string | number) => {
    if (!mathuoc) return [];
    return danhSachLo.filter((lo: any) => String(lo.mathuoc) === String(mathuoc) && Number(lo.tonkhadung) > 0);
  };

  const handleAddRow = () => {
    setChiTietData([...chiTietData, { mathuoc: "", malo: "", soluongtieuhuy: 0, tonthucte: 0 }]);
  };

  const handleRemoveRow = (index: number) => {
    const updated = [...chiTietData];
    updated.splice(index, 1);
    setChiTietData(updated);
  };

  const handleCreatePhieu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!masterForm.maphieutieuhuy) return showError("Vui lòng nhập mã phiếu");
    if (chiTietData.length === 0) return showError("Vui lòng thêm ít nhất 1 thuốc");

    // Kiểm tra chi tiết
    for (const item of chiTietData) {
      if (!item.malo || Number(item.soluongtieuhuy) <= 0) {
        return showError("Vui lòng chọn lô và nhập số lượng hợp lệ");
      }
      // tonthucte trong state được gán từ tonkhadung (xem dòng chọn lô)
      if (Number(item.soluongtieuhuy) > Number(item.tonthucte)) {
         return showError("Số lượng tiêu hủy không được lớn hơn tồn khả dụng");
      }
    }

    try {
      const payload = {
        maphieutieuhuy: masterForm.maphieutieuhuy,
        ngaylap: masterForm.ngaylap,
        nguoilap: authStore.user?.mataikhoan,
        chitiet: chiTietData.map(c => ({
          malothuoc: c.malo,
          soluongtieuhuy: Number(c.soluongtieuhuy)
        }))
      };

      await api.post("/phieutieuhuy", payload);
      showSuccess("Tạo phiếu tiêu hủy thành công");
      setShowForm(false);
      getData();
    } catch (err: any) {
      showError(err.response?.data?.message || "Lỗi tạo phiếu");
    }
  };

  const openDetailModal = async (phieu: any) => {
    setSelectedPhieu(phieu);
    setGppForm({
      lydo_quyetdinh: phieu.lydo_quyetdinh || "",
      thoigian_dukien: phieu.thoigian_dukien ? phieu.thoigian_dukien.split("T")[0] : "",
      phuongtieuhuy: phieu.phuongtieuhuy || "taicho",
      donvi_xuly: phieu.donvi_xuly || "",
      nguoichungkien: phieu.nguoichungkien || "",
    });
    try {
      const res = await api.get(`/phieutieuhuy/${phieu.maphieutieuhuy}`);
      setChiTietPhieu(res.data.chitiet || []);
      setShowDetailModal(true);
    } catch (err) {
      showError("Lỗi tải chi tiết");
    }
  };

  const handleTrinhDuyet = async () => {
    if (!gppForm.lydo_quyetdinh || gppForm.lydo_quyetdinh.trim() === "") {
      showError("Bắt buộc phải nhập Lý do quyết định tiêu hủy (Chuẩn GPP) trước khi Trình duyệt");
      return;
    }
    try {
      await api.put(`/phieutieuhuy/${selectedPhieu.maphieutieuhuy}`, {
         ...gppForm
      });
      showSuccess("Đã lưu thông tin pháp lý và chuyển trạng thái Chờ Duyệt");
      setShowDetailModal(false);
      getData();
    } catch (err) {
      showError("Lỗi cập nhật");
    }
  };

  const handleDuyet = async () => {
    if (!gppForm.nguoichungkien) {
      showError("Admin bắt buộc phải chọn Người chứng kiến trước khi duyệt");
      return;
    }
    if (!gppForm.thoigian_dukien) {
      showError("Bắt buộc phải nhập Thời gian thực hiện trước khi duyệt & trừ kho");
      return;
    }
    setIsLoading(true);
    try {
      // 1. Lưu thông tin GPP (Lý do, phương pháp, thời gian)
      await api.put(`/phieutieuhuy/${selectedPhieu.maphieutieuhuy}`, {
         ...gppForm
      });
      // 2. Chuyển trạng thái sang Đã Duyệt và Trừ Kho
      await api.put(`/phieutieuhuy/${selectedPhieu.maphieutieuhuy}/approve`, {
        nguoiduyet: authStore.user?.mataikhoan,
        nguoichungkien: gppForm.nguoichungkien,
        trangthai: 'daduyet'
      });
      showSuccess("Đã lưu thông tin, duyệt phiếu và cập nhật tồn kho");
      setShowDetailModal(false);
      getData();
    } catch (err) {
      showError("Lỗi duyệt phiếu");
      setIsLoading(false);
    }
  };

  const handleTuChoi = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn TỪ CHỐI phiếu tiêu hủy này?\nTồn khả dụng sẽ được hoàn trả lại cho các lô thuốc tương ứng.")) return;
    setIsLoading(true);
    try {
      await api.put(`/phieutieuhuy/${selectedPhieu.maphieutieuhuy}/approve`, {
        nguoiduyet: authStore.user?.mataikhoan,
        nguoichungkien: null,
        trangthai: 'dahuy'
      });
      showSuccess("Đã từ chối phiếu tiêu hủy. Tồn kho đã được khôi phục.");
      setShowDetailModal(false);
      getData();
    } catch (err) {
      showError("Lỗi từ chối phiếu");
    } finally {
      setIsLoading(false);
    }
  };

  const inBienBan = () => {
     window.print();
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-red-700 tracking-tight">QUẢN LÝ TIÊU HỦY THUỐC</h1>
          <p className="text-gray-500 mt-1">Tuân thủ quy trình xử lý thuốc cần tiêu hủy theo chuẩn GPP</p>
        </div>
        <div className="flex space-x-3">
          <ReloadBtn func={getData} />
          {authStore.user?.vaitro !== 'Admin' && (
             <AddBtn placeholder="Lập Phiếu Mới" func={() => {
                setMasterForm({ maphieutieuhuy: `TH${Date.now()}`, ngaylap: getTodayLocal() });
                setChiTietData([]);
                setShowForm(true);
             }} />
          )}
        </div>
      </div>

      {/* Danh sách phiếu */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-100 text-gray-700 uppercase text-xs tracking-wider border-b border-gray-200">
              <th className="p-4 font-bold">Mã Phiếu</th>
              <th className="p-4 font-bold">Nguồn gốc</th>
              <th className="p-4 font-bold">Ngày Lập</th>
              <th className="p-4 font-bold">Người Lập</th>
              <th className="p-4 font-bold">Phương pháp</th>
              <th className="p-4 font-bold text-center">Trạng Thái</th>
            </tr>
          </thead>
          <tbody>
            {danhSachPhieu.map((phieu, i) => (
              <tr key={i} className="border-b border-gray-50 hover:bg-red-50/50 cursor-pointer transition-colors" onClick={() => openDetailModal(phieu)}>
                <td className="p-4 font-bold text-red-600">{phieu.maphieutieuhuy}</td>
                <td className="p-4">{phieu.maphieukiemke ? <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded font-bold">Từ Kiểm Kê: {phieu.maphieukiemke}</span> : <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded font-bold">Lập thủ công</span>}</td>
                <td className="p-4">{formatDate(phieu.ngaylap)}</td>
                <td className="p-4 font-medium">{phieu.tennguoilap || "Hệ thống"}</td>
                <td className="p-4 text-sm">{phieu.phuongtieuhuy === 'taicho' ? 'Tại chỗ' : 'Bàn giao ngoài'}</td>
                <td className="p-4 text-center">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    phieu.trangthai === 'nhap' ? 'bg-gray-100 text-gray-600' :
                    phieu.trangthai === 'choduyet' ? 'bg-yellow-100 text-yellow-700' :
                    phieu.trangthai === 'dahuy' ? 'bg-red-100 text-red-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {phieu.trangthai === 'nhap' ? 'Bản Nháp' : phieu.trangthai === 'choduyet' ? 'Chờ Duyệt' : phieu.trangthai === 'dahuy' ? 'Đã Từ Chối' : 'Đã Tiêu Hủy'}
                  </span>
                </td>
              </tr>
            ))}
            {danhSachPhieu.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-gray-400">Chưa có phiếu tiêu hủy nào</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Tạo Phiếu Mới */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-11/12 max-w-5xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="bg-red-600 p-4 flex justify-between items-center rounded-t-2xl">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                LẬP PHIẾU TIÊU HỦY THUỐC
              </h2>
              <button onClick={() => setShowForm(false)} className="text-white hover:bg-red-700 p-1 rounded-lg">✕</button>
            </div>
            
            <form onSubmit={handleCreatePhieu} className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="text-sm font-bold text-gray-700">Mã Phiếu Tiêu Hủy</label>
                  <input type="text" value={masterForm.maphieutieuhuy} onChange={(e) => setMasterForm({...masterForm, maphieutieuhuy: e.target.value})} className="w-full mt-1 p-2 border rounded bg-gray-50 font-bold" required />
                </div>
                <div>
                  <label className="text-sm font-bold text-gray-700">Ngày Lập</label>
                  <input type="date" value={masterForm.ngaylap} disabled className="w-full mt-1 p-2 border rounded bg-gray-50 text-gray-500 cursor-not-allowed" />
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold text-red-700">DANH MỤC THUỐC CẦN TIÊU HỦY</h3>
                  <button type="button" onClick={handleAddRow} className="bg-red-100 text-red-700 px-3 py-1.5 rounded text-sm font-bold hover:bg-red-200">+ Thêm Thuốc</button>
                </div>
                <table className="w-full border-collapse bg-white rounded-lg overflow-hidden shadow-sm">
                  <thead>
                    <tr className="bg-gray-200 text-gray-700 text-xs text-left">
                      <th className="p-2 w-1/3">Thuốc</th>
                      <th className="p-2 w-1/4">Lô (HSD)</th>
                      <th className="p-2 w-1/6 text-center">Tồn Khả Dụng</th>
                      <th className="p-2 w-1/6 text-center">SL Hủy</th>
                      <th className="p-2 w-16"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {chiTietData.map((item, index) => (
                      <tr key={index} className="border-b">
                        <td className="p-2">
                           <select value={item.mathuoc} onChange={(e) => {
                             const updated = [...chiTietData];
                             updated[index].mathuoc = e.target.value;
                             updated[index].malo = "";
                             setChiTietData(updated);
                           }} className="w-full p-2 border rounded outline-none" required>
                              <option value="">- Chọn thuốc -</option>
                              {getThuocOptionsForRow(item).map(t => <option key={t.mathuoc} value={t.mathuoc}>{t.tenthuoc}</option>)}
                           </select>
                        </td>
                        <td className="p-2">
                           <select value={item.malo} onChange={(e) => {
                             const selectedLoId = e.target.value;
                             const lo = danhSachLo.find(l => String(l.malo) === String(selectedLoId));
                             const updated = [...chiTietData];
                             updated[index].malo = selectedLoId;
                             updated[index].tonthucte = lo?.tonkhadung || 0;
                             
                             // Auto-fill max số lượng hủy nếu lô bị khóa hoặc hết hạn
                             if (lo) {
                               const isExpired = (new Date(lo.hansudung).getTime() - new Date().getTime()) <= 0;
                               if (lo.trangthai === 'khoalo' || isExpired) {
                                 updated[index].soluongtieuhuy = lo.tonkhadung;
                               }
                             }
                             
                             setChiTietData(updated);
                           }} disabled={!item.mathuoc} className="w-full p-2 border rounded outline-none" required>
                              <option value="">- Chọn lô -</option>
                              {getLoOptionsForRow(item.mathuoc).map((l:any) => {
                                 const today = new Date();
                                 const hsd = new Date(l.hansudung);
                                 const diffMonths = (hsd.getTime() - today.getTime()) / (1000 * 60 * 60 * 24 * 30);
                                 let warning = "";
                                 if (diffMonths <= 0) warning = " ❌ HẾT HẠN";
                                 else if (diffMonths <= 6) warning = " ⚠️ Cận date";
                                 
                                 return (
                                   <option key={l.malo} value={l.malo}>{l.solo} (HSD: {formatDate(l.hansudung)}){warning}</option>
                                 );
                              })}
                           </select>
                        </td>
                        <td className="p-2 text-center font-bold text-gray-500 bg-gray-50">
                           {item.tonthucte}
                        </td>
                        <td className="p-2">
                           <input type="number" min="1" max={item.tonthucte || 1} value={item.soluongtieuhuy} onChange={(e) => {
                             const updated = [...chiTietData];
                             updated[index].soluongtieuhuy = Number(e.target.value);
                             setChiTietData(updated);
                           }} className="w-full p-2 border rounded outline-none font-bold text-center text-red-600 focus:border-red-500 bg-red-50" required />
                        </td>
                        <td className="p-2 text-center">
                          <button type="button" onClick={() => handleRemoveRow(index)} className="text-red-500 hover:text-red-700 font-bold p-1">X</button>
                        </td>
                      </tr>
                    ))}
                    {chiTietData.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-gray-400">Bấm thêm thuốc để bắt đầu</td></tr>}
                  </tbody>
                </table>
              </div>
              
              <div className="mt-6 flex justify-end">
                <button type="submit" className="bg-red-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-red-700 shadow-md">LƯU PHIẾU NHÁP</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chi Tiết & In PDF */}
      {showDetailModal && selectedPhieu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm print:bg-white print:fixed print:inset-0 print:block">
          <div className="bg-white w-11/12 max-w-4xl rounded-xl shadow-2xl flex flex-col max-h-[90vh] print:w-full print:shadow-none print:max-h-full print:p-0">
            
            <div className="bg-gray-100 p-4 flex justify-between items-center rounded-t-xl print:hidden border-b">
              <h2 className="text-xl font-bold text-gray-800">
                {selectedPhieu.trangthai === 'nhap' ? 'HOÀN THIỆN HỒ SƠ GPP' : 'BIÊN BẢN TIÊU HỦY'}
              </h2>
              <div className="flex gap-2">
                {selectedPhieu.trangthai === 'daduyet' && (
                  <button onClick={inBienBan} className="bg-blue-600 text-white px-3 py-1 rounded flex items-center gap-1 font-bold"><Printer size={16}/> IN PDF</button>
                )}
                <button onClick={() => setShowDetailModal(false)} className="bg-gray-300 px-3 py-1 rounded font-bold hover:bg-gray-400">ĐÓNG</button>
              </div>
            </div>
            
            <div className="p-8 overflow-y-auto print:p-0 print:overflow-visible">
              {/* HEADER BIÊN BẢN (CHỈ HIỂN THỊ KHI IN HOẶC ĐÃ DUYỆT) */}
              <div className="text-center mb-8 border-b pb-4">
                 <h1 className="text-3xl font-extrabold uppercase">Biên Bản Tiêu Hủy Thuốc</h1>
                 <p className="mt-2 text-gray-600 italic">Mã số: {selectedPhieu.maphieutieuhuy} - {selectedPhieu.maphieukiemke ? `Nguồn gốc: ${selectedPhieu.maphieukiemke}` : 'Lập thủ công'}</p>
                 <p className="text-gray-600 italic">Ngày lập: {formatDate(selectedPhieu.ngaylap)}</p>
              </div>

              {/* THÔNG TIN PHÁP LÝ GPP */}
              <div className="grid grid-cols-2 gap-6 mb-8 print:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase">Lý do quyết định tiêu hủy (GPP)</label>
                    <textarea 
                      value={gppForm.lydo_quyetdinh} 
                      onChange={(e) => setGppForm({...gppForm, lydo_quyetdinh: e.target.value})} 
                      disabled={selectedPhieu.trangthai === 'daduyet' || (selectedPhieu.trangthai === 'choduyet' && authStore.user?.vaitro !== 'Admin')}
                      className="w-full mt-1 p-2 border rounded font-medium disabled:bg-gray-50 disabled:border-transparent min-h-[80px]"
                      placeholder="VD: Thuốc hết hạn sử dụng không thể trả lại NCC..."
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase">Thời gian thực hiện</label>
                    <input 
                      type="date"
                      min={getTodayLocal()}
                      value={gppForm.thoigian_dukien} 
                      onChange={(e) => setGppForm({...gppForm, thoigian_dukien: e.target.value})} 
                      disabled={selectedPhieu.trangthai === 'daduyet' || (selectedPhieu.trangthai === 'choduyet' && authStore.user?.vaitro !== 'Admin')}
                      className="w-full mt-1 p-2 border rounded font-medium disabled:bg-gray-50 disabled:border-transparent"
                    />
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase">Phương án tiêu hủy</label>
                    <select 
                      value={gppForm.phuongtieuhuy} 
                      onChange={(e) => setGppForm({...gppForm, phuongtieuhuy: e.target.value})} 
                      disabled={selectedPhieu.trangthai === 'daduyet' || (selectedPhieu.trangthai === 'choduyet' && authStore.user?.vaitro !== 'Admin')}
                      className="w-full mt-1 p-2 border rounded font-medium disabled:bg-gray-50 disabled:border-transparent"
                    >
                       <option value="taicho">Tiêu hủy tại chỗ (Thuốc thông thường)</option>
                       <option value="bangiao_benngoai">Bàn giao ĐV xử lý (Thuốc độc hại)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase">Đơn vị xử lý (Nếu bàn giao)</label>
                    <input 
                      type="text"
                      value={gppForm.donvi_xuly} 
                      onChange={(e) => setGppForm({...gppForm, donvi_xuly: e.target.value})} 
                      disabled={selectedPhieu.trangthai === 'daduyet' || (selectedPhieu.trangthai === 'choduyet' && authStore.user?.vaitro !== 'Admin') || gppForm.phuongtieuhuy === 'taicho'}
                      className="w-full mt-1 p-2 border rounded font-medium disabled:bg-gray-50 disabled:border-transparent"
                      placeholder="Tên công ty môi trường..."
                    />
                  </div>
                </div>
              </div>

              {/* DANH SÁCH CHI TIẾT */}
              <div className="mb-8">
                <h3 className="font-bold uppercase text-gray-700 mb-3 border-l-4 border-red-500 pl-2">Danh mục thuốc tiêu hủy</h3>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100 text-gray-600 text-xs">
                      <th className="border p-2 text-left">Tên Thuốc</th>
                      <th className="border p-2 text-left">Lô</th>
                      <th className="border p-2 text-center">HSD</th>
                      <th className="border p-2 text-center">ĐVT</th>
                      <th className="border p-2 text-right">Số lượng Hủy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chiTietPhieu.map((ct: any, index: number) => (
                      <tr key={index}>
                        <td className="border p-2 font-medium">{ct.tenthuoc}</td>
                        <td className="border p-2 text-sm">{ct.solo}</td>
                        <td className="border p-2 text-center text-sm">{formatDate(ct.hansudung)}</td>
                        <td className="border p-2 text-center text-sm">{ct.tendonvitinh}</td>
                        <td className="border p-2 text-right font-black text-red-600">{ct.soluongtieuhuy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* CHỮ KÝ */}
              <div className="grid grid-cols-3 gap-4 text-center mt-12">
                 <div>
                    <p className="font-bold">NGƯỜI LẬP PHIẾU</p>
                    <p className="text-sm text-gray-500 italic mb-16">(Ký & Ghi rõ họ tên)</p>
                    <p className="font-bold text-red-700">{selectedPhieu.tennguoilap}</p>
                 </div>
                 <div>
                    <p className="font-bold">NGƯỜI CHỨNG KIẾN</p>
                    <p className="text-sm text-gray-500 italic mb-2">(Ký & Ghi rõ họ tên)</p>
                    
                    {/* Input chọn người chứng kiến khi Duyệt */}
                    {(selectedPhieu.trangthai === 'choduyet' || selectedPhieu.trangthai === 'nhap') && authStore.user?.vaitro === 'Admin' ? (
                       <select 
                         value={gppForm.nguoichungkien}
                         onChange={(e) => setGppForm({...gppForm, nguoichungkien: e.target.value})}
                         className="w-full p-2 border border-red-300 rounded font-bold text-red-700 text-center print:hidden mb-12"
                       >
                         <option value="">- BẮT BUỘC CHỌN -</option>
                         {danhSachTaiKhoan.filter(tk => tk.mataikhoan !== authStore.user?.mataikhoan).map(tk => (
                            <option key={tk.mataikhoan} value={tk.mataikhoan}>{tk.tendangnhap} - {tk.vaitro}</option>
                         ))}
                       </select>
                    ) : (
                       <p className="font-bold text-red-700 mt-14">{selectedPhieu.tennguoichungkien}</p>
                    )}
                 </div>
                 <div>
                    <p className="font-bold">PHÊ DUYỆT</p>
                    <p className="text-sm text-gray-500 italic mb-16">(Ký & Ghi rõ họ tên)</p>
                    <p className="font-bold text-red-700">{selectedPhieu.tennguoiduyet}</p>
                 </div>
              </div>

              {/* ACTION BUTTONS (NON-PRINT) */}
              <div className="mt-8 flex justify-end gap-3 print:hidden border-t pt-4">
                 {selectedPhieu.trangthai === 'nhap' && (
                    <button onClick={handleTrinhDuyet} className="bg-yellow-500 text-white font-bold px-6 py-2 rounded shadow hover:bg-yellow-600">
                      LƯU & XÁC NHẬN HOÀN THÀNH (TRÌNH DUYỆT)
                    </button>
                 )}
                 {selectedPhieu.trangthai === 'choduyet' && authStore.user?.vaitro === 'Admin' && (
                    <>
                      <button onClick={handleTuChoi} className="bg-red-600 text-white font-bold px-6 py-2 rounded shadow hover:bg-red-700">
                        TỪ CHỐI
                      </button>
                      <button onClick={handleDuyet} className="bg-green-600 text-white font-bold px-6 py-2 rounded shadow hover:bg-green-700">
                        DUYỆT & TRỪ KHO
                      </button>
                    </>
                 )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
