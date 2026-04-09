import { View, Text, StyleSheet, TouchableOpacity, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Task, Member } from '../../types';

type Props = { 
  task: Task; 
  members: Member[];
  onDelete: (id: string) => void; 
  onEdit?: (task: Task) => void;
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string; bar: string }> = {
  open:   { label: 'Aberta',     color: '#4338CA', bg: '#EEF2FF', icon: 'ellipse-outline',         bar: '#4338CA' },
  review: { label: 'Em Revisão', color: '#B45309', bg: '#FEF3C7', icon: 'time-outline',             bar: '#F59E0B' },
  done:   { label: 'Concluída',  color: '#059669', bg: '#ECFDF5', icon: 'checkmark-circle-outline', bar: '#10B981' },
};

export function TaskCard({ task, members, onDelete, onEdit }: Props) {
  const st = STATUS_CONFIG[task.status] ?? STATUS_CONFIG.open;

  // Lookup por nome — usa o membro atualizado do Firestore se existir,
  // caso contrário usa o nome salvo na tarefa com avatar gerado
  const assignedMembers = (task.assignedTo ?? []).map(savedName => {
    // Tenta achar pelo nome exato primeiro
    const exact = members.find(m => m.name === savedName);
    if (exact) return exact;
    // Tenta achar pelo id (caso futuro)
    const byId = members.find(m => m.id === savedName);
    if (byId) return byId;
    // Fallback: usa o nome salvo com avatar gerado
    return {
      id: savedName,
      name: savedName,
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(savedName)}`,
    } as Member;
  });

  const confirmDelete = () =>
    Alert.alert('Excluir tarefa', `Excluir "${task.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => onDelete(task.id) },
    ]);

  return (
    <View style={s.card}>
      <View style={[s.bar, { backgroundColor: st.bar }]} />
      <View style={s.body}>

        <View style={s.topRow}>
          <Text style={s.title} numberOfLines={1}>{task.title}</Text>
          <View style={[s.badge, { backgroundColor: st.bg }]}>
            <Ionicons name={st.icon as any} size={10} color={st.color} />
            <Text style={[s.badgeTxt, { color: st.color }]}>{st.label}</Text>
          </View>
        </View>

        {!!task.description && (
          <Text style={s.desc} numberOfLines={2}>{task.description}</Text>
        )}

        {/* Avatares com nome atualizado do Firestore */}
        {assignedMembers.length > 0 && (
          <View style={s.assignRow}>
            {assignedMembers.slice(0, 4).map((m, i) => (
              <Image
                key={`${m.id}-${i}`}
                source={{ uri: m.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(m.name)}` }}
                style={[s.assignAvatar, { marginLeft: i > 0 ? -8 : 0, zIndex: 10 - i }]}
              />
            ))}
            {assignedMembers.length > 4 && (
              <View style={[s.assignAvatar, s.assignMore, { marginLeft: -8 }]}>
                <Text style={s.assignMoreTxt}>+{assignedMembers.length - 4}</Text>
              </View>
            )}
            {/* Nome atualizado — pega do membro encontrado no Firestore */}
            <Text style={s.assignNames} numberOfLines={1}>
              {assignedMembers.map(m => m.name).join(' · ')}
            </Text>
          </View>
        )}

        <View style={s.footer}>
          <View style={s.metaItem}>
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text style={s.metaTxt}>{task.points} pts</Text>
          </View>
          {!!task.deadline && (
            <View style={s.metaItem}>
              <Ionicons name="calendar-outline" size={12} color="#9CA3AF" />
              <Text style={s.metaTxt}>{task.deadline}</Text>
            </View>
          )}

          {/* Ações separadas com espaço entre elas */}
          <View style={s.actions}>
            {onEdit && (
              <TouchableOpacity
                style={s.editBtn}
                onPress={() => onEdit(task)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="pencil-outline" size={16} color="#6366F1" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={s.deleteBtn}
              onPress={confirmDelete}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="trash-outline" size={16} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>

      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card:     { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden', shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: '#F3F4F6' },
  bar:      { width: 4 },
  body:     { flex: 1, padding: 14 },
  topRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 },
  title:    { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1, letterSpacing: -0.2 },
  badge:    { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  badgeTxt: { fontSize: 10, fontWeight: '700', letterSpacing: 0.2 },
  desc:     { fontSize: 13, color: '#6B7280', lineHeight: 18, marginBottom: 8 },

  assignRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  assignAvatar: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#EEF2FF', borderWidth: 2, borderColor: '#fff' },
  assignMore:   { alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5E7EB' },
  assignMoreTxt:{ fontSize: 8, fontWeight: '700', color: '#6B7280' },
  assignNames:  { fontSize: 11, color: '#9CA3AF', marginLeft: 8, flex: 1 },

  footer:  { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: '#F9FAFB', paddingTop: 10 },
  metaItem:{ flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaTxt: { fontSize: 11, color: '#6B7280', fontWeight: '500' },

  // Ações separadas no canto direito
  actions:   { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 16 },
  editBtn:   { padding: 4 },
  deleteBtn: { padding: 4 },
});