import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { CURRENCIES, currencyOf, guessCurrency } from '@/lib/money';
import { setSettings, useStore } from '@/lib/store';
import { CORNER, useTheme } from '@/lib/theme';
import { back } from '@/ui/expand';
import { buzz, FONT, Tap, Txt } from '@/ui/kit';
import { Page } from '@/ui/screen';

export default function CurrencyPicker() {
  const c = useTheme();
  const { currency } = useStore();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  // The current choice and the phone's own currency come first.
  const top = [...new Set([currency, guessCurrency()])];
  const list = [...top.map(currencyOf), ...CURRENCIES.filter((x) => !top.includes(x.code))].filter((x) => `${x.name} ${x.code} ${x.symbol}`.toLowerCase().includes(q));
  return (
    <Page title="Currency">
      <TextInput
        aria-label="Search currencies"
        value={query}
        onChangeText={setQuery}
        placeholder="Search"
        placeholderTextColor={c.muted}
        autoCorrect={false}
        returnKeyType="search"
        maxFontSizeMultiplier={1.2}
        style={[styles.search, { backgroundColor: c.surface, color: c.ink }]}
      />
      <Txt size={13} color={c.muted} align="center" style={styles.note}>Changes the symbol. Amounts are not converted.</Txt>
      {list.length > 0 && (
        <View style={[styles.card, { backgroundColor: c.surface }]}>
          {list.map((item) => {
            const on = item.code === currency;
            return (
              <Tap
                key={item.code}
                role="radio"
                selected={on}
                label={`${item.name}, ${item.code}`}
                to={0.985}
                hitSlop={0}
                onPress={() => {
                  setSettings({ currency: item.code });
                  buzz('pick');
                  back();
                }}
                style={styles.row}
              >
                <Txt weight={700} color={c.action} style={styles.symbol} numberOfLines={1}>{item.symbol}</Txt>
                <Txt weight={on ? 700 : 500} style={styles.fill} numberOfLines={1}>{item.name}</Txt>
                {on && <Check size={20} color={c.action} strokeWidth={2.6} />}
              </Tap>
            );
          })}
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  search: { height: 52, borderRadius: 26, paddingHorizontal: 22, fontSize: 16, fontFamily: FONT[500] },
  note: { marginVertical: 12 },
  card: { borderRadius: CORNER, paddingHorizontal: 18, paddingVertical: 6 },
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10 },
  symbol: { width: 46 },
});
