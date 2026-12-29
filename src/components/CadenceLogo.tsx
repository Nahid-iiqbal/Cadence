import React from 'react';

interface CadenceLogoProps {
  className?: string;
}

export const CadenceLogo: React.FC<CadenceLogoProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M2 16.5H6L8.2 12.2L10.6 19.6L13.6 7.5L16.6 24.5L19.4 13L21 16.5H23L29.5 10"
      className="stroke-light-primary dark:stroke-dark-primary"
      strokeWidth="2.4"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    <path
      d="M20.2 19.8L22.6 22.2L29.5 15.3"
      className="stroke-light-primary dark:stroke-dark-primary"
      strokeWidth="2.4"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
  </svg>
);
