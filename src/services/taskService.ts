import { collection, addDoc, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "./firebaseConfig";
import { NewTaskInput, Task } from "../types";

const TASKS_COLLECTION = "tasks";

export const taskService = {
  // 1. Criar Tarefa
  async createTask(task: NewTaskInput, familyId: string) {
    try {
      const docRef = await addDoc(collection(db, TASKS_COLLECTION), {
        ...task,
        familyId,
        status: "open", // Status inicial padrão
        createdAt: new Date().toISOString(),
      });
      return docRef.id;
    } catch (error) {
      console.error("Erro ao criar tarefa:", error);
      throw error;
    }
  },

  // 2. Atualizar Tarefa (Ex: mudar status para 'review', ou editar título)
  async updateTask(taskId: string, updates: Partial<Task>) {
    try {
      const taskRef = doc(db, TASKS_COLLECTION, taskId);
      await updateDoc(taskRef, updates as any);
    } catch (error) {
      console.error("Erro ao atualizar tarefa:", error);
      throw error;
    }
  },

  // 3. Deletar Tarefa
  async deleteTask(taskId: string) {
    try {
      await deleteDoc(doc(db, TASKS_COLLECTION, taskId));
    } catch (error) {
      console.error("Erro ao deletar tarefa:", error);
      throw error;
    }
  }
};