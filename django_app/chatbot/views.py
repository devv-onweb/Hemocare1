from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from datetime import date
from .models import ChatSession, ChatMessage
from bloodbank.models import BloodInventory, BloodCamp, sync_inventory_counts
import json

def generate_ai_medical_response(query):
    q = query.lower()

    if any(w in q for w in ['stock', 'inventory', 'available', 'units', 'shortage', 'reserve']):
        sync_inventory_counts()
        inventories = BloodInventory.objects.all().order_by('blood_group')
        if inventories.exists():
            lines = []
            for inv in inventories:
                status = inv.get_status()
                badge = f"<b>{inv.get_short_name()}</b>: {inv.units_available} units ({status})"
                lines.append(f"• {badge}")
            summary = "<br>".join(lines)
            return f"""<b>🩸 Live Pune Central Blood Bank Inventory:</b><br>{summary}<br><br>View the full compatibility grid on the <a href="/bloodbank/inventory/" class="text-danger fw-bold">Live Stock Matrix</a>."""

    if any(w in q for w in ['universal donor', 'universal recipient', 'compatible', 'compatibility', 'who can give blood', 'receive blood']):
        return """<b>🩸 Deterministic ABO/Rh Blood Compatibility Guide:</b><br>
• <b>O Negative (O-)</b>: Universal Red Cell Donor (can donate to all 8 blood groups).<br>
• <b>AB Positive (AB+)</b>: Universal Red Cell Recipient (can receive from all 8 blood groups).<br>
• <b>A+</b> can receive from: A+, A-, O+, O-<br>
• <b>B+</b> can receive from: B+, B-, O+, O-<br>
• <b>O+</b> can receive from: O+, O-<br>
You can view real-time compatibility and live blood unit reserve in the <a href="/bloodbank/inventory/" class="text-danger fw-bold">Live Inventory Grid</a>."""

    elif any(w in q for w in ['anemia', 'low hemoglobin', 'tired', 'fatigue', 'iron']):
        return """<b>🌿 Clinical Guidance for Anemia & Low Hemoglobin:</b><br>
1. <b>Normal Hemoglobin Reference Ranges:</b>
   • Adult Men: 13.8 to 17.2 g/dL
   • Adult Women: 12.1 to 15.1 g/dL<br>
2. <b>Dietary Iron Boosters:</b> Spinach, beetroot, lentils, pomegranate, jaggery, and dates.<br>
3. <b>Enhancing Absorption:</b> Combine iron-rich foods with Vitamin C (citrus fruits, amla). Avoid tea/coffee within 1 hour of meals.<br>
4. <b>Next Step:</b> If your Hb is below 10.0 g/dL, book a teleconsultation with our specialist hematologist."""

    elif any(w in q for w in ['donate blood', 'eligibility', 'how to donate', 'interval', 'weight limit', 'criteria']):
        return """<b>💉 Blood Donation Eligibility Criteria (Standard Guidelines):</b><br>
• <b>Age:</b> 18 to 65 years<br>
• <b>Minimum Weight:</b> 45 kg or above<br>
• <b>Minimum Hemoglobin:</b> 12.5 g/dL<br>
• <b>Interval:</b> At least 56 days (8 weeks) between whole blood donations.<br>
• <b>Health Status:</b> Free of acute fever, active infections, and major surgery in last 6 months.<br>
You can register for upcoming Pune drives in the <a href="/bloodbank/camps/" class="text-danger fw-bold">Blood Donation Camps</a> tab."""

    elif any(w in q for w in ['platelet', 'thrombocytopenia', 'dengue', 'bleeding']):
        return """<b>🩸 Platelet Count & Diagnostic Telemetry:</b><br>
• Normal range: 150,000 to 450,000 cells/mcL.<br>
• Platelet counts below 100,000 require close clinical monitoring (frequently seen in viral fevers or Dengue).<br>
• Platelet counts below 20,000 are critical and may require Single Donor Platelet (SDP) transfusion.<br>
• Upload your lab slip in <a href="/telemetry/upload/" class="text-danger fw-bold">Lab Telemetry</a> for automated risk classification."""

    elif any(w in q for w in ['emergency', 'urgent blood', 'trauma', 'surgery', 'hospital']):
        return """<b>🚨 Emergency Blood Requisition Protocol:</b><br>
If you need urgent blood for surgery or emergency transfusion:<br>
1. Navigate immediately to <a href="/bloodbank/request/" class="btn btn-danger btn-sm text-white fw-bold">Request Blood</a>.<br>
2. Fill the patient name, blood group, hospital in Pune, and select urgency as <b>Emergency / Critical</b>.<br>
3. Our Emergency Command Center allocates units using <b>First-Expiry-First-Out (FEFO)</b> cold-storage dispatch."""

    elif any(w in q for w in ['camp', 'drive', 'pune']):
        camps = BloodCamp.objects.filter(date__gte=date.today()).order_by('date')[:5]
        if camps.exists():
            camp_lines = "<br>".join(
                f"• <b>{c.name}</b> — {c.address} ({c.date.strftime('%d %b %Y')}, {c.start_time})"
                for c in camps
            )
            return f"""<b>⛺ Live Upcoming Blood Donation Camps in Pune:</b><br>{camp_lines}<br>Check dates and register directly on the <a href="/bloodbank/camps/" class="text-danger fw-bold">Camps Locator</a>."""
        return """<b>⛺ Blood Donation Camps in Pune:</b><br>No upcoming drives are currently scheduled. Check back soon on the <a href="/bloodbank/camps/" class="text-danger fw-bold">Camps Locator</a>."""

    else:
        return f"""Thank you for your inquiry regarding <i>"{query}"</i>.<br><br>
<b>Hemocare AI Medical Assistant</b> can assist you with:<br>
• Blood Compatibility & ABO/Rh matching rules<br>
• Donor Eligibility & 56-day donation cooldown checking<br>
• CBC Lab Report parameters (Hemoglobin, Platelets, WBC, RBC)<br>
• Finding Blood Donation Camps across Pune<br>
• Booking specialist teleconsultations with Hematologists<br><br>
<i>Note: This AI tool is for triage and health guidance. In life-threatening emergencies, submit an Emergency Blood Requisition immediately.</i>"""


def ai_chat_view(request):
    session = None
    messages_history = []
    if request.user.is_authenticated:
        session, _ = ChatSession.objects.get_or_create(user=request.user, title='Health & Hematology Guidance')
        messages_history = session.messages.all().order_by('timestamp')

    return render(request, 'chatbot/chat.html', {
        'session': session,
        'messages_history': messages_history,
    })


@csrf_exempt
def ai_chat_api_view(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            user_msg = data.get('message', '').strip()
        except Exception:
            user_msg = request.POST.get('message', '').strip()

        if not user_msg:
            return JsonResponse({'error': 'Message cannot be empty.'}, status=400)

        ai_response = generate_ai_medical_response(user_msg)

        if request.user.is_authenticated:
            session, _ = ChatSession.objects.get_or_create(user=request.user, title='Health & Hematology Guidance')
            ChatMessage.objects.create(session=session, sender='USER', message_text=user_msg)
            ChatMessage.objects.create(session=session, sender='AI', message_text=ai_response)

        return JsonResponse({
            'user_message': user_msg,
            'ai_response': ai_response
        })

    return JsonResponse({'error': 'Invalid request method.'}, status=405)
