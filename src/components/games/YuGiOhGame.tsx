import { useCallback, useState } from 'react';
import { ArrowLeft, RotateCcw, Shield, Swords } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

interface DuelCard {
  id: string;
  name: string;
  kind: 'monster' | 'spell' | 'trap';
  atk?: number;
  def?: number;
  effectText?: string;
}

const CARD_POOL: Omit<DuelCard, 'id'>[] = [
  { name: 'Gümüş Hamsi Ejderi', kind: 'monster', atk: 2400, def: 1800 },
  { name: 'Yayla Muhafızı', kind: 'monster', atk: 1600, def: 2100 },
  { name: 'Bozkır Şövalyesi', kind: 'monster', atk: 1900, def: 1400 },
  { name: 'Fırtına Kartalı', kind: 'monster', atk: 2000, def: 1200 },
  { name: 'Kemençe Büyücüsü', kind: 'monster', atk: 1500, def: 1700 },
  { name: 'Demir Golem', kind: 'monster', atk: 1200, def: 2300 },
  { name: 'Ateş Kaplanı', kind: 'monster', atk: 2200, def: 1500 },
  { name: 'Yayla Şifası', kind: 'spell', effectText: '+1000 LP İyileştir' },
  { name: 'Fırtına Patlaması', kind: 'spell', effectText: 'Rakibe -800 LP' },
  { name: 'Altın Hamsi Gücü', kind: 'spell', effectText: 'Canavarına +500 ATK' },
  { name: 'Sis Kalkanı', kind: 'trap', effectText: 'Rakip saldırısını azaltır' },
] as Omit<DuelCard, 'id'>[];

function drawCard(): DuelCard {
  const base = CARD_POOL[Math.floor(Math.random() * CARD_POOL.length)];
  return { ...base, id: `dc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
}

interface FieldMonster {
  card: DuelCard;
  mode: 'atk' | 'def';
  attacked: boolean;
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function YuGiOhGame({ stake, onBack, onFinish }: Props) {
  const [myLp, setMyLp] = useState(4000);
  const [botLp, setBotLp] = useState(4000);
  const [hand, setHand] = useState<DuelCard[]>(() => [drawCard(), drawCard(), drawCard(), drawCard()]);
  const [myField, setMyField] = useState<FieldMonster[]>([]);
  const [botField, setBotField] = useState<FieldMonster[]>([]);
  const [summoned, setSummoned] = useState(false);
  const [status, setStatus] = useState('Düello başladı! Kart çağır ve saldır!');
  const [done, setDone] = useState<'win' | 'loss' | null>(null);

  const setup = useCallback(() => {
    setMyLp(4000);
    setBotLp(4000);
    setHand([drawCard(), drawCard(), drawCard(), drawCard()]);
    setMyField([]);
    setBotField([]);
    setSummoned(false);
    setDone(null);
    setStatus('Düello başladı! Bir canavar çağır veya büyü kullan!');
  }, []);

  const endCheck = (nMe: number, nBot: number) => {
    if (nBot <= 0) {
      setDone('win');
      karadenizAudio.playSfx('win');
      onFinish('win', Math.round(stake * 1.5), 'Düello Kartları galibiyeti!');
      return true;
    }
    if (nMe <= 0) {
      setDone('loss');
      karadenizAudio.playSfx('jail');
      onFinish('loss', -stake, 'Düello Kartları kaybı');
      return true;
    }
    return false;
  };

  const playFromHand = (card: DuelCard, mode: 'atk' | 'def' = 'atk') => {
    if (done) return;
    if (card.kind === 'monster') {
      if (summoned || myField.length >= 3) {
        setStatus('Bu tur zaten canavar çağırdın veya sahan dolu!');
        return;
      }
      setHand((h) => h.filter((c) => c.id !== card.id));
      setMyField((f) => [...f, { card, mode, attacked: false }]);
      setSummoned(true);
      setStatus(`${card.name} ${mode === 'atk' ? 'Saldırı' : 'Savunma'} modunda çağrıldı!`);
      karadenizAudio.playSfx('buy');
    } else if (card.kind === 'spell') {
      setHand((h) => h.filter((c) => c.id !== card.id));
      if (card.name === 'Yayla Şifası') {
        setMyLp((lp) => lp + 1000);
        setStatus('Yayla Şifası! +1000 LP kazandın!');
      } else if (card.name === 'Fırtına Patlaması') {
        const nBot = Math.max(0, botLp - 800);
        setBotLp(nBot);
        setStatus('Fırtına Patlaması! Rakibe -800 LP!');
        endCheck(myLp, nBot);
      } else if (myField.length > 0) {
        setMyField((f) =>
          f.map((m, i) =>
            i === 0 ? { ...m, card: { ...m.card, atk: (m.card.atk ?? 0) + 500 } } : m,
          ),
        );
        setStatus('Altın Hamsi Gücü! Canavarın +500 ATK kazandı!');
      } else {
        setStatus('Önce sahaya bir canavar çağır!');
        return;
      }
      karadenizAudio.playSfx('horn');
    } else {
      setHand((h) => h.filter((c) => c.id !== card.id));
      setMyLp((lp) => lp + 400);
      setStatus(`${card.name} kuruldu! +400 LP kalkan!`);
      karadenizAudio.playSfx('buy');
    }
  };

  const attackWith = (idx: number) => {
    if (done) return;
    const attacker = myField[idx];
    if (!attacker || attacker.mode !== 'atk' || attacker.attacked) return;
    const atkVal = attacker.card.atk ?? 0;

    setMyField((f) => f.map((m, i) => (i === idx ? { ...m, attacked: true } : m)));

    if (botField.length === 0) {
      const nBot = Math.max(0, botLp - atkVal);
      setBotLp(nBot);
      setStatus(`${attacker.card.name} doğrudan saldırdı! -${atkVal} LP!`);
      karadenizAudio.playSfx('rent');
      endCheck(myLp, nBot);
    } else {
      const target = botField[0];
      const defVal = target.mode === 'atk' ? (target.card.atk ?? 0) : (target.card.def ?? 0);
      if (atkVal > defVal) {
        const dmg = target.mode === 'atk' ? atkVal - defVal : 0;
        const nBot = Math.max(0, botLp - dmg);
        setBotLp(nBot);
        setBotField((bf) => bf.slice(1));
        setStatus(`${target.card.name} yok edildi!${dmg > 0 ? ` -${dmg} LP` : ''}`);
        karadenizAudio.playSfx('buy');
        endCheck(myLp, nBot);
      } else if (atkVal < defVal) {
        const dmg = defVal - atkVal;
        const nMe = Math.max(0, myLp - dmg);
        setMyLp(nMe);
        if (target.mode === 'atk') setMyField((mf) => mf.filter((_, i) => i !== idx));
        setStatus(`Saldırı geri tepti! -${dmg} LP hasar aldın!`);
        karadenizAudio.playSfx('jail');
        endCheck(nMe, botLp);
      } else {
        setBotField((bf) => bf.slice(1));
        setMyField((mf) => mf.filter((_, i) => i !== idx));
        setStatus('İki canavar aynı güçte, ikisi de yok oldu!');
      }
    }
  };

  const endTurn = () => {
    if (done) return;
    // Bot spawns a monster and attacks
    const poolMonsters = CARD_POOL.filter((c) => c.kind === 'monster');
    const bBase = poolMonsters[Math.floor(Math.random() * poolMonsters.length)];
    const bCard: DuelCard = { ...bBase, id: `bot_${Date.now()}` };
    const nextBotField = botField.length < 3 ? [...botField, { card: bCard, mode: 'atk' as const, attacked: false }] : botField;

    let nMe = myLp;
    const bAtk = nextBotField[0]?.card.atk ?? 1200;
    if (myField.length === 0) {
      nMe = Math.max(0, nMe - Math.round(bAtk * 0.6));
      setMyLp(nMe);
      setStatus(`Gölge Temel ${bCard.name} ile saldırdı! -${Math.round(bAtk * 0.6)} LP!`);
    } else {
      const mFirst = myField[0];
      const mVal = mFirst.mode === 'atk' ? (mFirst.card.atk ?? 0) : (mFirst.card.def ?? 0);
      if (bAtk > mVal) {
        const dmg = Math.max(0, bAtk - mVal);
        nMe = Math.max(0, nMe - dmg);
        setMyLp(nMe);
        setMyField((mf) => mf.slice(1));
        setStatus(`Rakip canavarınla çarpıştı! -${dmg} LP hasar!`);
      } else {
        setStatus(`Canavarın ${mFirst.card.name} saldırıyı püskürttü!`);
      }
    }
    setBotField(nextBotField);
    setMyField((mf) => mf.map((m) => ({ ...m, attacked: false })));
    setHand((h) => (h.length < 6 ? [...h, drawCard()] : h));
    setSummoned(false);
    karadenizAudio.playSfx('dice');
    endCheck(nMe, botLp);
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-3 sm:p-4 flex flex-col gap-3 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/45 hover:bg-black/60 border border-[#f59e0b]/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-xl text-[#fde68a]">Düello Kartları</h2>
          <p className="text-[11px] text-[#f59e0b] font-mono">
            Bahis: {formatTL(stake)} · Kazanç: {formatTL(Math.round(stake * 1.5))}
          </p>
        </div>
        <button
          type="button"
          onClick={setup}
          className="h-9 px-3 rounded-lg bg-[#d97706] hover:bg-[#f59e0b] text-[#211000] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Yeni Düello
        </button>
      </div>

      {/* LP Bars */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#2a1a07] border border-[#f59e0b]/60 p-2.5 flex items-center justify-between">
          <span className="text-xs font-bold text-[#fde68a]">SEN</span>
          <span className="font-mono font-black text-xl text-[#4ade80] tabular-nums">{myLp} LP</span>
        </div>
        <div className="rounded-xl bg-[#260b0b] border border-red-500/50 p-2.5 flex items-center justify-between">
          <span className="text-xs font-bold text-red-200">GÖLGE TEMEL</span>
          <span className="font-mono font-black text-xl text-red-300 tabular-nums">{botLp} LP</span>
        </div>
      </div>

      {/* Arena */}
      <div className="rounded-2xl bg-[#181006]/90 border-2 border-[#f59e0b]/50 p-3 flex flex-col gap-3">
        {/* Opponent field */}
        <div className="flex flex-wrap justify-center gap-2 min-h-[78px] items-center">
          {botField.length === 0 ? (
            <span className="text-xs text-[#fde68a]/40">Rakip saha boş</span>
          ) : (
            botField.map((m) => (
              <div
                key={m.card.id}
                className="w-28 rounded-lg bg-[#3b1515] border border-red-400/60 p-2 text-center"
              >
                <p className="text-[10px] font-bold truncate">{m.card.name}</p>
                <p className="text-[10px] font-mono text-red-200 mt-1">
                  ATK {m.card.atk} / DEF {m.card.def}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-y border-[#f59e0b]/25 py-1.5">
          <p className="text-xs text-[#fde68a] font-semibold truncate">{status}</p>
          <button
            type="button"
            disabled={Boolean(done)}
            onClick={endTurn}
            className="h-8 px-4 rounded-lg bg-[#f59e0b] hover:bg-[#fde047] disabled:opacity-40 text-[#211000] text-xs font-extrabold cursor-pointer shrink-0"
          >
            Turu Bitir
          </button>
        </div>

        {/* My field */}
        <div className="flex flex-wrap justify-center gap-2 min-h-[90px] items-center">
          {myField.length === 0 ? (
            <span className="text-xs text-[#fde68a]/40">Elinden canavar çağır!</span>
          ) : (
            myField.map((m, i) => (
              <div
                key={m.card.id}
                className="w-32 rounded-lg bg-[#38230a] border-2 border-[#f59e0b] p-2 text-center flex flex-col gap-1"
              >
                <p className="text-[10px] font-bold truncate text-[#fde68a]">{m.card.name}</p>
                <p className="text-[10px] font-mono text-white/90">
                  ATK {m.card.atk} / DEF {m.card.def}
                </p>
                {m.mode === 'atk' ? (
                  <button
                    type="button"
                    disabled={m.attacked || Boolean(done)}
                    onClick={() => attackWith(i)}
                    className="h-7 rounded bg-[#dc2626] hover:bg-[#ef4444] disabled:opacity-35 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Swords className="w-3 h-3" /> {m.attacked ? 'Saldırdı' : 'Saldır!'}
                  </button>
                ) : (
                  <span className="text-[10px] text-sky-300 flex items-center justify-center gap-1">
                    <Shield className="w-3 h-3" /> Savunma
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Hand */}
      <div className="flex flex-wrap justify-center gap-2">
        {hand.map((c) => (
          <div
            key={c.id}
            className={`w-36 rounded-xl p-2.5 border-2 flex flex-col justify-between gap-1.5 ${
              c.kind === 'monster'
                ? 'bg-[#452a0c] border-[#f59e0b]'
                : c.kind === 'spell'
                ? 'bg-[#0f3d33] border-[#34d399]'
                : 'bg-[#451335] border-[#f472b6]'
            }`}
          >
            <div>
              <p className="text-[11px] font-bold truncate">{c.name}</p>
              <p className="text-[9px] font-mono text-white/80">
                {c.kind === 'monster' ? `ATK ${c.atk} / DEF ${c.def}` : c.effectText}
              </p>
            </div>
            {c.kind === 'monster' ? (
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  disabled={Boolean(done)}
                  onClick={() => playFromHand(c, 'atk')}
                  className="h-7 rounded bg-[#f59e0b] text-[#211000] text-[10px] font-extrabold cursor-pointer"
                >
                  Saldırı
                </button>
                <button
                  type="button"
                  disabled={Boolean(done)}
                  onClick={() => playFromHand(c, 'def')}
                  className="h-7 rounded bg-sky-600 text-white text-[10px] font-bold cursor-pointer"
                >
                  Savunma
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={Boolean(done)}
                onClick={() => playFromHand(c)}
                className="h-7 rounded bg-white/20 hover:bg-white/30 text-[10px] font-bold cursor-pointer"
              >
                Aktifleştir
              </button>
            )}
          </div>
        ))}
      </div>

      {done && (
        <div className="rounded-xl bg-[#f59e0b]/25 border border-[#f59e0b] p-3 flex items-center justify-between">
          <p className="font-display font-bold text-[#fde68a]">
            {done === 'win' ? 'Müthiş düello! Kazandın!' : 'LP sıfırlandı, kaybettin!'}
          </p>
          <button
            type="button"
            onClick={setup}
            className="h-9 px-4 rounded-lg bg-[#f59e0b] text-[#211000] text-xs font-extrabold cursor-pointer"
          >
            Tekrar Düello
          </button>
        </div>
      )}
    </div>
  );
}
