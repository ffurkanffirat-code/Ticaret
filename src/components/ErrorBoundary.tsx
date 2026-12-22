import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uygulama hatası yakalandı:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 text-center bg-[#06182c] text-white">
          <div className="max-w-md w-full rounded-2xl border border-[#ffc424]/45 bg-[#0b2545] p-6 shadow-2xl flex flex-col items-center gap-4">
            <h1 className="font-display font-bold text-2xl text-[#fde68a]">
              Küçük Bir Aksaklık Oldu
            </h1>
            <p className="text-sm text-[#cfe2f5] leading-relaxed">
              Beklenmeyen bir ekran hatası oluştu. Kaldığınız yerden sorunsuz devam etmek için sayfayı yenileyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-11 px-5 rounded-xl bg-[#ffc424] hover:bg-[#ffd55c] text-[#1c1300] font-extrabold text-sm flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" /> Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
