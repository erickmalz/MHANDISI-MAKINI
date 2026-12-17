import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui';
import { formatTzs } from '@/lib/format';
import type { AgreementSummary } from '@/lib/model';
import { colors, radius, space, type } from '@/theme';

/** Shillings without the "TZS" prefix, so three amounts fit side by side. */
const amount = (n: number) => formatTzs(n).replace('TZS ', '');

/** Agreed, paid and balance for one subcontractor agreement, with a paid-so-far bar. */
export function AgreementCard({
  title,
  subtitle,
  summary,
  onPress,
}: {
  title: string;
  subtitle?: string;
  summary: AgreementSummary;
  onPress?: () => void;
}) {
  const overpaid = summary.balance < 0;
  const settled = summary.balance === 0 && summary.agreed > 0;
  const share = summary.agreed > 0 ? Math.min(summary.paid / summary.agreed, 1) : 0;
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${title}. Agreed ${formatTzs(summary.agreed)}, paid ${formatTzs(summary.paid)}, balance ${formatTzs(summary.balance)}. Open`}
    >
      <View style={styles.top}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={type.caption} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {onPress ? <ChevronRight size={22} color={colors.textMuted} /> : null}
      </View>
      <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View
          style={[
            styles.fill,
            { width: `${share * 100}%`, backgroundColor: overpaid ? colors.error : settled ? colors.success : colors.charcoal900 },
          ]}
        />
      </View>
      <View style={styles.figures}>
        <Figure label="Agreed (TZS)" value={amount(summary.agreed)} />
        <Figure label="Paid" value={amount(summary.paid)} />
        <Figure
          label={overpaid ? 'Overpaid' : 'Balance'}
          value={amount(Math.abs(summary.balance))}
          color={overpaid ? colors.error : settled ? colors.success : colors.text}
        />
      </View>
    </Card>
  );
}

function Figure({ label, value, color = colors.text }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={type.caption}>{label}</Text>
      <Text style={[type.label, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  bar: { height: 6, borderRadius: radius.pill, backgroundColor: colors.canvas, marginTop: space[3], overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill },
  figures: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
});
