import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
  Image,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import type { Task } from '../../types';

type Props = {
  mission: Task;
  onComplete: (id: string, proofImage?: string) => void;
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string; bar: string }> = {
  open:   { label: 'Aberta',     color: '#4338CA', bg: '#EEF2FF', icon: 'ellipse-outline',         bar: '#4338CA' },
  review: { label: 'Em Revisão', color: '#B45309', bg: '#FEF3C7', icon: 'time-outline',             bar: '#F59E0B' },
  done:   { label: 'Concluída',  color: '#059669', bg: '#ECFDF5', icon: 'checkmark-circle-outline', bar: '#10B981' },
};

export function MissionCard({ mission, onComplete }: Props) {
  const st = STATUS_CONFIG[mission.status] ?? STATUS_CONFIG.open;
  const isDone = mission.status === 'done';
  const isReview = mission.status === 'review';
  const isOpen = mission.status === 'open';
  
  // ✅ Verifica se existe feedback (motivo da rejeição)
  const hasFeedback = !!mission.feedback;

  const [bounceAnim] = useState(() => new Animated.Value(1));
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Animação bounce ao tocar
  const handlePress = () => {
    if (!isOpen) return;
    Animated.sequence([
      Animated.timing(bounceAnim, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(bounceAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start(() => {
      setModalVisible(true);
    });
  };

  // Abrir câmera
  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à câmera.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    if (!result.canceled && result.assets.length > 0) setProofImage(result.assets[0].uri);
  };

  // Abrir galeria
  const openGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à galeria.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    if (!result.canceled && result.assets.length > 0) setProofImage(result.assets[0].uri);
  };

  // Confirmar
  const handleConfirm = () => {
    onComplete(mission.id, proofImage || undefined);
    setModalVisible(false);
    setProofImage(null);
  };

  const cardOpacity = isDone ? 0.55 : 1;
  const titleDeco = isDone ? { textDecorationLine: 'line-through' as const, color: '#9CA3AF' } : {};

  return (
    <>
      <Animated.View style={[s.card, { opacity: cardOpacity, transform: [{ scale: bounceAnim }] }]}>
        <View style={[s.bar, { backgroundColor: st.bar }]} />
        <View style={s.body}>
          
          {/* Título + status */}
          <View style={s.topRow}>
            <Text style={[s.title, titleDeco]} numberOfLines={1}>{mission.title}</Text>
            <View style={[s.badge, { backgroundColor: st.bg }]}>
              <Ionicons name={st.icon as any} size={10} color={st.color} />
              <Text style={[s.statusText, { color: st.color }]}>{st.label}</Text>
            </View>
          </View>

          {/* Descrição */}
          {!!mission.description && (
            <Text style={[s.desc, isDone && s.descDone]} numberOfLines={2}>{mission.description}</Text>
          )}

          {/* ✅ FEEDBACK: Mostra se houver feedback, independente do status */}
          {hasFeedback && (
            <View style={s.feedbackBox}>
              <View style={s.feedbackHeader}>
                <Ionicons name="alert-circle" size={16} color="#EF4444" />
                <Text style={s.feedbackTitle}>Motivo da rejeição:</Text>
              </View>
              <Text style={s.feedbackText}>{mission.feedback}</Text>
            </View>
          )}

          {/* Footer: pontos, prazo, tipo */}
          <View style={s.footer}>
            <View style={s.metaItem}>
              <Ionicons name="star" size={12} color={isDone ? '#9CA3AF' : '#F59E0B'} />
              <Text style={[s.metaTxt, isDone && s.metaTxtDone]}>{mission.points} pts</Text>
            </View>
            {!!mission.deadline && (
              <View style={s.metaItem}>
                <Ionicons name="calendar-outline" size={12} color="#9CA3AF" />
                <Text style={[s.metaTxt, isDone && s.metaTxtDone]}>{mission.deadline}</Text>
              </View>
            )}
            <View style={s.metaItem}>
              <Ionicons
                name={mission.type === 'collaborative' ? 'people-outline' : 'person-outline'}
                size={12} color="#9CA3AF"
              />
              <Text style={[s.metaTxt, isDone && s.metaTxtDone]}>
                {mission.type === 'collaborative' ? 'Colaborativa' : 'Individual'}
              </Text>
            </View>
          </View>

          {/* ✅ BOTÃO INTELIGENTE */}
          {isOpen && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handlePress}
              style={[s.completeBtn, hasFeedback && s.resubmitBtnStyle]} // Muda cor se for reenvio
            >
              <Ionicons 
                name={hasFeedback ? "refresh" : "checkmark-circle"} 
                size={18} color="#FFFFFF" 
              />
              <Text style={s.completeBtnText}>
                {hasFeedback ? 'Reenviar missão' : 'Concluir missão'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Estado "Aguardando revisão" (sem feedback) */}
          {isReview && !hasFeedback && (
            <View style={s.reviewBanner}>
              <Ionicons name="time-outline" size={14} color="#B45309" />
              <Text style={s.reviewBannerText}>Aguardando aprovação do admin</Text>
            </View>
          )}

          {/* Estado "Concluída" */}
          {isDone && (
            <View style={s.doneBanner}>
              <Ionicons name="checkmark-circle" size={14} color="#059669" />
              <Text style={s.doneBannerText}>Missão aprovada! ✅</Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* MODAL DE CONFIRMAÇÃO COM FOTO */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalContent}>
            <Text style={s.modalTitle}>
              {hasFeedback ? 'Refazer Missão' : 'Concluir Missão'}
            </Text>
            <Text style={s.modalSubtitle}>{mission.title}</Text>

            {/* Área da Foto */}
            <View style={s.photoSection}>
              <Text style={s.photoLabel}>Adicione uma foto como prova:</Text>
              
              {proofImage ? (
                <View style={s.photoPreview}>
                  <Image source={{ uri: proofImage }} style={s.previewImage} />
                  <TouchableOpacity style={s.removePhotoBtn} onPress={() => setProofImage(null)}>
                    <Ionicons name="close-circle" size={24} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={s.photoOptions}>
                  <TouchableOpacity style={s.photoOption} onPress={openCamera}>
                    <View style={s.photoOptionIcon}>
                      <Ionicons name="camera" size={32} color="#4338CA" />
                    </View>
                    <Text style={s.photoOptionText}>Tirar foto</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={s.photoOption} onPress={openGallery}>
                    <View style={s.photoOptionIcon}>
                      <Ionicons name="images" size={32} color="#4338CA" />
                    </View>
                    <Text style={s.photoOptionText}>Galeria</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Botões de Ação */}
            <View style={s.modalActions}>
              <TouchableOpacity style={[s.modalButton, s.cancelButton]} onPress={() => setModalVisible(false)}>
                <Text style={s.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[s.modalButton, s.confirmButton]} onPress={handleConfirm}>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={s.confirmButtonText}>
                  {hasFeedback ? 'Reenviar' : 'Concluir'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden', shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: '#F3F4F6', marginBottom: 12 },
  bar: { width: 4 },
  body: { flex: 1, padding: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 },
  title: { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1, letterSpacing: -0.2 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  statusText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.2 },
  desc: { fontSize: 13, color: '#6B7280', lineHeight: 18, marginBottom: 8 },
  descDone: { textDecorationLine: 'line-through', color: '#9CA3AF' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: '#F9FAFB', paddingTop: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaTxt: { fontSize: 11, color: '#6B7280', fontWeight: '500' },
  metaTxtDone: { color: '#9CA3AF' },
  completeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#4338CA', borderRadius: 10, paddingVertical: 10, marginTop: 4 },
  resubmitBtnStyle: { backgroundColor: '#EF4444' }, // Vermelho para reenvio
  completeBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  reviewBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FEF3C7', borderRadius: 8, paddingVertical: 8, marginTop: 4 },
  reviewBannerText: { fontSize: 12, color: '#B45309', fontWeight: '600' },
  doneBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#ECFDF5', borderRadius: 8, paddingVertical: 8, marginTop: 4 },
  doneBannerText: { fontSize: 12, color: '#059669', fontWeight: '600' },
  feedbackBox: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 12, padding: 12, marginTop: 8, marginBottom: 8 },
  feedbackHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  feedbackTitle: { fontSize: 12, fontWeight: '700', color: '#EF4444' },
  feedbackText: { fontSize: 12, color: '#7F1D1D', lineHeight: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1E1B4B', marginBottom: 4 },
  modalSubtitle: { fontSize: 14, color: '#6B7280', marginBottom: 20 },
  photoSection: { marginBottom: 24 },
  photoLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 12 },
  photoOptions: { flexDirection: 'row', gap: 16 },
  photoOption: { flex: 1, alignItems: 'center', paddingVertical: 20, backgroundColor: '#EEF2FF', borderRadius: 14, borderWidth: 2, borderColor: '#4338CA30', borderStyle: 'dashed' },
  photoOptionIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  photoOptionText: { fontSize: 13, fontWeight: '600', color: '#4338CA' },
  photoPreview: { position: 'relative', borderRadius: 14, overflow: 'hidden', height: 200, backgroundColor: '#F1F3F9' },
  previewImage: { width: '100%', height: '100%' },
  removePhotoBtn: { position: 'absolute', top: 8, right: 8, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 2 },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12 },
  cancelButton: { backgroundColor: '#F1F3F9' },
  cancelButtonText: { fontSize: 14, fontWeight: '700', color: '#6B7280' },
  confirmButton: { backgroundColor: '#4338CA' },
  confirmButtonText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});