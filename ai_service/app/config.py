from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    GEMINI_API_KEY: str
    GEMINI_MODEL_NAME: str = "gemini-2.0-flash"
    GEMINI_EMBEDDING_MODEL: str = "text-embedding-004"
    DB_HOST: str = "localhost"
    DB_PORT: int = 5432
    DB_NAME: str = "carebridge_db"
    DB_USER: str = "postgres"
    DB_PASSWORD: str = "postgres"
    INTERNAL_SERVICE_SECRET: str = "carebridge-internal-dev-secret"
    
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    ENV: str = "development"

    class Config:
        env_file = '.env'
        extra = 'ignore'

settings = Settings()
