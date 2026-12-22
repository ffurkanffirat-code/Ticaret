import { useState } from 'react';
import { Gift, ShieldCheck, X } from 'lucide-react';
import { WalletProfile } from '../services/economy';

interface Props {
  players: WalletProfile[];
  onClose: () => void;
  onSendGift: (targetUid: string, amount: number, title: string, message: string) => Promise<void>;
}

export function AdminGiftModal({ players, onClose, onSendGift }: Props) {
  const [targetUid, setTargetUid] = useState('all');
  const [amount, setAmount] = useState(2500);
  const [title, setTitle] = useState('Yönetici Çay & Altın İkramı');
  const [message, setMessage] = useState('Türk Karadeniz Oyun Kahvesi’nden herkese bol şans!');
  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await onSendGift(targetUid, amount, title, message);
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl silver-panel border border-[#ffc424]/60 text-[#f4f8ff] shadow-2xl overflow-hidden animate-card-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#123763] border-b border-[#93c5fd]/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#ffc424]" />
            <h3 className="font-display font-bold text-lg">Yönetici Hediye Paneli</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-white/10 text-[#dceaff] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void submit(e)} className="p-5 flex flex-col gap-3.5 text-sm">
          <div>
            <label className="text-xs text-[#a9c6e6] block mb-1">Kime Gönderilsin?</label>
            <select
              value={targetUid}
              onChange={(e) => setTargetUid(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#09203a] border border-[#93c5fd]/25 text-sm text-white"
            >
              <option value="all">Herkese (Tüm Oyuncular)</option>
              {players.map((p) => (
                <option key={p.uid} value={p.uid}>
                  {p.displayName} (₺{p.balance.toLocaleString('tr-TR')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-[#a9c6e6] block mb-1">Hediye Tutarı (₺)</label>
            <div className="grid grid-cols-4 gap-1.5 mb-2">
              {[1000, 2500, 5000, 10000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`h-8 rounded text-xs font-mono font-bold cursor-pointer ${
                    amount === preset
                      ? 'gold-btn'
                      : 'bg-[#123763] border border-[#93c5fd]/20 text-[#dceaff]'
                  }`}
                >
                  ₺{preset / 1000}k
                </button>
              ))}
            </div>
            <input
              type="number"
              min={50}
              max={250000}
              step={50}
              value={amount}
              onChange={(e) => setAmount(Math.max(50, Math.min(250000, Number(e.target.value) || 50)))}
              className="w-full h-10 px-3 rounded-lg bg-[#09203a] border border-[#93c5fd]/25 font-mono text-sm text-[#ffc424] font-bold"
            />
          </div>

          <div>
            <label className="text-xs text-[#a9c6e6] block mb-1">Hediye Başlığı</label>
            <input
              type="text"
              maxLength={80}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#09203a] border border-[#93c5fd]/25 text-sm text-white"
            />
          </div>

          <div>
            <label className="text-xs text-[#a9c6e6] block mb-1">Mesaj</label>
            <textarea
              maxLength={240}
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#09203a] border border-[#93c5fd]/25 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="h-11 rounded-xl gold-btn disabled:opacity-50 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Gift className="w-4 h-4" />
            {sending ? 'Gönderiliyor...' : `Hediyeyi Gönder (₺${amount.toLocaleString('tr-TR')})`}
          </button>
        </form>
      </div>
    </div>
  );
}
