import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import Icon, { type IconName } from './Icon';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  iconName?: IconName;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, iconName, error, id, type, ...props }, ref) => {
    const inputId = id ?? `input-${iconName}`;
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div>
        <label
          htmlFor={inputId}
          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600"
        >
          {label}
        </label>
        <div className="relative">
          {iconName && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
              <Icon name={iconName} className="h-5 w-5" />
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            type={inputType}
            className={`w-full rounded border bg-white py-2.5 ${iconName ? 'pl-10' : 'pl-3'} pr-10 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
              error
                ? 'border-red-400 focus:border-red-500'
                : 'border-stone-300 focus:border-emerald-500'
            }`}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none"
              tabIndex={-1}
            >
              <Icon name={showPassword ? 'eye-off' : 'eye'} className="h-5 w-5" />
            </button>
          )}
        </div>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';

export default Input;
