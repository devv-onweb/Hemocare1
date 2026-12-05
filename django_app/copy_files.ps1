$dest = "backend_submission"
New-Item -ItemType Directory -Force -Path $dest | Out-Null

# Copy Django backend files
$django = @(
  "manage.py",
  "requirements.txt",
  "django_app/settings.py",
  "django_app/urls.py",
  "django_app/wsgi.py",
  "django_app/asgi.py",
  "bloodbank/models.py",
  "bloodbank/views.py",
  "bloodbank/urls.py",
  "bloodbank/forms.py",
  "bloodbank/admin.py",
  "bloodbank/apps.py",
  "bloodbank/tests.py",
  "bloodbank/report_analyzer.py"
)
foreach ($f in $django) {
  if (Test-Path $f) {
    $target = Join-Path $dest $f
    New-Item -ItemType Directory -Force -Path (Split-Path $target) | Out-Null
    Copy-Item $f $target -Force
    Write-Host "Copied: $f"
  }
}
if (Test-Path "templates") { Copy-Item "templates" $dest -Recurse -Force }
if (Test-Path "static")    { Copy-Item "static"    $dest -Recurse -Force }
if (Test-Path "bloodbank/migrations") {
  New-Item -ItemType Directory -Force -Path "$dest/bloodbank" | Out-Null
  Copy-Item "bloodbank/migrations" "$dest/bloodbank" -Recurse -Force
}

# Copy Express/Prisma backend files
if (Test-Path "server") {
  robocopy "server" "$dest/server" /E /XD node_modules dist coverage /XF .env | Out-Null
  Write-Host "Copied: server/"
}

Write-Host "`nDONE! Check the backend_submission folder on the left."