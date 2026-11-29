import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { isAvailable, type GameAction, type GameState } from '../game/engine';
import { cardBack } from '../game/assets';
import { Card } from './Card';
import { boardLayout } from './layout';
import { colors } from './theme';

export function GameBoard({ state, dispatch }: { state: GameState; dispatch: (action: GameAction) => void }) {
  const [area, setArea] = useState({ width: 0, height: 0 });
  const layout = boardLayout(area.width, area.height);
  const { cardWidth, cardHeight } = layout;
  const reserveRemaining = 24 - state.removed.filter(index => index >= 28).length;
  const current = state.reserveCursor >= 28 && state.reserveCursor < 52;
  const recycle = state.reserveStockCursor === 52;
  const label = reserveRemaining === 0 ? 'Резерв порожній' : recycle ? 'Перегорнути' : current ? 'Наступна карта' : 'Відкрити карту';

  return <View style={styles.area} onLayout={event => setArea(event.nativeEvent.layout)}>
    {area.width > 0 && area.height > 0 && <View style={styles.inner}>
      <View style={{ height: layout.pyramidHeight, width: area.width }}>
        {layout.positions.map((point, index) => state.removed.includes(index) ? null : <Card key={index}
          cardId={state.deck[index]} width={cardWidth} height={cardHeight} available={isAvailable(state, index)}
          selected={state.selected === index} onPress={() => dispatch({ type: 'tap', index })}
          style={{ position: 'absolute', ...point, zIndex: index }} />)}
      </View>
      <View style={styles.reserve}>
        <View style={styles.pile}>
          <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={reserveRemaining === 0}
            accessibilityState={{ disabled: reserveRemaining === 0 }} onPress={() => dispatch({ type: 'draw' })}
            style={({ pressed }) => [styles.stock, { width: cardWidth, height: cardHeight }, pressed && { opacity: 0.75 }]}>
            {reserveRemaining > 0 && !recycle
              ? <Image source={cardBack} style={styles.image} resizeMode="contain" accessible={false} />
              : <Text style={styles.recycle}>{reserveRemaining > 0 ? '↻' : '✓'}</Text>}
          </Pressable>
          <Text maxFontSizeMultiplier={1.15} style={styles.label}>{label}</Text>
        </View>
        <View style={styles.reserveInfo}>
          <Text maxFontSizeMultiplier={1.2} style={styles.reserveTitle}>РЕЗЕРВ</Text>
          <Text maxFontSizeMultiplier={1.2} style={styles.reserveCount}>{reserveRemaining}<Text style={styles.reserveTotal}> / 24</Text></Text>
        </View>
        <View style={styles.pile}>
          {current ? <Card cardId={state.deck[state.reserveCursor]} width={cardWidth} height={cardHeight}
            available selected={state.selected === state.reserveCursor} onPress={() => dispatch({ type: 'tap', index: state.reserveCursor })} />
            : <View style={[styles.empty, { width: cardWidth, height: cardHeight }]}><Text style={styles.emptyText}>♧</Text></View>}
          <Text maxFontSizeMultiplier={1.15} style={styles.label}>Відкрита стопка</Text>
        </View>
      </View>
      <Text maxFontSizeMultiplier={1.15} style={styles.instruction}>{state.selected === null ? 'Оберіть дві карти із сумою 13' : 'Оберіть пару · ще один дотик скасує вибір'}</Text>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  area: { flex: 1, marginHorizontal: 12 },
  inner: { flex: 1, justifyContent: 'center' },
  reserve: { marginTop: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 18 },
  pile: { alignItems: 'center', minWidth: 100 },
  stock: { borderRadius: 5, borderColor: colors.line, borderWidth: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#06281e' },
  image: { width: '100%', height: '100%', borderRadius: 4 },
  recycle: { color: colors.gold, fontSize: 32 },
  empty: { borderColor: colors.line, borderWidth: 1, borderStyle: 'dashed', borderRadius: 5, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: colors.line, fontSize: 26 },
  label: { color: colors.muted, fontSize: 11, marginTop: 7 },
  reserveInfo: { alignSelf: 'center', alignItems: 'center', marginBottom: 20 },
  reserveTitle: { color: colors.muted, fontSize: 10, letterSpacing: 1.6 },
  reserveCount: { color: colors.text, fontSize: 24, fontWeight: '600', marginTop: 4, fontVariant: ['tabular-nums'] },
  reserveTotal: { color: colors.muted, fontSize: 13, fontWeight: '400' },
  instruction: { color: colors.muted, textAlign: 'center', fontSize: 11, marginTop: 14, height: 16 },
});
