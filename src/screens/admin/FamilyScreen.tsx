import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Share, ActivityIndicator, TextInput, Alert, Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { useFamily } from '../../hooks/useFamily';
import { useAuth } from '../../contexts/AuthContext';
import {
  BONUS_LABELS, BONUS_DESCRIPTIONS,
  BonusModel, Member, FamilyPrize, DEFAULT_PRIZES,
} from '../../types';

// ─── Paleta de Cores ──────────────────────────────────────────
const C = {
  bg:          '#F9FAFB',
  card:        '#FFFFFF',
  border:      '#E5E7EB',
  borderLight: '#F3F4F6',
  indigo:      '#4338CA',
  indigoLight: '#EEF2FF',
  indigoDark:  '#312E81',
  amber:       '#F59E0B',
  amberLight:  '#FEF3C7',
  green:       '#10B981',
  greenLight:  '#F0FDF4',
  greenBorder: '#BBF7D0',
  text:        '#111827',
  textMid:     '#374151',
  textSoft:    '#6B7280',
  textMuted:   '#9CA3AF',
  white:       '#FFFFFF',
  error:       '#EF4444',
};

// ─── Componente de Card de Membro ──────────────────────────────
function MemberCard({ member, onUpdate }: { member: Member, onUpdate: (id: string, updates: Partial<Member>) => void }) {
  if (member.role === 'admin') return null;

  const [editModal, setEditModal] = useState(false);
  const [editName,  setEditName]  = useState(member.name || '');

  const progress = Math.min((member.points / (member.monthGoal || 300)) * 100, 100);
  const avatarUri = member.avatarUrl
    ? member.avatarUrl.replace('/svg', '/png')
    : `https://api.dicebear.com/7.x/adventurer/png?seed=${encodeURIComponent(member.name || 'Novo')}&backgroundColor=b6e3f4`;

  function handleSaveName() {
    if (editName.trim().length === 0) return;
    onUpdate(member.id, { name: editName.trim() });
    setEditModal(false);
  }

  const handleChangeAvatar = () => {
    const base = 'https://api.dicebear.com/7.x';
    Alert.alert('Alterar Avatar', 'Escolha o estilo:', [
      { text: 'Menino', onPress: () => onUpdate(member.id, { avatarUrl: `${base}/adventurer/png?seed=Felix&backgroundColor=b6e3f4` }) },
      { text: 'Menina', onPress: () => onUpdate(member.id, { avatarUrl: `${base}/adventurer/png?seed=Ariel&backgroundColor=ffdfbf` }) },
      { text: 'Robô',   onPress: () => onUpdate(member.id, { avatarUrl: `${base}/bottts/png?seed=${member.id}` }) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <>
      <View style={mc.card}>
        <TouchableOpacity onPress={handleChangeAvatar} activeOpacity={0.7}>
          <Image source={{ uri: avatarUri }} style={mc.avatar} key={avatarUri} />
          <View style={mc.editBadge}>
            <Ionicons name="camera" size={10} color={C.white} />
          </View>
        </TouchableOpacity>

        <View style={mc.info}>
          <View style={mc.topRow}>
            <TouchableOpacity
              onPress={() => { setEditName(member.name || ''); setEditModal(true); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}
              activeOpacity={0.7}
            >
              <Text style={mc.name} numberOfLines={1}>{member.name || 'Novo Integrante'}</Text>
              <Ionicons name="pencil" size={14} color={C.indigo} />
            </TouchableOpacity>
            <View style={mc.levelBadge}>
              <Ionicons name="star" size={10} color={C.amber} />
              <Text style={mc.levelTxt}>Nv. {member.mascotLevel || 1}</Text>
            </View>
          </View>
          {!!member.mascotName && <Text style={mc.mascot}>🐾 {member.mascotName}</Text>}
          <View style={mc.progBg}>
            <View style={[mc.progFill, { width: `${progress}%` as any }]} />
          </View>
          <View style={mc.bottomRow}>
            <Text style={mc.pts}>{member.points} pts</Text>
            <Text style={mc.goal}>meta: {member.monthGoal || 300}</Text>
          </View>
        </View>
      </View>

      {/* Modal de edição de nome — funciona no Android e iOS */}
      <Modal visible={editModal} transparent animationType="fade" onRequestClose={() => setEditModal(false)}>
        <View style={em.overlay}>
          <View style={em.card}>
            <Text style={em.title}>Editar nome</Text>
            <TextInput
              style={em.input}
              value={editName}
              onChangeText={setEditName}
              autoFocus
              maxLength={40}
              placeholder="Nome do integrante"
              placeholderTextColor={C.textMuted}
              returnKeyType="done"
              onSubmitEditing={handleSaveName}
            />
            <View style={em.btns}>
              <TouchableOpacity style={em.cancelBtn} onPress={() => setEditModal(false)}>
                <Text style={em.cancelTxt}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[em.saveBtn, !editName.trim() && { opacity: 0.45 }]}
                onPress={handleSaveName}
                disabled={!editName.trim()}
              >
                <Text style={em.saveTxt}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const em = StyleSheet.create({
  overlay:   { flex:1, backgroundColor:'rgba(0,0,0,0.5)', alignItems:'center', justifyContent:'center', padding:24 },
  card:      { backgroundColor:'#fff', borderRadius:20, padding:24, width:'100%' },
  title:     { fontSize:17, fontWeight:'700', color:'#111827', marginBottom:16 },
  input:     { backgroundColor:'#F9FAFB', borderWidth:1.5, borderColor:'#E5E7EB', borderRadius:12, padding:14, fontSize:16, color:'#111827', marginBottom:20 },
  btns:      { flexDirection:'row', gap:10 },
  cancelBtn: { flex:1, paddingVertical:12, borderRadius:12, backgroundColor:'#F3F4F6', alignItems:'center' },
  cancelTxt: { fontSize:14, fontWeight:'600', color:'#6B7280' },
  saveBtn:   { flex:1, paddingVertical:12, borderRadius:12, backgroundColor:'#4338CA', alignItems:'center' },
  saveTxt:   { fontSize:14, fontWeight:'700', color:'#fff' },
});

const mc = StyleSheet.create({
  card:      { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.borderLight },
  avatar:    { width: 52, height: 52, borderRadius: 26, backgroundColor: C.indigoLight, borderWidth: 2, borderColor: C.indigo + '25' },
  editBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: C.indigo, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.white },
  info:      { flex: 1 },
  topRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 },
  name:      { fontSize: 15, fontWeight: '700', color: C.text, maxWidth: '70%' },
  levelBadge:{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: C.amberLight, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99 },
  levelTxt:  { fontSize: 11, fontWeight: '700', color: '#92400E' },
  mascot:    { fontSize: 11, color: C.textMuted, marginBottom: 6 },
  progBg:    { height: 5, backgroundColor: C.borderLight, borderRadius: 99, marginBottom: 4 },
  progFill:  { height: 5, backgroundColor: C.indigo, borderRadius: 99 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between' },
  pts:       { fontSize: 11, color: C.indigo, fontWeight: '700' },
  goal:      { fontSize: 11, color: C.textMuted },
});

// ─── Componente de Chip de Prêmio ──────────────────────────────
function PrizeChip({ prize, onToggle, onRemove }: {
  prize: FamilyPrize;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  return (
    <TouchableOpacity
      style={[pc.chip, prize.selected && pc.chipActive]}
      onPress={onToggle}
      onLongPress={() => prize.custom && onRemove?.()}
      activeOpacity={0.75}
    >
      <Text style={pc.emoji}>{prize.emoji}</Text>
      <Text style={[pc.label, prize.selected && pc.labelActive]} numberOfLines={1}>
        {prize.label}
      </Text>
      {prize.selected && (
        <View style={pc.check}>
          <Ionicons name="checkmark" size={9} color={C.white} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const pc = StyleSheet.create({
  chip:       { flexDirection: 'column', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: C.borderLight, borderWidth: 1.5, borderColor: C.border, position: 'relative', minWidth: 72 },
  chipActive: { backgroundColor: C.indigoLight, borderColor: C.indigo },
  emoji:      { fontSize: 22 },
  label:      { fontSize: 10, fontWeight: '600', color: C.textSoft, textAlign: 'center' },
  labelActive:{ color: C.indigo },
  check:      { position: 'absolute', top: -5, right: -5, width: 16, height: 16, borderRadius: 8, backgroundColor: C.indigo, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.white },
});

// ─── Tela Principal FamilyScreen ───────────────────────────────
export function FamilyScreen() {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const {
    family, isLoading,
    updateFamilyConfig,
    togglePrize, addCustomPrize, removeCustomPrize,
    updateMember
  } = useFamily();

  const [qrModal, setQrModal]             = useState(false);
  const [customPrize, setCustomPrize]     = useState('');
  const [showAddPrize, setShowAddPrize]   = useState(false);
  const [editingRate, setEditingRate]     = useState(false);
  const [rateInput, setRateInput]         = useState('');

  if (isLoading) {
    return (
      <View style={[s.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={C.indigo} />
        <Text style={s.loadingTxt}>Carregando...</Text>
      </View>
    );
  }

  if (!family) {
    return (
      <View style={[s.centered, { paddingTop: insets.top }]}>
        <Ionicons name="home-outline" size={48} color={C.textMuted} />
        <Text style={s.loadingTxt}>Família não encontrada</Text>
      </View>
    );
  }

  const children      = family.members?.filter(m => m.role === 'child') ?? [];
  const totalPoints   = children.reduce((sum, m) => sum + (m.points || 0), 0);
  const metaTotal     = (family.monthGoal || 300) * Math.max(children.length, 1);
  const metaPct       = Math.min(Math.round((totalPoints / metaTotal) * 100), 100);
  const selectedCount = (family.prizes ?? []).filter(p => p.selected).length;
  const prizes        = family.prizes?.length ? family.prizes : DEFAULT_PRIZES;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Entre no clã ${family.name} no LevelLar!\nCódigo: ${family.inviteCode}\n\nBaixe o app e escaneie o QR Code.`,
      });
    } catch (_) {}
  };

  const handleSaveRate = () => {
    const val = parseFloat(rateInput.replace(',', '.'));
    if (!isNaN(val) && val > 0) {
        updateFamilyConfig({ pointsToMoney: val });
    }
    setEditingRate(false);
  };

  const handleAddCustomPrize = () => {
    if (!customPrize.trim()) return;
    addCustomPrize(customPrize.trim());
    setCustomPrize(''); 
    setShowAddPrize(false);
  };

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.card} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 88 }}
      >
        <View style={s.clanHeader}>
          <View style={s.clanEmojiWrap}>
            <Text style={s.clanEmoji}>{family.emoji || '🏡'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.clanName}>{family.name}</Text>
            <View style={s.modelBadge}>
              <Ionicons name="trophy-outline" size={11} color={C.indigo} />
              <Text style={s.modelTxt}>{BONUS_LABELS[family.bonusModel]}</Text>
            </View>
          </View>
        </View>

        {/* Resumo de Pontos */}
        <View style={s.summaryRow}>
          <View style={s.summaryCard}>
            <Text style={s.summaryVal}>{totalPoints}</Text>
            <Text style={s.summaryLbl}>Pontos do clã</Text>
          </View>
          <View style={s.summaryCard}>
            <Text style={s.summaryVal}>{children.length}</Text>
            <Text style={s.summaryLbl}>Integrantes</Text>
          </View>
          <View style={s.summaryCard}>
            <Text style={s.summaryVal}>{metaPct}%</Text>
            <Text style={s.summaryLbl}>Da meta</Text>
          </View>
        </View>

        {/* Barra de Progresso Geral */}
        <View style={s.section}>
          <View style={s.progRow}>
            <Text style={s.progLabel}>Progresso do mês</Text>
            <Text style={s.progPct}>{totalPoints} / {metaTotal} pts</Text>
          </View>
          <View style={s.progBg}>
            <View style={[s.progFill, { width: `${metaPct}%` }]} />
          </View>
        </View>

        <Text style={s.sectionTitle}>INTEGRANTES</Text>
        <View style={s.card}>
          {children.length === 0 ? (
            <View style={s.emptyMembers}>
              <Ionicons name="people-outline" size={32} color={C.textMuted} />
              <Text style={s.emptyMembersTxt}>Nenhum integrante ainda</Text>
              <Text style={s.emptyMembersSub}>Compartilhe o QR Code abaixo para convidar</Text>
            </View>
          ) : (
            children.map(m => (
              <MemberCard 
                key={m.id} 
                member={m} 
                onUpdate={updateMember} 
              />
            ))
          )}
        </View>

        <Text style={s.sectionTitle}>CONVIDAR INTEGRANTE</Text>
        <View style={s.card}>
          <TouchableOpacity style={s.qrBtn} onPress={() => setQrModal(true)}>
            <View style={s.qrBtnIcon}>
              <Ionicons name="qr-code-outline" size={22} color={C.indigo} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.qrBtnTitle}>Ver QR Code de convite</Text>
              <Text style={s.qrBtnSub}>O integrante escaneia e entra automaticamente</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity style={s.shareBtn} onPress={handleShare}>
            <Ionicons name="share-social-outline" size={16} color={C.white} />
            <Text style={s.shareBtnTxt}>Compartilhar link de convite</Text>
          </TouchableOpacity>

          <View style={s.inviteCodeRow}>
            <Text style={s.inviteCodeLabel}>Código:</Text>
            <Text style={s.inviteCode}>{family.inviteCode}</Text>
          </View>
        </View>

        <Text style={s.sectionTitle}>PROGRAMAS DO MÊS</Text>
        <View style={s.card}>
          <Text style={s.cardDesc}>
            Selecione os programas que entrarão no sorteio ({selectedCount} selecionado{selectedCount !== 1 ? 's' : ''})
          </Text>

          <View style={s.prizesGrid}>
            {prizes.map(prize => (
              <PrizeChip
                key={prize.id}
                prize={prize}
                onToggle={() => togglePrize(prize.id)}
                onRemove={() => {
                  Alert.alert('Remover programa', `Remover "${prize.label}"?`, [
                    { text: 'Cancelar', style: 'cancel' },
                    { text: 'Remover', style: 'destructive', onPress: () => removeCustomPrize(prize.id) },
                  ]);
                }}
              />
            ))}

            {showAddPrize ? (
              <View style={s.addPrizeRow}>
                <TextInput
                  style={s.addPrizeInput}
                  placeholder="Nome..."
                  placeholderTextColor={C.textMuted}
                  value={customPrize}
                  onChangeText={setCustomPrize}
                  autoFocus
                  onSubmitEditing={handleAddCustomPrize}
                />
                <TouchableOpacity onPress={handleAddCustomPrize} style={s.addPrizeConfirm}>
                  <Ionicons name="checkmark" size={16} color={C.white} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowAddPrize(false)} style={s.addPrizeCancel}>
                  <Ionicons name="close" size={16} color={C.textSoft} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={s.addPrizeBtn} onPress={() => setShowAddPrize(true)}>
                <Ionicons name="add" size={16} color={C.indigo} />
                <Text style={s.addPrizeTxt}>Adicionar</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Text style={s.sectionTitle}>CONFIGURAÇÕES DO MÊS</Text>
        <View style={s.card}>
          <Text style={s.configLabel}>Modelo de bonificação</Text>
          {(['raffle', 'clan_goal', 'allowance'] as BonusModel[]).map(model => (
            <TouchableOpacity
              key={model}
              style={s.radioRow}
              onPress={() => updateFamilyConfig({ bonusModel: model })}
            >
              <View style={[s.radioOuter, family.bonusModel === model && s.radioOuterActive]}>
                {family.bonusModel === model && <View style={s.radioInner} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.radioTitle}>{BONUS_LABELS[model]}</Text>
                <Text style={s.radioDesc}>{BONUS_DESCRIPTIONS[model]}</Text>
              </View>
            </TouchableOpacity>
          ))}

          {family.bonusModel === 'allowance' && (
            <View style={s.rateBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Ionicons name="cash-outline" size={16} color={C.green} />
                <Text style={s.rateTitle}>Taxa de conversão</Text>
              </View>
              {editingRate ? (
                <View style={s.rateEditRow}>
                  <Text style={s.ratePrefix}>100 pts = R$</Text>
                  <TextInput
                    style={s.rateInput}
                    value={rateInput}
                    onChangeText={setRateInput}
                    keyboardType="decimal-pad"
                    autoFocus
                    placeholder="5,00"
                    placeholderTextColor={C.textMuted}
                  />
                  <TouchableOpacity onPress={handleSaveRate} style={s.rateSaveBtn}>
                    <Text style={s.rateSaveTxt}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={s.rateDisplayRow}
                  onPress={() => { setRateInput(String(family.pointsToMoney || 0)); setEditingRate(true); }}
                >
                  <Text style={s.rateVal}>100 pts = R$ {(family.pointsToMoney || 0).toFixed(2)}</Text>
                  <Ionicons name="pencil-outline" size={13} color={C.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          )}

          <Text style={[s.configLabel, { marginTop: 20 }]}>Meta (por integrante)</Text>
          <View style={s.goalRow}>
            {[200, 300, 500, 800].map(g => (
              <TouchableOpacity
                key={g}
                onPress={() => updateFamilyConfig({ monthGoal: g })}
                style={[s.goalChip, family.monthGoal === g && s.goalChipActive]}
              >
                <Text style={[s.goalChipTxt, family.monthGoal === g && { color: C.white }]}>
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={s.signOutBtn}
          onPress={() =>
            Alert.alert('Sair', 'Deseja sair da sua conta?', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Sair', style: 'destructive', onPress: signOut },
            ])
          }
        >
          <Ionicons name="log-out-outline" size={16} color={C.error} />
          <Text style={s.signOutTxt}>Sair da conta</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal QR Code */}
      <Modal visible={qrModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setQrModal(false)}>
        <SafeAreaView style={s.qrModal}>
          <TouchableOpacity style={s.qrCloseBtn} onPress={() => setQrModal(false)}>
            <Ionicons name="close" size={22} color={C.textSoft} />
          </TouchableOpacity>
          <Text style={s.qrTitle}>Convite para o clã</Text>
          <Text style={s.qrSub}>O integrante escaneia este código no app para entrar</Text>
          <View style={s.qrBox}>
            <QRCode value={family.inviteCode || 'CARREGANDO'} size={200} color={C.indigoDark} />
          </View>
          <View style={s.qrCodeRow}>
            <Text style={s.qrCodeLabel}>Código:</Text>
            <Text style={s.qrCodeVal}>{family.inviteCode}</Text>
          </View>
          <TouchableOpacity style={s.shareBtn} onPress={handleShare}>
            <Ionicons name="share-social-outline" size={16} color={C.white} />
            <Text style={s.shareBtnTxt}>Compartilhar convite</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: C.bg },
  centered:{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  loadingTxt:{ marginTop: 12, fontSize: 14, color: C.textSoft },
  clanHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 20, paddingVertical: 18,
    backgroundColor: C.card,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  nameArea: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    flex: 1, 
    paddingVertical: 4 
  },
  clanEmojiWrap: { width: 52, height: 52, borderRadius: 16, backgroundColor: C.indigoLight, alignItems: 'center', justifyContent: 'center' },
  clanEmoji:  { fontSize: 28 },
  clanName:   { fontSize: 18, fontWeight: '800', color: C.text, letterSpacing: -0.3 },
  modelBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  modelTxt:   { fontSize: 11, color: C.indigo, fontWeight: '600' },
  summaryRow:  { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 14 },
  summaryCard: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  summaryVal:  { fontSize: 20, fontWeight: '800', color: C.text },
  summaryLbl:  { fontSize: 10, color: C.textMuted, marginTop: 2, textAlign: 'center' },
  section:     { paddingHorizontal: 16, marginBottom: 8 },
  progRow:     { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progLabel:   { fontSize: 12, fontWeight: '600', color: C.textSoft },
  progPct:     { fontSize: 12, color: C.indigo, fontWeight: '700' },
  progBg:      { height: 8, backgroundColor: C.borderLight, borderRadius: 99 },
  progFill:    { height: 8, backgroundColor: C.indigo, borderRadius: 99 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: C.textMuted, paddingHorizontal: 16, marginBottom: 8, letterSpacing: 1.2, textTransform: 'uppercase' },
  card: { backgroundColor: C.card, marginHorizontal: 16, borderRadius: 18, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: C.border },
  cardDesc: { fontSize: 12, color: C.textSoft, marginBottom: 14 },
  emptyMembers:   { alignItems: 'center', paddingVertical: 20 },
  emptyMembersTxt:{ fontSize: 14, fontWeight: '600', color: C.textSoft, marginTop: 8 },
  emptyMembersSub:{ fontSize: 12, color: C.textMuted, marginTop: 4, textAlign: 'center' },
  qrBtn:      { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.borderLight },
  qrBtnIcon:  { width: 40, height: 40, borderRadius: 12, backgroundColor: C.indigoLight, alignItems: 'center', justifyContent: 'center' },
  qrBtnTitle: { fontSize: 14, fontWeight: '600', color: C.text },
  qrBtnSub:   { fontSize: 11, color: C.textMuted, marginTop: 2 },
  shareBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: C.indigo, borderRadius: 12, padding: 12, marginTop: 12,
  },
  shareBtnTxt:   { color: C.white, fontWeight: '700', fontSize: 13 },
  inviteCodeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  inviteCodeLabel:{ fontSize: 11, color: C.textMuted },
  inviteCode:    { fontSize: 12, fontWeight: '700', color: C.indigo, letterSpacing: 1 },
  prizesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  addPrizeBtn:{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, borderWidth: 1.5, borderColor: C.indigo, borderStyle: 'dashed' },
  addPrizeTxt:{ fontSize: 11, fontWeight: '700', color: C.indigo },
  addPrizeRow:{ flexDirection: 'row', alignItems: 'center', gap: 6, width: '100%', marginTop: 4 },
  addPrizeInput:{ flex: 1, backgroundColor: C.bg, borderWidth: 1, borderColor: C.indigo, borderRadius: 10, padding: 8, fontSize: 13, color: C.text },
  addPrizeConfirm:{ backgroundColor: C.indigo, borderRadius: 8, padding: 8 },
  addPrizeCancel: { backgroundColor: C.borderLight, borderRadius: 8, padding: 8 },
  warningRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  warningTxt: { fontSize: 11, color: C.error },
  configLabel:{ fontSize: 12, fontWeight: '700', color: C.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  radioRow:   { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.borderLight },
  radioOuter: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  radioOuterActive:{ borderColor: C.indigo },
  radioInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.indigo },
  radioTitle: { fontSize: 14, fontWeight: '600', color: C.text },
  radioDesc:  { fontSize: 12, color: C.textMuted, marginTop: 2 },
  rateBox:     { backgroundColor: C.greenLight, borderRadius: 12, padding: 14, marginTop: 14, borderWidth: 1, borderColor: C.greenBorder },
  rateTitle:   { fontSize: 13, fontWeight: '700', color: C.green },
  rateEditRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  ratePrefix:  { fontSize: 13, color: C.textMid },
  rateInput:   { backgroundColor: C.white, borderWidth: 1, borderColor: C.indigo, borderRadius: 8, padding: 6, fontSize: 14, color: C.text, width: 70, textAlign: 'center' },
  rateSaveBtn: { backgroundColor: C.indigo, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  rateSaveTxt: { color: C.white, fontWeight: '700', fontSize: 13 },
  rateDisplayRow:{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  rateVal:     { fontSize: 14, fontWeight: '700', color: C.green },
  previewTitle:{ fontSize: 11, color: C.textSoft, fontWeight: '600', marginBottom: 6 },
  previewRow:  { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderTopWidth: 1, borderTopColor: C.greenBorder },
  previewName: { fontSize: 13, color: C.textMid },
  previewVal:  { fontSize: 13, fontWeight: '700', color: C.green },
  goalRow:      { flexDirection: 'row', gap: 8 },
  goalChip:     { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: C.borderLight, borderWidth: 1, borderColor: C.border },
  goalChipActive:{ backgroundColor: C.indigo, borderColor: C.indigo },
  goalChipTxt:  { fontSize: 13, fontWeight: '700', color: C.textSoft },
  signOutBtn:  { flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, marginHorizontal:16, marginBottom:20, paddingVertical:14, borderRadius:14, borderWidth:1, borderColor:'#FEE2E2', backgroundColor:'#FFF5F5' },
  signOutTxt:  { fontSize:14, fontWeight:'600', color:'#EF4444' },
  qrModal:     { flex: 1, alignItems: 'center', padding: 24, backgroundColor: C.white },
  qrCloseBtn: { alignSelf: 'flex-end', padding: 4, marginBottom: 12 },
  qrTitle:     { fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 8 },
  qrSub:       { fontSize: 13, color: C.textSoft, textAlign: 'center', marginBottom: 32, lineHeight: 20 },
  qrBox:       { backgroundColor: C.white, padding: 20, borderRadius: 20, borderWidth: 1, borderColor: C.border, marginBottom: 20 },
  qrCodeRow:   { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 24 },
  qrCodeLabel:{ fontSize: 12, color: C.textMuted },
  qrCodeVal:   { fontSize: 14, fontWeight: '800', color: C.indigo, letterSpacing: 1.5 },
});