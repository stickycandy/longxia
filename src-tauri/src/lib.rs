mod commands;

use commands::process::ProcessManager;
use std::sync::Arc;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let process_manager = Arc::new(ProcessManager::new());
    let process_manager_clone = process_manager.clone();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_process::init())
        .manage(process_manager)
        .invoke_handler(tauri::generate_handler![
            commands::check_openclaw_installed,
            commands::install_openclaw,
            commands::start_gateway,
            commands::start_dashboard,
            commands::stop_services,
            commands::get_dashboard_url,
            commands::get_gateway_token,
        ])
        .on_window_event(move |_window, event| {
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                process_manager_clone.stop_all();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}