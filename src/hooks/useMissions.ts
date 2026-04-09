import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { useAuth } from '../contexts/AuthContext';
import { useFamily } from './useFamily';
import { Task } from '../types';
import { taskService } from '../services/taskService';
import { storageService } from '../services/storageService';

export function useMissions() {
  const { user } = useAuth();
  const { family } = useFamily();
  
  const [missions, setMissions] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentMember = family?.members?.find(m => m.id === user?.uid);
  const currentName = currentMember?.name;

  useEffect(() => {
    if (!user?.familyId || !currentName) {
      setMissions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const q = query(
      collection(db, 'tasks'),
      where('familyId', '==', user.familyId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const allTasks = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Task[];

        const myMissions = allTasks.filter(task => 
          task.assignedTo?.some(name => name === currentName)
        );

        setMissions(myMissions);
        setIsLoading(false);
      }, 
      (err) => {
        console.error("Erro ao carregar missões:", err);
        setError("Erro de conexão.");
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.familyId, currentName]);

  // ✅ Função que faz upload da imagem antes de atualizar o Firestore
  const markAsReview = async (taskId: string, proofImageUri?: string) => {
    try {
      const updates: any = { status: 'review' };
      
      // Se tem imagem e família, faz upload primeiro
      if (proofImageUri && user?.familyId) {
        try {
          const imagePath = `tasks/${user.familyId}/${taskId}/proof_${Date.now()}.jpg`;
          const proofImageUrl = await storageService.uploadImage(proofImageUri, imagePath);
          updates.proofImageUrl = proofImageUrl; // Salva a URL pública
        } catch (uploadError) {
          console.error('Erro ao upload imagem, continuando sem ela:', uploadError);
        }
      }
      
      await taskService.updateTask(taskId, updates);
    } catch (error) {
      console.error("Erro ao marcar missão como review:", error);
      throw error;
    }
  };

  return { missions, isLoading, error, markAsReview };
}