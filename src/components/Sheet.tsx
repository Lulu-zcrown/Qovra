import { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, shadow } from '@/theme/tokens';
import { Button } from './Button';
import { Text } from './Text';

/** Bottom sheet used for confirmations and the small info pop-ups in the design. */
export function Sheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.handle} />
        {children}
      </View>
    </Modal>
  );
}

export function InfoSheet({
  visible,
  onClose,
  title,
  body,
  actionLabel = 'Done',
  onAction,
  secondaryLabel,
  onSecondary,
  destructive,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  body?: string | ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  destructive?: boolean;
}) {
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="title" style={{ marginBottom: 8 }}>
        {title}
      </Text>
      {typeof body === 'string' ? <Text variant="body">{body}</Text> : body}
      <View style={{ gap: 12, marginTop: 24 }}>
        <Button
          title={actionLabel}
          variant={destructive ? 'danger' : 'primary'}
          onPress={() => (onAction ? onAction() : onClose())}
        />
        {secondaryLabel ? (
          <Button title={secondaryLabel} variant="ghost" onPress={() => (onSecondary ? onSecondary() : onClose())} />
        ) : null}
      </View>
    </Sheet>
  );
}

/** Centred pop-up card, e.g. "Driver is here!" and "WELCOME!". */
export function Popup({
  visible,
  onClose,
  title,
  actionLabel = 'Okay',
  children,
  image,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  actionLabel?: string;
  children?: ReactNode;
  /** Optional picture above the title, e.g. the driver's photo. */
  image?: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.center}>
        <View style={styles.popup}>
          {image}
          <Text variant="title" center>
            {title}
          </Text>
          {children}
          <Button title={actionLabel} onPress={onClose} style={{ alignSelf: 'stretch', marginTop: 20 }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingHorizontal: 24,
    paddingTop: 12,
    ...shadow.floating,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  center: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 40 },
  popup: {
    width: '100%',
    maxWidth: 300,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 24,
    alignItems: 'center',
    ...shadow.floating,
  },
});
