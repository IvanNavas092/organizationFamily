import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Task } from '../../../core/models/Task';
import { Priority } from '../../../core/models/Priority';
import { Status } from '../../../core/models/Status';

/** Lo que emite el modal. `id`, `created_by`, `is_completed` y `completed_at` los gestiona el padre. */
export type TaskFormValue = Omit<Task, 'id'>;

type FieldName = 'name' | 'start_date' | 'end_date';

/** La fecha de fin no puede ser anterior a la de inicio (las fechas son strings yyyy-MM-dd). */
const dateRangeValidator = (group: AbstractControl): ValidationErrors | null => {
  const start = group.get('start_date')?.value as string;
  const end = group.get('end_date')?.value as string;
  return start && end && end < start ? { dateRange: true } : null;
};

@Component({
  selector: 'app-create-task',
  imports: [ReactiveFormsModule],
  templateUrl: './create-task.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateTaskComponent implements OnInit, AfterViewInit {
  private readonly fb = inject(FormBuilder);

  /** `null` = crear tarea nueva; una tarea = editarla. */
  task = input<Task | null>(null);

  /** Se emite con los datos del formulario al guardar. */
  readonly save = output<TaskFormValue>();
  /** Se emite cuando el modal se cierra (Cancelar, X, Esc o clic fuera). Sin datos. */
  readonly closed = output<void>();

  readonly isEdit = computed(() => !!this.task());

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(120)]],
      desc: ['', Validators.maxLength(500)],
      status: [Status.PENDING as Status],
      priority: [Priority.MEDIUM as Priority],
      created_by: [''],
      completed_at: [undefined],
      is_important: [false],
      start_date: [''],
      end_date: [''],
    },
    { validators: dateRangeValidator },
  );

  readonly statusOptions = [
    { value: Status.PENDING, label: 'Pendiente', dot: 'bg-amber-500' },
    { value: Status.IN_PROGRESS, label: 'En curso', dot: 'bg-sky-500' },
    { value: Status.COMPLETED, label: 'Hecha', dot: 'bg-emerald-500' },
  ];

  readonly priorityOptions = [
    { value: Priority.LOW, label: 'Baja', dot: 'bg-emerald-500' },
    { value: Priority.MEDIUM, label: 'Media', dot: 'bg-orange-500' },
    { value: Priority.HIGH, label: 'Alta', dot: 'bg-red-500' },
  ];

  readonly nameOptions = [ { value: 'Navas', dot: 'bg-emerald-500' }, { value: 'Ingrid', dot: 'bg-pink-500' } ];

  private readonly fieldBase =
    'w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 dark:bg-gray-800 dark:text-gray-100 dark:[color-scheme:dark]';

  ngOnInit(): void {
    const t = this.task();
    if (!t) return;

    this.form.patchValue({
      name: t.name,
      desc: t.desc ?? '',
      status: t.status ?? Status.PENDING,
      priority: t.priority ?? Priority.MEDIUM,
      is_important: !!t.is_important,
      start_date: this.toInputDate(t.start_date),
      created_by: t.created_by,
      end_date: this.toInputDate(t.end_date),
    });
  }

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
  }

  // ---- Validación / estilos ----

  /** Un campo se marca en rojo solo después de tocarlo (o al intentar guardar). */
  invalid(name: FieldName): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  showRangeError(): boolean {
    const { start_date, end_date } = this.form.controls;
    return this.form.hasError('dateRange') && (end_date.touched || end_date.dirty || start_date.dirty);
  }

  fieldClass(name: FieldName): string {
    const error = this.invalid(name) || (name === 'end_date' && this.showRangeError());
    const state = error
      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/30 dark:border-red-500/60'
      : 'border-gray-300 focus:border-indigo-500 focus:ring-indigo-500/30 dark:border-gray-700';
    return `${this.fieldBase} ${state}`;
  }

  // ---- Acciones ----

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    this.save.emit({
      name: v.name.trim(),
      desc: v.desc.trim() || undefined,
      status: v.status,
      priority: v.priority,
      is_important: v.is_important,
      created_by: v.created_by,
      completed_at: v.completed_at,
      start_date: this.toTimestamp(v.start_date),
      end_date: this.toTimestamp(v.end_date, true),
    });
    this.task.apply(null);
  }

  /** Cierra el diálogo; el evento nativo `close` emite `closed`. */
  dismiss(): void {
    this.dialog().nativeElement.close();
  }

  /** Clic en el fondo oscuro (el propio <dialog>, no su contenido). */
  onBackdropClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.dismiss();
  }

  // ---- Conversión fecha <-> timestamp (ms) ----

  /** 'yyyy-MM-dd' -> ms. La fecha de fin se guarda a las 23:59:59 para no marcar la tarea como vencida el mismo día. */
  private toTimestamp(value: string, endOfDay = false): number | undefined {
    if (!value) return undefined;
    return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`).getTime();
  }

  /** ms -> 'yyyy-MM-dd' en hora local, para el <input type="date">. */
  private toInputDate(ts?: number): string {
    if (!ts) return '';
    const d = new Date(ts);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
}