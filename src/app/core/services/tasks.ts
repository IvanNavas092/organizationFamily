import { Injectable } from '@angular/core';

import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc
} from 'firebase/firestore';

import { db } from '../config/firebase';
import { Task } from '../models/Task';

@Injectable({
  providedIn: 'root'
})
export class TaskService {

  private tasksCollection = collection(db, 'tasks');

  // GET: obtener todas las tareas
  async getTasks(): Promise<Task[]> {
    const snapshot = await getDocs(this.tasksCollection);

    return snapshot.docs.map(document => ({
      id: document.id,
      ...document.data()
    })) as Task[];
  }

  // POST: crear una tarea, con el omit lo que hacemos es quitar el campo id, no hace falta adjuntarlo
  async createTask(task: Omit<Task, 'id'>): Promise<string> {
    const docRef = await addDoc(this.tasksCollection, task);

    return docRef.id;
  }

  // PUT: actualizar una tarea
  async updateTask(
    id: string,
    data: Partial<Omit<Task, 'id'>>
  ): Promise<void> {
    const taskRef = doc(db, 'tasks', id);

    await updateDoc(taskRef, data);
  }

  // DELETE: eliminar una tarea
  async deleteTask(id: string): Promise<void> {
    const taskRef = doc(db, 'tasks', id);

    await deleteDoc(taskRef);
  }
}