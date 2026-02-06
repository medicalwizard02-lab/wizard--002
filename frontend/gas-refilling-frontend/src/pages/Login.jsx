import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Lock, Unlock, LogIn } from "lucide-react";

const Login = () => {
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);

  const { login, register, loading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/dashboard";

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = isLogin
      ? await login(formData)
      : await register({ ...formData, full_name: formData.username, role: "employee" });
    if (result.success) navigate(from, { replace: true });
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    clearError();
    setFormData({ username: "", password: "" });
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0d0d1a",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "2rem 1rem",
      fontFamily: "'Segoe UI', Roboto, sans-serif",
      position: "relative",
      overflow: "hidden"
    }}>
      {/* Background particles effect */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "radial-gradient(ellipse at 20% 50%, rgba(59, 130, 246, 0.15) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(139, 92, 246, 0.1) 0%, transparent 50%), radial-gradient(ellipse at 50% 80%, rgba(59, 130, 246, 0.08) 0%, transparent 50%)",
        pointerEvents: "none"
      }}></div>

      {/* Login Card */}
      <div style={{
        maxWidth: "520px",
        width: "100%",
        background: "linear-gradient(145deg, rgba(120, 40, 50, 0.85) 0%, rgba(80, 25, 35, 0.9) 50%, rgba(60, 20, 30, 0.95) 100%)",
        backdropFilter: "blur(20px)",
        borderRadius: "20px",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        padding: "3rem 2.5rem 2rem",
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 25px 60px rgba(0, 0, 0, 0.5)"
      }}>
        {/* Glass overlay effect */}
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "60%",
          height: "100%",
          background: "linear-gradient(135deg, rgba(255,255,255,0.08) 0%, transparent 60%)",
          pointerEvents: "none"
        }}></div>

        {/* Logo and Title */}
        <div style={{ textAlign: "center", marginBottom: "2rem", position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", marginBottom: "1.5rem" }}>
            <div style={{
              width: "44px",
              height: "44px",
              border: "2px solid rgba(255,255,255,0.6)",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              <LogIn style={{ color: "rgba(255,255,255,0.8)", width: "22px", height: "22px" }} />
            </div>
            <div>
              <h1 style={{
                fontSize: "22px",
                fontWeight: "700",
                color: "white",
                margin: 0,
                letterSpacing: "3px"
              }}>
                TURBINE
              </h1>
              <p style={{
                fontSize: "11px",
                color: "rgba(255,255,255,0.6)",
                margin: 0,
                letterSpacing: "4px",
                fontWeight: "400"
              }}>
                GAS REFILLING
              </p>
            </div>
          </div>

          <h2 style={{
            fontSize: "28px",
            fontWeight: "800",
            color: "white",
            margin: "0",
            letterSpacing: "3px",
            textTransform: "uppercase"
          }}>
            {isLogin ? "WELCOME BACK" : "CREATE ACCOUNT"}
          </h2>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ margin: 0, position: "relative", zIndex: 1 }}>
          {error && (
            <div style={{
              backgroundColor: "rgba(220, 38, 38, 0.2)",
              border: "1px solid rgba(220, 38, 38, 0.4)",
              color: "#fca5a5",
              padding: "12px 16px",
              borderRadius: "8px",
              marginBottom: "1.5rem",
              fontSize: "14px",
              textAlign: "center"
            }}>
              {error}
            </div>
          )}

          {/* Username Field */}
          <div style={{ marginBottom: "1.25rem", position: "relative" }}>
            <input
              name="username"
              type="text"
              required
              style={{
                width: "100%",
                padding: "14px 50px 14px 16px",
                backgroundColor: "rgba(255, 255, 255, 0.08)",
                border: "1.5px solid #22d3ee",
                borderRadius: "6px",
                fontSize: "14px",
                color: "white",
                outline: "none",
                letterSpacing: "1px",
                fontWeight: "500"
              }}
              placeholder="USERNAME"
              className="login-input"
              value={formData.username}
              onChange={handleChange}
            />
            <Lock style={{
              position: "absolute",
              top: "50%",
              right: "16px",
              transform: "translateY(-50%)",
              width: "20px",
              height: "20px",
              color: "rgba(255,255,255,0.4)"
            }} />
          </div>

          {/* Password Field */}
          <div style={{ marginBottom: "1.25rem", position: "relative" }}>
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              required
              style={{
                width: "100%",
                padding: "14px 50px 14px 16px",
                backgroundColor: "rgba(255, 255, 255, 0.08)",
                border: "1.5px solid rgba(168, 85, 247, 0.6)",
                borderRadius: "6px",
                fontSize: "14px",
                color: "white",
                outline: "none",
                letterSpacing: "1px",
                fontWeight: "500"
              }}
              placeholder="PASSWORD"
              className="login-input"
              value={formData.password}
              onChange={handleChange}
            />
            <button
              type="button"
              style={{
                position: "absolute",
                top: "50%",
                right: "12px",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "4px"
              }}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <Unlock style={{ width: "20px", height: "20px", color: "rgba(255,255,255,0.4)" }} />
              ) : (
                <Lock style={{ width: "20px", height: "20px", color: "rgba(255,255,255,0.4)" }} />
              )}
            </button>
          </div>

          {/* Remember Me */}
          <div style={{ marginBottom: "1.5rem" }}>
            <label style={{
              display: "flex",
              alignItems: "center",
              fontSize: "13px",
              color: "rgba(255,255,255,0.7)",
              cursor: "pointer"
            }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ marginRight: "8px", accentColor: "#22d3ee" }}
              />
              Remember me
            </label>
          </div>

          {/* Bottom Row: Forgot + Login Button + Create Account */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px"
          }}>
            <button
              type="button"
              style={{
                background: "none",
                border: "none",
                color: "rgba(255,255,255,0.6)",
                fontSize: "12px",
                cursor: "pointer",
                padding: 0,
                whiteSpace: "nowrap"
              }}
            >
              Forgot Username/Password?
            </button>

            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "12px 32px",
                background: loading ? "#6b7280" : "linear-gradient(135deg, #22d3ee, #06b6d4)",
                color: "white",
                borderRadius: "25px",
                fontWeight: "700",
                fontSize: "14px",
                cursor: loading ? "not-allowed" : "pointer",
                border: "none",
                letterSpacing: "2px",
                textTransform: "uppercase",
                boxShadow: loading ? "none" : "0 4px 15px rgba(34, 211, 238, 0.4)",
                whiteSpace: "nowrap"
              }}
            >
              {loading ? "..." : "LOGIN"}
            </button>

            <button
              type="button"
              onClick={toggleMode}
              style={{
                background: "none",
                border: "none",
                color: "rgba(255,255,255,0.6)",
                fontSize: "12px",
                cursor: "pointer",
                padding: 0,
                whiteSpace: "nowrap"
              }}
            >
              {isLogin ? "Create Account" : "Sign In"}
            </button>
          </div>
        </form>
      </div>

      {/* Powered by AI */}
      <p style={{
        marginTop: "2rem",
        fontSize: "13px",
        color: "rgba(255,255,255,0.4)",
        letterSpacing: "1px",
        position: "relative",
        zIndex: 1
      }}>
        Powered by AI
      </p>
    </div>
  );
};

export default Login;
