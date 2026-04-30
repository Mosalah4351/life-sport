import React from 'react';

const AlertBadge = ({ count }) => {
  if (!count || count <= 0) return null;
  return (
    <div className="absolute -top-1 -right-1 rtl:-left-1 rtl:-right-auto flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-1 ring-white">
      {count > 9 ? '9+' : count}
    </div>
  );
};

export default AlertBadge;
