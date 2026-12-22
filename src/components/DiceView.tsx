interface Props {
  dice: [number, number] | null;
  rollSeq: number;
  size?: 'sm' | 'md' | 'lg';
}

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function SingleDie({ value, px }: { value: number; px: number }) {
  const pips = PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1];
  return (
    <div
      style={{ width: px, height: px }}
      className="relative rounded-lg bg-[#fffaf0] shadow-[0_3px_0_#c8bba2,0_6px_14px_rgba(0,0,0,0.28)] border border-[#dfd3bc] shrink-0"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={value === 1 ? 11 : 9}
            fill={value === 1 ? '#C2392B' : '#142B24'}
          />
        ))}
      </svg>
    </div>
  );
}

export function DiceView({ dice, rollSeq, size = 'md' }: Props) {
  const px = size === 'sm' ? 32 : size === 'lg' ? 48 : 40;
  const [d1, d2] = dice ?? [1, 6];
  return (
    <div key={rollSeq} className="inline-flex items-center gap-2 animate-dice-roll">
      <SingleDie value={d1} px={px} />
      <SingleDie value={d2} px={px} />
    </div>
  );
}
