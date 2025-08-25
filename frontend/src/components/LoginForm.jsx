// src/components/LoginForm.jsx
import { useState } from "react";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import api from "../api";
import { useAuth } from "../auth/AuthContext.jsx";

export default function LoginForm() {
  const { login } = useAuth();
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/login", { userName, password });
      login(data.token);
    } catch (err) {
      setError(err?.response?.data?.error || "Giriş başarısız");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card elevation={4} sx={{ width: 420, maxWidth: "90vw" }}>
      <CardContent>
        <form onSubmit={onSubmit}>
          <Stack spacing={2}>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Hoş geldiniz
            </Typography>

            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              label="Kullanıcı Adı"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Şifre"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
            />
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? "Gönderiliyor..." : "Gönder"}
            </Button>

            <Alert severity="info">
              Deneme hesapları: <strong>admin/admin123</strong>,{" "}
              <strong>reader/reader123</strong>
            </Alert>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
