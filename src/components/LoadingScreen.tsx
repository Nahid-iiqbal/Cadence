import React from 'react';

export const LoadingScreen: React.FC = () => (
  <div
    role="status"
    aria-label="Loading Cadence"
    className="fixed inset-0 z-50 min-h-screen w-full bg-light-surface dark:bg-dark-surface graph-paper-bg flex flex-col items-center justify-center px-gutter-lg safe-top"
  >
    <div className="w-full sm:max-w-[320px] flex flex-col items-center gap-gutter-md">
      <div className="w-16 h-16 rounded-2xl border border-light-outline dark:border-dark-outline overflow-hidden flex items-center justify-center animate-logo-breathe bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
        <img
          src="/cadence_logo.jpg"
          alt="Cadence"
          className="w-full h-full object-cover block dark:hidden"
        />
        <img
          src="/cadence_logo_dark.jpg"
          alt="Cadence"
          className="w-full h-full object-cover hidden dark:block"
        />
      </div>

      <span className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
        Cadence
      </span>

      <div className="w-36 h-1.5 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-full overflow-hidden">
        <div className="h-full w-1/2 bg-light-primary dark:bg-dark-primary animate-pulse rounded-full" />
      </div>
    </div>
  </div>
);
