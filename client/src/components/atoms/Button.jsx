import { forwardRef } from 'react';
import Spinner from './Spinner';

const variants = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700 focus-visible:ring-primary-500',
  secondary: 'bg-surface-100 text-surface-700 hover:bg-surface-200 focus-visible:ring-surface-500',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500',
  ghost: 'text-surface-600 hover:bg-surface-100 focus-visible:ring-surface-500',
  outline: 'border border-surface-300 text-surface-700 hover:bg-surface-50 focus-visible:ring-surface-500',
  warning: 'bg-amber-500 text-white hover:bg-amber-600 focus-visible:ring-amber-500',
  dark: 'bg-surface-900 text-white hover:bg-surface-800 focus-visible:ring-surface-500',
};

const sizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

const Button = forwardRef(function Button(
  { children, variant = 'primary', size = 'md', disabled, loading, className = '', type = 'button', fullWidth, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center gap-2 font-medium rounded-lg',
        'transition-colors duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
});

export default Button;
