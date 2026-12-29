
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):

    app_name: str = "Nuestro Universo API"
    app_env: str = "development"

    api_v1_prefix: str = "/api/v1"

    database_url: str

    frontend_origin: str = "http://localhost:5173"

    timezone: str = "America/Bogota"

    # Configuración de seguridad
    secret_key: str

    algorithm: str = "HS256"

    access_token_expire_minutes: int = 30

    supabase_url: str
    supabase_secret_key: str


    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
        
    )
    


settings = Settings()
