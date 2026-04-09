import { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView,
  Share, Animated, Image, Dimensions, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ConfettiCannon from 'react-native-confetti-cannon';
import { useRaffle } from '../../hooks/useRaffle';
import type { FamilyPrize, Member } from '../../types';

const { width: SW, height: SH } = Dimensions.get('window');

const C = {
  bg:          '#F9FAFB',
  card:        '#FFFFFF',
  border:      '#E5E7EB',
  borderLight: '#F3F4F6',
  indigo:      '#4338CA',
  indigoLight: '#EEF2FF',
  amber:       '#F59E0B',
  amberLight:  '#FEF3C7',
  green:       '#10B981',
  text:        '#111827',
  textMid:     '#374151',
  textSoft:    '#6B7280',
  textMuted:   '#9CA3AF',
  white:       '#FFFFFF',
};

const BOX_COLORS = [
  { bg: '#EEF2FF', border: '#818CF8' },
  { bg: '#FEF3C7', border: '#F59E0B' },
  { bg: '#F0FDF4', border: '#34D399' },
  { bg: '#FDF2F8', border: '#F0ABFC' },
  { bg: '#FFF7ED', border: '#FB923C' },
  { bg: '#EFF6FF', border: '#60A5FA' },
];

// ─── Box ─────────────────────────────────────────────────────
function Box({ index, prize, onPress, disabled }: {
  index:    number;
  prize:    FamilyPrize | null;
  onPress:  () => void;
  disabled: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const color = BOX_COLORS[index % BOX_COLORS.length];
  const opened = prize !== null;

  function press() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.85, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1,    duration: 80, useNativeDriver: true }),
    ]).start(() => onPress());
  }

  return (
    <Pressable
      onPress={press}
      disabled={disabled || opened}
      style={[
        bx.box,
        {
          backgroundColor: opened ? C.indigoLight : color.bg,
          borderColor:      opened ? C.indigo      : color.border,
        },
      ]}
    >
      <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
        {opened ? (
          <>
            <Text style={bx.prizeEmoji}>{prize!.emoji}</Text>
            <Text style={bx.prizeLabel} numberOfLines={2}>{prize!.label}</Text>
          </>
        ) : (
          <>
            <Text style={bx.giftEmoji}>🎁</Text>
            <Text style={[bx.tapHint, { color: color.border }]}>Toque!</Text>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

const bx = StyleSheet.create({
  box:        { width: (SW - 56) / 3, aspectRatio: 1, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center', padding: 8 },
  giftEmoji:  { fontSize: 32, marginBottom: 4 },
  tapHint:    { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  prizeEmoji: { fontSize: 30, marginBottom: 4 },
  prizeLabel: { fontSize: 10, fontWeight: '700', color: C.indigo, textAlign: 'center' },
});

// ─── HeroCard ─────────────────────────────────────────────────
function HeroCard({ hero, pointsToMoney }: { hero: Member; pointsToMoney: number }) {
  const progress = Math.min((hero.points / (hero.monthGoal || 300)) * 100, 100);
  const earnings = ((hero.points / 100) * pointsToMoney).toFixed(2);
  const uri = hero.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(hero.name)}`;

  return (
    <View style={hc.card}>
      <View style={hc.badge}><Text style={hc.badgeTxt}>👑 Herói do Mês</Text></View>
      <View style={hc.row}>
        <View style={hc.ring}><Image source={{ uri }} style={hc.avatar} /></View>
        <View style={hc.info}>
          <Text style={hc.name}>{hero.name}</Text>
          {!!hero.mascotName && <Text style={hc.mascot}>🐾 {hero.mascotName}</Text>}
          <View style={hc.chips}>
            <View style={hc.chip}>
              <Ionicons name="star" size={11} color={C.amber} />
              <Text style={hc.chipTxt}>{hero.points} pts</Text>
            </View>
            {pointsToMoney > 0 && (
              <View style={[hc.chip, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="cash-outline" size={11} color={C.green} />
                <Text style={[hc.chipTxt, { color: C.green }]}>R$ {earnings}</Text>
              </View>
            )}
          </View>
          <View style={hc.progBg}>
            <View style={[hc.progFill, { width: `${progress}%` }]} />
          </View>
          <Text style={hc.progTxt}>{Math.round(progress)}% da meta</Text>
        </View>
      </View>
      <Text style={hc.sub}>Você tem o direito de escolher o programa! 🎉</Text>
    </View>
  );
}

const hc = StyleSheet.create({
  card:    { backgroundColor: C.card, marginHorizontal: 16, borderRadius: 18, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: C.border },
  badge:   { alignSelf: 'flex-start', backgroundColor: C.amberLight, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 12, borderWidth: 1, borderColor: C.amber + '40' },
  badgeTxt:{ fontSize: 12, fontWeight: '800', color: '#92400E' },
  row:     { flexDirection: 'row', gap: 12 },
  ring:    { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: C.indigo + '30', padding: 2, backgroundColor: C.indigoLight },
  avatar:  { width: '100%', height: '100%', borderRadius: 30 },
  info:    { flex: 1 },
  name:    { fontSize: 17, fontWeight: '800', color: C.text, letterSpacing: -0.3, marginBottom: 2 },
  mascot:  { fontSize: 11, color: C.textMuted, marginBottom: 6 },
  chips:   { flexDirection: 'row', gap: 6, marginBottom: 8 },
  chip:    { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.amberLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  chipTxt: { fontSize: 11, fontWeight: '700', color: '#92400E' },
  progBg:  { height: 5, backgroundColor: C.borderLight, borderRadius: 99, marginBottom: 3 },
  progFill:{ height: 5, backgroundColor: C.indigo, borderRadius: 99 },
  progTxt: { fontSize: 10, color: C.textMuted },
  sub:     { fontSize: 12, color: C.textSoft, marginTop: 12, textAlign: 'center', lineHeight: 18, fontStyle: 'italic' },
});

// ─── Tela ────────────────────────────────────────────────────
type Result = { prize: FamilyPrize; hero: Member; manual: boolean };

export function RaffleScreen() {
  const insets = useSafeAreaInsets();
  // FIX 1: selectedPrizes -> prizes (conforme useRaffle.ts)
  const { hero, prizes, pointsToMoney, isLoading, drawPrize } = useRaffle();
  const [openedBox, setOpenedBox] = useState<number | null>(null);
  const [result,    setResult]    = useState<Result | null>(null);
  const confettiRef = useRef<any>(null);

  function showResult(prize: FamilyPrize, manual: boolean) {
    if (!hero) return;
    setResult({ prize, hero, manual });
    requestAnimationFrame(() => confettiRef.current?.start());
  }

  function handleBoxPress(i: number) {
    if (result || !hero || !prizes.length) return;
    setOpenedBox(i);
    // FIX 2: Verifica null antes de passar para showResult
    const prize = drawPrize();
    if (prize) showResult(prize, false);
  }

  function handleChoose(prize: FamilyPrize) {
    if (result || !hero) return;
    showResult(prize, true);
  }

  function handleClose() {
    setResult(null);
    setOpenedBox(null);
  }

  async function handleShare() {
    if (!result) return;
    try {
      await Share.share({
        message: `🎉 ${result.hero.name} é o Herói do Mês!\nPrograma: ${result.prize.emoji} ${result.prize.label}\n\nBaixe o LevelLar!`,
      });
    } catch (_) {}
  }

  if (isLoading) {
    return (
      <View style={[s.screen, s.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={C.indigo} />
        <Text style={s.loadingTxt}>Carregando...</Text>
      </View>
    );
  }

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <View>
          <Text style={s.title}>Sorteio do Mês</Text>
          <Text style={s.subtitle}>Programa em família</Text>
        </View>
        <View style={s.headerIcon}><Text style={{ fontSize: 26 }}>🎁</Text></View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        {hero ? (
          <HeroCard hero={hero} pointsToMoney={pointsToMoney} />
        ) : (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>👨‍👩‍</Text>
            <Text style={s.emptyTitle}>Nenhum herói ainda</Text>
            <Text style={s.emptySub}>Complete tarefas para eleger o herói do mês.</Text>
          </View>
        )}

        {prizes.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🎁</Text>
            <Text style={s.emptyTitle}>Nenhum programa selecionado</Text>
            <Text style={s.emptySub}>Vá em Família → Programas do mês.</Text>
          </View>
        ) : (
          <>
            <View style={s.section}>
              <Text style={s.sectionTitle}>TOQUE EM UMA CAIXINHA</Text>
              <Text style={s.sectionSub}>Qualquer caixinha revela o programa sorteado 🎲</Text>
              <View style={s.grid}>
                {/* FIX 3: Tipos explícitos no map */}
                {prizes.map((prize: FamilyPrize, i: number) => (
                  <Box
                    key={prize.id}
                    index={i}
                    prize={openedBox === i && result ? result.prize : null}
                    onPress={() => handleBoxPress(i)}
                    disabled={!!result}
                  />
                ))}
              </View>
            </View>

            <View style={s.divider}>
              <View style={s.divLine} />
              <Text style={s.divTxt}>ou o herói escolhe</Text>
              <View style={s.divLine} />
            </View>

            <View style={s.section}>
              <Text style={s.sectionTitle}>ESCOLHA DIRETA</Text>
              {hero && <Text style={s.hint}>{hero.name}, toque no programa que você quer! 👇</Text>}
              <View style={s.directGrid}>
                {/* FIX 4: Tipo explícito no map */}
                {prizes.map((prize: FamilyPrize) => (
                  <Pressable
                    key={prize.id}
                    style={({ pressed }) => [
                      s.chip,
                      !!result && s.chipOff,
                      pressed && !result && s.chipPressed,
                    ]}
                    onPress={() => handleChoose(prize)}
                    disabled={!!result}
                  >
                    <Text style={s.chipEmoji}>{prize.emoji}</Text>
                    <Text style={s.chipLabel} numberOfLines={2}>{prize.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {result && (
        <View style={s.overlay}>
          <View style={s.confetti} pointerEvents="none">
            <ConfettiCannon
              ref={confettiRef}
              count={280}
              origin={{ x: SW / 2, y: 0 }}
              autoStart={false}
              fadeOut
              colors={['#4338CA', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', '#EC4899']}
            />
          </View>

          <View style={s.card}>
            <View style={s.circle}>
              <Text style={{ fontSize: 52 }}>{result.prize.emoji}</Text>
            </View>
            <Text style={s.cardTitle}>{result.prize.label}!</Text>
            <Text style={s.cardSub}>
              {result.manual
                ? `${result.hero.name} escolheu o programa do mês! 🎯`
                : `O destino abriu a caixinha — surpresa incrível! 🎁`}
            </Text>
            <View style={s.heroRow}>
              <Image
                source={{ uri: result.hero.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(result.hero.name)}` }}
                style={s.heroAvatar}
              />
              <View style={{ flex: 1 }}>
                <Text style={s.heroName}>👑 {result.hero.name}</Text>
                <Text style={s.heroPoints}>{result.hero.points} pontos este mês</Text>
              </View>
            </View>
            <Pressable
              style={({ pressed }) => [s.shareBtn, pressed && { opacity: 0.8 }]}
              onPress={handleShare}
            >
              <Ionicons name="share-social-outline" size={17} color={C.white} />
              <Text style={s.shareTxt}>Compartilhar resultado</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [s.closeBtn, pressed && s.closeBtnOn]}
              onPress={handleClose}
              hitSlop={{ top: 16, bottom: 16, left: 60, right: 60 }}
            >
              <Text style={s.closeTxt}>Fechar</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen:    { flex: 1, backgroundColor: C.bg },
  centered:  { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  loadingTxt:{ marginTop: 12, fontSize: 14, color: C.textSoft },
  header:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border },
  title:     { fontSize: 22, fontWeight: '800', color: C.text, letterSpacing: -0.4 },
  subtitle:  { fontSize: 13, color: C.textMuted, marginTop: 2 },
  headerIcon:{ width: 50, height: 50, borderRadius: 16, backgroundColor: C.indigoLight, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.indigo + '18' },
  scroll:      { paddingTop: 16, paddingBottom: 100 },
  section:     { paddingHorizontal: 16, marginBottom: 8 },
  sectionTitle:{ fontSize: 11, fontWeight: '700', color: C.textMuted, letterSpacing: 1.3, textTransform: 'uppercase', marginBottom: 6 },
  sectionSub:  { fontSize: 12, color: C.textSoft, marginBottom: 16, lineHeight: 17 },
  grid:    { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  divider: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginVertical: 20, gap: 10 },
  divLine: { flex: 1, height: 1, backgroundColor: C.border },
  divTxt:  { fontSize: 12, color: C.textMuted, fontWeight: '600' },
  hint:    { fontSize: 13, color: C.textSoft, marginBottom: 14, fontWeight: '500' },
  directGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip:        { width: (SW - 48) / 3, alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: 16, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.border },
  chipOff:     { opacity: 0.38 },
  chipPressed: { backgroundColor: C.indigoLight, borderColor: C.indigo },
  chipEmoji:   { fontSize: 26 },
  chipLabel:   { fontSize: 11, fontWeight: '600', color: C.textMid, textAlign: 'center', paddingHorizontal: 4 },
  empty:      { marginHorizontal: 16, marginBottom: 16, backgroundColor: C.card, borderRadius: 18, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  emptyIcon:  { fontSize: 40, marginBottom: 10 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 6 },
  emptySub:   { fontSize: 13, color: C.textSoft, textAlign: 'center', lineHeight: 19 },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(17,24,39,0.65)',
    alignItems: 'center', justifyContent: 'center',
    padding: 20,
    zIndex: 100,
  },
  confetti: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 102,
  },
  card:       { backgroundColor: C.white, borderRadius: 24, padding: 26, alignItems: 'center', width: '100%', zIndex: 101 },
  circle:     { width: 100, height: 100, borderRadius: 50, backgroundColor: C.indigoLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 2, borderColor: C.indigo + '25' },
  cardTitle:  { fontSize: 28, fontWeight: '800', color: C.text, textAlign: 'center', letterSpacing: -0.5, marginBottom: 8 },
  cardSub:    { fontSize: 14, color: C.textSoft, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  heroRow:    { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.amberLight, borderRadius: 14, padding: 14, width: '100%', marginBottom: 20, borderWidth: 1, borderColor: C.amber + '30' },
  heroAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.indigoLight },
  heroName:   { fontSize: 14, fontWeight: '700', color: C.text },
  heroPoints: { fontSize: 12, color: C.textSoft, marginTop: 2 },
  shareBtn:   { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.indigo, borderRadius: 12, paddingVertical: 14, width: '100%', justifyContent: 'center', marginBottom: 10 },
  shareTxt:   { color: C.white, fontWeight: '700', fontSize: 14 },
  closeBtn:       { paddingVertical: 12, width: '100%', alignItems: 'center', borderRadius: 10, borderWidth: 1.5, borderColor: C.border },
  closeBtnOn:     { backgroundColor: C.borderLight },
  closeTxt:       { fontSize: 14, fontWeight: '600', color: C.textMid },
});