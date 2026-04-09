import {
  doc, getDoc, updateDoc, onSnapshot, arrayUnion
} from "firebase/firestore";
import { db } from "./firebaseConfig";
import { FamilyGroup, Member } from "../types";

const FAMILIES_COLLECTION = "families";

export const familyService = {

  async getFamily(familyId: string) {
    try {
      const docRef = doc(db, FAMILIES_COLLECTION, familyId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as FamilyGroup;
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar família:", error);
      throw error;
    }
  },

  subscribeFamily(familyId: string, callback: (family: FamilyGroup) => void) {
    const docRef = doc(db, FAMILIES_COLLECTION, familyId);
    return onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        callback({ id: docSnap.id, ...docSnap.data() } as FamilyGroup);
      }
    });
  },

  async updateFamilyConfig(familyId: string, updates: Partial<FamilyGroup>) {
    try {
      const docRef = doc(db, FAMILIES_COLLECTION, familyId);
      await updateDoc(docRef, updates as any);
    } catch (error) {
      console.error("Erro ao atualizar família:", error);
      throw error;
    }
  },

  // Adiciona membro manual (sem celular) ao array members da família
  async addManualMember(familyId: string, name: string, avatarUrl?: string): Promise<Member> {
    const newMember: Member = {
      id: `manual_${Date.now()}`,
      name: name.trim(),
      role: 'child',
      avatarUrl: avatarUrl ?? `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name.trim())}`,
      points: 0,
      mascotLevel: 1,
      mascotName: '',
      monthGoal: 300,
    };
    const docRef = doc(db, FAMILIES_COLLECTION, familyId);
    await updateDoc(docRef, {
      members: arrayUnion(newMember),
    });
    return newMember;
  },
};