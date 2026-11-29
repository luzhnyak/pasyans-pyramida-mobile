import { useState } from 'react';
import { ActivityIndicator, ImageBackground, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { isWon } from './src/game/engine';
import { tableTexture } from './src/game/assets';
import { useGame } from './src/game/useGame';
import { Button } from './src/ui/Button';
import { Dialog, Rules } from './src/ui/Dialog';
import { GameBoard } from './src/ui/GameBoard';
import { colors } from './src/ui/theme';

function GameScreen() {
  const { session, dispatch, loadError, saveError, retryLoad, retrySave } = useGame();
  const [rules, setRules] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const won = session ? isWon(session.present) : false;
  const newGame = () => { setConfirmNew(false); dispatch({ type: 'new' }); };

  return <ImageBackground source={tableTexture} style={styles.background} imageStyle={{ opacity: 0.10 }} resizeMode="cover">
    <StatusBar style="light" />
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Text maxFontSizeMultiplier={1.1} style={styles.emblem}>♠</Text>
          <View style={styles.brandText}><Text accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.title}>Піраміда</Text><Text maxFontSizeMultiplier={1} numberOfLines={1} style={styles.subtitle}>ПАСЬЯНС · МИТЬ ДЛЯ СЕБЕ</Text></View>
        </View>
        <View style={styles.scoreBox}><Text maxFontSizeMultiplier={1.15} style={styles.scoreLabel}>РАХУНОК</Text><Text maxFontSizeMultiplier={1.2} accessibilityLabel={`Рахунок: ${session?.present.score ?? 0}`} style={styles.score}>{session?.present.score ?? 0}</Text></View>
      </View>
      {session ? <>
        <View style={styles.meta}>
          <Text maxFontSizeMultiplier={1.2} style={styles.metaText}>Прибрано <Text style={styles.highlight}>{session.present.removed.length} / 52</Text></Text>
          <Text maxFontSizeMultiplier={1.2} style={styles.metaText}>Бонус <Text style={styles.highlight}>+{session.present.bonus}</Text></Text>
        </View>
        {saveError && <View style={styles.error}><Text style={styles.errorText}>Не вдалося зберегти гру.</Text><Button title="Повторити" onPress={retrySave} /></View>}
        <GameBoard state={session.present} dispatch={dispatch} />
        <View style={styles.footer}>
          <View style={styles.buttonRow}>
            <Button title="Скасувати хід" disabled={session.history.length === 0} onPress={() => dispatch({ type: 'undo' })} />
            <Button title="Правила" onPress={() => setRules(true)} />
          </View>
          <Button title="Нова гра" primary onPress={() => won ? newGame() : setConfirmNew(true)} />
        </View>
      </> : <View style={styles.loading}>
        {loadError ? <><Text style={styles.message}>Не вдалося прочитати збережену гру.</Text><Button title="Спробувати ще раз" onPress={retryLoad} /></>
          : <><ActivityIndicator color={colors.gold} size="large" /><Text style={styles.message}>Розкладаємо карти…</Text></>}
      </View>}
      <Rules visible={rules} onClose={() => setRules(false)} />
      <Dialog visible={confirmNew} title="Почати нову гру?" onClose={() => setConfirmNew(false)}>
        <Text style={styles.message}>Поточна партія ще триває. Її карти, рахунок та історія ходів будуть скинуті.</Text>
        <Button title="Продовжити партію" onPress={() => setConfirmNew(false)} />
        <Button title="Почати нову гру" primary onPress={newGame} />
      </Dialog>
      <Dialog visible={won} title="Піраміду подолано!" onClose={() => dispatch({ type: 'undo' })}>
        <Text style={styles.winMark}>♛</Text>
        <Text style={styles.message}>Усі 52 карти прибрано. Ваш фінальний рахунок:</Text>
        <Text style={styles.finalScore}>{session?.present.score}</Text>
        <Button title="Нова партія" primary onPress={newGame} />
        <Button title="Скасувати останній хід" onPress={() => dispatch({ type: 'undo' })} />
      </Dialog>
    </SafeAreaView>
  </ImageBackground>;
}

export default function App() {
  return <SafeAreaProvider><GameScreen /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: colors.table },
  screen: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 },
  brand: { flexDirection: 'row', gap: 10, alignItems: 'center', flex: 1, minWidth: 0 },
  brandText: { flex: 1, minWidth: 0 },
  emblem: { color: colors.gold, fontSize: 36 },
  title: { color: colors.text, fontSize: 30, fontWeight: '600', letterSpacing: 0.5 },
  subtitle: { color: colors.muted, fontSize: 8, letterSpacing: 1.5, marginTop: 4 },
  scoreBox: { alignItems: 'flex-end', marginLeft: 12, minWidth: 52 },
  scoreLabel: { color: colors.gold, fontSize: 9, letterSpacing: 1.5 },
  score: { color: colors.text, fontSize: 30, fontWeight: '500', fontVariant: ['tabular-nums'] },
  meta: { marginHorizontal: 20, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line, flexDirection: 'row', justifyContent: 'space-between' },
  metaText: { color: colors.muted, fontSize: 12 },
  highlight: { color: colors.text, fontWeight: '600' },
  footer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, gap: 8 },
  buttonRow: { flexDirection: 'row', gap: 8 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20, padding: 24 },
  message: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  winMark: { color: colors.gold, fontSize: 64, textAlign: 'center' },
  finalScore: { color: colors.gold, textAlign: 'center', fontSize: 50, fontVariant: ['tabular-nums'] },
  error: { marginHorizontal: 16, padding: 8, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#553b23', borderRadius: 8 },
  errorText: { color: colors.text, flex: 1, fontSize: 12 },
});
