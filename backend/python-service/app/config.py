import os
from urllib.parse import quote_plus

from dotenv import load_dotenv

load_dotenv()


class Settings:
    SERVICE_NAME: str = os.getenv("SERVICE_NAME", "python-service")
    SERVICE_PORT: int = int(os.getenv("SERVICE_PORT", "8001"))

    POSTGRES_HOST: str = os.getenv("POSTGRES_HOST", "localhost")
    POSTGRES_PORT: int = int(os.getenv("POSTGRES_PORT", "5432"))
    POSTGRES_DB: str = os.getenv("POSTGRES_DB", "ETTRANSVERSAL")
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "et_user")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "et_password_dev")
    DB_SCHEMA: str = os.getenv("DB_SCHEMA", "public")

    NODE_SERVICE_URL: str = os.getenv("NODE_SERVICE_URL", "http://node-service:8002")

    @property
    def database_url(self) -> str:
        user = quote_plus(self.POSTGRES_USER)
        password = quote_plus(self.POSTGRES_PASSWORD)
        db_name = quote_plus(self.POSTGRES_DB)
        return (
            f"postgresql+psycopg://{user}:{password}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{db_name}"
        )


settings = Settings()
