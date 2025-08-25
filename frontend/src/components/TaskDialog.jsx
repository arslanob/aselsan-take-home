import { useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import Alert from "@mui/material/Alert";
import dayjs from "dayjs";
import api from "../api";
import { useAuth } from "../auth/AuthContext.jsx";

export default function TaskDialog({ open, onClose, task, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState(task || {});
  const [error, setError] = useState("");

  const isOwner = task?.userName === (user?.sub || user?.userName);
  const canEdit = user?.role === "admin" || isOwner;

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  const handleSave = async () => {
    setError("");
    try {
      const payload = {
        taskName: form.taskName,
        taskDescription: form.taskDescription,
        taskDate: form.taskDate,
        durationInHour: Number(form.durationInHour),
      };
      const { data } = await api.put(`/tasks/${task.taskId}`, payload);
      onUpdated?.(data);
      setEdit(false);
    } catch (err) {
      setError(err?.response?.data?.error || "Güncelleme başarısız");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Silmek istediğinize emin misiniz?")) return;
    try {
      await api.delete(`/tasks/${task.taskId}`);
      onDeleted?.(task.taskId);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error || "Silme başarısız");
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Task Detayı</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label="Task Name"
            value={form.taskName || ""}
            onChange={handleChange("taskName")}
            InputProps={{ readOnly: !edit || !canEdit }}
          />

          <TextField
            label="Task Description"
            value={form.taskDescription || ""}
            onChange={handleChange("taskDescription")}
            multiline
            rows={3}
            InputProps={{ readOnly: !edit || !canEdit }}
          />

          <TextField
            label="Task Date (ISO)"
            value={form.taskDate || ""}
            onChange={handleChange("taskDate")}
            helperText={
              form.taskDate ? dayjs(form.taskDate).format("YYYY-MM-DD HH:mm") : ""
            }
            InputProps={{ readOnly: !edit || !canEdit }}
          />

          <TextField
            label="Duration (hour)"
            type="number"
            value={form.durationInHour ?? ""}
            onChange={handleChange("durationInHour")}
            InputProps={{ readOnly: !edit || !canEdit }}
          />

          <TextField
            label="Owner"
            value={form.userName || ""}
            InputProps={{ readOnly: true }}
          />

          <TextField
            label="TaskId"
            value={form.taskId || ""}
            InputProps={{ readOnly: true }}
          />
        </Stack>
      </DialogContent>

      <DialogActions>
        {canEdit && !edit && (
          <Button onClick={() => setEdit(true)} variant="outlined">
            Güncelle
          </Button>
        )}
        {canEdit && edit && (
          <Button onClick={handleSave} variant="contained">
            Onayla
          </Button>
        )}
        {isOwner && (
          <Button color="error" onClick={handleDelete}>
            Sil
          </Button>
        )}
        <Button onClick={onClose}>Kapat</Button>
      </DialogActions>
    </Dialog>
  );
}
