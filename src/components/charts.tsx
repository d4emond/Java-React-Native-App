import { useState } from 'react';
import { Animated, Pressable, View } from 'react-native';

import { axisLabel, niceScale, type ChartPoint } from '../charts';
import { makeStyles } from '../theme';
import { useEnterStyle } from './motion';
import { Text } from './Text';

type ChartProps = {
  points: ChartPoint[];
  /** What the bars measure, read out with every value. */
  title: string;
  format: (value: number) => string;
  /** Full name of a point (tooltip, screen readers). */
  name: (key: string) => string;
};

const TOOLTIP_WIDTH = 148;
/** Columns closer than this can't each carry a label. */
const LABEL_WIDTH = 46;

const summary = ({ points, title, format, name }: ChartProps) => `${title}. ${points.map((p) => `${name(p.key)}: ${format(p.value)}`).join('; ')}`;

/** Columns over time, one series. Hover, or tap on a phone, reads out a column. */
export function ColumnChart({ height = 168, tick, ...props }: ChartProps & { height?: number; tick: (key: string) => string }) {
  const { points, format, name } = props;
  const styles = useStyles();
  const enter = useEnterStyle({ offset: 6 });
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const scale = niceScale(Math.max(...points.map((p) => p.value), 0));
  const slot = width / Math.max(points.length, 1);
  const every = width ? Math.max(1, Math.ceil(LABEL_WIDTH / slot)) : points.length;
  const activeIndex = points.findIndex((p) => p.key === active);
  const shown = points[activeIndex];
  const barHeight = (value: number) => (value > 0 ? Math.max((value / scale.max) * height, 3) : 0);

  return (
    <Animated.View style={[styles.chart, enter]} accessible accessibilityRole="image" accessibilityLabel={summary(props)}>
      <View style={[styles.axis, { height }]}>
        {scale.ticks.map((value) => (
          <Text key={value} style={[styles.axisText, { bottom: (value / scale.max) * height - 8 }]}>{axisLabel(value, scale.max)}</Text>
        ))}
      </View>
      <View style={styles.plotColumn}>
        <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {scale.ticks.map((value) => (
            <View key={value} style={[styles.grid, value === 0 && styles.baseline, { bottom: (value / scale.max) * height }]} />
          ))}
          <View style={styles.columns}>
            {points.map((p) => (
              <Pressable
                key={p.key}
                focusable={false}
                onHoverIn={() => setActive(p.key)}
                onHoverOut={() => setActive((key) => (key === p.key ? null : key))}
                onPress={() => setActive((key) => (key === p.key ? null : p.key))}
                style={[styles.slot, active === p.key && styles.slotActive]}
              >
                <View style={[styles.column, { height: barHeight(p.value) }]} />
              </Pressable>
            ))}
          </View>
          {shown ? (
            <View
              style={[
                styles.tooltip,
                {
                  bottom: Math.min(barHeight(shown.value) + 8, height - 44),
                  left: Math.max(0, Math.min(width - TOOLTIP_WIDTH, slot * (activeIndex + 0.5) - TOOLTIP_WIDTH / 2)),
                },
              ]}
            >
              <Text style={styles.tooltipValue}>{format(shown.value)}</Text>
              <Text style={styles.tooltipName}>{name(shown.key)}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.ticks}>
          {points.map((p, i) => (
            // Counted from the right, so the latest column always has its label.
            <View key={p.key} style={styles.tickSlot}>
              {(points.length - 1 - i) % every === 0 ? <Text numberOfLines={1} style={styles.tick}>{tick(p.key)}</Text> : null}
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

/** Ranked horizontal bars with the value at the tip. */
export function RankChart(props: ChartProps) {
  const { points, format, name } = props;
  const styles = useStyles();
  const enter = useEnterStyle({ offset: 6 });
  const max = Math.max(...points.map((p) => p.value), 1);
  return (
    <Animated.View style={[styles.rank, enter]} accessible accessibilityRole="image" accessibilityLabel={summary(props)}>
      {points.map((p) => (
        <View key={p.key} style={styles.rankRow}>
          <Text numberOfLines={1} style={styles.rankName}>{name(p.key)}</Text>
          <View style={styles.rankTrack}>
            <View style={[styles.rankBar, { width: `${(p.value / max) * 100}%` }]} />
            <Text numberOfLines={1} style={[styles.rankValue, { left: `${(p.value / max) * 100}%` }]}>{format(p.value)}</Text>
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  chart: { flexDirection: 'row', gap: 10, paddingTop: 10 },
  axis: { width: 40 },
  axisText: { position: 'absolute', right: 0, fontSize: 11, lineHeight: 16, color: colors.muted, fontVariant: ['tabular-nums'] },
  plotColumn: { flex: 1, minWidth: 0 },
  grid: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.border },
  baseline: { backgroundColor: colors.borderStrong },
  columns: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 1, flexDirection: 'row' },
  slot: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 1, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  slotActive: { backgroundColor: colors.primarySoft },
  column: { width: '64%', maxWidth: 24, backgroundColor: colors.chart, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  tooltip: { position: 'absolute', width: TOOLTIP_WIDTH, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: colors.toastSuccess, alignItems: 'center', pointerEvents: 'none' },
  tooltipValue: { color: colors.onToast, fontSize: 13, lineHeight: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  tooltipName: { color: colors.onToast, fontSize: 11, lineHeight: 15, opacity: 0.8 },
  ticks: { flexDirection: 'row', marginTop: 6 },
  // Labels may be wider than their column; their neighbours are blank then. maxWidth lifts the web's 100% cap.
  tickSlot: { flex: 1, minWidth: 0, height: 16, alignItems: 'center', overflow: 'visible' },
  tick: { position: 'absolute', width: 60, maxWidth: 60, textAlign: 'center', fontSize: 11, lineHeight: 16, color: colors.muted },
  rank: { gap: 10, paddingVertical: 4 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rankName: { width: '34%', maxWidth: 220, fontSize: 13, color: colors.text },
  rankTrack: { flex: 1, height: 20, marginRight: 92, justifyContent: 'center' },
  rankBar: { height: 14, minWidth: 2, backgroundColor: colors.chart, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  rankValue: { position: 'absolute', marginLeft: 8, fontSize: 12, lineHeight: 20, fontWeight: '600', color: colors.text, fontVariant: ['tabular-nums'] },
}));
