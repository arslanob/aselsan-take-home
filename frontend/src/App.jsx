// src/App.jsx
import Container from "@mui/material/Container";
import Box from "@mui/material/Box";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

import Navbar from "./components/Navbar.jsx";
import LoginForm from "./components/LoginForm.jsx";
import TasksPage from "./pages/TasksPage.jsx";
import { useAuth, AuthProvider } from "./auth/AuthContext.jsx";

const theme = createTheme({
  palette: {
    mode: "light",
    background: { default: "#f7f9fc" },
  },
  shape: { borderRadius: 12 },
});

function Inner() {
  const { user } = useAuth();
  return (
    <>
      <Navbar />
      {/* Full-height area under the AppBar */}
      <Box
        sx={{
          minHeight: "calc(100vh - 64px)", // 64px appbar on desktop
          display: "grid",
          placeItems: "center",
          px: 2,
        }}
      >
        {user ? (
          <Container maxWidth="lg" sx={{ mt: 2, width: "100%" }}>
            <TasksPage />
          </Container>
        ) : (
          <LoginForm />
        )}
      </Box>
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Inner />
      </AuthProvider>
    </ThemeProvider>
  );
}
