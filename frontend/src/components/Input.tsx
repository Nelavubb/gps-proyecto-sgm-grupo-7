import { forwardRef, type InputHTMLAttributes } from 'react';
import Icon from './Icon';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  iconName: 'mail' | 'lock' | 'user' | 'phone';
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, iconName, error, id, ...props }, ref) => {
    const inputId = id ?? `input-${iconName}`;

    return (
      <div>
        <label
          htmlFor={inputId}
          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600"
        >
          {label}
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
            <Icon name={iconName} className="h-5 w-5" />
          </span>
          <input
            ref={ref}
            id={inputId}
            className={`w-full rounded border bg-white py-2.5 pl-10 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
              error
                ? 'border-red-400 focus:border-red-500'
                : 'border-stone-300 focus:border-emerald-500'
            }`}
            {...props}
          />
        </div>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';

export default Input;
