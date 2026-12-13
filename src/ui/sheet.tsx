import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLook } from '@/lib/lock';
import { useTheme } from '@/lib/theme';
import { COLUMN, GLIDE, Txt } from './kit';

/** A question that rises from the bottom. Tapping outside or going back closes it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  // A sheet is a window of its own, above the lock, so it steps aside.
  const open = useLook() === 'open';
  return (
    <Modal visible={open} transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}>
      <Animated.View entering={FadeIn.duration(200)} style={[StyleSheet.absoluteFill, styles.shade]}>
        <Pressable aria-label="Close" onPress={onClose} style={styles.fill} />
      </Animated.View>
      <View pointerEvents="box-none" style={styles.bottom}>
        <Animated.View key={title} entering={SlideInDown.duration(340).easing(GLIDE)} style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: Math.max(insets.bottom, 12) + 12 }]}>
          <Txt role="heading" size={20} weight={700}>{title}</Txt>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shade: { backgroundColor: '#0D162280' },
  bottom: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: COLUMN, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 22, paddingTop: 26, gap: 14 },
});
