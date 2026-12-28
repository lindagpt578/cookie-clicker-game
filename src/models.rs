use serde::{Deserialize, Serialize};
use uuid::Uuid;
use chrono::{DateTime, Utc};

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    pub id: String,
    pub username: String,
    pub password_hash: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct UserStats {
    pub user_id: String,
    pub cookies: i64,
    pub click_power: i64,
    pub cps: f64,
    pub last_updated: DateTime<Utc>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub sub: String, // User ID
    pub exp: usize,
}

#[derive(Debug, Deserialize)]
pub struct AuthRequest {
    pub username: String,
    pub password: String,
}

#[derive(Debug, Serialize)]
pub struct AuthResponse {
    pub token: String,
}

#[derive(Debug, Deserialize)]
pub struct UpgradeRequest {
    pub upgrade_id: String,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct Upgrade {
    pub id: String,
    pub name: String,
    pub base_cost: i64,
    pub base_multiplier: f64,
    pub cps_bonus: f64,
    pub description: Option<String>,
}
