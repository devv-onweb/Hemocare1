#!/usr/bin/env bash
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input

python - <<'EOF'
import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "hemocare_project.settings")
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()

if not User.objects.filter(email="user@hemocare.org").exists():
    from api import seed_api_data
    seed_api_data.seed_api()
else:
    print("[SKIP] Demo seed data already present.")
EOF
