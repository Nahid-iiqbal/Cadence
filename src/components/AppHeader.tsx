import React from 'react';

interface AppHeaderProps {
  left: React.ReactNode;
  right?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ left, right }) => (
  <header className="sticky top-0 z-20 safe-top bg-light-surface dark:bg-dark-surface border-b border-light-outline dark:border-dark-outline px-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-sm">
    <div className="flex items-center gap-gutter-xs">{left}</div>
    {right && <div className="flex items-center gap-gutter-xs">{right}</div>}
  </header>
);

export const IconNavButton: React.FC<{
  icon: string;
  label: string;
  onClick: () => void;
}> = ({ icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="inline-flex items-center justify-center w-8 h-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline rounded-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change ease-state-change"
  >
    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
      {icon}
    </span>
  </button>
);
