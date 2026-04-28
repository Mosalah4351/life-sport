import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../atoms/Modal';
import Badge from '../atoms/Badge';
import Button from '../atoms/Button';

/**
 * Override Modal for limit/status warnings.
 * D-02b: Lists conditions and requires an override reason.
 */
const OverrideModal = ({ warnings, isOpen, onClose, onConfirm, loading }) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onConfirm(reason);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('checkins.override_required')}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
          <p className="text-amber-800 font-medium mb-3">{t('checkins.warnings_detected')}:</p>
          <div className="flex flex-wrap gap-2">
            {warnings.map((cond) => (
              <Badge key={cond} variant="warning">
                {t(`checkins.warnings.${cond}`)}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            {t('checkins.override_reason_label')}
          </label>
          <textarea
            required
            rows="3"
            className="w-full rounded-lg border-slate-200 focus:border-primary-500 focus:ring-primary-500 text-slate-900"
            placeholder={t('checkins.override_reason_placeholder')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <p className="mt-1 text-xs text-slate-500">{t('checkins.override_audit_warning')}</p>
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClose}
            disabled={loading}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            loading={loading}
            disabled={!reason.trim()}
          >
            {t('checkins.confirm_checkin')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default OverrideModal;
