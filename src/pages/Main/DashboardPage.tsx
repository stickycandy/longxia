import { useEffect, useState, useRef, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-shell';

interface DashboardPageProps {
  onOpenSettings: () => void;
}

// Default gateway port - can be made configurable later
const DEFAULT_GATEWAY_PORT = 18789;

export const DashboardPage: React.FC<DashboardPageProps> = ({ onOpenSettings }) => {
  const [status, setStatus] = useState<'starting' | 'ready' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [gatewayUrl, setGatewayUrl] = useState<string>('');
  const [gatewayToken, setGatewayToken] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const startServices = async () => {
      try {
        // Get gateway token from config file
        const token = await invoke<string | null>('get_gateway_token');
        setGatewayToken(token);

        // Only start gateway - WebUI is embedded locally
        await invoke('start_gateway');
        
        // Gateway runs on default port
        const wsUrl = `ws://127.0.0.1:${DEFAULT_GATEWAY_PORT}`;
        setGatewayUrl(wsUrl);
        setStatus('ready');
      } catch (error) {
        setStatus('error');
        setErrorMsg(String(error));
      }
    };

    startServices();
  }, []);

  // Build WebUI URL with gateway parameter and token
  const getWebuiSrc = useCallback(() => {
    if (!gatewayUrl) return '';
    let url = `/webui/index.html?gatewayUrl=${encodeURIComponent(gatewayUrl)}`;
    // Append token as hash fragment if available
    if (gatewayToken) {
      url += `#token=${gatewayToken}`;
    }
    return url;
  }, [gatewayUrl, gatewayToken]);

  const openInBrowser = async () => {
    // Open the gateway's built-in dashboard in browser with token
    let url = `http://127.0.0.1:${DEFAULT_GATEWAY_PORT}`;
    if (gatewayToken) {
      url += `/#token=${gatewayToken}`;
    }
    await open(url);
  };

  if (status === 'starting') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-6 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <h2 className="text-xl text-white mb-2">正在启动服务...</h2>
          <p className="text-gray-400">Gateway 服务启动中</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-6 bg-red-500/20 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-xl text-white mb-2">服务启动失败</h2>
          <p className="text-gray-400 mb-6">{errorMsg}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-lg transition-colors"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  const webuiSrc = getWebuiSrc();

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      {/* Top Bar */}
      <div className="h-12 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-md" />
          <span className="text-white font-medium">OpenClaw</span>
          <span className="text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">
            ● 运行中
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => iframeRef.current?.contentWindow?.location.reload()}
            className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-slate-700"
            title="刷新"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            onClick={openInBrowser}
            className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-slate-700"
            title="在浏览器中打开"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </button>
          <button
            onClick={onOpenSettings}
            className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-slate-700"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Embedded WebUI */}
      <div className="flex-1 relative">
        {webuiSrc && (
          <iframe
            ref={iframeRef}
            src={webuiSrc}
            className="absolute inset-0 w-full h-full border-0"
            title="OpenClaw Control UI"
          />
        )}
      </div>
    </div>
  );
};

export default DashboardPage;