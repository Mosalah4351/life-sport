const variants = {
  info: 'bg-blue-100 text-blue-800',
  warning: 'bg-amber-100 text-amber-800',
  critical: 'bg-red-100 text-red-800',
  success: 'bg-green-100 text-green-800',
  neutral: 'bg-surface-100 text-surface-700',
  error: 'bg-red-100 text-red-800',
  secondary: 'bg-surface-100 text-surface-600',
};

const sizes = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-0.5 text-xs',
  lg: 'px-3 py-1 text-sm',
};

export default function Badge({ children, variant = 'neutral', size = 'md', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${variants[variant] ?? variants.neutral} ${sizes[size] ?? sizes.md} ${className}`}
    >
      {children}
    </span>
  );
}
