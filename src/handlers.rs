use axum::{
    extract::State,
    Json,
};
use sqlx::SqlitePool;
use uuid::Uuid;
use crate::auth::{hash_password, verify_password, create_jwt};
use crate::error::AppError;
use crate::models::{AuthRequest, AuthResponse, User, UserStats, UpgradeRequest, Upgrade};
use crate::extractors::AuthenticatedUser;

pub async fn register(
    State(pool): State<SqlitePool>,
    Json(payload): Json<AuthRequest>,
) -> Result<Json<AuthResponse>, AppError> {
    let user_id = Uuid::new_v4().to_string();
    let hashed_password = hash_password(&payload.password)
        .map_err(|e| AppError::Internal(e.to_string()))?;

    // Start a transaction
    let mut tx = pool.begin().await?;

    // Create user
    sqlx::query(
        "INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)"
    )
    .bind(&user_id)
    .bind(&payload.username)
    .bind(&hashed_password)
    .execute(&mut *tx)
    .await
    .map_err(|e| {
        if e.to_string().contains("UNIQUE constraint failed") {
            AppError::Conflict("Username already taken".to_string())
        } else {
            AppError::from(e)
        }
    })?;

    // Create user stats
    sqlx::query(
        "INSERT INTO user_stats (user_id, cookies, click_power) VALUES (?, ?, ?)"
    )
    .bind(&user_id)
    .bind(0i64)
    .bind(1i64)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    let token = create_jwt(&user_id)?;

    Ok(Json(AuthResponse { token }))
}

pub async fn login(
    State(pool): State<SqlitePool>,
    Json(payload): Json<AuthRequest>,
) -> Result<Json<AuthResponse>, AppError> {
    let user = sqlx::query_as::<_, User>(
        "SELECT id, username, password_hash, created_at FROM users WHERE username = ?"
    )
    .bind(&payload.username)
    .fetch_one(&pool)
    .await
    .map_err(|_| AppError::Unauthorized)?;

    if !verify_password(&payload.password, &user.password_hash) {
        return Err(AppError::Unauthorized);
    }

    let token = create_jwt(&user.id)?;

    Ok(Json(AuthResponse { token }))
}

pub async fn get_me(
    AuthenticatedUser(user_id): AuthenticatedUser,
    State(pool): State<SqlitePool>,
) -> Result<Json<UserStats>, AppError> {
    let stats = sqlx::query_as::<_, UserStats>(
        "SELECT user_id, cookies, click_power, last_updated FROM user_stats WHERE user_id = ?"
    )
    .bind(&user_id)
    .fetch_one(&pool)
    .await?;

    Ok(Json(stats))
}

pub async fn click_cookie(
    AuthenticatedUser(user_id): AuthenticatedUser,
    State(pool): State<SqlitePool>,
) -> Result<Json<UserStats>, AppError> {
    let mut tx = pool.begin().await?;

    let stats = sqlx::query_as::<_, UserStats>(
        "SELECT user_id, cookies, click_power, last_updated FROM user_stats WHERE user_id = ?"
    )
    .bind(&user_id)
    .fetch_one(&mut *tx)
    .await?;

    let new_cookies = stats.cookies + stats.click_power;

    sqlx::query(
        "UPDATE user_stats SET cookies = ?, last_updated = CURRENT_TIMESTAMP WHERE user_id = ?"
    )
    .bind(new_cookies)
    .bind(&user_id)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    let updated_stats = sqlx::query_as::<_, UserStats>(
        "SELECT user_id, cookies, click_power, last_updated FROM user_stats WHERE user_id = ?"
    )
    .bind(&user_id)
    .fetch_one(&pool)
    .await?;

    Ok(Json(updated_stats))
}

pub async fn buy_upgrade(
    AuthenticatedUser(user_id): AuthenticatedUser,
    State(pool): State<SqlitePool>,
    Json(payload): Json<UpgradeRequest>,
) -> Result<Json<UserStats>, AppError> {
    let mut tx = pool.begin().await?;

    let upgrade = sqlx::query_as::<_, Upgrade>(
        "SELECT id, name, base_cost, base_multiplier, description FROM upgrades WHERE id = ?"
    )
    .bind(&payload.upgrade_id)
    .fetch_one(&mut *tx)
    .await
    .map_err(|_| AppError::BadRequest("Upgrade not found".to_string()))?;

    let stats = sqlx::query_as::<_, UserStats>(
        "SELECT user_id, cookies, click_power, last_updated FROM user_stats WHERE user_id = ?"
    )
    .bind(&user_id)
    .fetch_one(&mut *tx)
    .await?;

    if stats.cookies < upgrade.base_cost {
        return Err(AppError::BadRequest("Not enough cookies".to_string()));
    }

    let new_cookies = stats.cookies - upgrade.base_cost;
    let new_click_power = stats.click_power + (upgrade.base_multiplier as i64);

    sqlx::query(
        "UPDATE user_stats SET cookies = ?, click_power = ?, last_updated = CURRENT_TIMESTAMP WHERE user_id = ?"
    )
    .bind(new_cookies)
    .bind(new_click_power)
    .bind(&user_id)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    let updated_stats = sqlx::query_as::<_, UserStats>(
        "SELECT user_id, cookies, click_power, last_updated FROM user_stats WHERE user_id = ?"
    )
    .bind(&user_id)
    .fetch_one(&pool)
    .await?;

    Ok(Json(updated_stats))
}

pub async fn get_upgrades(
    State(pool): State<SqlitePool>,
) -> Result<Json<Vec<Upgrade>>, AppError> {
    let upgrades = sqlx::query_as::<_, Upgrade>(
        "SELECT id, name, base_cost, base_multiplier, description FROM upgrades"
    )
    .fetch_all(&pool)
    .await?;

    Ok(Json(upgrades))
}
