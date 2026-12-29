import { ScrollView, View } from 'react-native';

import { Text } from './Text';
import { formatCell } from '../format';
import { useI18n } from '../i18n';
import { makeStyles, monoFont } from '../theme';

const MIN_WIDTH = 70;
const MAX_WIDTH = 260;
const CHAR_WIDTH = 8.4;

/** Generic, horizontally scrollable result grid with column headers. */
export function DataTable({ columns, rows, maxRows = 200, format = formatCell }: { columns: string[]; rows: unknown[][]; maxRows?: number; format?: (value: unknown, column: number) => string }) {
  const { t } = useI18n();
  const styles = useStyles();
  const shown = rows.slice(0, maxRows);
  const numeric = columns.map((_, c) => shown.some((row) => typeof row[c] === 'number'));
  const widths = columns.map((col, c) => {
    const longest = shown.reduce<number>((max, row) => Math.max(max, format(row[c], c).length), col.length);
    return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, longest * CHAR_WIDTH + 28));
  });

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.fill}>
        <View style={styles.fill}>
          <View style={[styles.row, styles.headerRow]}>
            {columns.map((col, c) => (
              <Text key={c} numberOfLines={1} style={[styles.cell, styles.headerCell, { flexBasis: widths[c] }, numeric[c] && styles.number]}>
                {col}
              </Text>
            ))}
          </View>
          {shown.map((row, r) => (
            <View key={r} style={[styles.row, r % 2 === 1 && styles.zebra]}>
              {columns.map((_, c) => {
                const value = row[c];
                return (
                  <Text
                    key={c}
                    numberOfLines={1}
                    style={[styles.cell, { flexBasis: widths[c] }, value === null && styles.null, typeof value === 'number' && styles.number]}
                  >
                    {format(value, c)}
                  </Text>
                );
              })}
            </View>
          ))}
          {shown.length === 0 ? <Text style={styles.empty}>{t('table.noRows')}</Text> : null}
        </View>
      </ScrollView>
      {rows.length > shown.length ? <Text style={styles.more}>{t('table.showingFirst', { shown: shown.length, total: rows.length })}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
  fill: { flexGrow: 1 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  headerRow: { backgroundColor: colors.surfaceAlt },
  zebra: { backgroundColor: colors.bg },
  cell: { flexGrow: 1, flexShrink: 0, paddingHorizontal: 14, paddingVertical: 10, fontSize: 13, fontFamily: monoFont, color: colors.text },
  headerCell: { fontWeight: '700', color: colors.muted },
  null: { color: colors.muted, fontStyle: 'italic' },
  number: { textAlign: 'right' },
  empty: { padding: 12, color: colors.muted, fontStyle: 'italic' },
  more: { padding: 8, fontSize: 12, color: colors.muted, borderTopWidth: 1, borderTopColor: colors.border },
}));
