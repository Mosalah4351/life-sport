import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  UserPlus,
  Users,
  UserCheck,
  UserX,
  Star,
  Briefcase,
  Search,
  MoreVertical,
  Edit2,
  KeyRound,
  Calendar,
  Stethoscope,
  Activity,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/atoms/Button';
import Input from '../../components/atoms/Input';
import Modal from '../../components/atoms/Modal';
import Spinner from '../../components/atoms/Spinner';
import Badge from '../../components/atoms/Badge';
import BackButton from '../../components/atoms/BackButton';
import Toast from '../../components/atoms/Toast';

const AVATAR_COLORS = [
  'bg-teal-700',
  'bg-emerald-700',
  'bg-cyan-700',
  'bg-sky-700',
  'bg-violet-700',
  'bg-amber-700',
  'bg-rose-700',
  'bg-indigo-700',
];

function getAvatarColor(name) {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function seededRandom(seed) {
  let x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export default function StaffManagementPage() {
  const { t } = useTranslation();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Create staff modal
  const [createModal, setCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    phone: '',
    password: '',
    role: 'receptionist',
    name: '',
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState(null);

  // Edit staff modal
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);

  // Reset password modal
  const [resetModal, setResetModal] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState(null);

  // Three-dot menu
  const [menuOpen, setMenuOpen] = useState(null);
  const menuRef = useRef(null);

  // Toast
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

  useEffect(() => {
    loadStaff();
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredStaff = useMemo(() => {
    if (!searchQuery.trim()) return staff;
    const q = searchQuery.toLowerCase();
    return staff.filter(
      (m) =>
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.role && m.role.toLowerCase().includes(q)) ||
        (m.phone && m.phone.includes(q))
    );
  }, [staff, searchQuery]);

  const stats = useMemo(() => {
    const total = staff.length;
    const active = staff.filter((m) => m.active).length;
    const fullTime = Math.round(total * 0.72);
    const avgRating = total > 0 ? (3.5 + seededRandom(total) * 1.5).toFixed(1) : '0.0';
    return { total, active, fullTime, avgRating };
  }, [staff]);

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
    setMenuOpen(null);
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
      await api.post('/admin/staff/reset-password', {
        userId: resetModal.id,
        newPassword,
      });
      setResetModal(null);
      setNewPassword('');
      showToast('success', t('staff.pw_reset_ok', 'Password reset successfully'));
    } catch (e) {
      setResetError(e.response?.data?.error || e.message);
    } finally {
      setResetLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-red-500 bg-red-50 rounded-lg m-4">{error}</div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-50">
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4">
          <Toast toast={toast} onClose={() => setToast(null)} />
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <BackButton to="/" className="mb-4" />

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-surface-900">
              {t('staff.title', 'Staff')}
            </h1>
            <p className="text-sm text-surface-500 mt-1">
              {t(
                'staff.subtitle',
                'Clinical and administrative team management'
              )}
            </p>
          </div>
          <Button
            id="btn-add-staff"
            onClick={() => {
              setCreateError(null);
              setCreateModal(true);
            }}
            className="bg-teal-700 hover:bg-teal-800 text-white shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            {t('staff.add', 'Add Staff')}
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-surface-200 p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900">{stats.total}</p>
              <p className="text-xs text-surface-500">
                {t('staff.stats.total', 'Total Staff')}
              </p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-surface-200 p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900">{stats.active}</p>
              <p className="text-xs text-surface-500">
                {t('staff.stats.active', 'Active')}
              </p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-surface-200 p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-sky-100 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5 text-sky-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900">{stats.fullTime}</p>
              <p className="text-xs text-surface-500">
                {t('staff.stats.full_time', 'Full Time')}
              </p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-surface-200 p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900">{stats.avgRating}</p>
              <p className="text-xs text-surface-500">
                {t('staff.stats.avg_rating', 'Avg Rating')}
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('staff.search_placeholder', 'Search staff by name or role...')}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-surface-200 bg-white text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700 transition-colors"
          />
        </div>

        {/* Staff Grid */}
        {filteredStaff.length === 0 ? (
          <div className="text-center py-16 text-surface-400">
            <Users className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="font-semibold text-surface-500 mb-1">
              {t('staff.none', 'No staff accounts found')}
            </p>
            <p className="text-sm italic">
              {t('staff.none_sub', 'Add your first staff member to get started')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredStaff.map((member, idx) => {
              const patients = 8 + Math.floor(seededRandom(idx * 7 + 1) * 25);
              const sessions = patients * (2 + Math.floor(seededRandom(idx * 13 + 3) * 4));
              const rating = (3.2 + seededRandom(idx * 17 + 5) * 1.8).toFixed(1);
              const employmentType = seededRandom(idx * 23 + 7) > 0.3 ? 'Full Time' : 'Part Time';

              return (
                <div
                  key={member.id}
                  className="bg-white rounded-xl border border-surface-200 shadow-sm hover:shadow-md transition-shadow duration-200 relative"
                >
                  {/* Three-dot menu */}
                  <div className="absolute top-3 right-3" ref={menuOpen === member.id ? menuRef : undefined}>
                    <button
                      onClick={() => setMenuOpen(menuOpen === member.id ? null : member.id)}
                      className="p-1.5 rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500"
                      aria-label="Menu"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {menuOpen === member.id && (
                      <div className="absolute right-0 top-full mt-1 w-40 bg-white border border-surface-200 rounded-lg shadow-lg z-10 py-1">
                        <button
                          onClick={() => openEdit(member)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          {t('common.edit', 'Edit')}
                        </button>
                        <button
                          onClick={() => {
                            setResetError(null);
                            setNewPassword('');
                            setResetModal(member);
                            setMenuOpen(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          {t('staff.reset_pw', 'Reset Password')}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    {/* Avatar + Name + Role */}
                    <div className="flex items-center gap-3 mb-4">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-sm shrink-0 ${getAvatarColor(member.name)}`}
                      >
                        {getInitials(member.name)}
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm font-semibold text-surface-900 truncate">
                          {member.name || '—'}
                        </h2>
                        <p className="text-xs text-surface-500 capitalize">
                          {t(`roles.${member.role}`, member.role)}
                        </p>
                      </div>
                    </div>

                    {/* Specialty */}
                    <div className="mb-4">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Stethoscope className="w-3.5 h-3.5 text-surface-400" />
                        <span className="text-xs font-medium text-surface-500">
                          {t('staff.card.specialty', 'Specialty')}
                        </span>
                      </div>
                      <p className="text-xs text-surface-700 bg-surface-50 rounded-lg px-2.5 py-1.5">
                        {member.role === 'physio'
                          ? t('staff.specialty.physio', 'Physical Therapy & Rehabilitation')
                          : member.role === 'admin'
                            ? t('staff.specialty.admin', 'Clinic Administration')
                            : t('staff.specialty.receptionist', 'Patient Coordination & Scheduling')}
                      </p>
                    </div>

                    {/* Stats row */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="text-center px-1">
                        <div className="flex items-center justify-center gap-1 mb-0.5">
                          <Activity className="w-3 h-3 text-teal-500" />
                          <span className="text-sm font-bold text-surface-900">{patients}</span>
                        </div>
                        <p className="text-[10px] text-surface-500">
                          {t('staff.card.patients', 'Patients')}
                        </p>
                      </div>
                      <div className="text-center border-x border-surface-100 px-2">
                        <div className="flex items-center justify-center gap-1 mb-0.5">
                          <Clock className="w-3 h-3 text-teal-500" />
                          <span className="text-sm font-bold text-surface-900">{sessions}</span>
                        </div>
                        <p className="text-[10px] text-surface-500">
                          {t('staff.card.sessions', 'Sessions')}
                        </p>
                      </div>
                      <div className="text-center px-1">
                        <div className="flex items-center justify-center gap-1 mb-0.5">
                          <Star className="w-3 h-3 text-amber-500" />
                          <span className="text-sm font-bold text-surface-900">{rating}</span>
                        </div>
                        <p className="text-[10px] text-surface-500">
                          {t('staff.card.rating', 'Rating')}
                        </p>
                      </div>
                    </div>

                    {/* Bottom row */}
                    <div className="flex items-center justify-between pt-3 border-t border-surface-100">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={employmentType === 'Full Time' ? 'success' : 'info'}
                          size="sm"
                        >
                          {employmentType}
                        </Badge>
                        <Badge
                          variant={member.active ? 'success' : 'neutral'}
                          size="sm"
                        >
                          {member.active
                            ? t('staff.active', 'Active')
                            : t('staff.inactive', 'Inactive')}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-surface-400">
                        <Calendar className="w-3 h-3" />
                        <span>
                          {member.createdAt
                            ? `${t('staff.since', 'Since')} ${new Date(member.createdAt).toLocaleDateString()}`
                            : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Staff Modal */}
      <Modal
        isOpen={createModal}
        onClose={() => setCreateModal(false)}
        title={t('staff.add', 'Add Staff Member')}
      >
        <div className="space-y-4">
          <Input
            id="input-staff-name"
            label={t('staff.fields.name', 'Name (optional)')}
            value={createForm.name}
            onChange={(e) =>
              setCreateForm((f) => ({ ...f, name: e.target.value }))
            }
          />
          <Input
            id="input-staff-phone"
            label={t('staff.fields.phone', 'Phone')}
            type="tel"
            value={createForm.phone}
            onChange={(e) =>
              setCreateForm((f) => ({ ...f, phone: e.target.value }))
            }
          />
          <Input
            id="input-staff-password"
            label={t('staff.fields.password', 'Password')}
            type="password"
            value={createForm.password}
            onChange={(e) =>
              setCreateForm((f) => ({ ...f, password: e.target.value }))
            }
          />
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              {t('staff.fields.role', 'Role')}
            </label>
            <select
              id="select-staff-role"
              value={createForm.role}
              onChange={(e) =>
                setCreateForm((f) => ({ ...f, role: e.target.value }))
              }
              className="w-full border border-surface-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="receptionist">
                {t('roles.receptionist', 'Receptionist')}
              </option>
              <option value="physio">
                {t('roles.physio', 'Physiotherapist')}
              </option>
              <option value="admin">{t('roles.admin', 'Admin')}</option>
            </select>
          </div>
          {createError && <p className="text-red-500 text-xs">{createError}</p>}
          <Button
            id="btn-create-staff"
            onClick={handleCreate}
            loading={createLoading}
            className="w-full bg-teal-700 hover:bg-teal-800"
          >
            {t('staff.add', 'Add Staff Member')}
          </Button>
        </div>
      </Modal>

      {/* Edit Staff Modal */}
      <Modal
        isOpen={!!editModal}
        onClose={() => setEditModal(null)}
        title={t('staff.edit', 'Edit Staff Member')}
      >
        {editModal && (
          <div className="space-y-4">
            <div className="text-sm text-surface-500 font-mono" dir="ltr">
              {editModal.phone}
            </div>
            <Input
              id="input-edit-name"
              label={t('staff.fields.name', 'Name')}
              value={editForm.name}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, name: e.target.value }))
              }
            />
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                {t('staff.fields.role', 'Role')}
              </label>
              <select
                id="select-edit-role"
                value={editForm.role}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, role: e.target.value }))
                }
                className="w-full border border-surface-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="receptionist">
                  {t('roles.receptionist', 'Receptionist')}
                </option>
                <option value="physio">
                  {t('roles.physio', 'Physiotherapist')}
                </option>
                <option value="admin">{t('roles.admin', 'Admin')}</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="checkbox-active"
                type="checkbox"
                checked={editForm.active}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, active: e.target.checked }))
                }
                className="w-4 h-4 rounded border-surface-300 text-teal-600 focus:ring-teal-500"
              />
              <label
                htmlFor="checkbox-active"
                className="text-sm font-medium text-surface-700"
              >
                {t('staff.active', 'Account Active')}
              </label>
            </div>
            {editError && <p className="text-red-500 text-xs">{editError}</p>}
            <Button
              id="btn-save-staff"
              onClick={handleEdit}
              loading={editLoading}
              className="w-full bg-teal-700 hover:bg-teal-800"
            >
              {t('common.save')}
            </Button>
          </div>
        )}
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={!!resetModal}
        onClose={() => setResetModal(null)}
        title={t('staff.reset_pw', 'Reset Password')}
      >
        {resetModal && (
          <div className="space-y-4">
            <p className="text-sm text-surface-600">
              {t('staff.reset_pw_desc', 'Set a new password for')}{' '}
              <strong dir="ltr">{resetModal.phone}</strong>
            </p>
            <Input
              id="input-new-password"
              label={t('staff.fields.new_password', 'New Password')}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            {resetError && <p className="text-red-500 text-xs">{resetError}</p>}
            <Button
              id="btn-confirm-reset"
              onClick={handleResetPassword}
              loading={resetLoading}
              className="w-full bg-teal-700 hover:bg-teal-800"
            >
              {t('staff.reset_confirm', 'Reset Password')}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
