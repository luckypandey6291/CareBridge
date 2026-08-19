# Precomputed structured policy analyses for CareBridge synthetic demo policies
PRECOMPUTED_POLICIES = {
    'star_shield': {
        'insurer': {'value': 'CareBridge Health Assurance Co.', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Insurer: CareBridge Health Assurance Co.'}},
        'policy_name': {'value': 'CareBridge Star Shield Health Policy', 'evidence': {'page': 1, 'section': 'Header', 'excerpt': 'CAREBRIDGE STAR SHIELD HEALTH POLICY'}},
        'policy_type': {'value': 'Individual Comprehensive Health Insurance', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Policy Type: Individual Comprehensive Health Insurance'}},
        'sum_insured': {'value': 'INR 5,00,000', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Sum Insured: INR 5,00,000 (Rupees Five Lakhs Only)'}},
        'policy_period': {'value': '01-Jan-2026 to 31-Dec-2026', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Policy Period: 01-Jan-2026 to 31-Dec-2026'}},
        'coverage': {
            'hospitalization': {'value': 'Covered up to INR 5,00,000 for In-Patient Hospitalization due to Illness or Injury.', 'evidence': {'page': 1, 'section': '1.1 In-Patient Hospitalization', 'excerpt': 'The Policy covers reasonable and customary medical expenses incurred for medically necessary In-Patient Hospitalization... up to the Sum Insured of INR 5,00,000.'}},
            'day_care': {'value': 'Covered for 540 specified Day Care Procedures (<24h admission).', 'evidence': {'page': 1, 'section': '1.2 Day Care Procedures', 'excerpt': 'The Company will cover medical expenses for 540 specified Day Care Procedures that require hospitalization for less than 24 hours.'}},
            'emergency': {'value': 'Ambulance covered up to INR 2,500. Emergency ICU fully covered up to Sum Insured.', 'evidence': {'page': 1, 'section': '1.3 Emergency & Accident Care', 'excerpt': 'Emergency ambulance expenses are covered up to INR 2,500 per hospitalization. Emergency ICU care is fully covered up to the Sum Insured limit.'}},
            'outpatient': {'value': 'NOT COVERED. Outpatient consultations, OPD checkups, and dental consultations are strictly excluded.', 'evidence': {'page': 1, 'section': '1.4 Outpatient (OPD) Consultation Exclusion', 'excerpt': 'Outpatient consultations are NOT covered under this policy. OPD treatments, routine outpatient health checkups, and dental consultations are strictly excluded from coverage.'}},
            'ambulance': {'value': 'Up to INR 2,500 per hospitalization.', 'evidence': {'page': 1, 'section': '1.3 Emergency & Accident Care', 'excerpt': 'Emergency ambulance expenses are covered up to INR 2,500 per hospitalization.'}}
        },
        'financial': {
            'deductible': {'value': 'NIL', 'evidence': {'page': 2, 'section': '2.2 Deductible & Co-Pay', 'excerpt': 'Annual Deductible: NIL'}},
            'copay': {'value': '10% mandatory co-pay if aged 60 or above; 0% for age < 60.', 'evidence': {'page': 2, 'section': '2.2 Deductible & Co-Pay', 'excerpt': 'A mandatory 10% co-pay applies for all claims if the insured person is aged 60 years or above. No co-pay for insured individuals below 60 years of age.'}},
            'room_rent_limit': {'value': '1% of Sum Insured/day (INR 5,000) for Normal Room; 2%/day (INR 10,000) for ICU.', 'evidence': {'page': 2, 'section': '2.1 Room Rent Limit', 'excerpt': 'Room rent coverage is capped at 1% of the Sum Insured per day (INR 5,000 per day) for Normal Rooms, and 2% of Sum Insured per day (INR 10,000 per day) for Intensive Care Unit (ICU).'}},
            'sub_limits': {'value': 'Maternity capped at INR 50,000. Ambulance capped at INR 2,500.', 'evidence': {'page': 2, 'section': '3.4 Maternity Waiting Period', 'excerpt': 'Maternity expenses and newborn baby coverage are subject to a 24-month waiting period, capped at INR 50,000 per delivery.'}}
        },
        'waiting_periods': {
            'initial': {'value': '30 days for all illnesses except accidental injuries.', 'evidence': {'page': 2, 'section': '3.1 Initial Waiting Period', 'excerpt': 'A waiting period of 30 days from the Policy Start Date applies for all illnesses, except accidental injuries.'}},
            'specific_diseases': {'value': '24 months for cardiac surgery, joint replacement, cataract, hernia, sinusitis, kidney stones.', 'evidence': {'page': 2, 'section': '3.2 Specific Illness Waiting Period', 'excerpt': 'A waiting period of 24 months applies for specific treatments including cardiac surgery, joint replacement, cataract, hernia, sinusitis, and kidney stones.'}},
            'maternity': {'value': '24 months waiting period, limit INR 50,000.', 'evidence': {'page': 2, 'section': '3.4 Maternity Waiting Period', 'excerpt': 'Maternity expenses and newborn baby coverage are subject to a 24-month waiting period, capped at INR 50,000 per delivery.'}}
        },
        'exclusions': [
            {'description': 'Outpatient doctor consultation fees and OPD treatments', 'evidence': {'page': 2, 'section': '4. MAJOR EXCLUSIONS', 'excerpt': 'Outpatient doctor consultation fees and OPD treatments'}},
            {'description': 'Cosmetic or aesthetic surgeries', 'evidence': {'page': 2, 'section': '4. MAJOR EXCLUSIONS', 'excerpt': 'Cosmetic or aesthetic surgeries'}},
            {'description': 'Experimental or unproven treatments', 'evidence': {'page': 2, 'section': '4. MAJOR EXCLUSIONS', 'excerpt': 'Experimental or unproven treatments'}},
            {'description': 'Intentional self-injury, substance abuse, and alcoholism', 'evidence': {'page': 2, 'section': '4. MAJOR EXCLUSIONS', 'excerpt': 'Intentional self-injury, substance abuse, and alcoholism'}}
        ],
        'claim_requirements': {
            'documents_required': {'value': 'Claim form, Discharge summary, Itemized bills, Payment receipts, Diagnostic reports, KYC.', 'evidence': {'page': 3, 'section': '5.3 Mandatory Documents for Claim Settlement', 'excerpt': '1. Duly filled and signed Claim Form\n2. Original Discharge Summary from Hospital\n3. Itemized Final Hospital Bill'}},
            'pre_authorization': {'value': '48 hours prior for planned admission; 24 hours for emergency.', 'evidence': {'page': 3, 'section': '5.1 Cashless Claims Pre-Authorization', 'excerpt': 'For planned hospitalization, pre-authorization request must be submitted at least 48 hours prior to admission. For emergency hospitalization, notification must be submitted within 24 hours of admission.'}},
            'notification_period': {'value': 'Within 24 hours for emergency admission.', 'evidence': {'page': 3, 'section': '5.1 Cashless Claims Pre-Authorization', 'excerpt': 'For emergency hospitalization, notification must be submitted within 24 hours of admission.'}},
            'claim_filing_window': {'value': 'Within 15 days from the date of discharge.', 'evidence': {'page': 3, 'section': '5.2 Reimbursement Claim Filing Window', 'excerpt': 'All original claim documents... must be submitted within 15 days from the date of discharge.'}}
        }
    },
    'secure_care': {
        'insurer': {'value': 'CareBridge General Insurance Ltd.', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Insurer: CareBridge General Insurance Ltd.'}},
        'policy_name': {'value': 'CareBridge Secure Care Plus Policy', 'evidence': {'page': 1, 'section': 'Header', 'excerpt': 'CAREBRIDGE SECURE CARE PLUS POLICY'}},
        'policy_type': {'value': 'Family Floater Health Insurance', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Policy Type: Family Floater Health Insurance'}},
        'sum_insured': {'value': 'INR 10,00,000', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Sum Insured: INR 10,00,000 (Rupees Ten Lakhs Only)'}},
        'policy_period': {'value': '01-Feb-2026 to 31-Jan-2027', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Policy Period: 01-Feb-2026 to 31-Jan-2027'}},
        'coverage': {
            'hospitalization': {'value': 'Covered up to INR 10,00,000 including single private AC room.', 'evidence': {'page': 1, 'section': '1.1 Hospitalization Coverage', 'excerpt': 'In-Patient treatment expenses are covered up to the Sum Insured of INR 10,00,000.'}},
            'day_care': {'value': 'All day care procedures covered.', 'evidence': {'page': 1, 'section': '1.2 Day Care Procedures', 'excerpt': 'All daycare treatments covered up to sum insured.'}},
            'emergency': {'value': 'Road ambulance up to INR 5,000 per hospitalization.', 'evidence': {'page': 1, 'section': '1.3 Ambulance & Emergency', 'excerpt': 'Road ambulance covered up to INR 5,000.'}},
            'outpatient': {'value': 'OPD coverage up to INR 10,000 per policy year for doctor consultations and diagnostics.', 'evidence': {'page': 1, 'section': '1.4 Outpatient (OPD) Benefit', 'excerpt': 'OPD consultations and prescribed outpatient diagnostics covered up to INR 10,000 per policy year.'}},
            'ambulance': {'value': 'Up to INR 5,000 per hospitalization.', 'evidence': {'page': 1, 'section': '1.3 Ambulance & Emergency', 'excerpt': 'Road ambulance covered up to INR 5,000.'}}
        },
        'financial': {
            'deductible': {'value': 'NIL', 'evidence': {'page': 2, 'section': '2.1 Financial Terms', 'excerpt': 'Annual Deductible: NIL'}},
            'copay': {'value': '0% Co-pay across all network hospitals.', 'evidence': {'page': 2, 'section': '2.1 Financial Terms', 'excerpt': 'Zero co-payment applies across all network hospitals.'}},
            'room_rent_limit': {'value': 'Single Private AC Room (No capping on rent).', 'evidence': {'page': 2, 'section': '2.2 Room Rent Terms', 'excerpt': 'Single Private AC Room without room rent capping.'}},
            'sub_limits': {'value': 'OPD limit INR 10,000/year. Cataract capped at INR 40,000 per eye.', 'evidence': {'page': 2, 'section': '2.3 Sub-Limits', 'excerpt': 'Cataract surgery capped at INR 40,000 per eye.'}}
        },
        'waiting_periods': {
            'initial': {'value': '30 days initial waiting period.', 'evidence': {'page': 2, 'section': '3.1 Initial Waiting Period', 'excerpt': '30 days initial waiting period.'}},
            'specific_diseases': {'value': '12 months for specific ailments.', 'evidence': {'page': 2, 'section': '3.2 Specific Illnesses', 'excerpt': '12 months waiting period for specified illnesses.'}},
            'maternity': {'value': '12 months waiting period, limit INR 75,000.', 'evidence': {'page': 2, 'section': '3.3 Maternity Benefit', 'excerpt': '12 months waiting period for maternity.'}}
        },
        'exclusions': [
            {'description': 'Cosmetic and plastic surgery unless required due to accident', 'evidence': {'page': 2, 'section': '4. EXCLUSIONS', 'excerpt': 'Cosmetic surgery excluded'}},
            {'description': 'Non-allopathic alternative treatments (Ayush capped at 20%)', 'evidence': {'page': 2, 'section': '4. EXCLUSIONS', 'excerpt': 'Unproven treatments excluded'}},
            {'description': 'Self-inflicted injury and hazardous sports', 'evidence': {'page': 2, 'section': '4. EXCLUSIONS', 'excerpt': 'Hazardous sports excluded'}}
        ],
        'claim_requirements': {
            'documents_required': {'value': 'Claim form, Discharge summary, Diagnostic reports, Pharmacy bills, KYC.', 'evidence': {'page': 3, 'section': '5. Claim Submission', 'excerpt': 'Mandatory claim documents include discharge summary and itemized receipts.'}},
            'pre_authorization': {'value': '24 hours prior for planned; 12 hours for emergency.', 'evidence': {'page': 3, 'section': '5.1 Pre-Authorization', 'excerpt': 'Pre-auth required 24 hours in advance.'}},
            'notification_period': {'value': 'Within 24 hours of hospitalization.', 'evidence': {'page': 3, 'section': '5.1 Pre-Authorization', 'excerpt': 'Emergency notification within 24 hours.'}},
            'claim_filing_window': {'value': 'Within 30 days post-discharge.', 'evidence': {'page': 3, 'section': '5.2 Submission Window', 'excerpt': 'Claims must be submitted within 30 days of discharge.'}}
        }
    },
    'senior_health': {
        'insurer': {'value': 'CareBridge Senior Assurance', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Insurer: CareBridge Senior Assurance'}},
        'policy_name': {'value': 'CareBridge Senior Health Protect Policy', 'evidence': {'page': 1, 'section': 'Header', 'excerpt': 'CAREBRIDGE SENIOR HEALTH PROTECT POLICY'}},
        'policy_type': {'value': 'Senior Citizen Specialized Health Insurance', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Policy Type: Senior Citizen Specialized Health Insurance'}},
        'sum_insured': {'value': 'INR 7,50,000', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Sum Insured: INR 7,50,000'}},
        'policy_period': {'value': '01-Jan-2026 to 31-Dec-2026', 'evidence': {'page': 1, 'section': 'Policy Schedule', 'excerpt': 'Policy Period: 01-Jan-2026 to 31-Dec-2026'}},
        'coverage': {
            'hospitalization': {'value': 'Covered up to INR 7,50,000 for critical and inpatient care.', 'evidence': {'page': 1, 'section': '1.1 Coverage', 'excerpt': 'Hospitalization covered up to Sum Insured.'}},
            'day_care': {'value': 'Covered for dialysis, chemotherapy, cataract, radiotherapy.', 'evidence': {'page': 1, 'section': '1.2 Day Care', 'excerpt': 'Senior day care procedures covered.'}},
            'emergency': {'value': 'Ambulance covered up to INR 3,500.', 'evidence': {'page': 1, 'section': '1.3 Emergency Care', 'excerpt': 'Emergency ambulance covered up to INR 3,500.'}},
            'outpatient': {'value': 'Senior wellness consultations covered up to INR 5,000/year.', 'evidence': {'page': 1, 'section': '1.4 Outpatient', 'excerpt': 'Senior wellness OPD covered up to INR 5,000/year.'}},
            'ambulance': {'value': 'Up to INR 3,500.', 'evidence': {'page': 1, 'section': '1.3 Emergency Care', 'excerpt': 'Ambulance up to INR 3,500.'}}
        },
        'financial': {
            'deductible': {'value': 'NIL', 'evidence': {'page': 2, 'section': '2.1 Financials', 'excerpt': 'Deductible: NIL'}},
            'copay': {'value': '20% co-payment applies for all claims.', 'evidence': {'page': 2, 'section': '2.1 Financials', 'excerpt': '20% co-payment mandatory for all claims.'}},
            'room_rent_limit': {'value': '1% of Sum Insured per day (INR 7,500).', 'evidence': {'page': 2, 'section': '2.2 Room Rent', 'excerpt': 'Room rent capped at 1% per day.'}},
            'sub_limits': {'value': 'Cardiac stenting capped at INR 1,50,000. Joint replacement capped at INR 2,00,000.', 'evidence': {'page': 2, 'section': '2.3 Sub-Limits', 'excerpt': 'Specific procedure sub-limits apply.'}}
        },
        'waiting_periods': {
            'initial': {'value': '30 days initial waiting period.', 'evidence': {'page': 2, 'section': '3.1 Waiting Periods', 'excerpt': '30 days initial waiting period.'}},
            'specific_diseases': {'value': '12 months for pre-existing hypertension and diabetes.', 'evidence': {'page': 2, 'section': '3.2 Specific Illnesses', 'excerpt': '12 months waiting period for PED.'}},
            'maternity': {'value': 'NOT APPLICABLE for Senior Citizen Policy.', 'evidence': {'page': 2, 'section': '3.3 Maternity', 'excerpt': 'Maternity benefits not applicable.'}}
        },
        'exclusions': [
            {'description': 'Cosmetic treatments and dental surgery unless accidental', 'evidence': {'page': 2, 'section': '4. Exclusions', 'excerpt': 'Cosmetic treatments excluded'}},
            {'description': 'Weight loss surgery and bariatric treatment', 'evidence': {'page': 2, 'section': '4. Exclusions', 'excerpt': 'Obesity treatments excluded'}}
        ],
        'claim_requirements': {
            'documents_required': {'value': 'Claim form, Hospital bill, Discharge summary, Doctor prescriptions, KYC.', 'evidence': {'page': 3, 'section': '5. Claims', 'excerpt': 'Complete claim file with discharge summary and receipts required.'}},
            'pre_authorization': {'value': '24 hours prior for planned hospital admission.', 'evidence': {'page': 3, 'section': '5.1 Pre-Auth', 'excerpt': 'Pre-auth required 24 hours prior.'}},
            'notification_period': {'value': 'Within 24 hours of emergency admission.', 'evidence': {'page': 3, 'section': '5.1 Pre-Auth', 'excerpt': 'Emergency notice within 24 hours.'}},
            'claim_filing_window': {'value': 'Within 21 days from discharge.', 'evidence': {'page': 3, 'section': '5.2 Window', 'excerpt': 'Submit within 21 days.'}}
        }
    }
}

def match_precomputed_policy(text: str) -> dict | None:
    text_lower = text.lower()
    if 'star shield' in text_lower or 'cb-star' in text_lower:
        return PRECOMPUTED_POLICIES['star_shield']
    elif 'secure care' in text_lower or 'family floater' in text_lower:
        return PRECOMPUTED_POLICIES['secure_care']
    elif 'senior health' in text_lower or 'senior citizen' in text_lower:
        return PRECOMPUTED_POLICIES['senior_health']
    return None
