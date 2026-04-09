import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { familyService } from '../services/familyService';
import { useAuth } from '../contexts/AuthContext';
import { FamilyGroup, FamilyPrize, Member, DEFAULT_PRIZES } from '../types';

export function useFamily() {
  const { user } = useAuth();
  const [family, setFamily] = useState<FamilyGroup | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ── Sincronização em Tempo Real ──────────────────────────
  useEffect(() => {
    if (!user?.familyId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const unsubscribe = familyService.subscribeFamily(user.familyId, (updatedFamily) => {
      // Se não tiver prizes no Firestore ainda, usa os padrões
      if (!updatedFamily.prizes) updatedFamily.prizes = DEFAULT_PRIZES;
      setFamily(updatedFamily);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user?.familyId]);

  // ── Configurações Gerais ────────────────────────────────
  const updateFamilyConfig = async (updates: Partial<FamilyGroup>) => {
    if (!user?.familyId) return;
    try {
      await familyService.updateFamilyConfig(user.familyId, updates);
    } catch (error) {
      console.error("Erro ao atualizar config:", error);
      Alert.alert('Erro', 'Erro ao atualizar configurações');
    }
  };

  // ── Prêmios ──────────────────────────────────────────────
  const togglePrize = async (id: string) => {
    if (!family) return;
    const updated = family.prizes.map((p: FamilyPrize) =>
      p.id === id ? { ...p, selected: !p.selected } : p
    );
    await updateFamilyConfig({ prizes: updated });
  };

  const addCustomPrize = async (label: string) => {
    if (!family) return;
    const newPrize: FamilyPrize = {
      id: `custom_${Date.now()}`,
      label,
      emoji: '🎁',
      custom: true,
      selected: true,
    };
    await updateFamilyConfig({ prizes: [...family.prizes, newPrize] });
  };

  const removeCustomPrize = async (id: string) => {
    if (!family) return;
    await updateFamilyConfig({ 
      prizes: family.prizes.filter((p: FamilyPrize) => p.id !== id) 
    });
  };

  // ── Membros ───────────────────────────────────────────────
  const addManualMember = async (name: string, avatarUrl?: string): Promise<Member | null> => {
    if (!user?.familyId || !name.trim()) return null;
    try {
      return await familyService.addManualMember(user.familyId, name.trim(), avatarUrl);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao adicionar integrante');
      return null;
    }
  };

  // Função para atualizar dados de um membro (Ex: Renomear ou mudar avatar)
  const updateMember = async (memberId: string, updates: Partial<Member>) => {
    if (!user?.familyId || !family ) return;

    const updatedMembers = family.members.map(m =>
      m.id === memberId ? { ...m, ...updates } : m
    );

    try {
      await familyService.updateFamilyConfig(user.familyId, { members: updatedMembers });
      // Alert removido para ser mais fluído, adicione se preferir
    } catch (error) {
      console.error("Erro ao atualizar membro:", error);
      Alert.alert("Erro", "Não foi possível atualizar o integrante.");
    }
  };

  const children = (family?.members ?? []).filter((m: Member) => m.role === 'child');

  // ── Retorno do Hook ──────────────────────────────────────
  return {
    family,
    isLoading,
    children,
    updateFamilyConfig,
    togglePrize,
    addCustomPrize,
    removeCustomPrize,
    addManualMember,
    updateMember,
  };
}