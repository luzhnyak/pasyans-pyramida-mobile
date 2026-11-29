import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from './theme';

export function Button({ title, onPress, disabled = false, primary = false }: {
  title: string; onPress: () => void; disabled?: boolean; primary?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, primary && styles.primary, disabled && styles.disabled, pressed && styles.pressed]}>
    <Text maxFontSizeMultiplier={1.25} style={[styles.text, primary && styles.primaryText]}>{title}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 10, flexGrow: 1, backgroundColor: colors.panel },
  primary: { backgroundColor: colors.gold, borderColor: colors.gold },
  text: { color: colors.text, fontSize: 14, fontWeight: '600' },
  primaryText: { color: colors.table },
  disabled: { opacity: 0.38 },
  pressed: { opacity: 0.75 },
});
