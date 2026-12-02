import React, { useEffect, useState } from 'react';
import { KeyRound, Save, User as UserIcon } from 'lucide-react';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    defaultAddress: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName,
        phone: user.phone,
        defaultAddress: user.defaultAddress ?? '',
      });
    }
  }, [user]);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSaving(true);
    try {
      await updateProfile(profileForm);
      showToast('Cập nhật thông tin cá nhân thành công!', 'success');
    } catch (err) {
      setProfileError((err as Error).message);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    if (pwdForm.newPassword !== pwdForm.confirmNewPassword) {
      setPwdError('Xác nhận mật khẩu mới không khớp.');
      return;
    }
    setPwdSaving(true);
    try {
      await changePassword(pwdForm);
      setPwdForm({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
      showToast('Đổi mật khẩu thành công!', 'success');
    } catch (err) {
      setPwdError((err as Error).message);
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-serif text-3xl font-bold">Hồ sơ cá nhân</h1>
        <p className="mt-1 text-sm text-[#5C4750]">
          Cập nhật thông tin liên hệ, địa chỉ giao hàng mặc định và mật khẩu
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile Form */}
        <div className="kasa-card p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-[#F3D4DA] pb-3">
            <UserIcon className="h-5 w-5 text-[#B84A69]" />
            <h2 className="font-serif text-xl font-bold">Thông tin tài khoản</h2>
          </div>

          {profileError && (
            <div className="mb-4 rounded-xl bg-[#FFDDDD] px-3.5 py-2.5 text-sm text-[#2D1E24]">
              {profileError}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5C4750]">
                Email (chỉ đọc)
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFE8C4]/45 px-3.5 py-2 text-sm text-[#5C4750]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Họ và tên
              </label>
              <input
                type="text"
                required
                value={profileForm.fullName}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, fullName: e.target.value })
                }
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Số điện thoại
              </label>
              <input
                type="tel"
                required
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, phone: e.target.value })
                }
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Địa chỉ giao hàng mặc định
              </label>
              <input
                type="text"
                value={profileForm.defaultAddress}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    defaultAddress: e.target.value,
                  })
                }
                placeholder="Nhập địa chỉ mặc định để tự điền khi đặt hàng"
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="kasa-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
            >
              <Save className="h-4 w-4" />
              {profileSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="kasa-card p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-[#F3D4DA] pb-3">
            <KeyRound className="h-5 w-5 text-[#B84A69]" />
            <h2 className="font-serif text-xl font-bold">Đổi mật khẩu</h2>
          </div>

          {pwdError && (
            <div className="mb-4 rounded-xl bg-[#FFDDDD] px-3.5 py-2.5 text-sm text-[#2D1E24]">
              {pwdError}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Mật khẩu hiện tại
              </label>
              <PasswordInput
                required
                value={pwdForm.currentPassword}
                onChange={(e) =>
                  setPwdForm({ ...pwdForm, currentPassword: e.target.value })
                }
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Mật khẩu mới (tối thiểu 8 ký tự, chữ & số)
              </label>
              <PasswordInput
                required
                value={pwdForm.newPassword}
                onChange={(e) =>
                  setPwdForm({ ...pwdForm, newPassword: e.target.value })
                }
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Xác nhận mật khẩu mới
              </label>
              <PasswordInput
                required
                value={pwdForm.confirmNewPassword}
                onChange={(e) =>
                  setPwdForm({
                    ...pwdForm,
                    confirmNewPassword: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={pwdSaving}
              className="kasa-btn-secondary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
            >
              <KeyRound className="h-4 w-4" />
              {pwdSaving ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
