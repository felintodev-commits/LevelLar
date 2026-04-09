import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Modal,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useMissions } from '../../hooks/useMissions';
import { useAuth } from '../../contexts/AuthContext';
import { useFamily } from '../../hooks/useFamily';
import { MissionCard } from '../../components/common/MissionCard';
import type { Task, Member } from '../../types';

const C = {
  indigoDark: '#1E1B4B',
  indigo: '#4338CA',
  indigoLight: '#EEF2FF',
  white: '#FFFFFF',
  bg: '#F1F3F9',
  textSoft: '#6B7280',
  textMid: '#374151',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  success: '#10B981',
  amber: '#F59E0B',
  error: '#EF4444',
  errorLight: '#FEF2F2',
};

function resolveAvatar(member: { name: string; photoURL?: string; avatarUrl?: string }) {
  return member.photoURL 
    || member.avatarUrl 
    || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(member.name)}`;
}

export function MissionsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { family } = useFamily();
  const { missions, isLoading, markAsReview } = useMissions();
  
  // Estados para modal de foto
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Encontra o membro (filho) logado
  const currentMember = family?.members?.find((m: Member) => m.id === user?.uid);
  const avatarUri = currentMember ? resolveAvatar(currentMember) : null;
  const points = currentMember?.points ?? 0;
  const monthGoal = currentMember?.monthGoal || 300;
  const progressPct = Math.min(Math.round((points / monthGoal) * 100), 100);
  const goalReached = progressPct >= 100;

  // Abrir câmera para tirar foto da prova
  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à câmera para tirar a foto.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    if (!result.canceled && result.assets.length > 0) setProofImage(result.assets[0].uri);
  };

  // Escolher foto da galeria
  const openGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à galeria.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    if (!result.canceled && result.assets.length > 0) setProofImage(result.assets[0].uri);
  };

  // Abrir modal
  const handleOpenComplete = (task: Task) => {
    setSelectedTask(task);
    setProofImage(null);
    setModalVisible(true);
  };

  const handleComplete = async (taskId: string, proofImage?: string) => {
  try {
    await markAsReview(taskId, proofImage);
    // Opcional: Alert.alert('Sucesso', 'Missão enviada!');
  } catch (error) {
    Alert.alert('Erro', 'Não foi possível enviar a missão.');
  }
};

  // Confirmar envio
  const handleConfirmComplete = async () => {
    if (!selectedTask) return;
    setIsSubmitting(true);
    try {
      // ✅ Passa a URI da imagem para o hook fazer o upload
      await markAsReview(selectedTask.id, proofImage || undefined);
      Alert.alert('Sucesso!', 'Tarefa enviada para aprovação.');
      setModalVisible(false);
      setProofImage(null);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível enviar a tarefa.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={C.indigoDark} />

      {/* ✅ Header com Avatar e Dados Reais */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={20} color={C.white} />
            </View>
          )}
          
          <View style={styles.headerText}>
            <Text style={styles.greeting}>Boa noite,</Text>
            <Text style={styles.userName}>{currentMember?.name || 'Herói'}!</Text>
          </View>
        </View>
        
        <View style={styles.pointsBox}>
          <Text style={styles.pointsValue}>{points}</Text>
          <Text style={styles.pointsLabel}>pontos</Text>
        </View>
      </View>

      {/* Progresso do mês */}
      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Progresso do mês</Text>
          {goalReached ? (
            <Text style={styles.goalReached}>🎉 Meta atingida!</Text>
          ) : (
            <Text style={styles.progressValue}>{points} / {monthGoal} pts</Text>
          )}
        </View>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
      </View>

      {/* Lista de Missões */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={C.indigo} />
          <Text style={styles.loadingText}>Carregando missões...</Text>
        </View>
      ) : (
        <FlatList
          data={missions || []}
          renderItem={({ item }) => (
            <MissionCard 
              mission={item} 
              onComplete={handleComplete} 
            />
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }, (!missions || missions.length === 0) && styles.emptyList]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="clipboard-outline" size={64} color={C.textMuted} />
              <Text style={styles.emptyTitle}>Nenhuma missão ainda</Text>
              <Text style={styles.emptySub}>O admin vai criar missões para você</Text>
            </View>
          }
        />
      )}

      {/* MODAL DE CONFIRMAÇÃO COM FOTO */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Concluir Missão</Text>
            <Text style={styles.modalSubtitle}>{selectedTask?.title}</Text>

            <View style={styles.photoSection}>
              <Text style={styles.photoLabel}>Adicione uma foto como prova:</Text>
              
              {proofImage ? (
                <View style={styles.photoPreview}>
                  <Image source={{ uri: proofImage }} style={styles.previewImage} />
                  <TouchableOpacity style={styles.removePhotoBtn} onPress={() => setProofImage(null)}>
                    <Ionicons name="close-circle" size={24} color={C.error} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.photoOptions}>
                  <TouchableOpacity style={styles.photoOption} onPress={openCamera}>
                    <View style={styles.photoOptionIcon}><Ionicons name="camera" size={32} color={C.indigo} /></View>
                    <Text style={styles.photoOptionText}>Tirar foto</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.photoOption} onPress={openGallery}>
                    <View style={styles.photoOptionIcon}><Ionicons name="images" size={32} color={C.indigo} /></View>
                    <Text style={styles.photoOptionText}>Galeria</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.confirmButton, isSubmitting && styles.buttonDisabled]} onPress={handleConfirmComplete} disabled={isSubmitting}>
                {isSubmitting ? <ActivityIndicator size="small" color={C.white} /> : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color={C.white} />
                    <Text style={styles.confirmButtonText}>Concluir</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.indigoDark,
    paddingHorizontal: 16,
    paddingVertical: 14, // Reduzido para ficar mais compacto
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)' },
  avatarPlaceholder: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1 },
  greeting: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },
  userName: { fontSize: 18, fontWeight: '800', color: C.white },
  pointsBox: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center' },
  pointsValue: { fontSize: 20, fontWeight: '800', color: C.white },
  pointsLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  
  progressSection: { backgroundColor: C.indigoDark, paddingHorizontal: 16, paddingBottom: 16 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.7)' },
  progressValue: { fontSize: 11, fontWeight: '700', color: C.white },
  goalReached: { fontSize: 11, color: C.success, fontWeight: '700' },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: C.success, borderRadius: 99 },
  
  list: { padding: 16 },
  emptyList: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, fontSize: 14, color: C.textSoft, fontWeight: '600' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#374151', marginTop: 16, marginBottom: 6 },
  emptySub: { fontSize: 13, color: C.textMuted, textAlign: 'center', lineHeight: 18 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: C.indigoDark, marginBottom: 4 },
  modalSubtitle: { fontSize: 14, color: C.textSoft, marginBottom: 20 },
  photoSection: { marginBottom: 24 },
  photoLabel: { fontSize: 13, fontWeight: '600', color: C.textMid, marginBottom: 12 },
  photoOptions: { flexDirection: 'row', gap: 16 },
  photoOption: { flex: 1, alignItems: 'center', paddingVertical: 20, backgroundColor: C.indigoLight, borderRadius: 14, borderWidth: 2, borderColor: C.indigo + '30', borderStyle: 'dashed' },
  photoOptionIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  photoOptionText: { fontSize: 13, fontWeight: '600', color: C.indigo },
  photoPreview: { position: 'relative', borderRadius: 14, overflow: 'hidden', height: 200, backgroundColor: C.bg },
  previewImage: { width: '100%', height: '100%' },
  removePhotoBtn: { position: 'absolute', top: 8, right: 8, backgroundColor: C.white, borderRadius: 12, padding: 2 },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12 },
  cancelButton: { backgroundColor: C.bg },
  cancelButtonText: { fontSize: 14, fontWeight: '700', color: C.textSoft },
  confirmButton: { backgroundColor: C.indigo },
  confirmButtonText: { fontSize: 14, fontWeight: '700', color: C.white },
  buttonDisabled: { opacity: 0.6 },
});