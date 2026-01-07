import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'error' | 'warning' | 'info';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center font-semibold rounded-full';

  const variantClasses = {
    default:
      'bg-[var(--color-gray-200)] text-[var(--color-gray-800)]',
    success:
      'bg-[var(--color-success-light)] text-[var(--color-success-dark)]',
    error:
      'bg-[var(--color-error-light)] text-[var(--color-error-dark)]',
    warning:
      'bg-[var(--color-warning-light)] text-[var(--color-warning-dark)]',
    info:
      'bg-[var(--color-info-light)] text-[var(--color-info-dark)]',
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-1.5 text-base',
  };

  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  return (
    <span className={classes} {...props}>
      {children}
    </span>
  );
};

export default Badge;

