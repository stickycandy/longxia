use std::process::Command;
use tauri::{Emitter, Runtime};

/// Check if OpenClaw is installed by looking for the `openclaw` command
#[tauri::command]
pub async fn check_openclaw_installed() -> Result<bool, String> {
    let result = if cfg!(target_os = "windows") {
        Command::new("where").arg("openclaw").output()
    } else {
        Command::new("which").arg("openclaw").output()
    };

    match result {
        Ok(output) => Ok(output.status.success()),
        Err(_) => Ok(false),
    }
}

/// Install OpenClaw using npm (requires Node.js 22+)
#[tauri::command]
pub async fn install_openclaw<R: Runtime>(
    window: tauri::Window<R>,
) -> Result<(), String> {
    use std::io::{BufRead, BufReader};
    use std::process::Stdio;

    // Installation script that checks Node.js version and installs openclaw
    let (shell, args): (&str, Vec<&str>) = if cfg!(target_os = "windows") {
        (
            "powershell",
            vec![
                "-ExecutionPolicy",
                "Bypass",
                "-Command",
                r#"
$ErrorActionPreference = 'Stop'
Write-Host 'Checking Node.js version...'

$nodeVersion = $null
try {
    $nodeVersion = (node --version 2>$null)
} catch {}

$needInstallNode = $true
if ($nodeVersion) {
    $version = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    if ($version -ge 22) {
        Write-Host "Node.js $nodeVersion is already installed and meets requirements."
        $needInstallNode = $false
    } else {
        Write-Host "Node.js $nodeVersion is installed but version 22+ is required."
    }
} else {
    Write-Host 'Node.js is not installed.'
}

if ($needInstallNode) {
    Write-Host 'Installing Node.js v22.22.1...'
    
    # Check if fnm is available
    $fnmPath = Get-Command fnm -ErrorAction SilentlyContinue
    if ($fnmPath) {
        fnm install 22.22.1
        fnm use 22.22.1
        fnm default 22.22.1
    } else {
        # Check if nvm is available
        $nvmPath = Get-Command nvm -ErrorAction SilentlyContinue
        if ($nvmPath) {
            nvm install 22.22.1
            nvm use 22.22.1
        } else {
            # Download and install Node.js directly
            Write-Host 'Downloading Node.js v22.22.1 installer...'
            $installerUrl = 'https://nodejs.org/dist/v22.22.1/node-v22.22.1-x64.msi'
            $installerPath = "$env:TEMP\node-v22.22.1-x64.msi"
            Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath
            Write-Host 'Installing Node.js...'
            Start-Process msiexec.exe -ArgumentList "/i `"$installerPath`" /quiet /norestart" -Wait
            Remove-Item $installerPath -Force
            # Refresh PATH
            $env:PATH = [System.Environment]::GetEnvironmentVariable('PATH', 'Machine') + ';' + [System.Environment]::GetEnvironmentVariable('PATH', 'User')
        }
    }
    
    Write-Host 'Node.js installation completed.'
}

Write-Host 'Installing openclaw via npm...'
npm install -g openclaw
Write-Host 'OpenClaw installation completed!'
"#,
            ],
        )
    } else {
        (
            "bash",
            vec!["-c", r#"
set -e
echo "Checking Node.js version..."

NODE_VERSION=$(node --version 2>/dev/null || echo "")
NEED_INSTALL_NODE=true

if [ -n "$NODE_VERSION" ]; then
    MAJOR_VERSION=$(echo "$NODE_VERSION" | sed 's/v\([0-9]*\).*/\1/')
    if [ "$MAJOR_VERSION" -ge 22 ]; then
        echo "Node.js $NODE_VERSION is already installed and meets requirements."
        NEED_INSTALL_NODE=false
    else
        echo "Node.js $NODE_VERSION is installed but version 22+ is required."
    fi
else
    echo "Node.js is not installed."
fi

if [ "$NEED_INSTALL_NODE" = true ]; then
    echo "Installing Node.js v22.22.1..."
    
    # Check if fnm is available
    if command -v fnm &> /dev/null; then
        fnm install 22.22.1
        fnm use 22.22.1
        fnm default 22.22.1
        eval "$(fnm env)"
    # Check if nvm is available
    elif [ -s "$HOME/.nvm/nvm.sh" ]; then
        source "$HOME/.nvm/nvm.sh"
        nvm install 22.22.1
        nvm use 22.22.1
        nvm alias default 22.22.1
    elif command -v nvm &> /dev/null; then
        nvm install 22.22.1
        nvm use 22.22.1
        nvm alias default 22.22.1
    else
        # Install using fnm (fast node manager)
        echo "Installing fnm (Fast Node Manager)..."
        curl -fsSL https://fnm.vercel.app/install | bash
        
        # Source fnm for current session
        export PATH="$HOME/.local/share/fnm:$PATH"
        eval "$(fnm env)"
        
        fnm install 22.22.1
        fnm use 22.22.1
        fnm default 22.22.1
    fi
    
    echo "Node.js installation completed."
fi

echo "Installing openclaw via npm..."
npm install -g openclaw
echo "OpenClaw installation completed!"
"#],
        )
    };

    let mut child = Command::new(shell)
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start installation: {}", e))?;

    // Read stdout in a separate thread
    if let Some(stdout) = child.stdout.take() {
        let window_clone = window.clone();
        std::thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line in reader.lines() {
                if let Ok(line) = line {
                    let _ = window_clone.emit("install-progress", &line);
                }
            }
        });
    }

    // Read stderr in a separate thread
    if let Some(stderr) = child.stderr.take() {
        let window_clone = window.clone();
        std::thread::spawn(move || {
            let reader = BufReader::new(stderr);
            for line in reader.lines() {
                if let Ok(line) = line {
                    let _ = window_clone.emit("install-progress", &line);
                }
            }
        });
    }

    let status = child
        .wait()
        .map_err(|e| format!("Installation process error: {}", e))?;

    if status.success() {
        Ok(())
    } else {
        Err(format!(
            "Installation failed with exit code: {:?}",
            status.code()
        ))
    }
}