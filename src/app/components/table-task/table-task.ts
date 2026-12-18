import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Task } from '../../core/models/Task';
import { Priority } from '../../core/models/Priority';
import { Status } from '../../core/models/Status';

type SortField = 'name' | 'start_date' | 'end_date' | 'completed_at';

interface BadgeConfig {
  label: string;
  badge: string; // clases del chip
  dot: string; // clase del punto de color
  border?: string; // barra lateral de la fila (solo prioridad)
}

@Component({
  selector: 'app-task-table',
  imports: [DatePipe, NgTemplateOutlet],
  templateUrl: './table-task.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskTableComponent {
  /** Lista de tareas a mostrar. */
  readonly tasks = input.required<Task[]>();

  /** El padre decide qué hacer: abrir un diálogo, navegar a un formulario, llamar a la API... */
  readonly create = output<void>();
  readonly edit = output<Task>();
  readonly remove = output<Task>();
  readonly toggleCompleted = output<Task>();
  readonly toggleImportant = output<Task>();

  // ---- Estado de la tabla (búsqueda, orden, paginación) ----
  readonly search = signal('');
  readonly sortField = signal<SortField | null>(null);
  readonly sortDir = signal<1 | -1>(1);
  readonly pageSizeOptions = [8, 16, 32];
  readonly pageSize = signal(8);
  readonly page = signal(0);


  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.tasks();
    return this.tasks().filter((t) =>
      [t.name, t.desc, t.created_by].some((v) => v?.toLowerCase().includes(q)),
    );
  });

  readonly sorted = computed(() => {
    const field = this.sortField();
    const rows = this.filtered();
    if (!field) return rows;
    const dir = this.sortDir();

    return [...rows].sort((a, b) => {
      const av = a[field];
      const bv = b[field];
      if (av == null && bv == null) return 0;
      if (av == null) return 1; // los vacíos siempre al final
      if (bv == null) return -1;
      const cmp =
        typeof av === 'string'
          ? av.localeCompare(bv as string, 'es', { sensitivity: 'base' })
          : (av as number) - (bv as number);
      return cmp * dir;
    });
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.sorted().length / this.pageSize())));
  readonly currentPage = computed(() => Math.min(this.page(), this.totalPages() - 1));

  readonly pageRows = computed(() => {
    const start = this.currentPage() * this.pageSize();
    return this.sorted().slice(start, start + this.pageSize());
  });

  readonly rangeStart = computed(() =>
    this.sorted().length ? this.currentPage() * this.pageSize() + 1 : 0,
  );
  readonly rangeEnd = computed(() =>
    Math.min((this.currentPage() + 1) * this.pageSize(), this.sorted().length),
  );

  // ---- Estilos por estado / prioridad (clases completas para que Tailwind las detecte) ----
  readonly statusConfig: Record<Status | any, BadgeConfig> = {
    [Status.PENDING]: {
      label: 'Pendiente',
      badge: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20',
      dot: 'bg-amber-500',
    },
    [Status.IN_PROGRESS]: {
      label: 'En curso',
      badge: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/20',
      dot: 'bg-sky-500',
    },
    [Status.COMPLETED]: {
      label: 'Hecha',
      badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20',
      dot: 'bg-emerald-500',
    },
  };

  readonly priorityConfig: Record<Priority | any, BadgeConfig> = {
    [Priority.LOW]: {
      label: 'Baja',
      badge: 'bg-gray-50 text-gray-600 ring-gray-500/20 dark:bg-gray-400/10 dark:text-gray-300 dark:ring-gray-400/20',
      dot: 'bg-gray-400',
      border: 'border-l-emerald-500',
    },
    [Priority.MEDIUM]: {
      label: 'Media',
      badge: 'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-400/10 dark:text-orange-300 dark:ring-orange-400/20',
      dot: 'bg-orange-500',
      border: 'border-l-orange-400',
    },
    [Priority.HIGH]: {
      label: 'Alta',
      badge: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/20',
      dot: 'bg-red-500',
      border: 'border-l-red-500',
    },
  };
  // Config de estilos para creadores
  readonly creatorConfig: Record<string, BadgeConfig> = {
    Navas: {
      label: 'Navas',
      badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20',
      dot: 'bg-emerald-500',
    },
    Ingrid: {
      label: 'Ingrid',
      badge: 'bg-pink-50 text-pink-700 ring-pink-600/20 dark:bg-pink-400/10 dark:text-pink-300 dark:ring-pink-400/20',
      dot: 'bg-pink-500',
    }
  }

  // ---- Helpers de fila ----

  /** Fecha de fin superada y tarea sin completar. Los timestamps se asumen en milisegundos. */
  isOverdue(task: Task): boolean {
    return !task.completed_at && !!task.end_date && task.end_date < Date.now();
  }

  leftBar(task: Task): string {
    return (task.priority && this.priorityConfig[task.priority].border) || 'border-l-transparent';
  }

  rowBg(task: Task): string {
    return this.isOverdue(task) ? 'bg-red-50/60 dark:bg-red-500/10' : '';
  }

  // ---- Acciones de la tabla ----

  // Crear tarea
  createTask(): void {
    this.create.emit();
  }

  // Editar tarea
  editTask(task: Task): void {
    this.edit.emit(task);
  }

  // Eliminar tarea
  removeTask(task: Task): void {
    this.remove.emit(task);
  }

  // Marcar tarea como completada
  markAsCompleted(task: Task): void {
    this.toggleCompleted.emit(task);
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(0);
  }

  toggleSort(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDir.update((d) => (d === 1 ? -1 : 1));
    } else {
      this.sortField.set(field);
      this.sortDir.set(1);
    }
    this.page.set(0);
  }

  sortIndicator(field: SortField): string {
    if (this.sortField() !== field) return '↕';
    return this.sortDir() === 1 ? '↑' : '↓';
  }

  ariaSort(field: SortField): 'none' | 'ascending' | 'descending' {
    if (this.sortField() !== field) return 'none';
    return this.sortDir() === 1 ? 'ascending' : 'descending';
  }

  onPageSize(event: Event): void {
    this.pageSize.set(Number((event.target as HTMLSelectElement).value));
    this.page.set(0);
  }

  prevPage(): void {
    this.page.set(Math.max(0, this.currentPage() - 1));
  }

  nextPage(): void {
    this.page.set(Math.min(this.totalPages() - 1, this.currentPage() + 1));
  }

  // Funcion que devuelve un estilo de color según el creador de la tarea, para mostrarlo en la tabla
  styleByCreator(creator: string | undefined): string {
    if (creator === 'Navas') {
      return 'bg-emerald-500 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20';
    } else if (creator === 'Ingrid') {
      return 'bg-pink-500 text-pink-700 ring-pink-600/20 dark:bg-pink-400/10 dark:text-pink-300 dark:ring-pink-400/20';
    }
    return '';
  }

  // Metodo que te devielve el texto con ... y te dice si se pasa del limite o no, para mostrar boton
  truncateText(text:string, limit: number = 50): {text: string, isMax: boolean} {
    const truncated =  text.length > limit ? text.substring(0, limit) + '...' : text;
    return { text: truncated, isMax : limit > text.length ? false : true};
  }

  // Metodo para abrir el modal para ver el comentario de la task
  viewComment(task: Task): void {
    alert(`Comentario de la tarea "${task.name}":\n\n${task.desc || 'No hay comentario'}`);
  }
}