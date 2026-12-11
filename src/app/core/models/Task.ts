import { Priority } from './Priority';
import { Status } from './Status';

export interface Task {
    id: string; // (string)
    name: string; // (string)
    status?: Status; // (string)
    desc?: string; // (string)
    priority?: Priority; // (string)
    is_important?: boolean; // (boolean)
    is_completed?: boolean; // (boolean)
    end_date?: number; // timestamp
    start_date?: number; // timestamp
    created_by: string; // (string)
    completed_at?: number; // timestamp
}
