from django.apps import AppConfig


class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'

    def ready(self):
        try:
            from . import ml_engine
            ml_engine.load_models()
        except Exception as exc:
            print(f"[ApiConfig] Failed to load ML models: {exc}")
