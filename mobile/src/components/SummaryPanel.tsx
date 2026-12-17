import { StyleSheet, Text, View } from 'react-native';
import { formatTzs } from '@/lib/format';
import type { Commitments, Summary } from '@/lib/model';
import { colors, fonts, radius, space, type } from '@/theme';

/** The one clear money summary: received, spent and what's left. Charcoal panel for trust.
 *  With `commitments`, it also shows what's still owed to subcontractors. */
export function SummaryPanel({
  summary,
  budget,
  commitments,
}: {
  summary: Summary;
  budget?: number;
  commitments?: Commitments;
}) {
  const negative = summary.left < 0;
  const showOwed = commitments !== undefined && commitments.agreed > 0;
  const afterOwed = summary.left - (commitments?.owed ?? 0);
  return (
    <View style={styles.panel} accessible accessibilityLabel={`Received ${formatTzs(summary.received)}, spent ${formatTzs(summary.spent)}, left ${formatTzs(summary.left)}`}>
      <Text style={styles.leftLabel}>Left to spend</Text>
      <Text style={styles.leftValue}>{formatTzs(summary.left)}</Text>
      {negative ? (
        <View style={styles.chip}>
          <View style={styles.chipDot} />
          <Text style={[type.caption, { color: colors.text }]}>Overspent by {formatTzs(-summary.left)}</Text>
        </View>
      ) : null}
      <View style={styles.row}>
        <View style={styles.cell}>
          <Text style={styles.cellLabel}>Received</Text>
          <Text style={styles.cellValue}>{formatTzs(summary.received)}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.cell}>
          <Text style={styles.cellLabel}>Spent</Text>
          <Text style={styles.cellValue}>{formatTzs(summary.spent)}</Text>
        </View>
      </View>
      {budget !== undefined ? (
        <Text style={styles.budget}>
          Budget {formatTzs(budget)} · {budget > 0 ? `${Math.round((summary.spent / budget) * 100)}% spent` : 'no amount set'}
        </Text>
      ) : null}
      {showOwed && commitments ? (
        <View style={styles.owed}>
          <View style={styles.row}>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}>Owed to subcontractors</Text>
              <Text style={styles.cellValue}>{formatTzs(commitments.owed)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.cell}>
              <Text style={styles.cellLabel}>Left after paying them</Text>
              <Text style={[styles.cellValue, afterOwed < 0 && { color: '#FF9C9C' }]}>{formatTzs(afterOwed)}</Text>
            </View>
          </View>
          {afterOwed < 0 && !negative ? (
            <View style={styles.chip}>
              <View style={styles.chipDot} />
              <Text style={[type.caption, { color: colors.text }]}>{`Short by ${formatTzs(-afterOwed)} to pay what's agreed`}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Compact one-line version for lists. */
export function SummaryLine({ summary }: { summary: Summary }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space[4], rowGap: space[1] }}>
      <Text style={type.small}>
        In <Text style={styles.strong}>{formatTzs(summary.received)}</Text>
      </Text>
      <Text style={type.small}>
        Out <Text style={styles.strong}>{formatTzs(summary.spent)}</Text>
      </Text>
      <Text style={type.small}>
        Left <Text style={[styles.strong, summary.left < 0 && { color: colors.error }]}>{formatTzs(summary.left)}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.charcoal900,
    borderRadius: radius.lg,
    padding: space[5],
    gap: space[2],
  },
  leftLabel: { fontFamily: fonts.label, fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.8)' },
  leftValue: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 40, color: colors.white },
  row: { flexDirection: 'row', marginTop: space[2], gap: space[3] },
  cell: { flex: 1, gap: 2 },
  cellLabel: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.75)' },
  cellValue: { fontFamily: fonts.label, fontSize: 15, lineHeight: 22, color: colors.white },
  divider: { width: 1, backgroundColor: colors.charcoal800 },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    backgroundColor: colors.errorBg,
    borderRadius: radius.pill,
    paddingHorizontal: space[3],
    paddingVertical: space[1],
  },
  chipDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.error },
  owed: { borderTopWidth: 1, borderTopColor: colors.charcoal800, marginTop: space[2], paddingTop: space[1], gap: space[2] },
  budget: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.8)', marginTop: space[1] },
  strong: { fontFamily: fonts.label, color: colors.text },
});
