import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './theme';
import { Button } from './Button';

export function Dialog({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <SafeAreaView style={styles.scrim}>
      <View accessibilityViewIsModal style={styles.dialog}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}

export function Rules({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return <Dialog visible={visible} title="Правила гри" onClose={onClose}>
    <View style={styles.rules}>
      <Text style={styles.lead}>52 карти. Одна піраміда. Сума — 13.</Text>
      <Text style={styles.body}>Приберіть усі 52 карти: і з піраміди, і з резерву. Порожня піраміда ще не означає перемогу.</Text>
      <Text style={styles.heading}>Оберіть пару</Text>
      <Text style={styles.body}>Торкніться двох доступних карт із сумою 13: туз і дама, 2 і валет, 6 і 7. Король дорівнює 13 і прибирається одним дотиком.</Text>
      <Text style={styles.body}>Туз — 1, числа — за номіналом, валет — 11, дама — 12, король — 13. Масть значення не має.</Text>
      <Text style={styles.heading}>Відкривайте піраміду</Text>
      <Text style={styles.body}>Доступні лише карти, які не прикриті двома картами нижнього ряду. Закриті карти не реагують на дотик. Обрана карта має золоту рамку. Повторний дотик скасовує вибір; невідповідна карта переносить вибір на себе.</Text>
      <Text style={styles.heading}>Користуйтеся резервом</Text>
      <Text style={styles.body}>Натисніть колоду, щоб покласти нову карту на відкриту стопку. Доступна лише верхня карта; її можна поєднати з картою піраміди. Після її видалення знову відкривається попередня карта під нею. Якщо стопка порожня, відкрийте наступну карту натисканням на колоду.</Text>
      <Text style={styles.body}>Коли прохід завершено, натисніть «Перегорнути»: усі невикористані карти резерву знову доступні по черзі. Кількість проходів необмежена. Прибрані карти не повертаються.</Text>
      <Text style={styles.heading}>Набирайте очки</Text>
      <Text style={styles.body}>За короля або пару ви отримуєте 1 + бонус, після чого бонус зростає на 1. Кожне ручне перегортання резерву зменшує бонус на 1 до нуля. Відкриття попередньої карти під видаленою бонус не зменшує.</Text>
      <Text style={styles.body}>Гра зберігається автоматично. «Скасувати хід» повертає попередню дію, включно з вибором карти. Не кожна випадкова роздача має розв’язок — за потреби почніть нову гру.</Text>
    </View>
    <Button title="Зрозуміло, граймо" onPress={onClose} primary />
  </Dialog>;
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: '#001810cc', justifyContent: 'center', padding: 20 },
  dialog: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 22, padding: 22, gap: 18, maxHeight: '95%' },
  title: { color: colors.gold, fontSize: 26, fontWeight: '700' },
  scroll: { flexShrink: 1 },
  content: { gap: 18 },
  rules: { gap: 14, paddingBottom: 8 },
  lead: { color: colors.gold, fontSize: 18, lineHeight: 26 },
  heading: { color: colors.text, fontSize: 18, fontWeight: '600', marginTop: 6 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 23 },
});
