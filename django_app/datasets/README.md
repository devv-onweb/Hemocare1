# Hemocare ML Datasets

This folder holds the CSV datasets used to train Hemocare's Machine Learning models saved in `../ml_models/`.

## 1. Blood Donor Eligibility Dataset (`blood_donation.csv`)
- **Source:** https://www.kaggle.com/datasets/kundanbedmutha/blood-donation-portal-dataset
- **Expected Columns:**
  `['Donor_ID', 'Full_Name', 'Gender', 'Age', 'Blood_Group', 'Contact_Number', 'Email', 'City', 'State', 'Country', 'Last_Donation_Date', 'Total_Donations', 'Eligible_for_Donation', 'Medical_Condition', 'Weight_kg', 'Hemoglobin_g_dL', 'Donation_Center', 'Registration_Date']`
- **Features Used:** `['Age', 'Weight_kg', 'Hemoglobin_g_dL', 'Total_Donations']`
- **Target Column:** `'Eligible_for_Donation'`

## 2. Symptom Intent Dataset (`symptom2disease.csv`)
- **Source:** https://www.kaggle.com/datasets/niyarrbarman/symptom2disease
- **Dataset Size:** 1,200 rows, 24 disease classes, 50 examples per class
- **Expected Columns:** `['Unnamed: 0', 'label', 'text']`
  - `label`: disease class
  - `text`: natural-language symptom description

## Retraining Command
Run from `D:\Dev_apps\DEV_D\hemocare\django_app\`:
```bash
python train_models.py
```
