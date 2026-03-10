import { useEffect, useState, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

interface InstallingPageProps {
  onComplete: () => void;
  onError: (error: string) => void;
  onCancel: () => void;
}

export const InstallingPage: React.FC<InstallingPageProps> = ({
  onComplete,
  onError,
  onCancel,
}) => {
  const [logs, setLogs] = useState<string[]>([]);
  const [status, setStatus] = useState<'installing' | 'success' | 'error'>('installing');
  const logsEndRef = useRef<HTMLDivElement>(null);
  const hasDetectedSuccess = useRef(false);

  useEffect(() => {
    let unlisten: (() => void) | undefined;

    const startInstallation = async () => {
      // Listen for installation progress events
      unlisten = await listen<string>('install-progress', (event) => {
        const log = event.payload;
        setLogs((prev) => [...prev, log]);
        
        // Detect successful installation from log output
        // Look for "installed successfully" or "All done" messages
        if (!hasDetectedSuccess.current && 
            (log.toLowerCase().includes('installed successfully') || 
             log.toLowerCase().includes('all done'))) {
          hasDetectedSuccess.current = true;
          setStatus('success');
          setTimeout(onComplete, 1500);
        }
      });

      try {
        await invoke('install_openclaw');
        // If we haven't detected success from logs, check the command result
        if (!hasDetectedSuccess.current) {
          setStatus('success');
          setTimeout(onComplete, 1500);
        }
      } catch (error) {
        // Only show error if we haven't already detected success
        if (!hasDetectedSuccess.current) {
          setStatus('error');
          onError(String(error));
        }
      }
    };

    startInstallation();

    return () => {
      if (unlisten) unlisten();
    };
  }, [onComplete, onError]);

  // Auto-scroll to bottom
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-8">
      <div className="max-w-2xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            {status === 'installing' && '正在安装 OpenClaw...'}
            {status === 'success' && '安装完成！'}
            {status === 'error' && '安装失败'}
          </h1>
          <p className="text-gray-400">
            {status === 'installing' && '请稍候，正在下载并配置 OpenClaw'}
            {status === 'success' && '即将进入主界面'}
            {status === 'error' && '请检查网络连接后重试'}
          </p>
        </div>

        {/* Progress Indicator */}
        {status === 'installing' && (
          <div className="mb-6">
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-pulse w-full" />
            </div>
          </div>
        )}

        {/* Success Icon */}
        {status === 'success' && (
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        )}

        {/* Log Output */}
        <div className="bg-black/40 backdrop-blur rounded-xl p-4 h-64 overflow-y-auto font-mono text-sm">
          {logs.length === 0 ? (
            <div className="text-gray-500 flex items-center gap-2">
              <span className="animate-spin">⏳</span>
              正在启动安装程序...
            </div>
          ) : (
            logs.map((log, index) => (
              <div key={index} className="text-gray-300 py-0.5">
                <span className="text-purple-400 mr-2">$</span>
                {log}
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>

        {/* Cancel Button */}
        {status === 'installing' && (
          <div className="mt-6 text-center">
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-white transition-colors"
            >
              取消安装
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default InstallingPage;
