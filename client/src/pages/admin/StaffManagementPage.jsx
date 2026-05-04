import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { UserPlus, Shield, UserCheck, UserX, Users } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/atoms/Button';
import Input from '../../components/atoms/Input';
import Modal from '../../components/atoms/Modal';
import Spinner from '../../components/atoms/Spinner';
import Badge from '../../components/atoms/Badge';
import BackButton from '../../components/atoms/BackButton';
import Toast from '../../components/atoms/Toast';

const ROLE_VARIANT = { admin: 'warning', physio: 'success', receptionist: 'neutral' };

export default function StaffManagementPage() {
  const { t } = useTranslation();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Create staff modal
  const [createModal, setCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({ phone: '', password: '', role: 'receptionist', name: '' });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState(null);

  // Edit staff modal
  const [editModal, setEditModal] = useState(null); // { staff object }
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);

  // Reset password modal
  const [resetModal, setResetModal] = useState(null); // { id, phone }
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState(null);

  // Toast notifications
  const [toast, setToast] = useState(null);
  const showToast = useCallback((type, message) => setToast({ type, message }), []);

  const loadStaff = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/admin/staff');
      setStaff(res.data);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStaff(); }, []);

  const handleCreate = async () => {
    setCreateError(null);
    if (!createForm.phone || !createForm.password || !createForm.role) {
      setCreateError(t('staff.errors.required', 'Phone, password and role are required'));
      return;
    }
    setCreateLoading(true);
    try {
      await api.post('/admin/staff', createForm);
      setCreateModal(false);
      setCreateForm({ phone: '', password: '', role: 'receptionist', name: '' });
      loadStaff();
      showToast('success', t('staff.created', 'Staff member added successfully'));
    } catch (e) {
      setCreateError(e.response?.data?.error || e.message);
    } finally {
      setCreateLoading(false);
    }
  };

  const openEdit = (member) => {
    setEditModal(member);
    setEditForm({ role: member.role, active: member.active, name: member.name || '' });
    setEditError(null);
  };

  const handleEdit = async () => {
    setEditError(null);
    setEditLoading(true);
    try {
      await api.patch(`/admin/staff/${editModal.id}`, editForm);
      setEditModal(null);
      loadStaff();
      showToast('success', t('staff.updated', 'Staff member updated'));
    } catch (e) {
      setEditError(e.response?.data?.error || e.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setResetError(null);
    if (!newPassword || newPassword.length < 6) {
      setResetError(t('staff.errors.password_min', 'Password must be at least 6 characters'));
      return;
    }
    setResetLoading(true);
    try {
      await api.post('/admin/staff/reset-password', { userId: resetModal.id, newPassword });
      setResetModal(null);
      setNewPassword('');
      showToast('success', t('staff.pw_reset_ok', 'Password reset successfully'));
    } catch (e) {
      setResetError(e.response?.data?.error || e.message);
    } finally {
      setResetLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;
  if (error) return <div className="p-6 text-red-500 bg-red-50 rounded-lg m-4">{error}</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4">
          <Toast toast={toast} onClose={() => setToast(null)} />
        </div>
      )}
      <BackButton to="/" className="mb-4" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-surface-900">{t('staff.title', 'Staff Management')}</h1>
          <p className="text-sm text-surface-500 mt-0.5">{t('staff.subtitle', 'Manage clinic staff accounts')}</p>
        </div>
        <Button id="btn-add-staff" onClick={() => { setCreateError(null); setCreateModal(true); }}>
          <UserPlus className="w-4 h-4 me-2" />
          {t('staff.add', 'Add Staff')}
        </Button>
      </div>

      {staff.length === 0 ? (
        <div className="text-center py-16 text-surface-400">
          <Users className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="font-semibold text-surface-500 mb-1">{t('staff.none', 'No staff accounts found')}</p>
          <p className="text-sm italic">{t('staff.none_sub', 'Add your first staff member to get started')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-50 border-b border-surface-200">
              <tr>
                <th className="px-4 py-3 text-start font-semibold text-surface-700">{t('staff.fields.name', 'Name / Phone')}</th>
                <th className="px-4 py-3 text-start font-semibold text-surface-700">{t('staff.fields.role', 'Role')}</th>
                <th className="px-4 py-3 text-start font-semibold text-surface-700">{t('staff.fields.status', 'Status')}</th>
                <th className="px-4 py-3 text-start font-semibold text-surface-700">{t('staff.fields.joined', 'Joined')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {staff.map(member => (
                <tr key={member.id} className="border-b border-surface-100 hover:bg-surface-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-surface-900">{member.name || '—'}</div>
                    <div className="text-xs text-surface-500" dir="ltr">{member.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={ROLE_VARIANT[member.role] || 'neutral'}>
                      {t(`roles.${member.role}`, member.role)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {member.active ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <UserCheck className="w-3.5 h-3.5" /> {t('staff.active', 'Active')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-surface-400">
                        <UserX className="w-3.5 h-3.5" /> {t('staff.inactive', 'Inactive')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-surface-500 text-xs">
                    {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Button id={`btn-edit-${member.id}`} variant="ghost" size="sm" onClick={() => openEdit(member)}>
                        {t('common.edit')}
                      </Button>
                      <Button id={`btn-reset-${member.id}`} variant="ghost" size="sm"
                        onClick={() => { setResetError(null); setNewPassword(''); setResetModal(member); }}>
                        {t('staff.reset_pw', 'Reset PW')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Staff Modal */}
      <Modal isOpen={createModal} onClose={() => setCreateModal(false)} title={t('staff.add', 'Add Staff Member')}>
        <div className="space-y-4">
          <Input id="input-staff-name" label={t('staff.fields.name', 'Name (optional)')}
            value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
          <Input id="input-staff-phone" label={t('staff.fields.phone', 'Phone')} type="tel"
            value={createForm.phone} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} />
          <Input id="input-staff-password" label={t('staff.fields.password', 'Password')} type="password"
            value={createForm.password} onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))} />
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">{t('staff.fields.role', 'Role')}</label>
            <select
              id="select-staff-role"
              value={createForm.role}
              onChange={e => setCreateForm(f => ({ ...f, role: e.target.value }))}
              className="w-full border border-surface-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="receptionist">{t('roles.receptionist', 'Receptionist')}</option>
              <option value="physio">{t('roles.physio', 'Physiotherapist')}</option>
              <option value="admin">{t('roles.admin', 'Admin')}</option>
            </select>
          </div>
          {createError && <p className="text-red-500 text-xs">{createError}</p>}
          <Button id="btn-create-staff" onClick={handleCreate} loading={createLoading} className="w-full">
            {t('staff.add', 'Add Staff Member')}
          </Button>
        </div>
      </Modal>

      {/* Edit Staff Modal */}
      <Modal isOpen={!!editModal} onClose={() => setEditModal(null)} title={t('staff.edit', 'Edit Staff Member')}>
        {editModal && (
          <div className="space-y-4">
            <div className="text-sm text-surface-500 font-mono" dir="ltr">{editModal.phone}</div>
            <Input id="input-edit-name" label={t('staff.fields.name', 'Name')}
              value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">{t('staff.fields.role', 'Role')}</label>
              <select
                id="select-edit-role"
                value={editForm.role}
                onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
                className="w-full border border-surface-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="receptionist">{t('roles.receptionist', 'Receptionist')}</option>
                <option value="physio">{t('roles.physio', 'Physiotherapist')}</option>
                <option value="admin">{t('roles.admin', 'Admin')}</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="checkbox-active"
                type="checkbox"
                checked={editForm.active}
                onChange={e => setEditForm(f => ({ ...f, active: e.target.checked }))}
                className="w-4 h-4 rounded border-surface-300 text-primary-600 focus:ring-primary-500"
              />
              <label htmlFor="checkbox-active" className="text-sm font-medium text-surface-700">
                {t('staff.active', 'Account Active')}
              </label>
            </div>
            {editError && <p className="text-red-500 text-xs">{editError}</p>}
            <Button id="btn-save-staff" onClick={handleEdit} loading={editLoading} className="w-full">
              {t('common.save')}
            </Button>
          </div>
        )}
      </Modal>

      {/* Reset Password Modal */}
      <Modal isOpen={!!resetModal} onClose={() => setResetModal(null)} title={t('staff.reset_pw', 'Reset Password')}>
        {resetModal && (
          <div className="space-y-4">
            <p className="text-sm text-surface-600">
              {t('staff.reset_pw_desc', 'Set a new password for')} <strong dir="ltr">{resetModal.phone}</strong>
            </p>
            <Input id="input-new-password" label={t('staff.fields.new_password', 'New Password')} type="password"
              value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            {resetError && <p className="text-red-500 text-xs">{resetError}</p>}
            <Button id="btn-confirm-reset" onClick={handleResetPassword} loading={resetLoading} className="w-full">
              {t('staff.reset_confirm', 'Reset Password')}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
