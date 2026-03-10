#!/bin/bash
# Build the OpenClaw Control UI and copy it to the Tauri public directory
# Then inject custom bootstrap script for desktop integration

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DESKTOP_DIR="$(dirname "$SCRIPT_DIR")"
SOURCE_UI_DIR="$DESKTOP_DIR/../openclaw-source/ui"
TARGET_DIR="$DESKTOP_DIR/public/webui"

echo "📦 Building OpenClaw Control UI..."
echo "Source: $SOURCE_UI_DIR"
echo "Target: $TARGET_DIR"

# Check if source exists
if [ ! -d "$SOURCE_UI_DIR" ]; then
    echo "❌ Error: Source UI directory not found at $SOURCE_UI_DIR"
    exit 1
fi

# Navigate to source directory and build
cd "$SOURCE_UI_DIR"

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📥 Installing dependencies..."
    npm install
fi

# Build the UI with relative base path for local embedding
echo "🔨 Building..."
OPENCLAW_CONTROL_UI_BASE_PATH="./" npm run build

# Create target directory
mkdir -p "$TARGET_DIR"

# Copy built files
echo "📋 Copying built files..."
cp -r ../dist/control-ui/* "$TARGET_DIR/"

# Inject desktop bootstrap script into index.html
echo "💉 Injecting desktop bootstrap..."
INDEX_HTML="$TARGET_DIR/index.html"

PUBLIC_WEBUI_DIR="$TARGET_DIR"

if [ -f "$INDEX_HTML" ]; then
    # Create bootstrap script file
    cat > "$PUBLIC_WEBUI_DIR/desktop-bootstrap.js" << 'EOF'
(function() {
  console.log("[Desktop Bootstrap] Script loaded, location:", window.location.href);
  
  // Desktop integration: Read gateway URL from URL parameter
  var params = new URLSearchParams(window.location.search);
  var gatewayUrl = params.get("gatewayUrl");
  
  console.log("[Desktop Bootstrap] gatewayUrl from params:", gatewayUrl);
  
  if (gatewayUrl) {
    try {
      // Pre-set localStorage with the gateway URL before the app loads
      var settingsKey = "openclaw.control.settings.v1";
      var existing = localStorage.getItem(settingsKey);
      console.log("[Desktop Bootstrap] Existing settings:", existing);
      
      var settings = existing ? JSON.parse(existing) : {};
      settings.gatewayUrl = gatewayUrl;
      localStorage.setItem(settingsKey, JSON.stringify(settings));
      
      console.log("[Desktop Bootstrap] Gateway URL configured successfully:", gatewayUrl);
      console.log("[Desktop Bootstrap] Saved settings:", JSON.stringify(settings));
    } catch (e) {
      console.error("[Desktop Bootstrap] Failed to configure gateway URL:", e);
    }
  } else {
    console.warn("[Desktop Bootstrap] No gatewayUrl parameter found in URL");
  }
})();
EOF

    # Insert bootstrap script reference before the closing </head> tag
    # Using perl for better multi-line handling on macOS
    perl -i -pe 's|</head>|<script src="./desktop-bootstrap.js"></script></head>|' "$INDEX_HTML"
    echo "✅ Bootstrap script injected"
fi

echo "✅ WebUI build complete! Files copied to $TARGET_DIR"