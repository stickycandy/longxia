use parking_lot::Mutex;
use serde::Deserialize;
use std::process::{Child, Command, Stdio};
use std::sync::Arc;
use tauri::State;

pub struct ProcessManager {
    gateway: Mutex<Option<Child>>,
    dashboard: Mutex<Option<Child>>,
    dashboard_port: Mutex<Option<u16>>,
}

impl ProcessManager {
    pub fn new() -> Self {
        Self {
            gateway: Mutex::new(None),
            dashboard: Mutex::new(None),
            dashboard_port: Mutex::new(None),
        }
    }

    pub fn stop_all(&self) {
        if let Some(mut child) = self.dashboard.lock().take() {
            let _ = child.kill();
        }
        if let Some(mut child) = self.gateway.lock().take() {
            let _ = child.kill();
        }
    }
}

impl Default for ProcessManager {
    fn default() -> Self {
        Self::new()
    }
}

/// Get the full path to the openclaw binary
fn get_openclaw_path() -> Result<String, String> {
    // Try to find openclaw in PATH first
    let result = if cfg!(target_os = "windows") {
        Command::new("where").arg("openclaw").output()
    } else {
        // Use shell to expand PATH properly (including nvm/fnm paths)
        Command::new("bash")
            .args(["-l", "-c", "which openclaw"])
            .output()
    };

    match result {
        Ok(output) if output.status.success() => {
            let path = String::from_utf8_lossy(&output.stdout)
                .lines()
                .next()
                .unwrap_or("")
                .trim()
                .to_string();
            if !path.is_empty() {
                return Ok(path);
            }
        }
        _ => {}
    }

    // Common npm global paths to check
    let home = std::env::var("HOME").unwrap_or_default();
    let possible_paths = if cfg!(target_os = "windows") {
        vec![
            format!("{}\\AppData\\Roaming\\npm\\openclaw.cmd", home),
            "C:\\Program Files\\nodejs\\openclaw.cmd".to_string(),
        ]
    } else {
        vec![
            format!("{}/.local/share/fnm/node-versions/v22.22.1/installation/bin/openclaw", home),
            format!("{}/.fnm/node-versions/v22.22.1/installation/bin/openclaw", home),
            format!("{}/.nvm/versions/node/v22.22.1/bin/openclaw", home),
            "/usr/local/bin/openclaw".to_string(),
            "/opt/homebrew/bin/openclaw".to_string(),
            format!("{}/.npm-global/bin/openclaw", home),
        ]
    };

    for path in possible_paths {
        if std::path::Path::new(&path).exists() {
            return Ok(path);
        }
    }

    Err("openclaw not found. Please ensure it's installed via 'npm install -g openclaw'".to_string())
}

/// Start the OpenClaw gateway service
#[tauri::command]
pub async fn start_gateway(
    state: State<'_, Arc<ProcessManager>>,
) -> Result<(), String> {
    let openclaw_path = get_openclaw_path()?;
    
    // Run gateway directly (not as a system service)
    // Use --allow-unconfigured to allow running without setup
    // Use --auth none to disable authentication for embedded UI
    let child = Command::new(&openclaw_path)
        .args(["gateway", "--allow-unconfigured", "--auth", "none"])
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start gateway: {}", e))?;

    *state.gateway.lock() = Some(child);

    // Wait a bit for the gateway to start
    tokio::time::sleep(tokio::time::Duration::from_secs(3)).await;

    Ok(())
}

/// Get the dashboard URL (dashboard is served by the gateway)
#[tauri::command]
pub async fn start_dashboard(
    state: State<'_, Arc<ProcessManager>>,
) -> Result<String, String> {
    // Dashboard is served by the gateway, so we just return the URL
    // The gateway must be started first via start_gateway
    let url = "http://127.0.0.1:18789".to_string();
    *state.dashboard_port.lock() = Some(18789);
    Ok(url)
}

/// Stop all OpenClaw services
#[tauri::command]
pub async fn stop_services(state: State<'_, Arc<ProcessManager>>) -> Result<(), String> {
    state.stop_all();
    Ok(())
}

/// Get the dashboard URL
#[tauri::command]
pub async fn get_dashboard_url(state: State<'_, Arc<ProcessManager>>) -> Result<String, String> {
    let port = state
        .dashboard_port
        .lock()
        .ok_or_else(|| "Dashboard not started".to_string())?;
    Ok(format!("http://localhost:{}", port))
}

fn extract_port(line: &str) -> Option<u16> {
    // Pattern 1: localhost:PORT or 127.0.0.1:PORT
    if let Some(idx) = line.find("localhost:") {
        let rest = &line[idx + 10..];
        if let Some(port) = parse_port_from_start(rest) {
            return Some(port);
        }
    }

    if let Some(idx) = line.find("127.0.0.1:") {
        let rest = &line[idx + 10..];
        if let Some(port) = parse_port_from_start(rest) {
            return Some(port);
        }
    }

    // Pattern 2: "port" followed by number
    let lower = line.to_lowercase();
    if let Some(idx) = lower.find("port") {
        let rest = &line[idx + 4..];
        // Skip whitespace and colon
        let trimmed = rest.trim_start_matches(|c: char| c.is_whitespace() || c == ':');
        if let Some(port) = parse_port_from_start(trimmed) {
            return Some(port);
        }
    }

    None
}

fn parse_port_from_start(s: &str) -> Option<u16> {
    let digits: String = s.chars().take_while(|c| c.is_ascii_digit()).collect();
    digits.parse().ok()
}

/// Configuration structures for reading openclaw.json
#[derive(Debug, Deserialize, Default)]
struct OpenClawConfig {
    gateway: Option<GatewayConfig>,
}

#[derive(Debug, Deserialize, Default)]
struct GatewayConfig {
    auth: Option<AuthConfig>,
}

#[derive(Debug, Deserialize, Default)]
struct AuthConfig {
    token: Option<String>,
}

/// Get the gateway token from the config file
#[tauri::command]
pub async fn get_gateway_token() -> Result<Option<String>, String> {
    let home = std::env::var("HOME").map_err(|_| "Cannot get HOME directory")?;
    let config_path = format!("{}/.openclaw/openclaw.json", home);
    
    let config_content = match std::fs::read_to_string(&config_path) {
        Ok(content) => content,
        Err(_) => return Ok(None), // Config file doesn't exist, no token
    };
    
    let config: OpenClawConfig = serde_json::from_str(&config_content)
        .map_err(|e| format!("Failed to parse config: {}", e))?;
    
    Ok(config.gateway.and_then(|g| g.auth).and_then(|a| a.token))
}