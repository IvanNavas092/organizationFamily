import { Component, OnInit } from '@angular/core';
import { TaskService } from '../../core/services/tasks';
import { FormBuilder, FormGroup } from '@angular/forms';
import { TaskTableComponent } from '../../components/table-task/table-task';
import { Task } from '../../core/models/Task';
import { CreateTaskComponent, TaskFormValue } from '../../shared/modals/create-task/create-task';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-home',
  imports: [TaskTableComponent, CreateTaskComponent, CommonModule],
  templateUrl: './home.html',
  styles: ``,
})
export class Home implements OnInit {
  form!: FormGroup;
  tasks: Task[] = [];
  isModalOpen = false;
  // tarea seleccionada para editar, si es null es que estamos creando una nueva
  selectedTask: Task | null = null;
  constructor(private taskService: TaskService, private fb: FormBuilder) {

  }

  ngOnInit() {
    this.loadTasks();
  }

  createTask() {
    const taskData = this.form.value;
    this.taskService.createTask(taskData);
  }

  loadTasks() {
    this.taskService.getTasks().then((tasks) => {
      this.tasks = tasks;
    });
  }

  // abrir modal para crear tarea
  toggleModal() {
    this.isModalOpen = !this.isModalOpen;
  }

  // obtener tarea para editar
  getTaskToEdit(task: Task) {
    this.selectedTask = task;
    this.toggleModal();
  }

  // obtener tarea para eliminar
  removeTask(task: Task) {
    this.taskService.deleteTask(task.id).then(() => {
      this.loadTasks();
    });
  }

  handleTaskSubmit(task: Task | TaskFormValue) {
    if (this.selectedTask) {
      // actualizar tarea
      this.taskService.updateTask(this.selectedTask.id, task).then(() => {
        this.loadTasks();
        this.toggleModal();
      });
    } else {
      // crear tarea
      this.taskService.createTask(task).then(() => {
        this.loadTasks();
        this.toggleModal();
      });
    }
  }

}
