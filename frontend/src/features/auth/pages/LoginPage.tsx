import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/useAuthStore';
import apis from '@/apis';

export const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 1. Call sign-in microservice API
      const signinRes = await apis.auth.signin({ username, password });
      const token = signinRes.data.data;

      if (!token) {
        throw new Error('Không nhận được token từ server');
      }

      // Temporarily store token in localStorage for subsequent API requests
      localStorage.setItem('accessToken', token);
      apis.setAccessToken(token);

      // 2. Fetch User Profile
      const userRes = await apis.auth.getUserByUsername(username);
      const user = userRes.data.data;

      if (!user) {
        throw new Error('Không lấy được thông tin người dùng.');
      }

      // 3. If STAFF role, try fetching additional details (like active branch)
      const userRoles: string[] = (user.groups || []).map((gr: any) => gr.code.toUpperCase());
      let branchCode = null;
      let branchId = null;
      let staffId = '';

      if (
        userRoles.includes('GR_STAFF') ||
        userRoles.includes('STAFF') ||
        userRoles.includes('SUP') ||
        userRoles.includes('GR_SUP') ||
        userRoles.includes('SM') ||
        userRoles.includes('GR_SM')
      ) {
        try {
          const staffDetails = await apis.common.getStaffByCode(username);
          const staff = staffDetails.data.data;
          if (staff) {
            staffId = staff.id;
            if (staff.branch) {
              branchCode = staff.branch.code;
              branchId = staff.branch.id;
            }
          }
        } catch (staffErr: any) {
          toast.error(
            'Lỗi tải thông tin nhân viên: ' +
              (staffErr.error?.message || staffErr.message || 'Unknown error')
          );
        }
      }

      // 4. Save into Zustand State Store
      login(token, '', {
        id: staffId || '',
        username: user.username || '',
        email: user.email || '',
        fullName: user.fullName || undefined,
        roles: userRoles,
        branchCode: branchCode || undefined,
        branchId: branchId || undefined,
        avatarUrl: user.avatarUrl || undefined,
        phone: user.phone || undefined,
      });

      toast.success('Đăng nhập thành công!');

      // 5. Redirect based on role
      if (userRoles.includes('ADMIN') || userRoles.includes('GR_ADMIN')) {
        navigate('/admin/users');
      } else if (
        userRoles.includes('SUP') ||
        userRoles.includes('GR_SUP') ||
        userRoles.includes('SM') ||
        userRoles.includes('GR_SM')
      ) {
        navigate('/manager/schedule');
      } else {
        navigate('/staff/dashboard');
      }
    } catch (error: any) {
      toast.error(error.error?.message || error.message || 'Lỗi kết nối khi đăng nhập');
      await apis.auth.logout();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-overlay">
      <div className="admin-login-card">
        <h2>TH WORLD Đăng nhập</h2>
        <form onSubmit={handleSubmit} id="loginForm">
          <div className="form-group">
            <label htmlFor="loginUsername">Tài khoản</label>
            <input
              type="text"
              id="loginUsername"
              required
              disabled={loading}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder="Nhập tài khoản (admin/manager/staff)"
            />
          </div>
          <div className="form-group">
            <label htmlFor="loginPassword">Mật khẩu</label>
            <input
              type="password"
              id="loginPassword"
              required
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
            />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? 'Đang xử lý...' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  );
};
