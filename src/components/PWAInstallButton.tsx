import { useEffect, useState } from 'react';
import { Apple, Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  AppRelease,
  checkForAppUpdate,
  openAppUpdate,
} from '../services/appUpdate';

const SHARED_APP_URL = 'https://ais-pre-arvfii7ymim4mzbuzfh4sg-1051134829281.europe-west2.run.app';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [openGuide, setOpenGuide] = useState(false);
  const [tab, setTab] = useState<'android' | 'ios'>(isIOS ? 'ios' : 'android');
  const [copied, setCopied] = useState(false);
  const [appUpdate, setAppUpdate] = useState<AppRelease | null>(null);
  const [updateCheckFailed, setUpdateCheckFailed] = useState(false);

  useEffect(() => {
    void checkForAppUpdate()
      .then(setAppUpdate)
      .catch(() => setUpdateCheckFailed(true));
  }, []);

  if (isInstalled) {
    return null;
  }

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(SHARED_APP_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard fallback ignored
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTab(isIOS ? 'ios' : 'android');
          setOpenGuide(true);
        }}
        className={`rounded-lg bg-[#10b981] hover:bg-[#34d399] text-[#022c22] font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow ${
          compact ? 'h-9 px-2.5 text-xs' : 'h-10 px-4 text-xs'
        }`}
        title="Android APK & iOS Uygulama İndir"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>İndir (APK / iOS)</span>
      </button>

      {openGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#030b16]/82 flex items-center justify-center p-4"
          onClick={() => setOpenGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl silver-panel border border-[#34d399]/50 p-5 text-white shadow-2xl flex flex-col gap-3.5 animate-card-pop max-h-[88dvh] overflow-y-auto thin-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#34d399]" />
                <h3 className="font-display font-bold text-lg text-[#fde68a]">
                  Android &amp; iOS İndirme
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpenGuide(false)}
                className="p-1 text-white/70 hover:text-white cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Platform Switch Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#041426] border border-white/15">
              <button
                type="button"
                onClick={() => setTab('android')}
                className={`h-9 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'android'
                    ? 'bg-[#10b981] text-[#022c22]'
                    : 'text-white/75 hover:bg-white/10'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Android (.APK)
              </button>
              <button
                type="button"
                onClick={() => setTab('ios')}
                className={`h-9 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'ios'
                    ? 'bg-[#38bdf8] text-[#031926]'
                    : 'text-white/75 hover:bg-white/10'
                }`}
              >
                <Apple className="w-3.5 h-3.5" /> iOS (iPhone / iPad)
              </button>
            </div>

            {tab === 'android' ? (
              <div className="flex flex-col gap-2.5">
                {appUpdate && (
                  <button
                    type="button"
                    onClick={() => void openAppUpdate(appUpdate)}
                    className="h-11 rounded-xl bg-[#ffc424] hover:bg-[#fde047] text-[#1c1300] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    <Download className="w-4 h-4" />
                    Yeni sürümü yükle ({appUpdate.version})
                  </button>
                )}
                {!appUpdate && updateCheckFailed && (
                  <p className="text-[11px] text-amber-200">
                    Güncelleme kontrolü şu anda yapılamadı.
                  </p>
                )}
                {isInstallable && (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="h-11 rounded-xl bg-[#10b981] hover:bg-[#34d399] text-[#022c22] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    <Download className="w-4 h-4" /> Telefona Tek Tıkla Yükle
                  </button>
                )}

                <div className="rounded-xl bg-[#072936] border border-emerald-400/35 p-3.5 text-xs text-emerald-100 leading-relaxed">
                  <p className="font-bold text-white mb-1">Hızlı Kurulum (Tarayıcıdan):</p>
                  <p>
                    Android Chrome menüsünden (⋮) <strong>“Uygulamayı Yükle”</strong> veya <strong>“Ana Ekrana Ekle”</strong> seçeneğine dokunun. Oyun tam ekran ve simgeli uygulama gibi açılır.
                  </p>
                </div>

                <div className="rounded-xl bg-[#071e36] border border-[#ffc424]/40 p-3.5 text-xs text-[#dceaff] leading-relaxed flex flex-col gap-2">
                  <p className="font-bold text-[#fde68a]">Doğrudan .APK Dosyası Oluşturma:</p>
                  <p>
                    1. Canlı adresi kopyalayıp <strong>PWABuilder.com</strong> sitesine yapıştırarak 1 dakikada imzalı <strong>.apk</strong> indirebilirsiniz.
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={SHARED_APP_URL}
                      className="flex-1 h-8 px-2 rounded bg-[#041426] border border-white/15 font-mono text-[10.5px] text-[#fde047]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl()}
                      className="h-8 px-2.5 rounded bg-[#ffc424] text-[#1c1300] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Kopyalandı' : 'Kopyala'}
                    </button>
                  </div>
                  <p className="text-[11px] text-white/75">
                    2. Projeye <strong>capacitor.config.json</strong> ve otomatik APK derleyen <strong>.github/workflows/build-apk.yml</strong> eklendi. GitHub’a aktardığınızda Actions sekmesinden <strong>app-debug.apk</strong> otomatik indirilebilir.
                  </p>
                </div>

                <div className="rounded-xl bg-[#071f2e] border border-sky-400/35 p-3 text-[11px] text-sky-100 leading-relaxed">
                  <strong className="text-sky-300">Android Auto Notu:</strong> Google sürüş güvenliği için araç ekranında oyun açılmasına izin vermez. Ancak <strong>Karadeniz &amp; Türk Radyoları</strong> için Media Session desteği aktiftir; direksiyon ve araç ekranından kontrol edilir.
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <a
                  href="/api/download/ios-profile"
                  download="KaradenizOyunKahvesi.mobileconfig"
                  className="h-11 rounded-xl bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#031926] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Download className="w-4 h-4" /> iOS Kurulum Profilini İndir (.mobileconfig)
                </a>

                <div className="rounded-xl bg-[#072936] border border-sky-400/35 p-3.5 text-xs text-sky-100 leading-relaxed">
                  <p className="font-bold text-white mb-1">Profil ile Kurulum (Önerilen):</p>
                  <p>
                    1. Yukarıdaki butona Safari’de dokunup profile izin verin.<br />
                    2. <strong>Ayarlar → Profil İndirildi</strong> bölümüne girip <strong>Yükle</strong> deyin.<br />
                    3. Oyun özel ikonuyla tam ekran olarak ana ekranınıza gelir.
                  </p>
                </div>

                <div className="rounded-xl bg-[#071e36] border border-white/15 p-3.5 text-xs text-[#dceaff] leading-relaxed">
                  <p className="font-bold text-[#fde68a] mb-1">Veya Safari’den Manuel Ekleme:</p>
                  <p>
                    1. Alt çubuktaki <strong>Paylaş</strong> simgesine dokunun.<br />
                    2. <strong>Ana Ekrana Ekle → Ekle</strong> adımlarını seçin.
                  </p>
                </div>

                <p className="text-[10.5px] text-white/65 leading-relaxed">
                  App Store / Xcode (.ipa) derlemesi için projede hazır <strong>capacitor.config.json</strong> dosyası yer alır.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setOpenGuide(false)}
              className="h-10 rounded-xl gold-btn text-xs font-extrabold cursor-pointer"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </>
  );
}
