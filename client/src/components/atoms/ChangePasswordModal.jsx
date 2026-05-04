import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';
import api from '../../services/api';

export default function ChangePasswordModal({ isOpen, onClose }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleClose = () => {
    setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setError(null);
    setSuccess(false);
    onClose();
  };

  const handleSubmit = async () => {
    setError(null);
    if (!form.currentPassword || !form.newPassword) {
      setError(t('auth.change_pw.required', 'All fields are required'));
      return;
    }
    if (form.newPassword.length < 6) {
      setError(t('auth.change_pw.too_short', 'New password must be at least 6 characters'));
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError(t('auth.change_pw.mismatch', 'Passwords do not match'));
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword
      });
      setSuccess(true);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={t('auth.change_pw.title', 'Change Password')}>
      {success ? (
        <div className="space-y-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-emerald-800 text-sm font-medium">
            {t('auth.change_pw.success', 'Password changed successfully. You will be signed out of other sessions.')}
          </div>
          <Button onClick={handleClose} className="w-full">{t('common.close', 'Close')}</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <Input
            id="input-current-password"
            label={t('auth.change_pw.current', 'Current Password')}
            type="password"
            value={form.currentPassword}
            onChange={e => setForm(f => ({ ...f, currentPassword: e.target.value }))}
          />
          <Input
            id="input-new-password"
            label={t('auth.change_pw.new', 'New Password')}
            type="password"
            value={form.newPassword}
            onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))}
          />
          <Input
            id="input-confirm-password"
            label={t('auth.change_pw.confirm', 'Confirm New Password')}
            type="password"
            value={form.confirmPassword}
            onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
          />
          {error && <p className="text-red-500 text-xs">{error}</p>}
          <Button id="btn-change-password" onClick={handleSubmit} loading={loading} className="w-full">
            {t('auth.change_pw.submit', 'Change Password')}
          </Button>
        </div>
      )}
    </Modal>
  );
}
