// Began as the undo bar in gluestack.io's free Shopping cart screen.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clearNotice, useNotice, type Notice } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { buzz, COLUMN, GUTTER, Tap, Txt } from './kit';
import { DOCK } from './screen';

const SHOW_MS = 5500;
/** A button that isn’t Undo gets more time: nobody is waiting for it. */
const SHOW_LONG_MS = 10000;

export function UndoBar() {
  const notice = useNotice();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom: insets.bottom + DOCK + 12 }]}>
      {notice && <Bar key={notice.stamp} notice={notice} />}
    </View>
  );
}

function Bar({ notice }: { notice: Notice }) {
  const c = useTheme();
  useEffect(() => {
    const timer = setTimeout(clearNotice, notice.label ? SHOW_LONG_MS : SHOW_MS);
    return () => clearTimeout(timer);
  }, [notice.label]);
  return (
    <Animated.View entering={FadeInDown.duration(240)} exiting={FadeOutDown.duration(160)} role="status" aria-live="polite" style={[styles.bar, { backgroundColor: c.surface }]}>
      <Txt weight={600} numberOfLines={2} style={styles.text}>{notice.text}</Txt>
      {notice.undo && (
        <Tap
          label={notice.label ?? 'Undo'}
          onPress={() => {
            notice.undo?.();
            buzz('pick');
            clearNotice();
          }}
          style={[styles.undo, { backgroundColor: c.soft }]}
          hitSlop={8}
        >
          <Txt weight={700} color={c.action}>{notice.label ?? 'Undo'}</Txt>
        </Tap>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: GUTTER },
  bar: { maxWidth: COLUMN - GUTTER * 2, minHeight: 52, borderRadius: 26, paddingLeft: 20, paddingRight: 6, gap: 14, flexDirection: 'row', alignItems: 'center', boxShadow: '0 8px 24px rgba(13, 22, 34, 0.18)' },
  text: { flexShrink: 1, paddingVertical: 8, paddingRight: 4 },
  undo: { minHeight: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center' },
});
