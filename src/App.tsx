import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { WelcomePage, InstallingPage } from './pages/Setup';
import { DashboardPage } from './pages/Main';
import { SettingsPage } from './pages/Settings';
import './App.css';

type AppState = 'checking' | 'setup-welcome' | 'setup-installing' | 'main' | 'settings';

function App() {
  const [appState, setAppState] = useState<AppState>('checking');
  const [_installError, setInstallError] = useState<string | null>(null);

  // Check if OpenClaw is already installed
  useEffect(() => {
    const checkInstallation = async () => {
      try {
        const isInstalled = await invoke<boolean>('check_openclaw_installed');
        if (isInstalled) {
          setAppState('main');
        } else {
          setAppState('setup-welcome');
        }
      } catch (error) {
        console.error('Failed to check installation:', error);
        setAppState('setup-welcome');
      }
    };

    checkInstallation();
  }, []);

  const handleStartInstall = useCallback(() => {
    setAppState('setup-installing');
  }, []);

  const handleInstallComplete = useCallback(() => {
    setAppState('main');
  }, []);

  const handleInstallError = useCallback((error: string) => {
    setInstallError(error);
    console.error('Installation error:', error);
  }, []);

  const handleCancelInstall = useCallback(() => {
    setAppState('setup-welcome');
  }, []);

  const handleOpenSettings = useCallback(() => {
    setAppState('settings');
  }, []);

  const handleBackFromSettings = useCallback(() => {
    setAppState('main');
  }, []);

  // Render loading state
  if (appState === 'checking') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Render based on app state
  switch (appState) {
    case 'setup-welcome':
      return <WelcomePage onStart={handleStartInstall} />;

    case 'setup-installing':
      return (
        <InstallingPage
          onComplete={handleInstallComplete}
          onError={handleInstallError}
          onCancel={handleCancelInstall}
        />
      );

    case 'main':
      return <DashboardPage onOpenSettings={handleOpenSettings} />;

    case 'settings':
      return <SettingsPage onBack={handleBackFromSettings} />;

    default:
      return null;
  }
}

export default App;