export interface Task {
  id: string;
  title: string;
  completed: boolean;
  titleKey?: string;
  statusKey?: string;
}

export const normalizeTask = (raw: Record<string, unknown>): Task => {
  const idValue =
    (raw.id as string) ||
    (raw._id as string) ||
    (raw.taskId as string) ||
    (raw.uuid as string) ||
    '';

  const titleKey =
    (raw.name !== undefined && 'name') ||
    (raw.Nombre !== undefined && 'Nombre') ||
    (raw.Name !== undefined && 'Name') ||
    (raw.title !== undefined && 'title') ||
    (raw.task !== undefined && 'task') ||
    (raw.description !== undefined && 'description') ||
    'name';

  const statusKey =
    (raw.done !== undefined && 'done') ||
    (raw.completed !== undefined && 'completed') ||
    (raw.isDone !== undefined && 'isDone') ||
    (raw.status !== undefined && 'status') ||
    'done';

  const rawTitle = raw[titleKey] as string | undefined;
  const rawStatus = raw[statusKey] as unknown;

  const completed =
    typeof rawStatus === 'boolean'
      ? rawStatus
      : typeof rawStatus === 'string'
        ? ['finalizada', 'completada', 'completed', 'done', 'true'].includes(
            rawStatus.toLowerCase(),
          )
        : false;

  return {
    id: idValue,
    title: rawTitle ?? '',
    completed,
    titleKey,
    statusKey,
  };
};
