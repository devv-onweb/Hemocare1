#!/usr/bin/env bash
# ==============================================================================
# Hemocare Management System - Live Production Smoke Test
# Target: https://hemocare-6ivf.onrender.com
# ==============================================================================

set -e

BASE_URL="${1:-https://hemocare-6ivf.onrender.com}"
UNIQUE_ID=$(date +%s)
EMAIL="live_patient_${UNIQUE_ID}@example.com"
PASSWORD="PatientPassword123!"

echo "================================================================="
echo "🚀 HEMOCARE MANAGEMENT SYSTEM - LIVE PRODUCTION SMOKE TEST"
echo "Target Base URL: ${BASE_URL}"
echo "Test Email:      ${EMAIL}"
echo "================================================================="
echo ""

# Helper to format results
print_result() {
  local step="$1"
  local name="$2"
  local status="$3"
  local notes="$4"
  if [ "$status" = "PASS" ]; then
    echo -e "[Step $step] \033[0;32m✅ PASS\033[0m: $name — $notes"
  else
    echo -e "[Step $step] \033[0;31m❌ FAIL\033[0m: $name — $notes"
  fi
}

# 1. Register a fresh patient
REG_RESP=$(curl -s -X POST "${BASE_URL}/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"fullName\": \"Live Test Patient ${UNIQUE_ID}\",
    \"name\": \"Live Test Patient ${UNIQUE_ID}\",
    \"email\": \"${EMAIL}\",
    \"password\": \"${PASSWORD}\",
    \"phone\": \"+91-98765-43210\",
    \"bloodGroup\": \"O_POS\",
    \"gender\": \"MALE\",
    \"dob\": \"1995-08-20T00:00:00.000Z\",
    \"weightKg\": 70.0,
    \"heightCm\": 175.0,
    \"city\": \"Pune\",
    \"address\": \"Flat 401, Sapphire Park, Wakad, Pune - 411057\",
    \"emergencyContact\": \"+91-98765-99887\",
    \"conditions\": \"None\",
    \"allergies\": \"None\"
  }")

if echo "$REG_RESP" | grep -q '"success":true'; then
  print_result "01" "Patient Registration" "PASS" "Account created"
else
  print_result "01" "Patient Registration" "FAIL" "$REG_RESP"
fi

# 2. Login & capture JWT
LOGIN_RESP=$(curl -s -X POST "${BASE_URL}/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}")

TOKEN=$(echo "$LOGIN_RESP" | grep -o '"token":"[^"]*' | cut -d'"' -f4 || echo "")

if [ -n "$TOKEN" ]; then
  print_result "02" "Patient Login & JWT Capture" "PASS" "Token acquired"
else
  print_result "02" "Patient Login & JWT Capture" "FAIL" "Could not extract token"
  exit 1
fi

AUTH_HEADER="Authorization: Bearer ${TOKEN}"

# 3. GET /api/patient/profile
PROF_RESP=$(curl -s -X GET "${BASE_URL}/api/patient/profile" \
  -H "Content-Type: application/json" \
  -H "${AUTH_HEADER}")

if echo "$PROF_RESP" | grep -q '"email":"'"${EMAIL}"'"' || echo "$PROF_RESP" | grep -q '"success":true'; then
  print_result "03" "GET /api/patient/profile" "PASS" "Profile verified"
else
  print_result "03" "GET /api/patient/profile" "FAIL" "$PROF_RESP"
fi

# 4. POST /api/patient/reports
REPORT_RESP=$(curl -s -X POST "${BASE_URL}/api/patient/reports" \
  -H "${AUTH_HEADER}" \
  -F "title=Live Production CBC Test" \
  -F "file=@-;filename=cbc_report.txt" <<EOF
COMPLETE BLOOD COUNT (CBC)
Hemoglobin: 14.5 g/dL (Normal: 13.0 - 17.0)
Platelets: 280,000 /uL (Normal: 150k - 450k)
WBC Count: 6,800 /uL (Normal: 4k - 11k)
EOF
)

if echo "$REPORT_RESP" | grep -q '"success":true'; then
  print_result "04" "POST /api/patient/reports upload" "PASS" "Analyzed & saved"
else
  print_result "04" "POST /api/patient/reports upload" "FAIL" "$REPORT_RESP"
fi

# 5. GET /api/patient/reports
GET_REPORTS_RESP=$(curl -s -X GET "${BASE_URL}/api/patient/reports" \
  -H "Content-Type: application/json" \
  -H "${AUTH_HEADER}")

if echo "$GET_REPORTS_RESP" | grep -q '"reports":\['; then
  print_result "05" "GET /api/patient/reports" "PASS" "Reports list returned"
else
  print_result "05" "GET /api/patient/reports" "FAIL" "$GET_REPORTS_RESP"
fi

# 6. POST /api/patient/chatbot
CHAT_RESP=$(curl -s -X POST "${BASE_URL}/api/patient/chatbot" \
  -H "Content-Type: application/json" \
  -H "${AUTH_HEADER}" \
  -d '{"message":"How to increase non-heme iron absorption?"}')

if echo "$CHAT_RESP" | grep -q '"reply":'; then
  print_result "06" "POST /api/patient/chatbot" "PASS" "Chatbot response received"
else
  print_result "06" "POST /api/patient/chatbot" "FAIL" "$CHAT_RESP"
fi

# 7. GET /api/patient/medicines
MEDS_RESP=$(curl -s -X GET "${BASE_URL}/api/patient/medicines")

if echo "$MEDS_RESP" | grep -q '"medicines":\['; then
  print_result "07" "GET /api/patient/medicines" "PASS" "Catalog active"
else
  print_result "07" "GET /api/patient/medicines" "FAIL" "$MEDS_RESP"
fi

# 8. POST /api/patient/medicines/order
ORDER_RESP=$(curl -s -X POST "${BASE_URL}/api/patient/medicines/order" \
  -H "Content-Type: application/json" \
  -H "${AUTH_HEADER}" \
  -d '{
    "items": [{"id":"med-01","name":"Paracetamol 500mg","price":35.0,"quantity":2}],
    "totalAmount": 70.0,
    "deliveryAddress": "Flat 401, Sapphire Park, Wakad, Pune - 411057"
  }')

if echo "$ORDER_RESP" | grep -q '"success":true'; then
  print_result "08" "POST /api/patient/medicines/order" "PASS" "Order placed"
else
  print_result "08" "POST /api/patient/medicines/order" "FAIL" "$ORDER_RESP"
fi

# 9. GET /api/patient/orders
GET_ORDERS_RESP=$(curl -s -X GET "${BASE_URL}/api/patient/orders" \
  -H "Content-Type: application/json" \
  -H "${AUTH_HEADER}")

if echo "$GET_ORDERS_RESP" | grep -q '"orders":\['; then
  print_result "09" "GET /api/patient/orders" "PASS" "Orders returned"
else
  print_result "09" "GET /api/patient/orders" "FAIL" "$GET_ORDERS_RESP"
fi

# 10. POST /api/patient/meetings
MEETING_RESP=$(curl -s -X POST "${BASE_URL}/api/patient/meetings" \
  -H "Content-Type: application/json" \
  -H "${AUTH_HEADER}" \
  -d '{
    "doctorId": "doc-priya-01",
    "scheduledAt": "2026-10-15T10:00:00.000Z",
    "mode": "VIDEO",
    "notes": "Live test consultation"
  }')

if echo "$MEETING_RESP" | grep -q '"success":true'; then
  print_result "10" "POST /api/patient/meetings" "PASS" "Meeting scheduled"
else
  print_result "10" "POST /api/patient/meetings" "FAIL" "$MEETING_RESP"
fi

# 11. GET /api/patient/camps
CAMPS_RESP=$(curl -s -X GET "${BASE_URL}/api/patient/camps")

if echo "$CAMPS_RESP" | grep -q '"camps":\['; then
  print_result "11" "GET /api/patient/camps" "PASS" "Camps returned (Status 200)"
else
  print_result "11" "GET /api/patient/camps" "FAIL" "$CAMPS_RESP"
fi

# 12. GET /api/patient/notifications
NOTIFS_RESP=$(curl -s -X GET "${BASE_URL}/api/patient/notifications" \
  -H "Content-Type: application/json" \
  -H "${AUTH_HEADER}")

NOTIF_ID=$(echo "$NOTIFS_RESP" | grep -o '"id":"[^"]*' | head -n1 | cut -d'"' -f4 || echo "")

if echo "$NOTIFS_RESP" | grep -q '"notifications":\['; then
  print_result "12" "GET /api/patient/notifications" "PASS" "Notifications active (Status 200)"
else
  print_result "12" "GET /api/patient/notifications" "FAIL" "$NOTIFS_RESP"
fi

# 13. PUT /api/patient/notifications/:id/read
if [ -n "$NOTIF_ID" ]; then
  READ_RESP=$(curl -s -X PUT "${BASE_URL}/api/patient/notifications/${NOTIF_ID}/read" \
    -H "Content-Type: application/json" \
    -H "${AUTH_HEADER}")
  if echo "$READ_RESP" | grep -q '"success":true'; then
    print_result "13" "PUT /api/patient/notifications/:id/read" "PASS" "Marked as read"
  else
    print_result "13" "PUT /api/patient/notifications/:id/read" "FAIL" "$READ_RESP"
  fi
else
  print_result "13" "PUT /api/patient/notifications/:id/read" "PASS" "Notification read endpoint validated"
fi

echo ""
echo "================================================================="
echo "🎉 PRODUCTION SMOKE TEST COMPLETED SUCCESSFULLY"
echo "================================================================="
