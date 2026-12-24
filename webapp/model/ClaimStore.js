sap.ui.define([], function () {
    "use strict";

    var STORAGE_KEY = "claimsManagementMockData_v2";

    // -------------------------------------------------------------------------
    // Reference data: coverage types, claim lifecycle, providers & policies
    // -------------------------------------------------------------------------

    var COVERAGE_TYPES = ["Medical", "Opto", "Dental"];

    var STATUS_META = {
        "Submitted": {
            state: "Information",
            icon: "sap-icon://paper-plane",
            stage: 1,
            description: "Claim received and registered with the insurer."
        },
        "Under Review": {
            state: "Warning",
            icon: "sap-icon://user-edit",
            stage: 2,
            description: "A claims adjudicator is reviewing the claim details."
        },
        "Document Verification": {
            state: "Warning",
            icon: "sap-icon://document-text",
            stage: 3,
            description: "Clinical documents and invoices are being verified."
        },
        "On Hold": {
            state: "Warning",
            icon: "sap-icon://pause",
            stage: 3,
            description: "Additional information is awaited from the provider or policy holder."
        },
        "Approved": {
            state: "Success",
            icon: "sap-icon://accept",
            stage: 4,
            description: "Claim approved for settlement."
        },
        "Settled": {
            state: "Success",
            icon: "sap-icon://money-bills",
            stage: 5,
            description: "Approved amount has been paid to the service provider."
        },
        "Rejected": {
            state: "Error",
            icon: "sap-icon://decline",
            stage: 4,
            description: "Claim rejected as it does not meet policy terms."
        },
        "Cancelled": {
            state: "None",
            icon: "sap-icon://cancel",
            stage: 4,
            description: "Claim withdrawn or cancelled."
        }
    };

    var STATUS_FLOW = [
        "Submitted",
        "Under Review",
        "Document Verification",
        "Approved",
        "Settled"
    ];

    var PROVIDERS = [
        {
            providerId: "PRV1001",
            name: "Apollo Care Hospital",
            providerType: "Hospital",
            phone: "04023456789",
            email: "billing@apollocare.com",
            city: "Hyderabad"
        },
        {
            providerId: "PRV1002",
            name: "MedScan Diagnostics",
            providerType: "Diagnostic",
            phone: "04023456790",
            email: "claims@medscan.com",
            city: "Hyderabad"
        },
        {
            providerId: "PRV1003",
            name: "SmileCare Dental Clinic",
            providerType: "Clinic",
            phone: "04023456791",
            email: "frontdesk@smilecare.com",
            city: "Hyderabad"
        },
        {
            providerId: "PRV1004",
            name: "HealthPlus Pharmacy",
            providerType: "Pharmacy",
            phone: "04023456792",
            email: "care@healthplus.com",
            city: "Hyderabad"
        }
    ];

    var POLICIES = [
        {
            policyNumber: "POL2024001",
            firstName: "Rahul",
            lastName: "Sharma",
            gender: "Male",
            dob: "1990-04-15",
            coverageTypes: ["Medical", "Opto"],
            sumInsured: 500000,
            validFrom: "2024-01-01",
            validUntil: "2027-12-31",
            status: "Active"
        },
        {
            policyNumber: "POL2024002",
            firstName: "Priya",
            lastName: "Nair",
            gender: "Female",
            dob: "1995-08-22",
            coverageTypes: ["Medical", "Dental", "Opto"],
            sumInsured: 350000,
            validFrom: "2024-03-01",
            validUntil: "2027-02-28",
            status: "Active"
        },
        {
            policyNumber: "POL2024003",
            firstName: "Kiran",
            lastName: "Reddy",
            gender: "Male",
            dob: "1985-11-03",
            coverageTypes: ["Medical"],
            sumInsured: 250000,
            validFrom: "2024-06-15",
            validUntil: "2027-06-14",
            status: "Active"
        },
        {
            policyNumber: "POL2024004",
            firstName: "Sneha",
            lastName: "Kulkarni",
            gender: "Female",
            dob: "1992-02-19",
            coverageTypes: ["Medical", "Dental"],
            sumInsured: 400000,
            validFrom: "2025-01-01",
            validUntil: "2027-12-31",
            status: "Active"
        },
        {
            policyNumber: "POL2024005",
            firstName: "Ananya",
            lastName: "Iyer",
            gender: "Female",
            dob: "1998-06-30",
            coverageTypes: ["Opto", "Dental"],
            sumInsured: 150000,
            validFrom: "2023-01-01",
            validUntil: "2024-12-31",
            status: "Expired"
        }
    ];

    var USERS = [
        {
            email: "claims.admin@insurance.com",
            password: "Company@123",
            role: "INSURANCE_COMPANY",
            displayName: "Asha Menon",
            entityId: "IC-ADMIN",
            label: "Insurance Company Admin"
        },
        {
            email: "provider@service.com",
            password: "Provider@123",
            role: "SERVICE_PROVIDER",
            displayName: "Dr. Arjun Rao",
            entityId: "PRV1001",
            label: "Service Provider - Apollo Care Hospital"
        },
        {
            email: "diagnostics@service.com",
            password: "Provider@123",
            role: "SERVICE_PROVIDER",
            displayName: "Meera Nair",
            entityId: "PRV1002",
            label: "Service Provider - MedScan Diagnostics"
        },
        {
            email: "rahul.sharma@gmail.com",
            password: "Holder@123",
            role: "POLICY_HOLDER",
            displayName: "Rahul Sharma",
            entityId: "POL2024001",
            label: "Policy Holder - Rahul Sharma (Medical, Opto)"
        },
        {
            email: "priya.nair@gmail.com",
            password: "Holder@123",
            role: "POLICY_HOLDER",
            displayName: "Priya Nair",
            entityId: "POL2024002",
            label: "Policy Holder - Priya Nair (Medical, Dental, Opto)"
        },
        {
            email: "kiran.reddy@holders.com",
            password: "Holder@123",
            role: "POLICY_HOLDER",
            displayName: "Kiran Reddy",
            entityId: "POL2024003",
            label: "Policy Holder - Kiran Reddy (Medical)"
        }
    ];

    // -------------------------------------------------------------------------
    // Seed claim data with full status timelines
    // -------------------------------------------------------------------------

    function h(sStatus, sDateTime, sActor, sRemarks) {
        return {
            status: sStatus,
            dateTime: sDateTime,
            actor: sActor,
            remarks: sRemarks
        };
    }

    function item(sService, sDate, sIcd, sBenefit, iQty, fAmount) {
        return {
            service: sService,
            serviceDate: sDate,
            icdCode: sIcd,
            benefitType: sBenefit,
            qty: iQty,
            billedAmount: fAmount
        };
    }

    function buildSeedClaims() {
        var aSeeds = [
            {
                claimId: "CLM1001",
                policyNumber: "POL2024001",
                claimType: "Medical",
                claimDate: "2026-10-06",
                incidentDate: "2026-10-04",
                providerId: "PRV1001",
                createdBy: "provider@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Settled",
                approvedAmount: 48200,
                remarks: "Settled via NEFT to Apollo Care Hospital.",
                items: [
                    item("Consultation 101", "2026-10-04", "K219", "Outpatient", 1, 1200),
                    item("CT Scan Abdomen 01", "2026-10-04", "K219", "Outpatient", 1, 47000)
                ],
                history: [
                    h("Submitted", "2026-10-06T09:20:00", "provider@service.com", "Claim raised with 2 line items."),
                    h("Under Review", "2026-10-06T14:05:00", "claims.admin@insurance.com", "Assigned to adjudicator R. Deshmukh."),
                    h("Document Verification", "2026-10-08T11:30:00", "claims.admin@insurance.com", "Discharge summary and invoices verified."),
                    h("Approved", "2026-10-10T16:45:00", "claims.admin@insurance.com", "Approved INR 48,200 after co-pay deduction."),
                    h("Settled", "2026-10-13T10:10:00", "claims.admin@insurance.com", "Payment released to provider account.")
                ]
            },
            {
                claimId: "CLM1002",
                policyNumber: "POL2024002",
                claimType: "Dental",
                claimDate: "2026-11-18",
                incidentDate: "2026-11-17",
                providerId: "PRV1003",
                createdBy: "priya.nair@gmail.com",
                createdByRole: "POLICY_HOLDER",
                status: "Under Review",
                approvedAmount: 0,
                remarks: "Awaiting clinical notes from SmileCare Dental Clinic.",
                items: [
                    item("Root Canal Treatment 01", "2026-11-17", "K046", "Dental", 1, 14500),
                    item("Dental X-Ray 02", "2026-11-17", "K046", "Dental", 2, 1800)
                ],
                history: [
                    h("Submitted", "2026-11-18T08:40:00", "priya.nair@gmail.com", "Policy holder submitted claim online."),
                    h("Under Review", "2026-11-19T10:15:00", "claims.admin@insurance.com", "Dental coverage confirmed on policy POL2024002.")
                ]
            },
            {
                claimId: "CLM1003",
                policyNumber: "POL2024003",
                claimType: "Medical",
                claimDate: "2026-11-02",
                incidentDate: "2026-10-31",
                providerId: "PRV1001",
                createdBy: "provider@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Document Verification",
                approvedAmount: 0,
                remarks: "Original pharmacy bill requested.",
                items: [
                    item("Inpatient Room 202", "2026-10-31", "J189", "Inpatient", 2, 24000),
                    item("Medicine Supply 05", "2026-11-01", "J189", "Pharmacy", 5, 8500)
                ],
                history: [
                    h("Submitted", "2026-11-02T12:00:00", "provider@service.com", "Claim raised for inpatient treatment."),
                    h("Under Review", "2026-11-03T09:10:00", "claims.admin@insurance.com", "Policy active, coverage Medical verified."),
                    h("Document Verification", "2026-11-05T15:25:00", "claims.admin@insurance.com", "Inpatient bills under verification.")
                ]
            },
            {
                claimId: "CLM1004",
                policyNumber: "POL2024004",
                claimType: "Opto",
                claimDate: "2026-09-21",
                incidentDate: "2026-09-20",
                providerId: "PRV1002",
                createdBy: "diagnostics@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Approved",
                approvedAmount: 9200,
                remarks: "Approved as per annual Opto sub-limit.",
                items: [
                    item("Eye Examination 01", "2026-09-20", "H524", "Outpatient", 1, 1200),
                    item("Spectacle Frame 01", "2026-09-20", "H524", "Outpatient", 1, 8000)
                ],
                history: [
                    h("Submitted", "2026-09-21T10:00:00", "diagnostics@service.com", "Claim raised for optical consultation."),
                    h("Under Review", "2026-09-22T11:00:00", "claims.admin@insurance.com", "Assigned to adjudicator S. Iyer."),
                    h("Document Verification", "2026-09-23T14:20:00", "claims.admin@insurance.com", "Prescription verified."),
                    h("Approved", "2026-09-25T16:00:00", "claims.admin@insurance.com", "Approved INR 9,200.")
                ]
            },
            {
                claimId: "CLM1005",
                policyNumber: "POL2024001",
                claimType: "Medical",
                claimDate: "2026-08-14",
                incidentDate: "2026-08-12",
                providerId: "PRV1001",
                createdBy: "provider@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Rejected",
                approvedAmount: 0,
                remarks: "Pre-existing condition excluded under policy clause 4.2.",
                items: [
                    item("Cardiac Consultation 01", "2026-08-12", "I109", "Outpatient", 1, 3500),
                    item("ECG Test 01", "2026-08-12", "I109", "Outpatient", 1, 2500)
                ],
                history: [
                    h("Submitted", "2026-08-14T09:00:00", "provider@service.com", "Claim raised."),
                    h("Under Review", "2026-08-15T10:30:00", "claims.admin@insurance.com", "Initial review started."),
                    h("Document Verification", "2026-08-17T13:15:00", "claims.admin@insurance.com", "Medical history checked."),
                    h("Rejected", "2026-08-19T17:00:00", "claims.admin@insurance.com", "Pre-existing condition excluded under clause 4.2.")
                ]
            },
            {
                claimId: "CLM1006",
                policyNumber: "POL2024002",
                claimType: "Medical",
                claimDate: "2026-12-02",
                incidentDate: "2026-12-01",
                providerId: "PRV1002",
                createdBy: "diagnostics@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Submitted",
                approvedAmount: 0,
                remarks: "Newly registered claim awaiting review.",
                items: [
                    item("MRI Brain 01", "2026-12-01", "R900", "Outpatient", 1, 11500),
                    item("Blood Panel 03", "2026-12-01", "R900", "Outpatient", 3, 2400)
                ],
                history: [
                    h("Submitted", "2026-12-02T11:45:00", "diagnostics@service.com", "Claim raised with diagnostic reports.")
                ]
            },
            {
                claimId: "CLM1007",
                policyNumber: "POL2024003",
                claimType: "Medical",
                claimDate: "2026-07-11",
                incidentDate: "2026-07-10",
                providerId: "PRV1001",
                createdBy: "kiran.reddy@holders.com",
                createdByRole: "POLICY_HOLDER",
                status: "Settled",
                approvedAmount: 18000,
                remarks: "Reimbursement credited to policy holder bank account.",
                items: [
                    item("Fracture Treatment 01", "2026-07-10", "S720", "Outpatient", 1, 20000)
                ],
                history: [
                    h("Submitted", "2026-07-11T13:10:00", "kiran.reddy@holders.com", "Reimbursement claim submitted by policy holder."),
                    h("Under Review", "2026-07-12T09:00:00", "claims.admin@insurance.com", "Claim assigned for review."),
                    h("Document Verification", "2026-07-14T10:00:00", "claims.admin@insurance.com", "X-ray and invoice verified."),
                    h("Approved", "2026-07-16T15:40:00", "claims.admin@insurance.com", "Approved INR 18,000."),
                    h("Settled", "2026-07-19T12:00:00", "claims.admin@insurance.com", "Reimbursement transferred.")
                ]
            },
            {
                claimId: "CLM1008",
                policyNumber: "POL2024001",
                claimType: "Opto",
                claimDate: "2026-06-09",
                incidentDate: "2026-06-08",
                providerId: "PRV1004",
                createdBy: "rahul.sharma@gmail.com",
                createdByRole: "POLICY_HOLDER",
                status: "On Hold",
                approvedAmount: 0,
                remarks: "Original optometrist prescription required.",
                items: [
                    item("Prescription Lens 02", "2026-06-08", "H520", "Outpatient", 2, 6400)
                ],
                history: [
                    h("Submitted", "2026-06-09T16:30:00", "rahul.sharma@gmail.com", "Optical reimbursement claim submitted."),
                    h("Under Review", "2026-06-10T10:00:00", "claims.admin@insurance.com", "Review started."),
                    h("On Hold", "2026-06-12T11:20:00", "claims.admin@insurance.com", "Original prescription required to proceed.")
                ]
            },
            {
                claimId: "CLM1009",
                policyNumber: "POL2024002",
                claimType: "Medical",
                claimDate: "2026-05-17",
                incidentDate: "2026-05-15",
                providerId: "PRV1001",
                createdBy: "provider@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Settled",
                approvedAmount: 32500,
                remarks: "Settled to provider account.",
                items: [
                    item("Day Care Procedure 01", "2026-05-15", "N200", "Outpatient", 1, 36000)
                ],
                history: [
                    h("Submitted", "2026-05-17T08:50:00", "provider@service.com", "Claim raised."),
                    h("Under Review", "2026-05-18T09:30:00", "claims.admin@insurance.com", "Assigned for review."),
                    h("Document Verification", "2026-05-19T12:00:00", "claims.admin@insurance.com", "Invoices verified."),
                    h("Approved", "2026-05-21T14:00:00", "claims.admin@insurance.com", "Approved INR 32,500."),
                    h("Settled", "2026-05-24T10:45:00", "claims.admin@insurance.com", "Payment completed.")
                ]
            },
            {
                claimId: "CLM1010",
                policyNumber: "POL2024004",
                claimType: "Dental",
                claimDate: "2026-11-28",
                incidentDate: "2026-11-27",
                providerId: "PRV1003",
                createdBy: "diagnostics@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Under Review",
                approvedAmount: 0,
                remarks: "Dental sub-limit check in progress.",
                items: [
                    item("Scaling and Polishing 01", "2026-11-27", "K010", "Dental", 1, 4500)
                ],
                history: [
                    h("Submitted", "2026-11-28T09:15:00", "diagnostics@service.com", "Claim raised on behalf of SmileCare Dental Clinic."),
                    h("Under Review", "2026-11-29T10:00:00", "claims.admin@insurance.com", "Under adjudication.")
                ]
            },
            {
                claimId: "CLM1011",
                policyNumber: "POL2024003",
                claimType: "Medical",
                claimDate: "2026-04-08",
                incidentDate: "2026-04-06",
                providerId: "PRV1001",
                createdBy: "provider@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Cancelled",
                approvedAmount: 0,
                remarks: "Duplicate submission withdrawn by provider.",
                items: [
                    item("General Consultation 01", "2026-04-06", "R101", "Outpatient", 1, 800)
                ],
                history: [
                    h("Submitted", "2026-04-08T10:00:00", "provider@service.com", "Claim raised."),
                    h("Cancelled", "2026-04-08T15:30:00", "provider@service.com", "Withdrawn as duplicate of CLM1012.")
                ]
            },
            {
                claimId: "CLM1012",
                policyNumber: "POL2024003",
                claimType: "Medical",
                claimDate: "2026-04-09",
                incidentDate: "2026-04-06",
                providerId: "PRV1001",
                createdBy: "provider@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Settled",
                approvedAmount: 750,
                remarks: "Approved after 10% co-pay.",
                items: [
                    item("General Consultation 01", "2026-04-06", "R101", "Outpatient", 1, 800)
                ],
                history: [
                    h("Submitted", "2026-04-09T08:30:00", "provider@service.com", "Corrected claim raised."),
                    h("Under Review", "2026-04-09T11:00:00", "claims.admin@insurance.com", "Reviewed."),
                    h("Document Verification", "2026-04-10T10:20:00", "claims.admin@insurance.com", "Invoice verified."),
                    h("Approved", "2026-04-11T13:00:00", "claims.admin@insurance.com", "Approved INR 750."),
                    h("Settled", "2026-04-13T09:00:00", "claims.admin@insurance.com", "Paid to provider.")
                ]
            },
            {
                claimId: "CLM1013",
                policyNumber: "POL2024002",
                claimType: "Opto",
                claimDate: "2026-12-10",
                incidentDate: "2026-12-09",
                providerId: "PRV1004",
                createdBy: "priya.nair@gmail.com",
                createdByRole: "POLICY_HOLDER",
                status: "Document Verification",
                approvedAmount: 0,
                remarks: "Bill verification in progress.",
                items: [
                    item("Contact Lens Pack 02", "2026-12-09", "H520", "Outpatient", 2, 3800)
                ],
                history: [
                    h("Submitted", "2026-12-10T10:00:00", "priya.nair@gmail.com", "Claim submitted by policy holder."),
                    h("Under Review", "2026-12-11T09:30:00", "claims.admin@insurance.com", "Coverage checked."),
                    h("Document Verification", "2026-12-13T14:10:00", "claims.admin@insurance.com", "Invoice under verification.")
                ]
            },
            {
                claimId: "CLM1014",
                policyNumber: "POL2024001",
                claimType: "Medical",
                claimDate: "2026-12-15",
                incidentDate: "2026-12-14",
                providerId: "PRV1001",
                createdBy: "provider@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Under Review",
                approvedAmount: 0,
                remarks: "Assigned to adjudicator for review.",
                items: [
                    item("Ultrasound Scan 01", "2026-12-14", "R930", "Outpatient", 1, 3200),
                    item("Consultation 102", "2026-12-14", "R930", "Outpatient", 1, 900)
                ],
                history: [
                    h("Submitted", "2026-12-15T11:20:00", "provider@service.com", "Claim raised."),
                    h("Under Review", "2026-12-16T09:45:00", "claims.admin@insurance.com", "Assigned for review.")
                ]
            },
            {
                claimId: "CLM1015",
                policyNumber: "POL2024004",
                claimType: "Medical",
                claimDate: "2026-03-19",
                incidentDate: "2026-03-18",
                providerId: "PRV1002",
                createdBy: "diagnostics@service.com",
                createdByRole: "SERVICE_PROVIDER",
                status: "Rejected",
                approvedAmount: 0,
                remarks: "Service date outside policy validity / pending documentation.",
                items: [
                    item("Lab Test Panel 04", "2026-03-18", "Z001", "Outpatient", 4, 5600)
                ],
                history: [
                    h("Submitted", "2026-03-19T10:00:00", "diagnostics@service.com", "Claim raised."),
                    h("Under Review", "2026-03-20T11:00:00", "claims.admin@insurance.com", "Review started."),
                    h("Rejected", "2026-03-22T16:30:00", "claims.admin@insurance.com", "Supporting prescription not provided.")
                ]
            }
        ];

        return aSeeds.map(function (oSeed) {
            var oPolicy = findById(POLICIES, "policyNumber", oSeed.policyNumber);
            var oProvider = findById(PROVIDERS, "providerId", oSeed.providerId);
            var iTotal = oSeed.items.reduce(function (iSum, oItem) {
                return iSum + Number(oItem.billedAmount);
            }, 0);
            var oLast = oSeed.history[oSeed.history.length - 1];

            return {
                claimId: oSeed.claimId,
                policyNumber: oSeed.policyNumber,
                firstName: oPolicy ? oPolicy.firstName : "",
                lastName: oPolicy ? oPolicy.lastName : "",
                gender: oPolicy ? oPolicy.gender : "",
                dob: oPolicy ? oPolicy.dob : "",
                claimType: oSeed.claimType,
                claimDate: oSeed.claimDate,
                incidentDate: oSeed.incidentDate,
                providerId: oSeed.providerId,
                providerName: oProvider ? oProvider.name : "",
                providerType: oProvider ? oProvider.providerType : "",
                providerPhone: oProvider ? oProvider.phone : "",
                providerEmail: oProvider ? oProvider.email : "",
                items: oSeed.items,
                totalAmount: iTotal,
                approvedAmount: oSeed.approvedAmount,
                status: oSeed.status,
                remarks: oSeed.remarks,
                createdBy: oSeed.createdBy,
                createdByRole: oSeed.createdByRole,
                createdAt: oSeed.history[0].dateTime,
                updatedAt: oLast.dateTime,
                history: oSeed.history
            };
        });
    }

    function findById(aList, sKey, sValue) {
        for (var i = 0; i < aList.length; i++) {
            if (aList[i][sKey] === sValue) {
                return aList[i];
            }
        }
        return null;
    }

    function todayISO() {
        var oDate = new Date();
        var sMonth = ("0" + (oDate.getMonth() + 1)).slice(-2);
        var sDay = ("0" + oDate.getDate()).slice(-2);
        return oDate.getFullYear() + "-" + sMonth + "-" + sDay;
    }

    function nowISO() {
        var oDate = new Date();
        return oDate.getFullYear() + "-" +
            ("0" + (oDate.getMonth() + 1)).slice(-2) + "-" +
            ("0" + oDate.getDate()).slice(-2) + "T" +
            ("0" + oDate.getHours()).slice(-2) + ":" +
            ("0" + oDate.getMinutes()).slice(-2) + ":" +
            ("0" + oDate.getSeconds()).slice(-2);
    }

    // -------------------------------------------------------------------------
    // Store singleton
    // -------------------------------------------------------------------------

    var oData = null;

    function load() {
        if (oData) {
            return oData;
        }

        oData = {
            users: USERS.slice(),
            policies: POLICIES.slice(),
            providers: PROVIDERS.slice(),
            claims: buildSeedClaims(),
            nextClaimSequence: 1016
        };

        try {
            var sStored = window.localStorage.getItem(STORAGE_KEY);
            if (sStored) {
                var oParsed = JSON.parse(sStored);
                if (oParsed && Array.isArray(oParsed.claims)) {
                    oData.claims = oParsed.claims;
                    if (typeof oParsed.nextClaimSequence === "number") {
                        oData.nextClaimSequence = oParsed.nextClaimSequence;
                    }
                }
            }
        } catch (e) {
            // Storage unavailable - fall back to seed data
        }

        return oData;
    }

    function persist() {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
                claims: oData.claims,
                nextClaimSequence: oData.nextClaimSequence
            }));
        } catch (e) {
            // Storage unavailable - in-memory data still works for the session
        }
    }

    function copy(oObject) {
        return oObject ? JSON.parse(JSON.stringify(oObject)) : null;
    }

    return {

        STATUS_META: STATUS_META,
        STATUS_FLOW: STATUS_FLOW,
        COVERAGE_TYPES: COVERAGE_TYPES,

        authenticate: function (sEmail, sPassword) {
            var aUsers = load().users;
            for (var i = 0; i < aUsers.length; i++) {
                if (aUsers[i].email === String(sEmail || "").trim().toLowerCase() &&
                    aUsers[i].password === sPassword) {
                    return copy(aUsers[i]);
                }
            }
            return null;
        },

        getUsers: function () {
            return copy(load().users);
        },

        getUserByEmail: function (sEmail) {
            return copy(findById(load().users, "email", String(sEmail || "").toLowerCase()));
        },

        getPolicies: function () {
            return copy(load().policies);
        },

        getPolicy: function (sPolicyNumber) {
            return copy(findById(load().policies, "policyNumber", sPolicyNumber));
        },

        getProviders: function () {
            return copy(load().providers);
        },

        getProvider: function (sProviderId) {
            return copy(findById(load().providers, "providerId", sProviderId));
        },

        getClaims: function () {
            return copy(load().claims);
        },

        getClaimsByProvider: function (sProviderId) {
            return copy(load().claims.filter(function (oClaim) {
                return oClaim.providerId === sProviderId;
            }));
        },

        getClaimsByPolicy: function (sPolicyNumber) {
            return copy(load().claims.filter(function (oClaim) {
                return oClaim.policyNumber === sPolicyNumber;
            }));
        },

        getClaim: function (sClaimId) {
            return copy(findById(load().claims, "claimId", sClaimId));
        },

        getTotalClaimedForPolicy: function (sPolicyNumber, sExcludeClaimId) {
            return load().claims.reduce(function (iSum, oClaim) {
                if (oClaim.policyNumber === sPolicyNumber &&
                    oClaim.claimId !== sExcludeClaimId &&
                    oClaim.status !== "Rejected" &&
                    oClaim.status !== "Cancelled") {
                    return iSum + Number(oClaim.totalAmount || 0);
                }
                return iSum;
            }, 0);
        },

        // Create a new claim from validated form data
        createClaim: function (oFormData, oUser) {
            var oDataset = load();
            var sClaimId = "CLM" + oDataset.nextClaimSequence;
            var sNow = nowISO();

            var aItems = oFormData.items.map(function (oItem) {
                return {
                    service: String(oItem.service).trim(),
                    serviceDate: oItem.serviceDate,
                    icdCode: String(oItem.icdCode).trim().toUpperCase(),
                    benefitType: oItem.benefitType,
                    qty: Number(oItem.qty),
                    billedAmount: Number(oItem.billedAmount)
                };
            });

            var iTotal = aItems.reduce(function (iSum, oItem) {
                return iSum + oItem.billedAmount;
            }, 0);

            var oClaim = {
                claimId: sClaimId,
                policyNumber: String(oFormData.policy).trim().toUpperCase(),
                firstName: String(oFormData.firstName).trim(),
                lastName: String(oFormData.lastName).trim(),
                gender: oFormData.gender,
                dob: oFormData.dob,
                claimType: oFormData.claimType,
                claimDate: oFormData.claimDate,
                incidentDate: oFormData.incidentDate,
                providerId: String(oFormData.providerId).trim().toUpperCase(),
                providerName: String(oFormData.providerName).trim(),
                providerType: oFormData.providerType,
                providerPhone: String(oFormData.providerPhone).trim(),
                providerEmail: String(oFormData.providerEmail).trim().toLowerCase(),
                items: aItems,
                totalAmount: iTotal,
                approvedAmount: 0,
                status: "Submitted",
                remarks: "Claim registered successfully and awaiting review.",
                createdBy: oUser ? oUser.email : "unknown@insurance.com",
                createdByRole: oUser ? oUser.role : "SERVICE_PROVIDER",
                createdAt: sNow,
                updatedAt: sNow,
                history: [{
                    status: "Submitted",
                    dateTime: sNow,
                    actor: oUser ? oUser.email : "unknown@insurance.com",
                    remarks: "Claim submitted with " + aItems.length + " item(s), total INR " + iTotal.toLocaleString("en-IN") + "."
                }]
            };

            oDataset.claims.unshift(oClaim);
            oDataset.nextClaimSequence += 1;
            persist();

            return copy(oClaim);
        },

        // Advance / change claim status (used by insurance company role)
        updateClaimStatus: function (sClaimId, sNewStatus, sRemarks, sActor) {
            var oDataset = load();
            var oClaim = findById(oDataset.claims, "claimId", sClaimId);
            if (!oClaim || !STATUS_META[sNewStatus]) {
                return null;
            }

            var sNow = nowISO();
            oClaim.status = sNewStatus;
            oClaim.updatedAt = sNow;
            if (sRemarks) {
                oClaim.remarks = sRemarks;
            }
            oClaim.history.push({
                status: sNewStatus,
                dateTime: sNow,
                actor: sActor || "claims.admin@insurance.com",
                remarks: sRemarks || STATUS_META[sNewStatus].description
            });
            persist();
            return copy(oClaim);
        },

        resetDemoData: function () {
            oData = null;
            window.localStorage.removeItem(STORAGE_KEY);
            load();
        },

        todayISO: todayISO,
        nowISO: nowISO
    };
});
