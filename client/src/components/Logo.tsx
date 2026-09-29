import React from 'react';

export interface LogoProps {
  size?: number;        // default 40
  className?: string;
  showText?: boolean;   // default true
  textClassName?: string;
  titleClassName?: string;
  subtitleClassName?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 40,
  className = '',
  showText = true,
  textClassName = '',
  titleClassName = '',
  subtitleClassName = '',
}) => {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        className="flex-shrink-0 transition-transform duration-200"
      >
        <defs>
          <linearGradient id="hemocareShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="50%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
        </defs>
        <path
          d="M50 8 L85 22 v30 c0 22-15 35-35 42 C30 87 15 74 15 52 V22 Z"
          fill="url(#hemocareShieldGrad)"
        />
        <rect x="42" y="32" width="16" height="40" rx="3" fill="#FFFFFF" />
        <rect x="30" y="44" width="40" height="16" rx="3" fill="#FFFFFF" />
      </svg>

      {showText && (
        <div className={`flex flex-col leading-tight ${textClassName}`}>
          <span className={`text-lg font-bold text-sky-600 tracking-tight ${titleClassName}`}>
            Hemocare
          </span>
          <span className={`text-xs text-slate-500 font-medium ${subtitleClassName}`}>
            Management System
          </span>
        </div>
      )}
    </div>
  );
};

export default Logo;
