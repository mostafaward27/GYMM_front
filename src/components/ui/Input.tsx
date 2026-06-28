import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-semibold text-slate-400 select-none">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground placeholder-slate-500 outline-none transition-all focus:border-primary/50 focus:ring-2 focus:ring-primary/20 ${
            error ? 'border-rose-500/50 focus:border-rose-500/80 focus:ring-rose-500/20' : ''
          } ${className}`}
          {...props}
        />
        {error && (
          <span className="text-xs font-medium text-rose-500 mt-0.5">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
