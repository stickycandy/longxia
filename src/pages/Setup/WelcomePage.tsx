interface WelcomePageProps {
  onStart: () => void;
}

export const WelcomePage: React.FC<WelcomePageProps> = ({ onStart }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-8">
      <div className="max-w-lg w-full text-center">
        {/* Logo */}
        <div className="mb-8">
          <div className="w-24 h-24 mx-auto bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-purple-500/30">
            <svg
              className="w-14 h-14 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl font-bold text-white mb-4">
          欢迎使用 OpenClaw
        </h1>

        {/* Description */}
        <p className="text-gray-300 text-lg mb-8 leading-relaxed">
          OpenClaw 是一个强大的 AI 助手平台。
          <br />
          让我们开始安装配置吧！
        </p>

        {/* Features */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          <div className="bg-white/5 backdrop-blur rounded-xl p-4">
            <div className="text-2xl mb-2">🚀</div>
            <div className="text-sm text-gray-300">快速部署</div>
          </div>
          <div className="bg-white/5 backdrop-blur rounded-xl p-4">
            <div className="text-2xl mb-2">🔒</div>
            <div className="text-sm text-gray-300">安全可靠</div>
          </div>
          <div className="bg-white/5 backdrop-blur rounded-xl p-4">
            <div className="text-2xl mb-2">⚡</div>
            <div className="text-sm text-gray-300">高性能</div>
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={onStart}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 px-8 rounded-xl 
                     hover:from-purple-500 hover:to-pink-500 transition-all duration-300 
                     shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50
                     transform hover:scale-[1.02] active:scale-[0.98]"
        >
          开始安装
        </button>

        {/* Version */}
        <p className="mt-8 text-gray-500 text-sm">
          OpenClaw Desktop v0.1.0
        </p>
      </div>
    </div>
  );
};

export default WelcomePage;
