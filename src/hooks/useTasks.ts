import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { taskService } from '../services/taskService'; // Importação corrigida
import { useAuth } from '../contexts/AuthContext';
import { Task } from '../types';

export type TaskStatus = 'open' | 'review' | 'done';
export type TaskType = 'individual' | 'collaborative';

export interface NewTaskInput {
  title: string;
  description: string;
  points: number;
  deadline: string;
  type: TaskType;
  assignedTo: string[];
}

export function useTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.familyId) {
      setTasks([]);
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
        const fetchedTasks = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Task[];
        setTasks(fetchedTasks);
        setIsLoading(false);
      }, 
      (err) => {
        console.error("Erro ao carregar tarefas:", err);
        setError("Erro de conexão com o banco.");
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.familyId]);

  const createTask = async (input: NewTaskInput) => {
    if (!user?.familyId) return;
    await taskService.createTask(input, user.familyId);
  };

  const updateTask = async (taskId: string, updates: Partial<Task>) => {
    if (!user?.familyId) return;
    await taskService.updateTask(taskId, updates);
  };

  const deleteTask = async (taskId: string) => {
    await taskService.deleteTask(taskId);
  };

  // Retorna tudo o que a tela precisa
  return { tasks, isLoading, error, createTask, updateTask, deleteTask };
}