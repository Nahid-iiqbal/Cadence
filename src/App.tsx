import React, { useEffect, useState } from 'react';
import { LoadingScreen } from './components/LoadingScreen';
import { ReminderToast } from './components/ReminderToast';
import { DocketProvider, useDocket } from './context/DocketContext';
import { AllTasksPage } from './pages/AllTasksPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CalendarPage } from './pages/CalendarPage';
import { CalendarPreviewPage } from './pages/CalendarPreviewPage';
import { CtTrackerPage } from './pages/CtTrackerPage';
import { SettingsPage } from './pages/SettingsPage';

const RouterView: React.FC = () => {
  const {
    route,
    activeReminder,
    dismissReminder,
    toggleTask,
    requestReschedule,
    tasks,
    storageSaveError,
    nativeReminderSyncError,
  } = useDocket();
  const [hydrated, setHydrated] = useState<boolean>(() => Array.isArray(tasks));
  const [showLoader, setShowLoader] = useState(false);

  useEffect(() => {
    setHydrated(true);
    setShowLoader(false);
  }, []);

  useEffect(() => {
    if (hydrated) {
      setShowLoader(false);
      return;
    }
    const timer = window.setTimeout(() => setShowLoader(true), 200);
    return () => window.clearTimeout(timer);
  }, [hydrated]);

  let screen: React.ReactNode;
  if (route === 'analytics') {
    screen = (
      <div key="analytics" className="animate-page-enter">
        <AnalyticsPage />
      </div>
    );
  } else if (route === 'ct-tracker') {
    screen = (
      <div key="ct-tracker" className="animate-page-enter">
        <CtTrackerPage />
      </div>
    );
  } else if (route === 'tasks') {
    screen = (
      <div key="tasks" className="animate-page-enter">
        <AllTasksPage />
      </div>
    );
  } else if (route === 'calendar-preview') {
    screen = (
      <div key="calendar-preview" className="animate-page-enter">
        <CalendarPreviewPage />
      </div>
    );
  } else if (route === 'settings') {
    screen = (
      <div key="settings" className="animate-page-enter">
        <SettingsPage />
      </div>
    );
  } else {
    screen = (
      <div key="calendar" className="animate-page-enter">
        <CalendarPage />
      </div>
    );
  }

  return (
    <>
      {showLoader && <LoadingScreen />}
      {storageSaveError && (
        <p
          role="alert"
          className="mx-auto w-full max-w-[480px] border-b border-amber-700 bg-amber-100 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100"
        >
          Some changes could not be saved on this device. Further changes will retry saving.
        </p>
      )}
      {nativeReminderSyncError && (
        <p
          role="alert"
          className="mx-auto w-full max-w-[480px] border-b border-amber-700 bg-amber-100 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100"
        >
          Scheduled reminders and class alarms could not be updated. Check notification and alarm access in Settings.
        </p>
      )}
      <ReminderToast
        reminder={activeReminder}
        onMarkDone={(taskId) => toggleTask(taskId)}
        onReschedule={(taskId) => requestReschedule(taskId)}
        onDismiss={dismissReminder}
      />
      {screen}
    </>
  );
};

export const App: React.FC = () => (
  <DocketProvider>
    <RouterView />
  </DocketProvider>
);

export default App;
