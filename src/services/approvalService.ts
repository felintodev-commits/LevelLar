import { doc, updateDoc, increment, runTransaction } from 'firebase/firestore';
import { db } from './firebaseConfig';

export const approvalService = {
  async approveTask(taskId: string, childId: string, points: number) {
    await runTransaction(db, async (tx) => {
      const taskRef = doc(db, 'tasks', taskId);
      const childRef = doc(db, 'users', childId);
      
      tx.update(taskRef, {
        status: 'done',
        completedAt: new Date().toISOString(),
        // Opcional: limpar o feedback após aprovação
        feedback: null 
      });
      
      tx.update(childRef, {
        points: increment(points),
      });
    });
  },
  
  async rejectTask(taskId: string, comment: string) {
    // ✅ CORREÇÃO: Salvar no campo 'feedback' e voltar status para 'open'
    // Isso permite que o child veja o motivo e tenha o botão para refazer
    await updateDoc(doc(db, 'tasks', taskId), {
      status: 'open', 
      feedback: comment, // ✅ Campo correto
    });
  },
};