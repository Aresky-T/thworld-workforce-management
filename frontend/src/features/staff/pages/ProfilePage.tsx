import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/apis';
import { formatDateVi } from '@/utils/dateHelper';
import { User, ShieldCheck, Mail, Phone, Calendar, MapPin, Briefcase, Building } from 'lucide-react';

export const ProfilePage = () => {
  const { userInfo } = useAuthStore();
  const username = userInfo?.username || '';

  // 1. Fetch Staff profile details by username code
  const { data: staffRes, isLoading: staffLoading } = useQuery({
    queryKey: ['staffDetails', username],
    queryFn: () => api.common.getStaffByCode(username),
    enabled: !!username,
  });
  const staff = staffRes?.data?.data;
  const staffId = staff?.id;

  // 2. Fetch contracts by staff ID once staff ID is resolved
  const { data: contractsRes, isLoading: contractsLoading } = useQuery({
    queryKey: ['staffContracts', staffId],
    queryFn: () => api.common.getStaffContracts(staffId!),
    enabled: !!staffId,
  });
  const contracts = contractsRes?.data?.data?.content || [];
  const activeContract = contracts.find((c: any) => c.status === 'A' || c.status === 'ACTIVE');

  const isLoading = staffLoading || (staffId && contractsLoading);

  if (isLoading) {
    return (
      <div className="glass-panel text-center p-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Đang tải hồ sơ...</span>
        </div>
        <p className="mt-3 text-muted">Đang truy vấn hồ sơ nhân sự từ máy chủ...</p>
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="glass-panel text-center p-5">
        <h3 className="text-danger">Không tìm thấy thông tin hồ sơ</h3>
        <p className="text-muted">Vui lòng liên hệ quản trị viên hoặc kiểm tra lại kết nối API.</p>
      </div>
    );
  }

  return (
    <div id="profileTab" className="tab-pane active">
      <div className="profile-info-grid">
        
        {/* Personal Details Card */}
        <div className="profile-section">
          <h3 className="profile-title">
            <User size={18} />
            <span>Thông tin cá nhân</span>
          </h3>
          <div className="profile-row">
            <span className="profile-label">Mã nhân viên:</span>
            <span className="profile-value">{staff.code || 'N/A'}</span>
          </div>
          <div className="profile-row">
            <span className="profile-label">Họ và tên:</span>
            <span className="profile-value">{staff.fullName || 'N/A'}</span>
          </div>
          <div className="profile-row">
            <span className="profile-label">Email:</span>
            <span className="profile-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Mail size={12} className="text-muted" /> {staff.email || 'N/A'}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">Số điện thoại:</span>
            <span className="profile-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Phone size={12} className="text-muted" /> {staff.phone || 'N/A'}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">Giới tính:</span>
            <span className="profile-value">
              {staff.gender === 'M' || staff.gender === 'MALE' ? 'Nam' : (staff.gender === 'F' || staff.gender === 'FEMALE' ? 'Nữ' : 'Khác')}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">Ngày sinh:</span>
            <span className="profile-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={12} className="text-muted" /> {formatDateVi(staff.dateOfBirth)}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">Địa chỉ:</span>
            <span className="profile-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <MapPin size={12} className="text-muted" /> {staff.address || 'N/A'}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">Chức vụ:</span>
            <span className="profile-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Briefcase size={12} className="text-muted" /> {staff.position?.name || 'N/A'}
            </span>
          </div>
          <div className="profile-row">
            <span className="profile-label">Chi nhánh:</span>
            <span className="profile-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Building size={12} className="text-muted" /> {staff.branch?.name || 'N/A'}
            </span>
          </div>
        </div>

        {/* Contract Details Card */}
        <div className="profile-section">
          <h3 className="profile-title">
            <ShieldCheck size={18} />
            <span>Hợp đồng lao động</span>
          </h3>
          {activeContract ? (
            <>
              <div className="profile-row">
                <span className="profile-label">Loại hợp đồng:</span>
                <span className="profile-value fw-bold">
                  {activeContract.contractType === 'FULL_TIME' ? 'Toàn thời gian (Full-time)' : 'Bán thời gian (Part-time)'}
                </span>
              </div>
              <div className="profile-row">
                <span className="profile-label">Giờ làm việc cam kết:</span>
                <span className="profile-value fw-bold">
                  {activeContract.minHoursPerWeek}h - {activeContract.maxHoursPerWeek}h / tuần
                </span>
              </div>
              <div className="profile-row">
                <span className="profile-label">Hiệu lực từ ngày:</span>
                <span className="profile-value">
                  {activeContract.effectiveFrom ? formatDateVi(activeContract.effectiveFrom) : 'N/A'}
                </span>
              </div>
              <div className="profile-row">
                <span className="profile-label">Hiệu lực đến ngày:</span>
                <span className="profile-value">
                  {activeContract.effectiveTo ? formatDateVi(activeContract.effectiveTo) : 'Vô thời hạn'}
                </span>
              </div>
              <div className="profile-row">
                <span className="profile-label">Trạng thái:</span>
                <span className="profile-value">
                  <span className="badge bg-success" style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: '6px' }}>
                    Đang hiệu lực
                  </span>
                </span>
              </div>
            </>
          ) : (
            <div className="text-center p-5 text-muted" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <ShieldCheck size={36} className="text-muted" style={{ opacity: 0.5 }} />
              <p className="mb-0 fw-semibold">Không tìm thấy hợp đồng lao động đang hoạt động.</p>
              <small>Vui lòng liên hệ bộ phận nhân sự để cập nhật.</small>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
export default ProfilePage;
