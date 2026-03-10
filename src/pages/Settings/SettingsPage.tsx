interface SettingsPageProps {
  onBack: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <div className="h-14 bg-slate-800 border-b border-slate-700 flex items-center px-4">
        <button
          onClick={onBack}
          className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-slate-700 mr-3"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-lg font-medium text-white">设置</h1>
      </div>

      {/* Settings Content */}
      <div className="max-w-2xl mx-auto p-6">
        {/* About Section */}
        <div className="bg-slate-800 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-medium text-white mb-4">关于</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">版本</span>
              <span className="text-white">0.1.0</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">OpenClaw</span>
              <span className="text-green-400">已安装</span>
            </div>
          </div>
        </div>

        {/* General Settings */}
        <div className="bg-slate-800 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-medium text-white mb-4">通用设置</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-white">开机自启动</div>
                <div className="text-sm text-gray-500">系统启动时自动运行 OpenClaw</div>
              </div>
              <button className="w-12 h-6 bg-slate-600 rounded-full relative transition-colors">
                <span className="absolute left-1 top-1 w-4 h-4 bg-gray-400 rounded-full transition-transform" />
              </button>
            </div>
            <div className="flex justify-between items-center">
              <div>
                <div className="text-white">最小化到托盘</div>
                <div className="text-sm text-gray-500">关闭窗口时最小化而不是退出</div>
              </div>
              <button className="w-12 h-6 bg-slate-600 rounded-full relative transition-colors">
                <span className="absolute left-1 top-1 w-4 h-4 bg-gray-400 rounded-full transition-transform" />
              </button>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-medium text-red-400 mb-4">危险区域</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-white">重置配置</div>
                <div className="text-sm text-gray-500">清除所有设置并恢复默认值</div>
              </div>
              <button className="bg-red-600/20 text-red-400 hover:bg-red-600/30 px-4 py-2 rounded-lg transition-colors">
                重置
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-gray-500 text-sm">
          <p>OpenClaw Desktop © 2024</p>
          <p className="mt-1">
            <a href="#" className="text-purple-400 hover:text-purple-300">官网</a>
            {' · '}
            <a href="#" className="text-purple-400 hover:text-purple-300">文档</a>
            {' · '}
            <a href="#" className="text-purple-400 hover:text-purple-300">反馈</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
