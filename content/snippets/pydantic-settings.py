"""Read typed settings from environment variables."""

import os

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Settings of the app."""

    model_config = SettingsConfigDict(env_prefix="APP_")

    port: int = 8000
    debug: bool = False
    token: SecretStr


os.environ["APP_PORT"] = "9000"
os.environ["APP_TOKEN"] = "not-a-real-token"

settings = Settings()
print(settings.port, settings.debug, settings.token)
