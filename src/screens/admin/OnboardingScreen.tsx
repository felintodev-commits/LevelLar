import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  ActivityIndicator, ScrollView, Modal, TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { db } from '../../services/firebaseConfig';
import { doc, setDoc, getDoc, serverTimestamp, updateDoc, arrayUnion } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
// Removido useNavigation pois a troca de tela será reativa via RootNavigator
import { DEFAULT_PRIZES, Member } from '../../types';

const C = {
  bg: '#F9FAFB', white: '#FFFFFF', border: '#E5E7EB',
  indigo: '#4338CA', indigoLt: '#EEF2FF',
  text: '#1E1B4B', soft: '#6B7280', muted: '#9CA3AF',
};

export function OnboardingScreen() {
  const { user, signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'choose' | 'naming'>('choose');
  const [famName, setFamName] = useState('');
  const [scannerVisible, setScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  // 1. Criar Família (Admin)
  const handleCreateFamily = async () => {
    if (!famName.trim()) return Alert.alert("Ops", "Dê um nome para sua família.");
    if (!user) return;

    setLoading(true);
    try {
      const familyId = `FAM-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      
      const adminMember: Member = {
        id: user.uid,
        name: user.name || 'Admin',
        role: 'admin',
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
        points: 0,
        mascotLevel: 1,
        mascotName: 'Totó',
        monthGoal: 0
      };

      // Cria a coleção da família
      await setDoc(doc(db, 'families', familyId), {
        id: familyId,
        name: famName.trim(),
        adminId: user.uid,
        prizes: DEFAULT_PRIZES,
        members: [adminMember],
        bonusModel: 'raffle',
        monthGoal: 1000,
        pointsToMoney: 0,
        inviteCode: familyId,
        createdAt: serverTimestamp(),
      });

      // ✅ Atualiza o usuário no Firestore
      // Isso fará o onSnapshot no AuthContext disparar, mudando o estado 'user' global.
      // O RootNavigator verá que user.familyId agora existe e trocará a tela sozinho.
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        name: user.name || 'Admin',
        familyId: familyId,
        role: 'admin',
        joinedAt: serverTimestamp(),
      }, { merge: true });

      // ❌ REMOVIDO: navigation.replace('AdminLayout');
      // A navegação agora é automática pelo RootNavigator.
    } catch (e) {
      console.error(e);
      Alert.alert("Erro", "Não foi possível criar a família.");
    } finally {
      // Mantemos o loading true por um momento para evitar flashes de tela 
      // antes do Navigator reagir.
      setLoading(false);
    }
  };

  // 2. Entrar em uma Família via QR Code (Filho)
  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (loading || !user) return;
    
    const familyId = data.trim();
    setScannerVisible(false);
    setLoading(true);

    try {
      const familyRef = doc(db, 'families', familyId);
      const familySnap = await getDoc(familyRef);

      if (!familySnap.exists()) {
        setLoading(false);
        return Alert.alert("Erro", "Família não encontrada. Verifique o QR Code.");
      }

      const currentMembers = familySnap.data().members || [];
      const isAlreadyMember = currentMembers.some((m: any) => m.id === user.uid);

      if (!isAlreadyMember) {
          const newMember: Member = {
            id: user.uid,
            name: user.name || 'Novo Integrante',
            role: 'child',
            avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
            points: 0,
            mascotLevel: 1,
            mascotName: 'Pipo',
            monthGoal: 0
          };

          await updateDoc(familyRef, {
            members: arrayUnion(newMember)
          });
      }

      // ✅ Atualiza o usuário no Firestore
      // O RootNavigator detectará o familyId e role 'child' e enviará para o ChildTabNavigator.
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        name: user.name || 'Novo Integrante',
        familyId: familyId,
        role: 'child',
        joinedAt: serverTimestamp(),
      }, { merge: true });

      // ❌ REMOVIDO: navigation.replace('MemberLayout');
    } catch (error) {
      console.error("Erro ao entrar na família:", error);
      Alert.alert("Erro", "Falha técnica ao entrar na família.");
    } finally {
      setLoading(false);
    }
  };

  const openScanner = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) return Alert.alert("Permissão", "Precisamos da câmera para ler o QR Code.");
    }
    setScannerVisible(true);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={C.indigo} />
        <Text style={styles.loadingText}>Configurando sua jornada...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        {step === 'choose' ? (
          <View style={styles.content}>
            <Text style={styles.title}>Bem-vindo!</Text>
            <Text style={styles.subtitle}>Como você deseja começar no LevelLar?</Text>

            <TouchableOpacity style={styles.card} onPress={() => setStep('naming')}>
              <View style={[styles.iconBox, { backgroundColor: C.indigoLt }]}>
                <Ionicons name="add-circle" size={32} color={C.indigo} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Criar uma Família</Text>
                <Text style={styles.cardSub}>Serei o administrador e gerenciarei as tarefas.</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.muted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.card} onPress={openScanner}>
              <View style={[styles.iconBox, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="qr-code" size={32} color="#10B981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Entrar em uma Família</Text>
                <Text style={styles.cardSub}>Escaneie o QR Code do seu responsável.</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.muted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
              <Text style={styles.signOutTxt}>Sair da conta</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.content}>
            <TouchableOpacity onPress={() => setStep('choose')} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={C.text} />
              <Text style={styles.backTxt}>Voltar</Text>
            </TouchableOpacity>

            <Text style={styles.title}>Nome da Família</Text>
            <Text style={styles.subtitle}>Como o seu clã será chamado?</Text>

            <TextInput
              style={styles.input}
              placeholder="Ex: Família Silva"
              placeholderTextColor={C.muted}
              value={famName}
              onChangeText={setFamName}
              autoFocus
            />

            <TouchableOpacity style={styles.confirmBtn} onPress={handleCreateFamily}>
              <Text style={styles.confirmTxt}>Criar Família agora</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <Modal visible={scannerVisible} animationType="slide" transparent={false}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView
            style={StyleSheet.absoluteFill}
            onBarcodeScanned={handleBarCodeScanned}
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          />
          <View style={styles.overlay}>
            <View style={styles.scanFrame} />
            <Text style={styles.scanText}>Aponte para o QR Code</Text>
            
            <TouchableOpacity style={styles.closeBtn} onPress={() => setScannerVisible(false)}>
              <View style={styles.closeBtnInner}>
                <Ionicons name="close" size={32} color="#FFF" />
              </View>
              <Text style={{ color: '#FFF', marginTop: 8, fontWeight: '600' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },
  loadingText: { marginTop: 15, color: C.indigo, fontWeight: '600' },
  content: { padding: 24, flex: 1, justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '800', color: C.text, marginBottom: 8 },
  subtitle: { fontSize: 16, color: C.soft, marginBottom: 40, lineHeight: 22 },
  card: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#FFF', 
    padding: 20, 
    borderRadius: 24, 
    marginBottom: 16, 
    borderWidth: 1, 
    borderColor: C.border,
    elevation: 2
  },
  iconBox: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: C.text },
  cardSub: { fontSize: 14, color: C.soft, marginTop: 4, paddingRight: 10 },
  input: { backgroundColor: '#FFF', borderWidth: 1.5, borderColor: C.border, borderRadius: 16, padding: 18, fontSize: 18, marginBottom: 24, color: C.text },
  confirmBtn: { backgroundColor: C.indigo, padding: 18, borderRadius: 16, alignItems: 'center' },
  confirmTxt: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  backBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  backTxt: { marginLeft: 8, fontSize: 16, fontWeight: '600', color: C.text },
  signOutBtn: { marginTop: 40, alignSelf: 'center', padding: 10 },
  signOutTxt: { color: C.muted, fontWeight: '600', textDecorationLine: 'underline' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  scanFrame: { width: 260, height: 260, borderWidth: 2, borderColor: '#FFF', borderRadius: 30 },
  scanText: { color: '#FFF', marginTop: 24, fontSize: 18, fontWeight: '600', textAlign: 'center' },
  closeBtn: { position: 'absolute', bottom: 60, alignItems: 'center' },
  closeBtnInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }
});