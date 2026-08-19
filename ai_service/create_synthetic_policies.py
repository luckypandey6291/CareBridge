import fitz  # PyMuPDF
import os

def insert_wrapped_text(page, text, fontsize=10):
    # A4 dimensions in points: 595 width x 842 height
    # Left: 40, Top: 40, Right: 555 (width - 40), Bottom: 800 (height - 42)
    rect = fitz.Rect(40, 40, 555, 800)
    page.insert_textbox(rect, text.strip(), fontsize=fontsize, fontname="helv")

def create_policy_a(output_path):
    doc = fitz.open()
    
    # Page 1: Policy Schedule & Coverage Details
    page1 = doc.new_page(width=595, height=842)
    text_p1 = """CAREBRIDGE STAR SHIELD HEALTH POLICY
Policy Schedule & Coverage Details

Policyholder: Demo Patient
Policy Number: CB-STAR-2026-88492
Insurer: CareBridge Health Assurance Co.
Policy Type: Individual Comprehensive Health Insurance
Policy Period: 01-Jan-2026 to 31-Dec-2026
Sum Insured: INR 5,00,000 (Rupees Five Lakhs Only)

1. COVERAGE BENEFITS

1.1 In-Patient Hospitalization
The Policy covers reasonable and customary medical expenses incurred for medically necessary In-Patient Hospitalization due to Illness or Injury suffered during the Policy Period, up to the Sum Insured of INR 5,00,000. Coverage includes room rent, nursing expenses, ICU charges, surgeon fees, operating theatre charges, and diagnostic procedures.

1.2 Day Care Procedures
The Company will cover medical expenses for 540 specified Day Care Procedures that require hospitalization for less than 24 hours due to technological advancements.

1.3 Emergency & Accident Care
Emergency ambulance expenses are covered up to INR 2,500 per hospitalization. Emergency ICU care is fully covered up to the Sum Insured limit.

1.4 Outpatient (OPD) Consultation Exclusion
Outpatient consultations are NOT covered under this policy. OPD treatments, routine outpatient health checkups, and dental consultations are strictly excluded from coverage.
"""
    insert_wrapped_text(page1, text_p1)

    # Page 2: Terms, Waiting Periods & Exclusions
    page2 = doc.new_page(width=595, height=842)
    text_p2 = """CAREBRIDGE STAR SHIELD HEALTH POLICY
Terms, Waiting Periods & Exclusions

2. FINANCIAL CONDITIONS & CO-PAY

2.1 Room Rent Limit
Room rent coverage is capped at 1% of the Sum Insured per day (INR 5,000 per day) for Normal Rooms, and 2% of Sum Insured per day (INR 10,000 per day) for Intensive Care Unit (ICU). If the insured occupies a room higher than the eligible limit, proportionate deduction shall apply to all hospital charges.

2.2 Deductible & Co-Pay
- Annual Deductible: NIL
- Co-payment: A mandatory 10% co-pay applies for all claims if the insured person is aged 60 years or above. No co-pay for insured individuals below 60 years of age.

3. WAITING PERIODS

3.1 Initial Waiting Period
A waiting period of 30 days from the Policy Start Date applies for all illnesses, except accidental injuries.

3.2 Specific Illness Waiting Period
A waiting period of 24 months applies for specific treatments including cardiac surgery, joint replacement, cataract, hernia, sinusitis, and kidney stones.

3.3 Pre-Existing Diseases (PED)
Pre-existing diseases have a mandatory waiting period of 36 months of continuous coverage.

3.4 Maternity Waiting Period
Maternity expenses and newborn baby coverage are subject to a 24-month waiting period, capped at INR 50,000 per delivery.

4. MAJOR EXCLUSIONS
- Outpatient doctor consultation fees and OPD treatments
- Cosmetic or aesthetic surgeries
- Experimental or unproven treatments
- Intentional self-injury, substance abuse, and alcoholism
"""
    insert_wrapped_text(page2, text_p2)

    # Page 3: Claim Guidelines
    page3 = doc.new_page(width=595, height=842)
    text_p3 = """CAREBRIDGE STAR SHIELD HEALTH POLICY
Claim Submission Guidelines

5. CLAIM REQUIREMENTS & PROCEDURE

5.1 Cashless Claims Pre-Authorization
For planned hospitalization, pre-authorization request must be submitted at least 48 hours prior to admission. For emergency hospitalization, notification must be submitted within 24 hours of admission.

5.2 Reimbursement Claim Filing Window
All original claim documents, including hospital bills, discharge summary, pharmacy vouchers, and diagnostic reports, must be submitted within 15 days from the date of discharge.

5.3 Mandatory Documents for Claim Settlement
1. Duly filled and signed Claim Form
2. Original Discharge Summary from Hospital
3. Itemized Final Hospital Bill with detailed breakup
4. Payment Receipts with cash memo
5. Prescriptions and diagnostic reports supporting the diagnosis
6. KYC documents (Aadhaar/PAN) of the policyholder
"""
    insert_wrapped_text(page3, text_p3)

    doc.save(output_path)
    doc.close()
    print(f"Created synthetic Policy A (Star Shield) with text wrapping at: {output_path}")

def create_policy_b(output_path):
    doc = fitz.open()

    page1 = doc.new_page(width=595, height=842)
    text_p1 = """CAREBRIDGE SECURE CARE PLUS POLICY
Policy Terms & Schedule

Policyholder: Demo Patient
Policy Number: CB-SECURE-2026-11029
Insurer: Secure Health Insurance Ltd.
Policy Type: Family Floater Health Insurance
Policy Period: 01-Feb-2026 to 31-Jan-2027
Sum Insured: INR 10,00,000 (Rupees Ten Lakhs Only)

1. COVERAGE SUMMARY

1.1 In-Patient & ICU Hospitalization
100% coverage for hospitalization expenses up to INR 10,00,000 with NO ROOM RENT CAP. Single private AC room is fully covered.

1.2 Day Care & OPD Coverage
All 540+ day care procedures are covered. Outpatient doctor consultations are covered up to INR 10,000 per policy year at empanelled network clinics.

1.3 Financial Conditions
- Deductible: NIL
- Co-Pay: 0% Co-pay across all age groups.

2. WAITING PERIODS
- Initial Waiting Period: 30 days for general illnesses.
- Specific Diseases: 12 months waiting period.
- Pre-Existing Diseases: 24 months waiting period.

3. EXCLUSIONS
- Cosmetic treatments, weight loss surgery, organ donor screening costs.
"""
    insert_wrapped_text(page1, text_p1)

    doc.save(output_path)
    doc.close()
    print(f"Created synthetic Policy B (Secure Care Plus) with text wrapping at: {output_path}")

def create_policy_c(output_path):
    doc = fitz.open()

    page1 = doc.new_page(width=595, height=842)
    text_p1 = """CAREBRIDGE SENIOR HEALTH PROTECT POLICY
Policy Schedule & Coverage Overview

Policyholder: Demo Senior Patient
Policy Number: CB-SENIOR-2026-44018
Insurer: CareBridge Health Assurance Co.
Policy Type: Senior Citizen Health Insurance
Policy Period: 01-Mar-2026 to 28-Feb-2027
Sum Insured: INR 3,00,000 (Rupees Three Lakhs Only)

1. COVERAGE & FINANCIAL LIMITS

1.1 In-Patient Hospitalization
Hospitalization expenses covered up to INR 3,00,000 per year subject to 20% mandatory co-payment on all claims.

1.2 Room Rent Sub-Limit
Normal room rent capped at INR 3,000 per day. ICU charges capped at INR 6,000 per day.

1.3 Outpatient & Routine Care Exclusion
Outpatient consultations, routine outpatient diagnostics, and dental treatments are NOT covered under this policy.

2. WAITING PERIODS
- Initial Waiting Period: 30 days for all non-accidental claims.
- Pre-Existing Diseases (PED): 12 months waiting period.
"""
    insert_wrapped_text(page1, text_p1)

    doc.save(output_path)
    doc.close()
    print(f"Created synthetic Policy C (Senior Protect) with text wrapping at: {output_path}")

if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(__file__), "sample_policies")
    os.makedirs(out_dir, exist_ok=True)
    create_policy_a(os.path.join(out_dir, "CareBridge_Star_Shield_Policy.pdf"))
    create_policy_b(os.path.join(out_dir, "CareBridge_Secure_Care_Plus.pdf"))
    create_policy_c(os.path.join(out_dir, "CareBridge_Senior_Health_Protect.pdf"))
