mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::password::hash_password,
            commands::password::verify_password,
            commands::export::export_laporan_csv,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
