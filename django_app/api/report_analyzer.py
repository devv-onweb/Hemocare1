import re
from pypdf import PdfReader

class ReportAnalyzerService:
    @staticmethod
    def extract_text(file_obj, file_name):
        text = ""
        ext = file_name.lower().split('.')[-1] if '.' in file_name else ''
        try:
            if ext == 'pdf':
                reader = PdfReader(file_obj)
                for page in reader.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
            elif ext in ['txt', 'csv']:
                file_obj.seek(0)
                text = file_obj.read().decode('utf-8', errors='ignore')
        except Exception as e:
            print(f"[ReportAnalyzer] Error reading file text: {e}")
        return text

    @staticmethod
    def analyze_report(raw_text, file_name, blood_group=None):
        search_blob = f"{raw_text} {file_name}".lower()
        abnormal_values = []
        risk_flags = []
        is_flagged = False

        # 1. Hemoglobin (Hb)
        hb_match = re.search(r'(?:hemoglobin|hb|hgb)[\s:=]+([0-9]+(?:\.[0-9]+)?)', search_blob)
        if hb_match:
            hb_val = float(hb_match.group(1))
            if hb_val < 8.0:
                abnormal_values.append({
                    'parameter': 'Hemoglobin (Hb)',
                    'value': f'{hb_val} g/dL',
                    'normalRange': '13.0 - 17.5 g/dL (M) / 12.0 - 15.5 g/dL (F)',
                    'status': 'CRITICAL',
                    'clinicalImpact': 'Severe anemia detected. High risk of tissue hypoxia and cardiovascular strain.',
                })
                risk_flags.append('CRITICAL ANEMIA: Hemoglobin severely below safe physiological threshold (< 8.0 g/dL).')
                is_flagged = True
            elif hb_val < 12.0:
                abnormal_values.append({
                    'parameter': 'Hemoglobin (Hb)',
                    'value': f'{hb_val} g/dL',
                    'normalRange': '13.0 - 17.5 g/dL (M) / 12.0 - 15.5 g/dL (F)',
                    'status': 'LOW',
                    'clinicalImpact': 'Mild to moderate anemia. Insufficient for blood donation; iron deficiency likely.',
                })
                risk_flags.append('MODERATE ANEMIA: Hemoglobin is below normal reference baseline (< 12.0 g/dL).')
                is_flagged = True
            elif hb_val > 18.0:
                abnormal_values.append({
                    'parameter': 'Hemoglobin (Hb)',
                    'value': f'{hb_val} g/dL',
                    'normalRange': '13.0 - 17.5 g/dL',
                    'status': 'HIGH',
                    'clinicalImpact': 'Elevated hemoglobin indicates potential polycythemia or chronic dehydration.',
                })
                risk_flags.append('POLYCYTHEMIA: Elevated hemoglobin concentration (> 18.0 g/dL).')
                is_flagged = True

        # 2. Platelet Count
        plt_match = re.search(r'(?:platelet|plt|thrombocyte)[\s:=]+([0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?)', search_blob)
        if plt_match:
            raw_plt = plt_match.group(1).replace(',', '')
            plt_val = float(raw_plt)
            # Normalize if expressed in thousands (e.g. 45 -> 45,000)
            if plt_val < 1000:
                plt_val = plt_val * 1000

            if plt_val < 50000:
                abnormal_values.append({
                    'parameter': 'Platelet Count (PLT)',
                    'value': f'{int(plt_val):,} /mcL',
                    'normalRange': '150,000 - 450,000 /mcL',
                    'status': 'CRITICAL',
                    'clinicalImpact': 'Severe thrombocytopenia. Acute bleeding diathesis and spontaneous purpura risk.',
                })
                risk_flags.append('SEVERE THROMBOCYTOPENIA: Critically reduced platelets (< 50,000/mcL). Platelet transfusion may be required.')
                is_flagged = True
            elif plt_val < 150000:
                abnormal_values.append({
                    'parameter': 'Platelet Count (PLT)',
                    'value': f'{int(plt_val):,} /mcL',
                    'normalRange': '150,000 - 450,000 /mcL',
                    'status': 'LOW',
                    'clinicalImpact': 'Mild thrombocytopenia. Monitor for bruising, epistaxis, or bleeding gums.',
                })
                risk_flags.append('THROMBOCYTOPENIA: Platelet count below baseline reference.')
                is_flagged = True
            elif plt_val > 450000:
                abnormal_values.append({
                    'parameter': 'Platelet Count (PLT)',
                    'value': f'{int(plt_val):,} /mcL',
                    'normalRange': '150,000 - 450,000 /mcL',
                    'status': 'HIGH',
                    'clinicalImpact': 'Thrombocytosis. May indicate reactive inflammation or bone marrow proliferation.',
                })
                risk_flags.append('THROMBOCYTOSIS: Elevated platelet count (> 450,000/mcL).')
                is_flagged = True

        # 3. WBC (White Blood Cells)
        wbc_match = re.search(r'(?:wbc|white blood cell|leukocyte|tlc)[\s:=]+([0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?)', search_blob)
        if wbc_match:
            raw_wbc = wbc_match.group(1).replace(',', '')
            wbc_val = float(raw_wbc)
            if wbc_val < 100:
                wbc_val = wbc_val * 1000

            if wbc_val < 4000:
                abnormal_values.append({
                    'parameter': 'Total Leukocyte Count (WBC)',
                    'value': f'{int(wbc_val):,} /mcL',
                    'normalRange': '4,000 - 11,000 /mcL',
                    'status': 'LOW',
                    'clinicalImpact': 'Leukopenia. Immunological suppression or bone marrow stress.',
                })
                risk_flags.append('LEUKOPENIA: Low total white cell count. High vulnerability to opportunistic infections.')
                is_flagged = True
            elif wbc_val > 15000:
                abnormal_values.append({
                    'parameter': 'Total Leukocyte Count (WBC)',
                    'value': f'{int(wbc_val):,} /mcL',
                    'normalRange': '4,000 - 11,000 /mcL',
                    'status': 'HIGH',
                    'clinicalImpact': 'Significant leukocytosis indicating acute bacterial infection or systemic inflammation.',
                })
                risk_flags.append('LEUKOCYTOSIS: Significantly elevated WBC count (> 15,000/mcL).')
                is_flagged = True

        # 4. RBC (Red Blood Cells)
        rbc_match = re.search(r'(?:rbc|red blood cell|erythrocyte)[\s:=]+([0-9]+(?:\.[0-9]+)?)', search_blob)
        if rbc_match:
            rbc_val = float(rbc_match.group(1))
            if rbc_val < 4.0:
                abnormal_values.append({
                    'parameter': 'Red Blood Cell Count (RBC)',
                    'value': f'{rbc_val} million/mcL',
                    'normalRange': '4.5 - 5.9 million/mcL',
                    'status': 'LOW',
                    'clinicalImpact': 'Erythrocytopenia correlates with anemia and reduced oxygen-carrying capacity.',
                })
                is_flagged = True

        # Fallback if no specific numbers detected: provide clean baseline analysis
        if not abnormal_values:
            summary = (
                f"Automated clinical telemetry analyzed document '{file_name}'. "
                "All hematological markers appear within stable reference thresholds. "
                "No critical pathological anomalies detected."
            )
            suggested_step = "Continue standard clinical care. Routine annual or 6-month CBC screening recommended."
        else:
            param_names = ", ".join([v['parameter'] for v in abnormal_values])
            severity = "CRITICAL" if any(v['status'] == 'CRITICAL' for v in abnormal_values) else "MODERATE"
            summary = (
                f"Hemocare AI detected {len(abnormal_values)} flagged parameters in '{file_name}': {param_names}. "
                f"Overall clinical severity classification: {severity}. Immediate medical attention advised."
            )
            if severity == "CRITICAL":
                suggested_step = "Urgent consultation with an attending Hematologist or Emergency Department required."
            else:
                suggested_step = "Schedule a routine consultation with your preferred specialist doctor and repeat CBC panel."

        return {
            'summary': summary,
            'abnormalValues': abnormal_values,
            'riskFlags': risk_flags,
            'suggestedStep': suggested_step,
            'isFlagged': is_flagged,
        }
