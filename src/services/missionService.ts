import { doc, updateDoc } from "firebase/firestore";
import { db } from "./firebaseConfig";

const TASKS_COLLECTION = "tasks";

export const missionService = {
  // Filho marca tarefa como "em revisão" (envia para aprovação do admin)
  async markAsReview(taskId: string, proofImageUrl?: string) {
    try {
      const taskRef = doc(db, TASKS_COLLECTION, taskId);
      const updates: any = {
        status: "review",
        reviewedAt: new Date().toISOString(),
      };
      
      if (proofImageUrl) {
        updates.proofImageUrl = proofImageUrl;
      }
      
      await updateDoc(taskRef, updates);
    } catch (error) {
      console.error("Erro ao marcar tarefa como review:", error);
      throw error;
    }
  },
};