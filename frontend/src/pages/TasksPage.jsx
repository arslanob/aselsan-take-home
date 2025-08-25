// src/pages/TasksPage.jsx
import { useEffect, useMemo, useState } from "react";
import { DataGrid } from "@mui/x-data-grid";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import api from "../api";
import TaskDialog from "../components/TaskDialog";

export default function TasksPage() {
  const [rows, setRows] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 10,
  });
  const [sortModel, setSortModel] = useState([
    { field: "taskDate", sort: "desc" },
  ]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  const columns = useMemo(
    () => [
      { field: "taskName", headerName: "Task Name", flex: 1 },
      { field: "taskDate", headerName: "Task Date", flex: 1 },
      {
        field: "actions",
        headerName: "",
        width: 120,
        sortable: false,
        filterable: false,
        renderCell: (params) => (
          <Button
            size="small"
            variant="outlined"
            onClick={() => onOpenDetail(params.row)}
          >
            Detay
          </Button>
        ),
      },
    ],
    []
  );

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const sort = sortModel?.[0];
      const params = new URLSearchParams({
        page: String(paginationModel.page),
        page_size: String(paginationModel.pageSize),
      });

      if (search) params.set("search", search);
      if (sort?.field) {
        params.set("sort_by", sort.field);
        params.set("sort_dir", sort.sort || "asc");
      }

      const { data } = await api.get(`/tasks?${params.toString()}`);
      setRows(data.items);
      setRowCount(data.total);
    } catch (err) {
      setError(err?.response?.data?.error || "Listeleme hatası");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginationModel, sortModel, search]);

  const onOpenDetail = (row) => {
    setSelectedTask(row);
    setDialogOpen(true);
  };

  const onDialogUpdated = (updated) => {
    setRows((prev) =>
      prev.map((r) => (r.taskId === updated.taskId ? updated : r))
    );
  };

  const onDialogDeleted = (deletedId) => {
    setRows((prev) => prev.filter((r) => r.taskId !== deletedId));
    setRowCount((n) => Math.max(0, n - 1));
  };

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    taskName: "",
    taskDescription: "",
    taskDate: "",
    durationInHour: 2,
  });

  const createTask = async () => {
    setError("");
    try {
      await api.post("/tasks", {
        taskName: createForm.taskName,
        taskDescription: createForm.taskDescription,
        taskDate: createForm.taskDate,
        durationInHour: Number(createForm.durationInHour),
      });
      setCreateOpen(false);
      setCreateForm({
        taskName: "",
        taskDescription: "",
        taskDate: "",
        durationInHour: 2,
      });
      // mevcut sayfayı yenile
      fetchData();
    } catch (err) {
      setError(err?.response?.data?.error || "Oluşturma hatası");
    }
  };

  return (
    <Box sx={{ p: 2 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Arama + Oluştur */}
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <TextField
          placeholder="Ara (ad/açıklama)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          sx={{ width: 320 }}
        />
        <Button variant="contained" onClick={() => setCreateOpen((v) => !v)}>
          {createOpen ? "İptal" : "Yeni Task"}
        </Button>
      </Stack>

      {createOpen && (
        <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
          <TextField
            label="Task Name"
            size="small"
            value={createForm.taskName}
            onChange={(e) =>
              setCreateForm((f) => ({ ...f, taskName: e.target.value }))
            }
          />
          <TextField
            label="Task Description"
            size="small"
            value={createForm.taskDescription}
            onChange={(e) =>
              setCreateForm((f) => ({
                ...f,
                taskDescription: e.target.value,
              }))
            }
            sx={{ minWidth: 360 }}
          />
          <TextField
            label="Task Date (ISO)"
            size="small"
            value={createForm.taskDate}
            onChange={(e) =>
              setCreateForm((f) => ({ ...f, taskDate: e.target.value }))
            }
          />
          <TextField
            label="Duration (h)"
            type="number"
            size="small"
            value={createForm.durationInHour}
            onChange={(e) =>
              setCreateForm((f) => ({
                ...f,
                durationInHour: e.target.value,
              }))
            }
            sx={{ width: 140 }}
          />
          <Button variant="outlined" onClick={createTask}>
            Oluştur
          </Button>
        </Stack>
      )}

      <div style={{ height: 520, width: "100%" }}>
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={(r) => r.taskId}
          rowCount={rowCount}
          pagination
          paginationMode="server"
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          sortingMode="server"
          sortModel={sortModel}
          onSortModelChange={setSortModel}
          disableRowSelectionOnClick
          loading={loading}
        />
      </div>

      <TaskDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        task={selectedTask}
        onUpdated={onDialogUpdated}
        onDeleted={onDialogDeleted}
      />
    </Box>
  );
}
