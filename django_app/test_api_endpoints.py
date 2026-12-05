import os
import sys
import json
import django

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hemocare_project.settings')
django.setup()

from django.test import Client

def run_tests():
    c = Client()
    print("=" * 60)
    print("TESTING HEMOCARE PYTHON REST API ENDPOINTS")
    print("=" * 60)

    # 1. Health check
    res = c.get('/health')
    print("[1] GET /health -> Status:", res.status_code, res.json().get('status'))
    assert res.status_code == 200

    # 2. Login as Demo Patient
    res = c.post('/api/auth/login', data=json.dumps({
        'email': 'user@hemocare.org',
        'password': 'UserPassword123!'
    }), content_type='application/json')
    data = res.json()
    print("[2] POST /api/auth/login -> Status:", res.status_code, "Success:", data.get('success'))
    assert res.status_code == 200
    token = data['token']
    headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'}

    # 3. GET /api/auth/me
    res = c.get('/api/auth/me', **headers)
    print("[3] GET /api/auth/me -> Status:", res.status_code, "User:", res.json().get('user', {}).get('name'))
    assert res.status_code == 200

    # 4. GET /api/patient/profile
    res = c.get('/api/patient/profile', **headers)
    print("[4] GET /api/patient/profile -> Status:", res.status_code, "City:", res.json().get('profile', {}).get('city'))
    assert res.status_code == 200

    # 5. GET /api/patient/medicines
    res = c.get('/api/patient/medicines')
    print("[5] GET /api/patient/medicines -> Status:", res.status_code, "Count:", res.json().get('count'))
    assert res.status_code == 200

    # 6. GET /api/patient/doctors
    res = c.get('/api/patient/doctors', **headers)
    print("[6] GET /api/patient/doctors -> Status:", res.status_code, "Count:", res.json().get('count'))
    assert res.status_code == 200

    # 7. GET /api/patient/meetings
    res = c.get('/api/patient/meetings', **headers)
    print("[7] GET /api/patient/meetings -> Status:", res.status_code, "Meetings:", len(res.json().get('meetings', [])))
    assert res.status_code == 200

    # 8. GET /api/patient/camps
    res = c.get('/api/patient/camps')
    print("[8] GET /api/patient/camps -> Status:", res.status_code, "Camps:", len(res.json().get('camps', [])))
    assert res.status_code == 200

    # 9. GET /api/patient/notifications
    res = c.get('/api/patient/notifications', **headers)
    print("[9] GET /api/patient/notifications -> Status:", res.status_code, "Unread:", res.json().get('unreadCount'))
    assert res.status_code == 200

    # 10. GET /api/patient/reports
    res = c.get('/api/patient/reports', **headers)
    print("[10] GET /api/patient/reports -> Status:", res.status_code, "Reports:", len(res.json().get('reports', [])))
    assert res.status_code == 200

    # 11. POST /api/chatbot/message
    res = c.post('/api/chatbot/message', data=json.dumps({
        'message': 'What is the normal hemoglobin level?'
    }), content_type='application/json', **headers)
    reply_ascii = res.json().get('reply', '')[:45].encode('ascii', errors='ignore').decode('ascii')
    print("[11] POST /api/chatbot/message -> Status:", res.status_code, "Reply snippet:", reply_ascii + "...")
    assert res.status_code == 200

    # 12. GET /api/inventory
    res = c.get('/api/inventory')
    inv = res.json().get('data', {}).get('inventory', [])
    print("[12] GET /api/inventory -> Status:", res.status_code, "Stock items:", len(inv))
    assert res.status_code == 200

    # 13. GET /api/requests
    res = c.get('/api/requests')
    reqs = res.json().get('data', {}).get('requests', [])
    print("[13] GET /api/requests -> Status:", res.status_code, "Requests:", len(reqs))
    assert res.status_code == 200

    print("=" * 60)
    print("ALL 13 PYTHON REST API TESTS PASSED SUCCESSFULLY! [OK]")
    print("=" * 60)

if __name__ == '__main__':
    run_tests()
