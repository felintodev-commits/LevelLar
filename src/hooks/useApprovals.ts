import { useState, useEffect, useCallback } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { approvalService } from '../services/approvalService';
import { Task } from '../types';
import { useAuth } from '../contexts/AuthContext';

export function useApprovals() {
  const { user } = useAuth();
  const [tasks,     setTasks]     = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error,     setError]     = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0); // 👈 Chave para forçar recarga

  useEffect(() => {
    if (!user?.familyId) {
      setTasks([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const q = query(
      collection(db, 'tasks'),
      where('familyId', '==', user.familyId),
      where('status', '==', 'review'),
    );

    const unsub = onSnapshot(q,
      (snap) => {
        setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Task[]);
        setIsLoading(false);
        setError(null);
      },
      (err) => {
        console.error('useApprovals:', err);
        setError('Não foi possível carregar as aprovações.');
        setIsLoading(false);
      },
    );

    return unsub;
  }, [user?.familyId, reloadKey]); // 👈 Inclua reloadKey nas dependências

  async function approveTask(taskId: string, childId: string, points: number) {
    try {
      await approvalService.approveTask(taskId, childId, points);
    } catch {
      alert('Erro ao aprovar tarefa. Tente novamente.');
    }
  }

  async function rejectTask(taskId: string, comment: string) {
    try {
      await approvalService.rejectTask(taskId, comment);
    } catch {
      alert('Erro ao rejeitar tarefa. Tente novamente.');
    }
  }

  // 👈 Função refetch
  const refetch = useCallback(() => {
    setReloadKey(prev => prev + 1);
    setError(null);
  }, []);

  return { tasks, isLoading, error, approveTask, rejectTask, refetch };
}