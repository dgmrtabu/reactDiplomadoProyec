import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  Chip,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Search as SearchIcon,
  CheckCircleOutline as CheckCircleOutlineIcon,
  RadioButtonUnchecked as RadioButtonUncheckedIcon,
} from '@mui/icons-material';
import { useAlert, useAxios } from '../../hooks';
import { normalizeTask, type Task } from '../../models/task.model';

const DEFAULT_ROWS = 5;

type TaskDialogMode = 'create' | 'edit';

export const TaskPage = () => {
  const axios = useAxios();
  const { showAlert } = useAlert();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_ROWS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<TaskDialogMode>('create');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const titleKeyHint = tasks[0]?.titleKey ?? 'name';
  const statusKeyHint = tasks[0]?.statusKey ?? 'done';

  const filteredTasks = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return tasks;
    return tasks.filter((task) =>
      task.title.toLowerCase().includes(term),
    );
  }, [search, tasks]);

  const paginatedTasks = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredTasks.slice(start, start + rowsPerPage);
  }, [filteredTasks, page, rowsPerPage]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/tasks');
      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.data || response.data?.tasks || [];
      const normalized = (data as Record<string, unknown>[]).map((task) =>
        normalizeTask(task),
      );
      setTasks(normalized);
    } catch (error) {
      console.error(error);
      showAlert('No se pudieron cargar las tareas', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const openCreateDialog = () => {
    setDialogMode('create');
    setEditingTask(null);
    setFormTitle('');
    setDialogOpen(true);
  };

  const openEditDialog = (task: Task) => {
    setDialogMode('edit');
    setEditingTask(task);
    setFormTitle(task.title);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setDialogOpen(false);
  };

  const handleCreateTask = async () => {
    if (!formTitle.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: formTitle.trim(),
      };
      const response = await axios.post('/tasks', payload);
      const createdTask = response.data?.data || response.data;
      if (createdTask) {
        setTasks((prev) => [...prev, normalizeTask(createdTask)]);
      } else {
        await fetchTasks();
      }
      showAlert('Tarea creada', 'success');
      setDialogOpen(false);
    } catch (error) {
      console.error(error);
      showAlert('No se pudo crear la tarea', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateTask = async () => {
    if (!editingTask) return;
    if (!formTitle.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: formTitle.trim(),
      };
      await axios.put(`/tasks/${editingTask.id}`, payload);
      await fetchTasks();
      showAlert('Tarea actualizada', 'success');
      setDialogOpen(false);
    } catch (error) {
      console.error(error);
      showAlert('No se pudo actualizar la tarea', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (task: Task) => {
    const statusKey = task.statusKey ?? statusKeyHint;
    const payload = {
      [statusKey]: !task.completed,
    };
    try {
      await axios.patch(`/tasks/${task.id}`, payload);
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id
            ? { ...item, completed: !item.completed }
            : item,
        ),
      );
      showAlert('Estado actualizado', 'success');
    } catch (error) {
      console.error(error);
      showAlert('No se pudo cambiar el estado', 'error');
    }
  };

  const handleDeleteTask = async (task: Task) => {
    try {
      await axios.delete(`/tasks/${task.id}`);
      setTasks((prev) => prev.filter((item) => item.id !== task.id));
      showAlert('Tarea eliminada', 'success');
    } catch (error) {
      console.error(error);
      showAlert('No se pudo eliminar la tarea', 'error');
    }
  };

  const openDeleteDialog = (task: Task) => {
    setTaskToDelete(task);
    setDeleteDialogOpen(true);
  };

  const closeDeleteDialog = () => {
    if (saving) return;
    setDeleteDialogOpen(false);
    setTaskToDelete(null);
  };

  const confirmDeleteTask = async () => {
    if (!taskToDelete) return;
    setSaving(true);
    await handleDeleteTask(taskToDelete);
    setSaving(false);
    closeDeleteDialog();
  };

  const handleChangePage = (
    _: React.MouseEvent<HTMLButtonElement> | null,
    newPage: number,
  ) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 2,
        }}
      >
        <Typography variant="h5" component="h1">
          Gestión de tareas
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openCreateDialog}
        >
          Agregar tarea
        </Button>
      </Box>

      <TextField
        fullWidth
        placeholder="Buscar tarea..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        }}
        sx={{ mb: 3 }}
      />

      <Paper>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell width={80}>N°</TableCell>
                    <TableCell>Tarea</TableCell>
                    <TableCell width={180}>Estado</TableCell>
                    <TableCell width={160}>Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedTasks.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4}>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          align="center"
                          sx={{ py: 3 }}
                        >
                          No hay tareas registradas
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedTasks.map((task, index) => (
                      <TableRow key={task.id}>
                        <TableCell>
                          {page * rowsPerPage + index + 1}
                        </TableCell>
                        <TableCell>{task.title}</TableCell>
                        <TableCell>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1,
                            }}
                          >
                            <Chip
                              size="small"
                              color={task.completed ? 'success' : 'warning'}
                              label={task.completed ? 'Finalizada' : 'Pendiente'}
                              variant={task.completed ? 'filled' : 'outlined'}
                            />
                            <IconButton
                              onClick={() => handleToggleStatus(task)}
                              color={task.completed ? 'success' : 'warning'}
                              title={
                                task.completed
                                  ? 'Marcar como pendiente'
                                  : 'Marcar como finalizada'
                              }
                            >
                              {task.completed ? (
                                <CheckCircleOutlineIcon />
                              ) : (
                                <RadioButtonUncheckedIcon />
                              )}
                            </IconButton>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <IconButton
                            onClick={() => openEditDialog(task)}
                            color="primary"
                            title="Editar"
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            onClick={() => openDeleteDialog(task)}
                            color="error"
                            title="Eliminar"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={filteredTasks.length}
              page={page}
              onPageChange={handleChangePage}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              rowsPerPageOptions={[5, 10, 25]}
            />
          </>
        )}
      </Paper>

      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>
          {dialogMode === 'create' ? 'Crear tarea' : 'Editar tarea'}
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Nombre de la tarea"
            fullWidth
            margin="normal"
            value={formTitle}
            onChange={(event) => setFormTitle(event.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog} disabled={saving}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={
              dialogMode === 'create' ? handleCreateTask : handleUpdateTask
            }
            disabled={saving || !formTitle.trim()}
          >
            {saving ? (
              <CircularProgress size={20} color="inherit" />
            ) : dialogMode === 'create' ? (
              'Guardar'
            ) : (
              'Actualizar'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteDialogOpen}
        onClose={closeDeleteDialog}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>SE ELIMINAR LA TAREA</DialogTitle>
        <DialogActions>
          <Button onClick={closeDeleteDialog} disabled={saving}>
            NO
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmDeleteTask}
            disabled={saving}
          >
            {saving ? <CircularProgress size={20} color="inherit" /> : 'SI'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
