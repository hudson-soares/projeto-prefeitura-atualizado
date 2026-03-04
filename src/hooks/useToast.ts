import { useToastContext } from '../contexts/ToastContext';
import { ToastType } from '../types/toast';

export const useToast = () => {
  const context = useToastContext();

  return {
    show: (message: string, type?: ToastType, duration?: number) =>
      context.showToast(message, type, duration),
    success: (message: string, duration?: number) =>
      context.success(message, duration),
    error: (message: string, duration?: number) =>
      context.error(message, duration),
    warning: (message: string, duration?: number) =>
      context.warning(message, duration),
    info: (message: string, duration?: number) =>
      context.info(message, duration),
  };
};
