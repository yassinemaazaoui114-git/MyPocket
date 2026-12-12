import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/theme';
import { back } from './expand';
import { COLUMN, GUTTER, IconButton, Txt } from './kit';
import { PeekArea } from './peek';

export const DOCK = 74;

/** A page you go into and come back from. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <PeekArea>
      <ScrollView
        style={{ backgroundColor: c.bg }}
        contentContainerStyle={[styles.page, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 30 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.head}>
          <IconButton icon={ChevronLeft} label="Back" onPress={back} />
          <Txt role="heading" size={18} weight={700} align="center" style={styles.fill}>{title}</Txt>
          <View style={styles.balance} />
        </View>
        {children}
      </ScrollView>
    </PeekArea>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: GUTTER, flexGrow: 1 },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginHorizontal: -10, marginBottom: 14 },
  balance: { width: 44 },
});
