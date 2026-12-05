from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from django.contrib import messages
from .models import LabReport, VitalsLog
from .forms import LabReportUploadForm, VitalsLogForm
from accounts.models import UserProfile

@login_required
def telemetry_reports_view(request):
    reports = LabReport.objects.filter(patient=request.user).order_by('-test_date')
    return render(request, 'telemetry/report_list.html', {'reports': reports})


@login_required
def upload_report_view(request):
    if request.method == 'POST':
        form = LabReportUploadForm(request.POST, request.FILES)
        if form.is_valid():
            report = form.save(commit=False)
            report.patient = request.user
            report.save() # Triggers automated analyze_parameters() in models
            messages.success(request, f"Lab Telemetry Report '{report.report_title}' processed! AI Risk Level: {report.get_risk_level_display()}.")
            return redirect('report_detail', pk=report.id)
    else:
        form = LabReportUploadForm()

    return render(request, 'telemetry/upload_report.html', {'form': form})


@login_required
def report_detail_view(request, pk):
    if request.user.role == 'DOCTOR' or request.user.role == 'ADMIN' or request.user.is_superuser:
        report = get_object_or_404(LabReport, pk=pk)
    else:
        report = get_object_or_404(LabReport, pk=pk, patient=request.user)

    return render(request, 'telemetry/report_detail.html', {'report': report})


@login_required
@require_POST
def delete_report_view(request, pk):
    report = get_object_or_404(LabReport, pk=pk, patient=request.user)
    title = report.report_title
    report.delete()
    messages.info(request, f"Deleted lab report '{title}'.")
    return redirect('telemetry_reports')


@login_required
def vitals_view(request):
    user = request.user
    profile, _ = UserProfile.objects.get_or_create(user=user)
    vitals_history = VitalsLog.objects.filter(patient=user).order_by('-recorded_at')
    latest_vitals = vitals_history.first()

    if request.method == 'POST':
        form = VitalsLogForm(request.POST)
        if form.is_valid():
            vlog = form.save(commit=False)
            vlog.patient = user
            vlog.save()
            messages.success(request, "Clinical vitals recorded successfully in your Health Passport.")
            return redirect('vitals_view')
    else:
        form = VitalsLogForm()

    context = {
        'profile': profile,
        'vitals_history': vitals_history,
        'latest_vitals': latest_vitals,
        'form': form,
    }
    return render(request, 'telemetry/vitals_view.html', context)
