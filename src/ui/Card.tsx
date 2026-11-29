import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { cardBack, cardImages } from '../game/assets';
import { colors } from './theme';

const suits = ['треф', 'чирв', 'пік', 'бубон'];
const ranks = ['Туз', 'Двійка', 'Трійка', 'Четвірка', "П’ятірка", 'Шістка', 'Сімка', 'Вісімка', "Дев’ятка", 'Десятка', 'Валет', 'Дама', 'Король'];
export const cardName = (id: number) => `${ranks[id % 13]} ${suits[Math.floor(id / 13)]}`;

interface Props {
  cardId: number;
  width: number;
  height: number;
  available: boolean;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export function Card({ cardId, width, height, available, selected, onPress, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={available ? cardName(cardId) : 'Закрита карта піраміди'}
      accessibilityHint={available ? 'Оберіть карту для суми 13. Король прибирається одразу.' : undefined}
      accessibilityState={{ disabled: !available, selected }}
      disabled={!available}
      hitSlop={1}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width, height }, style, pressed && styles.pressed]}
    >
      <Image source={available ? cardImages[cardId] : cardBack} style={styles.image} resizeMode="contain" accessible={false} />
      {!available && <View pointerEvents="none" style={styles.shade} />}
      {selected && <View pointerEvents="none" style={styles.selected} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 4, backgroundColor: '#eee9d7', boxShadow: '0 2px 3px #00000055' },
  image: { width: '100%', height: '100%', borderRadius: 4 },
  shade: { position: 'absolute', inset: 0, borderRadius: 4, backgroundColor: '#06261d28' },
  selected: { position: 'absolute', inset: 0, borderWidth: 3, borderColor: colors.gold, borderRadius: 4, backgroundColor: '#edcf8725' },
  pressed: { opacity: 0.85 },
});
