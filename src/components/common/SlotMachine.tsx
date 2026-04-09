import { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import type { FamilyPrize } from '../../types';

const ITEM_H   = 68;
const VISIBLE  = 3;
const LOOPS    = 8;
const DURATION = 3200;
const INDIGO   = '#4338CA';
const BG       = '#EEF2FF';

function buildList(prizes: FamilyPrize[]) {
  const reps = Math.ceil((LOOPS * prizes.length + VISIBLE * 3) / prizes.length) + 2;
  let out: FamilyPrize[] = [];
  for (let i = 0; i < reps; i++) out = out.concat(prizes);
  return out;
}

type Props = { prizes: FamilyPrize[]; isSpinning: boolean; winnerIndex: number; onSpinEnd: () => void };

export function SlotMachine({ prizes, isSpinning, winnerIndex, onSpinEnd }: Props) {
  const y       = useRef(new Animated.Value(0)).current;
  const anim    = useRef<Animated.CompositeAnimation | null>(null);
  const running = useRef(false);
  const list    = buildList(prizes);

  useEffect(() => {
    if (isSpinning && !running.current) {
      running.current = true;

      // Começa na 2ª cópia — garante itens acima visíveis
      const start  = prizes.length * ITEM_H;
      // Vencedor na linha do meio (índice 1 de 3)
      const target = start
        + LOOPS * prizes.length * ITEM_H
        + winnerIndex * ITEM_H
        - ITEM_H; // centraliza

      y.setValue(-start);

      anim.current = Animated.timing(y, {
        toValue: -target,
        duration: DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });

      anim.current.start(({ finished }) => {
        running.current = false;
        if (finished) onSpinEnd();
      });
    }

    return () => { anim.current?.stop(); };
  }, [isSpinning, winnerIndex]);

  return (
    <View style={s.wrap}>
      {/* Janela rolante */}
      <View style={s.window}>
        <Animated.View style={{ transform: [{ translateY: y }] }}>
          {list.map((item, i) => (
            <View key={`${item.id}_${i}`} style={s.item}>
              <Text style={s.emoji}>{item.emoji}</Text>
              <Text style={s.label} numberOfLines={1}>{item.label}</Text>
            </View>
          ))}
        </Animated.View>

        {/* Linha central de destaque */}
        <View style={s.hl} pointerEvents="none" />
        {/* Fades topo e base */}
        <View style={s.fadeT} pointerEvents="none" />
        <View style={s.fadeB} pointerEvents="none" />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap:   { borderRadius: 18, overflow: 'hidden' },
  window: { height: ITEM_H * VISIBLE, backgroundColor: BG, borderWidth: 2, borderColor: INDIGO + '30', borderRadius: 18, overflow: 'hidden' },
  item:   { height: ITEM_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 20 },
  emoji:  { fontSize: 32 },
  label:  { fontSize: 19, fontWeight: '700', color: '#1E1B4B', flex: 1 },
  hl:     { position: 'absolute', top: ITEM_H, left: 0, right: 0, height: ITEM_H, borderTopWidth: 2, borderBottomWidth: 2, borderColor: INDIGO + '40', backgroundColor: INDIGO + '0A', zIndex: 2 },
  fadeT:  { position: 'absolute', top: 0, left: 0, right: 0, height: ITEM_H * 0.75, backgroundColor: BG, opacity: 0.9, zIndex: 3 },
  fadeB:  { position: 'absolute', bottom: 0, left: 0, right: 0, height: ITEM_H * 0.75, backgroundColor: BG, opacity: 0.9, zIndex: 3 },
});