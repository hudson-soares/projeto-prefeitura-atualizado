import React from 'react';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  onClose?: () => void;
}

/**
 * Componente de estado de erro padronizado
 */
export const ErrorState: React.FC<ErrorStateProps> = ({
  message,
  onRetry,
  onClose,
}) => {
  return (
    <div
      className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r shadow-sm"
      role="alert"
    >
      <div className="flex justify-between items-start">
        <div className="flex">
          <svg
            className="h-6 w-6 text-red-500 mr-3 flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <div className="flex-1">
            <p className="font-bold text-red-700 mb-1">Atenção</p>
            <p className="text-sm text-red-600">{message}</p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="mt-3 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
              >
                Tentar novamente
              </button>
            )}
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-red-400 hover:text-red-600 ml-4 flex-shrink-0"
            aria-label="Fechar"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorState;

