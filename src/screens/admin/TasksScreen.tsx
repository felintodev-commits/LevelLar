import React, { useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, TextInput, ScrollView, Image, ActivityIndicator,
  KeyboardAvoidingView, Platform, StatusBar, ActionSheetIOS, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useTasks, TaskStatus, TaskType, NewTaskInput } from '../../hooks/useTasks';
import { useFamily } from '../../hooks/useFamily';
import { TaskCard } from '../../components/common/TaskCard';
import type { Task, Member } from '../../types';

const C = {
  indigo: '#4338CA', indigoLight: '#EEF2FF', indigoDark: '#312E81',
  white: '#FFFFFF', bg: '#F1F3F9', text: '#111827',
  textMid: '#374151', textSoft: '#6B7280', textMuted: '#9CA3AF',
  border: '#E5E7EB', error: '#EF4444', success: '#10B981',
  amber: '#F59E0B', amberLight: '#FEF3C7',
};

interface TaskForm {
  title: string; description: string; points: number;
  deadline: string; type: TaskType; assignedTo: string[];
}
const EMPTY_FORM: TaskForm = {
  title: '', description: '', points: 30,
  deadline: 'Hoje', type: 'individual', assignedTo: [],
};

const FILTERS: { key: TaskStatus | 'all'; label: string; icon: string; color: string }[] = [
  { key: 'all',    label: 'Todas',      icon: 'apps-outline',             color: C.indigo  },
  { key: 'open',   label: 'Abertas',    icon: 'radio-button-off-outline', color: '#6366F1' },
  { key: 'review', label: 'Em Revisão', icon: 'time-outline',             color: C.amber   },
  { key: 'done',   label: 'Concluídas', icon: 'checkmark-circle-outline', color: C.success },
];

// Avatar automático por gênero via DiceBear
const MALE_SEEDS   = ['Felix', 'Max', 'Leo', 'Pedro', 'Carlos'];
const FEMALE_SEEDS = ['Lily', 'Sofia', 'Ana', 'Maria', 'Julia'];

function genderAvatar(name: string, gender: 'M' | 'F') {
  const seeds = gender === 'M' ? MALE_SEEDS : FEMALE_SEEDS;
  const seed  = seeds[Math.abs(name.charCodeAt(0)) % seeds.length];
  return `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`;
}

// ─── Skeleton ────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <View style={sk.card}>
      <View style={sk.line1} /><View style={sk.line2} />
      <View style={sk.row}><View style={sk.badge} /><View style={sk.badge} /></View>
    </View>
  );
}
const sk = StyleSheet.create({
  card:  { backgroundColor: C.white, borderRadius: 16, padding: 16, marginBottom: 12 },
  line1: { height: 16, width: '70%', backgroundColor: '#E5E7EB', borderRadius: 8, marginBottom: 10 },
  line2: { height: 12, width: '50%', backgroundColor: '#F3F4F6', borderRadius: 8, marginBottom: 14 },
  row:   { flexDirection: 'row', gap: 8 },
  badge: { height: 24, width: 80, backgroundColor: '#F3F4F6', borderRadius: 99 },
});

// ─── Novo integrante (estado local) ───────────────────────────
interface PendingMember {
  id: string;
  name: string;
  avatarUrl: string;
  gender: 'M' | 'F';
}

export function TasksScreen() {
  const insets = useSafeAreaInsets();
  const { tasks, isLoading, createTask, updateTask, deleteTask } = useTasks(); // ← updateTask adicionado
  const { children, addManualMember } = useFamily();

  const [activeFilter, setActiveFilter] = useState<TaskStatus | 'all'>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState<TaskForm>(EMPTY_FORM);
  
  // ← Estado para edição de tarefas
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Integrante manual em composição
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<'M' | 'F'>('F');
  const [newAvatar, setNewAvatar] = useState<string | null>(null);
  const [addingMember, setAddingMember] = useState(false);
  const [localExtras, setLocalExtras] = useState<PendingMember[]>([]);

  // ← Lista unificada de membros (tipada como Member[])
  const allMembers: Member[] = [
    ...children,
    ...localExtras
      .filter(e => !children.find(c => c.id === e.id))
      .map(e => ({
        id: e.id,
        name: e.name,
        role: 'child' as const,
        avatarUrl: e.avatarUrl,
        points: 0,
        mascotLevel: 1,
        mascotName: '',
        monthGoal: 300,
      })),
  ];

  const toggleAssign = (name: string) =>
    setForm(prev => ({
      ...prev,
      assignedTo: prev.assignedTo.includes(name)
        ? prev.assignedTo.filter(n => n !== name)
        : [...prev.assignedTo, name],
    }));

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Permita o acesso à galeria para escolher uma foto.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled) setNewAvatar(result.assets[0].uri);
  };

  const handlePickAvatar = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancelar', 'Escolher da galeria', 'Avatar menino', 'Avatar menina'], cancelButtonIndex: 0 },
        (i) => {
          if (i === 1) pickImage();
          if (i === 2) { setNewGender('M'); setNewAvatar(null); }
          if (i === 3) { setNewGender('F'); setNewAvatar(null); }
        }
      );
    } else {
      Alert.alert('Foto do integrante', 'Escolha uma opção:', [
        { text: 'Galeria', onPress: pickImage },
        { text: 'Avatar menino',  onPress: () => { setNewGender('M'); setNewAvatar(null); } },
        { text: 'Avatar menina',  onPress: () => { setNewGender('F'); setNewAvatar(null); } },
        { text: 'Cancelar', style: 'cancel' },
      ]);
    }
  };

  const previewAvatar = newAvatar ?? genderAvatar(newName || 'x', newGender);

  const handleAddMember = async () => {
    if (!newName.trim()) return;
    setAddingMember(true);
    const avatarUrl = newAvatar ?? genderAvatar(newName.trim(), newGender);
    const added = await addManualMember(newName.trim(), avatarUrl);
    if (added) {
      const pm: PendingMember = { id: added.id, name: added.name, avatarUrl, gender: newGender };
      setLocalExtras(prev => [...prev, pm]);
      setForm(prev => ({ ...prev, assignedTo: [...prev.assignedTo, added.name] }));
    }
    setNewName(''); setNewAvatar(null); setNewGender('F');
    setAddingMember(false);
  };

  // ← Função unificada para criar ou atualizar tarefa
  const handleSave = async () => {
    if (!form.title.trim() || form.assignedTo.length === 0) return;
    try {
      if (editingTask) {
        await updateTask(editingTask.id, form); // ← Atualiza existente
      } else {
        await createTask(form as NewTaskInput); // ← Cria novo
      }
      handleClose();
    } catch (e) {
      console.error(e);
      Alert.alert('Erro', 'Não foi possível salvar a missão.');
    }
  };

  // ← Fecha modal e limpa estados
  const handleClose = () => {
    setEditingTask(null);
    setForm(EMPTY_FORM);
    setLocalExtras([]);
    setNewName(''); setNewAvatar(null); setNewGender('F');
    setModalVisible(false);
  };

  // ← Abre modal no modo edição
  const handleOpenEdit = (task: Task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      points: task.points,
      deadline: task.deadline || 'Hoje',
      type: task.type || 'individual',
      assignedTo: task.assignedTo || [],
    });
    setModalVisible(true);
  };

  const safeTasks = tasks ?? [];
  const filtered = activeFilter === 'all' ? safeTasks : safeTasks.filter(t => t.status === activeFilter);
  const counts = {
    all: safeTasks.length, open: safeTasks.filter(t => t.status === 'open').length,
    review: safeTasks.filter(t => t.status === 'review').length,
    done: safeTasks.filter(t => t.status === 'done').length,
  };

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Tarefas</Text>
          <Text style={s.headerSub}>{safeTasks.length} missão{safeTasks.length !== 1 ? 'ões' : ''} no clã</Text>
        </View>
        <TouchableOpacity style={s.addBtn} onPress={() => setModalVisible(true)} activeOpacity={0.85}>
          <Ionicons name="add" size={20} color={C.white} />
          <Text style={s.addBtnText}>Nova</Text>
        </TouchableOpacity>
      </View>

      {/* Filtros */}
      <View style={s.filtersRow}>
        {FILTERS.map(f => {
          const active = activeFilter === f.key;
          return (
            <TouchableOpacity
              key={f.key} onPress={() => setActiveFilter(f.key)}
              style={[s.filterChip, active && { backgroundColor: f.color, borderColor: f.color }]}
              activeOpacity={0.75}
            >
              <Ionicons name={f.icon as any} size={13} color={active ? C.white : C.textSoft} />
              <Text style={[s.filterTxt, active && { color: C.white }]}>{f.label}</Text>
              {(counts as any)[f.key] > 0 && (
                <View style={[s.filterCount, active && { backgroundColor: 'rgba(255,255,255,0.3)' }]}>
                  <Text style={[s.filterCountTxt, active && { color: C.white }]}>{(counts as any)[f.key]}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Lista */}
      {isLoading ? (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
        </ScrollView>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          contentContainerStyle={[s.list, { paddingBottom: insets.bottom + 88 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TaskCard 
              task={item} 
              members={allMembers} // ← Passa lista viva de membros
              onDelete={() => deleteTask(item.id)} 
              onEdit={handleOpenEdit} // ← Habilita botão de editar
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          ListEmptyComponent={
            <View style={s.empty}>
              <View style={s.emptyIcon}>
                <Ionicons name="clipboard-outline" size={36} color={C.indigo} />
              </View>
              <Text style={s.emptyTitle}>
                {activeFilter === 'all' ? 'Nenhuma tarefa ainda' : `Sem tarefas "${FILTERS.find(f => f.key === activeFilter)?.label}"`}
              </Text>
              <Text style={s.emptySub}>
                {activeFilter === 'all' ? 'Toque em "Nova" para criar a primeira missão' : 'Tente outro filtro ou crie uma nova missão'}
              </Text>
            </View>
          }
        />
      )}

      {/* Modal Nova Missão / Editar Missão */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView style={s.modal}>

            <View style={s.modalHeader}>
              <TouchableOpacity onPress={handleClose}>
                <Text style={s.modalCancelTxt}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={s.modalTitle}>{editingTask ? 'Editar Missão' : 'Nova Missão'}</Text>
              <TouchableOpacity
                onPress={handleSave}
                disabled={!form.title.trim() || form.assignedTo.length === 0}
                style={{ opacity: (!form.title.trim() || form.assignedTo.length === 0) ? 0.4 : 1 }}
              >
                <Text style={s.modalSaveTxt}>{editingTask ? 'Atualizar' : 'Salvar'}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

              <Text style={s.label}>Nome da missão *</Text>
              <TextInput
                style={s.input} placeholder="Ex: Arrumar o quarto"
                placeholderTextColor={C.textMuted} value={form.title}
                onChangeText={v => setForm(p => ({ ...p, title: v }))}
              />

              <Text style={s.label}>Descrição</Text>
              <TextInput
                style={[s.input, { height: 76, textAlignVertical: 'top', paddingTop: 12 }]}
                placeholder="Explique os detalhes..." placeholderTextColor={C.textMuted}
                multiline value={form.description}
                onChangeText={v => setForm(p => ({ ...p, description: v }))}
              />

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>Pontos</Text>
                  <View style={s.inputRow}>
                    <Ionicons name="star-outline" size={16} color={C.amber} style={{ marginRight: 6 }} />
                    <TextInput
                      style={s.inputInline} keyboardType="numeric"
                      value={String(form.points)}
                      onChangeText={v => setForm(p => ({ ...p, points: parseInt(v) || 0 }))}
                    />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>Prazo</Text>
                  <View style={s.inputRow}>
                    <Ionicons name="calendar-outline" size={16} color={C.indigo} style={{ marginRight: 6 }} />
                    <TextInput
                      style={s.inputInline} placeholder="Hoje" placeholderTextColor={C.textMuted}
                      value={form.deadline}
                      onChangeText={v => setForm(p => ({ ...p, deadline: v }))}
                    />
                  </View>
                </View>
              </View>

              <Text style={s.label}>Tipo</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {(['individual', 'collaborative'] as TaskType[]).map(t => (
                  <TouchableOpacity
                    key={t} onPress={() => setForm(p => ({ ...p, type: t }))}
                    style={[s.typeChip, form.type === t && s.typeChipActive]}
                  >
                    <Ionicons
                      name={t === 'individual' ? 'person-outline' : 'people-outline'}
                      size={14} color={form.type === t ? C.white : C.textSoft}
                    />
                    <Text style={[s.typeChipTxt, form.type === t && { color: C.white }]}>
                      {t === 'individual' ? 'Individual' : 'Colaborativa'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Designar para */}
              <View style={s.assignHeader}>
                <Text style={s.label}>Designar para *</Text>
                {form.assignedTo.length > 0 && (
                  <View style={s.assignBadge}>
                    <Text style={s.assignBadgeTxt}>{form.assignedTo.length} selecionado(s)</Text>
                  </View>
                )}
              </View>

              {allMembers.length > 0 && (
                <View style={s.membersGrid}>
                  {allMembers.map(m => {
                    const sel = form.assignedTo.includes(m.name);
                    const av = m.avatarUrl || genderAvatar(m.name, 'F');
                    return (
                      <TouchableOpacity
                        key={m.id}
                        style={[s.memberChip, sel && s.memberChipActive]}
                        onPress={() => toggleAssign(m.name)}
                        activeOpacity={0.75}
                      >
                        <Image source={{ uri: av }} style={s.memberAvatar} />
                        <Text style={[s.memberName, sel && { color: C.indigo }]} numberOfLines={1}>
                          {m.name}
                        </Text>
                        {sel && (
                          <View style={s.checkDot}>
                            <Ionicons name="checkmark" size={9} color={C.white} />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {/* ── Adicionar integrante sem celular ── */}
              <View style={s.addMemberBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <Ionicons name="person-add-outline" size={14} color={C.indigo} />
                  <Text style={s.addMemberTitle}>
                    {allMembers.length === 0 ? 'Adicionar integrante ao clã' : 'Integrante sem celular'}
                  </Text>
                </View>
                <Text style={s.addMemberHint}>Nome + foto opcional. Será salvo no clã.</Text>

                <View style={s.addMemberRow}>
                  <TouchableOpacity onPress={handlePickAvatar} style={s.avatarPickerBtn} activeOpacity={0.8}>
                    <Image source={{ uri: previewAvatar }} style={s.avatarPickerImg} />
                    <View style={s.avatarPickerOverlay}>
                      <Ionicons name="camera" size={10} color={C.white} />
                    </View>
                  </TouchableOpacity>

                  <TextInput
                    style={s.addMemberInput}
                    placeholder="Nome do integrante..."
                    placeholderTextColor={C.textMuted}
                    value={newName}
                    onChangeText={setNewName}
                    onSubmitEditing={handleAddMember}
                    returnKeyType="done"
                  />

                  <TouchableOpacity
                    style={[s.addMemberBtn, (!newName.trim() || addingMember) && { opacity: 0.5 }]}
                    onPress={handleAddMember}
                    disabled={!newName.trim() || addingMember}
                  >
                    {addingMember
                      ? <ActivityIndicator size="small" color={C.white} />
                      : <Ionicons name="checkmark" size={18} color={C.white} />
                    }
                  </TouchableOpacity>
                </View>

                {!newAvatar && (
                  <View style={s.genderRow}>
                    <Text style={s.genderLabel}>Avatar:</Text>
                    {(['F', 'M'] as const).map(g => (
                      <TouchableOpacity
                        key={g}
                        onPress={() => setNewGender(g)}
                        style={[s.genderChip, newGender === g && s.genderChipActive]}
                      >
                        <Text style={s.genderChipTxt}>{g === 'F' ? '👧 Menina' : '👦 Menino'}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {newAvatar && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    <Ionicons name="checkmark-circle" size={14} color={C.success} />
                    <Text style={{ fontSize: 12, color: C.success }}>Foto da galeria selecionada</Text>
                    <TouchableOpacity onPress={() => setNewAvatar(null)}>
                      <Text style={{ fontSize: 12, color: C.error }}>Remover</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {form.assignedTo.length === 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
                  <Ionicons name="alert-circle-outline" size={13} color={C.error} />
                  <Text style={{ fontSize: 12, color: C.error }}>Selecione ou adicione pelo menos um integrante</Text>
                </View>
              )}

            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14,
    backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  headerSub:   { fontSize: 12, color: C.textMuted, marginTop: 2 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: C.indigo, borderRadius: 22,
    paddingHorizontal: 16, paddingVertical: 9,
    shadowColor: C.indigo, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28, shadowRadius: 8, elevation: 4,
  },
  addBtnText: { color: C.white, fontWeight: '700', fontSize: 13 },

  filtersRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 11, paddingVertical: 6,
    borderRadius: 20, backgroundColor: '#F3F4F6',
    borderWidth: 1, borderColor: C.border,
  },
  filterTxt:      { fontSize: 12, fontWeight: '600', color: C.textSoft },
  filterCount:    { backgroundColor: C.border, borderRadius: 99, paddingHorizontal: 5, paddingVertical: 1, marginLeft: 2 },
  filterCountTxt: { fontSize: 10, fontWeight: '700', color: C.textSoft },

  list:      { padding: 16 },
  empty:     { alignItems: 'center', marginTop: 72, paddingHorizontal: 32 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.indigoLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle:{ fontSize: 16, fontWeight: '700', color: '#374151', marginBottom: 8, textAlign: 'center' },
  emptySub:  { fontSize: 13, color: C.textMuted, textAlign: 'center', lineHeight: 19 },

  modal:       { flex: 1, backgroundColor: '#F8F9FF' },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  modalTitle:    { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  modalCancelTxt:{ fontSize: 14, color: C.textSoft },
  modalSaveTxt:  { fontSize: 14, fontWeight: '700', color: C.indigo },
  form:          { padding: 20, paddingBottom: 40 },

  label: { fontSize: 13, fontWeight: '600', color: C.textMid, marginBottom: 6, marginTop: 16 },
  input: {
    backgroundColor: C.white, borderWidth: 1.5, borderColor: C.border,
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: C.text,
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.white, borderWidth: 1.5, borderColor: C.border,
    borderRadius: 14, paddingHorizontal: 14, height: 50,
  },
  inputInline: { flex: 1, fontSize: 15, color: C.text, paddingVertical: 0 },

  typeChip:       { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 12, backgroundColor: '#F3F4F6', borderWidth: 1.5, borderColor: C.border },
  typeChipActive: { backgroundColor: C.indigo, borderColor: C.indigo },
  typeChipTxt:    { fontSize: 13, fontWeight: '600', color: C.textSoft },

  assignHeader:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 0 },
  assignBadge:    { backgroundColor: C.indigoLight, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  assignBadgeTxt: { fontSize: 11, fontWeight: '700', color: C.indigo },

  membersGrid:      { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16, marginTop: 6 },
  memberChip:       { alignItems: 'center', width: 72, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 14, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.border, position: 'relative' },
  memberChipActive: { backgroundColor: C.indigoLight, borderColor: C.indigo },
  memberAvatar:     { width: 42, height: 42, borderRadius: 21, backgroundColor: C.indigoLight, marginBottom: 5 },
  memberName:       { fontSize: 10, fontWeight: '600', color: C.textMid, textAlign: 'center' },
  checkDot:         { position: 'absolute', top: 4, right: 4, width: 15, height: 15, borderRadius: 8, backgroundColor: C.indigo, alignItems: 'center', justifyContent: 'center' },

  addMemberBox:    { backgroundColor: C.indigoLight, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.indigo + '28', marginBottom: 8 },
  addMemberTitle:  { fontSize: 13, fontWeight: '700', color: C.indigo },
  addMemberHint:   { fontSize: 11, color: C.textSoft, lineHeight: 16, marginBottom: 10 },
  addMemberRow:    { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addMemberInput:  { flex: 1, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: C.text },
  addMemberBtn:    { width: 44, height: 44, borderRadius: 12, backgroundColor: C.indigo, alignItems: 'center', justifyContent: 'center' },

  avatarPickerBtn:     { position: 'relative' },
  avatarPickerImg:     { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, borderWidth: 2, borderColor: C.indigo + '40' },
  avatarPickerOverlay: { position: 'absolute', bottom: 0, right: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: C.indigo, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: C.white },

  genderRow:       { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  genderLabel:     { fontSize: 11, color: C.textSoft, fontWeight: '500' },
  genderChip:      { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, backgroundColor: C.white, borderWidth: 1, borderColor: C.border },
  genderChipActive:{ backgroundColor: C.indigo + '15', borderColor: C.indigo },
  genderChipTxt:   { fontSize: 12, fontWeight: '600', color: C.textMid },
});