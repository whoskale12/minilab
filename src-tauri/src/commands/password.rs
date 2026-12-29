use bcrypt::{hash, verify, DEFAULT_COST};

const MIN_PASSWORD_LENGTH: usize = 8;

/// Hash a plain-text password using bcrypt before storing it in Supabase.
#[tauri::command]
pub fn hash_password(password: String) -> Result<String, String> {
    if password.trim().len() < MIN_PASSWORD_LENGTH {
        return Err(format!(
            "Password minimal {} karakter",
            MIN_PASSWORD_LENGTH
        ));
    }

    hash(password, DEFAULT_COST).map_err(|e| format!("Gagal memproses hash password: {}", e))
}

/// Verify a plain-text password against a stored bcrypt hash.
#[tauri::command]
pub fn verify_password(password: String, hash: String) -> Result<bool, String> {
    if password.is_empty() || hash.is_empty() {
        return Ok(false);
    }

    verify(password, &hash).map_err(|e| format!("Format hash password tidak valid: {}", e))
}
