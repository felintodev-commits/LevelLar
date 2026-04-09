import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Task } from '../../types';
import { useFamily } from '../../hooks/useFamily';

type Props = {
  task:      Task;
  onApprove: (taskId: string, childId: string, points: number) => void;
  onReject:  (taskId: string, comment: string) => void;
};

const C = {
  white:'#FFF', border:'#E5E7EB', borderLight:'#F3F4F6',
  indigo:'#4338CA', indigoLight:'#EEF2FF',
  green:'#10B981', greenLight:'#F0FDF4',
  red:'#EF4444', redLight:'#FEF2F2',
  amber:'#F59E0B', amberLight:'#FEF3C7',
  text:'#111827', soft:'#6B7280', muted:'#9CA3AF',
};

export function ApprovalCard({ task, onApprove, onReject }: Props) {
  const { family } = useFamily();
  const [rejecting,  setRejecting]  = useState(false);
  const [comment,    setComment]    = useState('');

  // Resolve o UID do filho pelo nome (assignedTo guarda nomes)
  function resolveChildId(): string {
    const firstName = task.assignedTo?.[0] ?? '';
    const member = family?.members?.find(m => m.name === firstName);
    return member?.id ?? firstName;
  }

  function handleApprove() {
    const childId = resolveChildId();
    Alert.alert(
      'Aprovar tarefa',
      `Aprovar "${task.title}" e creditar ${task.points} pontos?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Aprovar', onPress: () => onApprove(task.id, childId, task.points) },
      ],
    );
  }

  function handleReject() {
    if (!comment.trim()) {
      Alert.alert('Comentário obrigatório', 'Explique o motivo da rejeição.');
      return;
    }
    onReject(task.id, comment.trim());
    setRejecting(false);
    setComment('');
  }

  const avatarUri = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(task.assignedTo?.[0] ?? 'x')}`;

  return (
    <View style={s.card}>
      {/* Barra lateral */}
      <View style={s.bar} />
      
      <View style={s.body}>
        {/* Cabeçalho */}
        <View style={s.topRow}>
          <Image source={{ uri: avatarUri }} style={s.avatar} />
          <View style={{ flex: 1 }}>
            <Text style={s.title} numberOfLines={1}>{task.title}</Text>
            <Text style={s.assigned}>
              {task.assignedTo?.join(' & ')} · {task.points} pts
            </Text>
          </View>
          <View style={s.badge}>
            <Ionicons name="time-outline" size={11} color={C.amber} />
            <Text style={s.badgeTxt}>Revisão</Text>
          </View>
        </View>

        {/* Descrição */}
        {!!task.description && (
          <Text style={s.desc} numberOfLines={2}>{task.description}</Text>
        )}

        {/* ✅ Foto de comprovação - EXIBIR SEMPRE QUE EXISTIR */}
        {!!task.proofImageUrl && (
          <View style={s.proofContainer}>
            <Text style={s.proofLabel}>📸 Foto da prova:</Text>
            <Image 
              source={{ uri: task.proofImageUrl }} 
              style={s.proof} 
              resizeMode="cover" 
            />
          </View>
        )}

        {/* Campo de rejeição */}
        {rejecting && (
          <View style={s.rejectBox}>
            <TextInput
              style={s.rejectInput}
              placeholder="Motivo da rejeição..."
              placeholderTextColor={C.muted}
              value={comment}
              onChangeText={setComment}
              multiline
              autoFocus
            />
            <View style={s.rejectBtns}>
              <TouchableOpacity 
                style={s.cancelBtn} 
                onPress={() => { setRejecting(false); setComment(''); }}
              >
                <Text style={s.cancelTxt}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.sendBtn} onPress={handleReject}>
                <Text style={s.sendTxt}>Enviar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Ações */}
        {!rejecting && (
          <View style={s.actions}>
            <TouchableOpacity 
              style={s.rejectBtn} 
              onPress={() => setRejecting(true)} 
              activeOpacity={0.8}
            >
              <Ionicons name="close-circle-outline" size={16} color={C.red} />
              <Text style={s.rejectTxt}>Rejeitar</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={s.approveBtn} 
              onPress={handleApprove} 
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-circle-outline" size={16} color={C.white} />
              <Text style={s.approveTxt}>Aprovar +{task.points}pts</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card:       { flexDirection:'row', backgroundColor:C.white, borderRadius:16, overflow:'hidden', borderWidth:1, borderColor:C.border, elevation:2, shadowColor:'#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.06, shadowRadius:4 },
  bar:        { width:4, backgroundColor:'#F59E0B' },
  body:       { flex:1, padding:14 },
  topRow:     { flexDirection:'row', alignItems:'center', gap:10, marginBottom:8 },
  avatar:     { width:40, height:40, borderRadius:20, backgroundColor:C.indigoLight },
  title:      { fontSize:15, fontWeight:'700', color:C.text },
  assigned:   { fontSize:12, color:C.soft, marginTop:2 },
  badge:      { flexDirection:'row', alignItems:'center', gap:3, backgroundColor:C.amberLight, paddingHorizontal:8, paddingVertical:3, borderRadius:99 },
  badgeTxt:   { fontSize:10, fontWeight:'700', color:'#92400E' },
  desc:       { fontSize:13, color:C.soft, lineHeight:18, marginBottom:10 },
  proofContainer: { marginBottom: 12 },
  proofLabel: { fontSize: 12, fontWeight: '600', color: C.text, marginBottom: 6 },
  proof:      { width:'100%', height:160, borderRadius:12, backgroundColor:C.borderLight },
  actions:    { flexDirection:'row', gap:10, marginTop:4 },
  rejectBtn:  { flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, paddingVertical:10, borderRadius:12, borderWidth:1.5, borderColor:C.red },
  rejectTxt:  { fontSize:13, fontWeight:'700', color:C.red },
  approveBtn: { flex:2, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, paddingVertical:10, borderRadius:12, backgroundColor:C.green },
  approveTxt: { fontSize:13, fontWeight:'700', color:C.white },
  rejectBox:  { marginTop:8, backgroundColor:'#FEF2F2', borderRadius:12, padding:12, borderWidth:1, borderColor:C.red+'30' },
  rejectInput:{ fontSize:14, color:C.text, minHeight:60, textAlignVertical:'top', marginBottom:10 },
  rejectBtns: { flexDirection:'row', gap:8 },
  cancelBtn:  { flex:1, paddingVertical:8, borderRadius:10, backgroundColor:C.borderLight, alignItems:'center' },
  cancelTxt:  { fontSize:13, fontWeight:'600', color:C.soft },
  sendBtn:    { flex:1, paddingVertical:8, borderRadius:10, backgroundColor:C.red, alignItems:'center' },
  sendTxt:    { fontSize:13, fontWeight:'700', color:C.white },
});