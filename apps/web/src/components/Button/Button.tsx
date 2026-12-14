import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.scss';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
  icon?: ReactNode;
  loading?: boolean;
}

export const Button = ({
  variant = 'primary',
  icon,
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) => (
  <button
    type={type}
    className={`${styles.button} ${styles[variant]} ${className}`}
    disabled={disabled || loading}
    aria-busy={loading}
    {...props}
  >
    {loading ? <LoaderCircle size={18} className={styles.spinner} /> : icon}
    {children}
  </button>
);
