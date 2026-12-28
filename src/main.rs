mod auth;
mod error;
mod extractors;
mod handlers;
mod models;

use axum::{
    routing::{get, post},
    Router,
};
use dotenvy::dotenv;
use sqlx::sqlite::SqlitePool;
use std::net::SocketAddr;
use tracing::info;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};
use tower_http::cors::{Any, CorsLayer};
use tower_http::services::ServeDir;

use crate::handlers::{buy_upgrade, click_cookie, get_me, get_upgrades, login, register};

use std::io::IsTerminal;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Initialize tracing
    let use_color = std::io::stdout().is_terminal();
    tracing_subscriber::registry()
        .with(tracing_subscriber::fmt::layer().with_ansi(use_color))
        .init();

    // Load .env file
    dotenv().ok();

    // Database connection URL
    let database_url = std::env::var("DATABASE_URL").expect("DATABASE_URL must be set");

    // Create a connection pool
    let pool = SqlitePool::connect(&database_url).await?;

    // Enable WAL mode and busy timeout for better concurrency
    sqlx::query("PRAGMA journal_mode=WAL;").execute(&pool).await?;
    sqlx::query("PRAGMA busy_timeout=5000;").execute(&pool).await?;

    // Run migrations
    match sqlx::migrate!("./migrations").run(&pool).await {
        Ok(_) => info!("Migrations applied successfully."),
        Err(e) => info!("Migration note: {}. Continuing...", e),
    }

    // Build our application with routes
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/auth/register", post(register))
        .route("/auth/login", post(login))
        .route("/me", get(get_me))
        .route("/click", post(click_cookie))
        .route("/buy-upgrade", post(buy_upgrade))
        .route("/upgrades", get(get_upgrades))
        .fallback_service(ServeDir::new("www/static/dist"))
        .layer(cors)
        .with_state(pool);

    // Run the server
    let addr = SocketAddr::from(([0, 0, 0, 0], 3000));
    info!("Listening on {}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}