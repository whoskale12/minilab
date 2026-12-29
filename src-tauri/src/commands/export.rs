use std::fs;
use std::path::PathBuf;

use serde::Deserialize;

#[derive(Debug, Deserialize)]
pub struct LaporanCsvRow {
    pub nama_peminjam: String,
    pub username: String,
    pub nama_alat: String,
    pub jumlah: u32,
    pub tgl_pinjam: String,
    pub tgl_kembali: String,
    pub kondisi_kembali: String,
    pub status: String,
}

fn sanitize_file_name(raw_name: &str) -> String {
    let trimmed = raw_name.trim();
    let cleaned: String = trimmed
        .chars()
        .map(|c| match c {
            'a'..='z' | 'A'..='Z' | '0'..='9' | '-' | '_' | '.' => c,
            _ => '_',
        })
        .collect();

    let stripped = cleaned.trim_matches('.').replace("..", "_");
    let base = if stripped.is_empty() {
        "laporan_peminjaman".to_string()
    } else {
        stripped
    };

    if base.to_lowercase().ends_with(".csv") {
        base
    } else {
        format!("{}.csv", base)
    }
}

fn resolve_downloads_dir() -> Result<PathBuf, String> {
    let dir = dirs::download_dir()
        .or_else(dirs::document_dir)
        .or_else(dirs::home_dir)
        .ok_or_else(|| "Folder Downloads tidak dapat ditemukan di sistem ini.".to_string())?;

    if !dir.exists() {
        fs::create_dir_all(&dir)
            .map_err(|e| format!("Gagal membuat folder tujuan ({}): {}", dir.display(), e))?;
    }

    Ok(dir)
}

/// Export loan report rows into a CSV file in the user's Downloads folder.
#[tauri::command]
pub fn export_laporan_csv(rows: Vec<LaporanCsvRow>, file_name: String) -> Result<String, String> {
    if rows.is_empty() {
        return Err("Tidak ada data laporan untuk diekspor.".to_string());
    }

    let safe_name = sanitize_file_name(&file_name);
    let target_dir = resolve_downloads_dir()?;
    let output_path = target_dir.join(safe_name);

    let mut writer = csv::Writer::from_path(&output_path)
        .map_err(|e| format!("Gagal membuat file CSV: {}", e))?;

    writer
        .write_record([
            "Nama Peminjam",
            "Username",
            "Nama Alat",
            "Jumlah",
            "Tanggal Pinjam",
            "Tanggal Kembali",
            "Kondisi Kembali",
            "Status",
        ])
        .map_err(|e| format!("Gagal menulis header CSV: {}", e))?;

    for row in rows {
        writer
            .write_record([
                row.nama_peminjam,
                row.username,
                row.nama_alat,
                row.jumlah.to_string(),
                row.tgl_pinjam,
                row.tgl_kembali,
                row.kondisi_kembali,
                row.status,
            ])
            .map_err(|e| format!("Gagal menulis baris CSV: {}", e))?;
    }

    writer
        .flush()
        .map_err(|e| format!("Gagal menyimpan file CSV: {}", e))?;

    Ok(output_path.to_string_lossy().into_owned())
}
