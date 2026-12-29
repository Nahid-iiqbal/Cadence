import React from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  label: string;
  onToggle: () => void;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, label, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className={`relative inline-flex items-center w-11 h-6 shrink-0 rounded-full border border-light-outline dark:border-dark-outline transition-colors duration-state-change cursor-pointer ${
      checked
        ? 'bg-light-primary dark:bg-dark-primary'
        : 'bg-light-surface-container dark:bg-dark-surface-container'
    }`}
  >
    <span
      className={`inline-block w-4 h-4 rounded-full border border-light-outline dark:border-dark-outline transition-transform duration-state-change ${
        checked
          ? 'translate-x-5 bg-light-on-primary dark:bg-dark-on-primary'
          : 'translate-x-1 bg-light-surface-container-lowest dark:bg-dark-on-surface'
      }`}
    />
  </button>
);
