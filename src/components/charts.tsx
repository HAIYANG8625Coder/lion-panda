import { View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import { moneyShort } from '@/lib/money';
import type { Currency } from '@/lib/types';

export function Donut({ parts, total, label, cur, size = 136 }: {
  parts: { color: string; v: number }[]; total: number; label: string; cur: Currency; size?: number;
}) {
  const c = useTheme();
  const R = 50, C = 2 * Math.PI * R;
  const lens = parts.map((p) => (total ? (p.v / total) * C : 0));
  const offs = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <Svg width={size} height={size} viewBox="0 0 136 136" accessibilityLabel={label}>
      <Circle r={R} cx={68} cy={68} fill="none" stroke={c.backgroundSelected} strokeWidth={18} />
      <G rotation={-90} origin="68, 68">
        {parts.map((p, i) => (
          <Circle key={i} r={R} cx={68} cy={68} fill="none" stroke={p.color} strokeWidth={18}
            strokeDasharray={`${Math.max(0, lens[i] - 1.2)} ${C}`} strokeDashoffset={-offs[i]} />
        ))}
      </G>
      <SvgText x={68} y={62} textAnchor="middle" fontSize={10} fill={c.textSecondary}>{label}</SvgText>
      <SvgText x={68} y={82} textAnchor="middle" fontSize={15} fontWeight="600" fill={c.text}>{moneyShort(total, cur)}</SvgText>
    </Svg>
  );
}

function niceStep(v: number) {
  if (v <= 0) return 100;
  const u = v / 100, p = Math.pow(10, Math.floor(Math.log10(u))), n = u / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p * 100;
}

/** One bar per day of the month; today's bar is solid. */
export function DailyBars({ days, cur, today, width }: { days: number[]; cur: Currency; today: number; width: number }) {
  const c = useTheme();
  const step = niceStep(Math.max(...days, 0) / 3), top = step * 3;
  // Leave room for the widest axis label (about 5.6px per character at font size 9).
  const pl = Math.max(32, Math.ceil(moneyShort(top, cur).length * 5.6) + 10);
  const W = width, H = 150, pb = 18, pt = 8, ch = H - pb - pt, cw = W - pl - 4, bw = cw / days.length;
  const ticks = [1, 8, 15, 22, days.length];
  return (
    <View>
      <Svg width={W} height={H}>
        {[0, 1, 2, 3].map((i) => {
          const y = pt + ch - ((i * step) / top) * ch;
          return (
            <G key={i}>
              <Line x1={pl} x2={W - 2} y1={y} y2={y} stroke={c.line} strokeWidth={1} />
              <SvgText x={pl - 5} y={y + 3} textAnchor="end" fontSize={9} fill={c.textSecondary}>{moneyShort(i * step, cur)}</SvgText>
            </G>
          );
        })}
        {days.map((v, i) => {
          if (!v) return null;
          const h = (v / top) * ch;
          return <Rect key={i} x={pl + i * bw + bw * 0.18} y={pt + ch - h} width={bw * 0.64} height={h} rx={1.5} fill={c.accent} fillOpacity={i + 1 === today ? 1 : 0.55} />;
        })}
        {ticks.map((d) => (
          <SvgText key={d} x={pl + (d - 0.5) * bw} y={H - 4} textAnchor="middle" fontSize={9} fill={c.textSecondary}>{d}</SvgText>
        ))}
      </Svg>
    </View>
  );
}
