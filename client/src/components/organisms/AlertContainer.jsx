import React from 'react';
import { useSelector } from 'react-redux';
import { AnimatePresence } from 'framer-motion';
import AlertToast from '../molecules/AlertToast';

const AlertContainer = () => {
  const alerts = useSelector((state) => state.alerts.items);
  
  // Only show active alerts in the toast container
  const activeAlerts = alerts.filter(a => a.status === 'active');

  return (
    <div
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-50 flex flex-col items-end justify-end px-4 py-6 sm:p-6 gap-2"
    >
      <AnimatePresence>
        {activeAlerts.map((alert) => (
          <AlertToast key={alert._id} alert={alert} />
        ))}
      </AnimatePresence>
    </div>
  );
};

export default AlertContainer;
