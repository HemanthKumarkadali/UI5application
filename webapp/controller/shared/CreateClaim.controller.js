sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/model/formatter"
], function (Controller, JSONModel, MessageBox, MessageToast, ClaimStore, formatter) {
    "use strict";

    var BENEFIT_OPTIONS = {
        "Medical": ["Inpatient", "Outpatient", "Pharmacy"],
        "Opto": ["Outpatient", "Pharmacy"],
        "Dental": ["Dental"]
    };

    var ALL_BENEFITS = ["Inpatient", "Outpatient", "Dental", "Pharmacy"];
    var MAX_ITEMS = 20;
    var MAX_ITEM_AMOUNT = 500000;

    return Controller.extend(
        "com.insurance.claimsClaimsManagement.controller.shared.CreateClaim", {

            formatter: formatter,
            formatCurrency: formatter.formatCurrency,
            formatDate: formatter.formatDate,

            // -----------------------------------------------------------------
            // INITIALIZATION
            // -----------------------------------------------------------------

            onInit: function () {
                this._bValidationStarted = false;
                this._oPendingClaimData = null;

                var oAppModel = this.getOwnerComponent().getModel("app");
                this._oUser = ClaimStore.getUserByEmail(oAppModel.getProperty("/userEmail"));

                var bPolicyHolder = this._oUser && this._oUser.role === "POLICY_HOLDER";
                var bProvider = this._oUser && this._oUser.role === "SERVICE_PROVIDER";
                var oOwnPolicy = bPolicyHolder ? ClaimStore.getPolicy(this._oUser.entityId) : null;
                var oOwnProvider = bProvider ? ClaimStore.getProvider(this._oUser.entityId) : null;

                var oForm = {
                    policies: ClaimStore.getPolicies(),
                    providers: ClaimStore.getProviders(),
                    canEditPolicy: !bPolicyHolder,
                    canEditHolder: !bPolicyHolder,
                    roleHint: bPolicyHolder ?
                        "Your policy and personal details are locked to " + (oOwnPolicy ? oOwnPolicy.policyNumber : "") +
                        ". You can submit claims only for the coverage types on your policy." :
                        "Policy holder details are verified against the policy master, and provider details are verified against the registered provider directory.",
                    coverageHint: "",
                    hasCoverageHint: false,
                    policy: oOwnPolicy ? oOwnPolicy.policyNumber : "",
                    firstName: oOwnPolicy ? oOwnPolicy.firstName : "",
                    lastName: oOwnPolicy ? oOwnPolicy.lastName : "",
                    claimDate: ClaimStore.todayISO(),
                    gender: oOwnPolicy ? oOwnPolicy.gender : "PLACEHOLDER",
                    dob: oOwnPolicy ? oOwnPolicy.dob : "",
                    claimType: "PLACEHOLDER",
                    incidentDate: "",
                    providerId: oOwnProvider ? oOwnProvider.providerId : "",
                    providerName: oOwnProvider ? oOwnProvider.name : "",
                    providerType: oOwnProvider ? oOwnProvider.providerType : "PLACEHOLDER",
                    providerPhone: oOwnProvider ? oOwnProvider.phone : "",
                    providerEmail: oOwnProvider ? oOwnProvider.email : ""
                };

                var aCoverage = oOwnPolicy ? oOwnPolicy.coverageTypes : ClaimStore.COVERAGE_TYPES;
                oForm.claimTypeOptions = this._buildSelectOptions(aCoverage, {
                    Medical: "Medical", Opto: "Opto", Dental: "Dental"
                });

                this._setInitialStates(oForm);
                this.getView().setModel(new JSONModel(oForm), "form");
                this.getView().setModel(new JSONModel({
                    items: [],
                    benefitTypeOptions: this._buildSelectOptions(ALL_BENEFITS, null),
                    totalAmount: "0.00"
                }), "claimItems");
                this.getView().setModel(new JSONModel({
                    declarationChecked: false,
                    canConfirm: false
                }), "confirm");

                if (oOwnPolicy) {
                    this._updateCoverageHint(oOwnPolicy);
                }
            },

            _setInitialStates: function (oForm) {
                [
                    "policy", "firstName", "lastName", "claimDate", "gender", "dob", "claimType",
                    "incidentDate", "providerId", "providerName", "providerType", "providerPhone",
                    "providerEmail"
                ].forEach(function (sKey) {
                    oForm[sKey + "State"] = "None";
                });
            },

            _buildSelectOptions: function (aKeys, mTexts) {
                var aOptions = [{
                    key: "PLACEHOLDER",
                    text: "Select",
                    enabled: false
                }];
                aKeys.forEach(function (sKey) {
                    aOptions.push({
                        key: sKey,
                        text: mTexts && mTexts[sKey] ? mTexts[sKey] : sKey,
                        enabled: true
                    });
                });
                return aOptions;
            },

            _getBenefitOptions: function (sClaimType) {
                var aBenefits = BENEFIT_OPTIONS[sClaimType] || ALL_BENEFITS;
                return this._buildSelectOptions(aBenefits, {
                    Inpatient: "Inpatient",
                    Outpatient: "Outpatient",
                    Dental: "Dental",
                    Pharmacy: "Pharmacy"
                });
            },

            _updateCoverageHint: function (oPolicy) {
                var oFormModel = this.getView().getModel("form");
                if (!oPolicy) {
                    oFormModel.setProperty("/hasCoverageHint", false);
                    oFormModel.setProperty("/coverageHint", "");
                    return;
                }
                var iUsed = ClaimStore.getTotalClaimedForPolicy(oPolicy.policyNumber);
                var iRemaining = Math.max(0, oPolicy.sumInsured - iUsed);
                oFormModel.setProperty("/hasCoverageHint", true);
                oFormModel.setProperty("/coverageHint",
                    "Policy " + oPolicy.policyNumber + " · Covered benefits: " +
                    oPolicy.coverageTypes.join(", ") + " · Sum Insured: ₹ " +
                    formatter.formatCurrency(oPolicy.sumInsured) + " · Remaining: ₹ " +
                    formatter.formatCurrency(iRemaining) + " · Valid until " +
                    formatter.formatDate(oPolicy.validUntil));
            },

            // -----------------------------------------------------------------
            // DATE & VALUE HELPERS
            // -----------------------------------------------------------------

            _isValidDate: function (sValue) {
                if (!sValue || !/^\d{4}-\d{2}-\d{2}$/.test(sValue)) {
                    return false;
                }
                var aParts = sValue.split("-");
                var iYear = Number(aParts[0]);
                var iMonth = Number(aParts[1]);
                var iDay = Number(aParts[2]);
                var oDate = new Date(Date.UTC(iYear, iMonth - 1, iDay));
                return oDate.getUTCFullYear() === iYear &&
                    oDate.getUTCMonth() === iMonth - 1 &&
                    oDate.getUTCDate() === iDay;
            },

            _ageOnDate: function (sDob, sOnDate) {
                var aDob = sDob.split("-");
                var aOn = sOnDate.split("-");
                var iAge = Number(aOn[0]) - Number(aDob[0]);
                if (Number(aOn[1]) < Number(aDob[1]) ||
                    (Number(aOn[1]) === Number(aDob[1]) && Number(aOn[2]) < Number(aDob[2]))) {
                    iAge -= 1;
                }
                return iAge;
            },

            _clean: function (sValue) {
                return String(sValue === null || sValue === undefined ? "" : sValue).trim();
            },

            _setControlState: function (oControl, oResult, sName) {
                if (!oControl || !oControl.setValueState) {
                    return;
                }
                if (oResult.missing || oResult.error) {
                    oControl.setValueState("Error");
                    oControl.setValueStateText(oResult.error || "Please enter " + sName + ".");
                } else {
                    oControl.setValueState("None");
                    oControl.setValueStateText("");
                }
            },

            _setFormState: function (sKey, oResult, sName, bForce) {
                var oFormModel = this.getView().getModel("form");
                var sStateProperty = "/" + sKey + "State";
                if (!bForce && !this._bValidationStarted && oResult.missing && !oResult.error) {
                    oFormModel.setProperty(sStateProperty, "None");
                    return oResult;
                }
                var sState = oResult.missing || oResult.error ? "Error" : "None";
                oFormModel.setProperty(sStateProperty, sState);
                this._setControlState(this.byId(sKey), oResult, sName);
                return oResult;
            },

            _getValue: function (sId) {
                var oControl = this.byId(sId);
                if (!oControl) {
                    return "";
                }
                if (oControl.getSelectedKey) {
                    return oControl.getSelectedKey();
                }
                return oControl.getValue ? oControl.getValue() : "";
            },

            // -----------------------------------------------------------------
            // STATIC FIELD VALIDATION
            // -----------------------------------------------------------------

            _validateStaticField: function (sId, sValue, bForce) {
                var oResult = { missing: false, error: "" };
                var sVal = this._clean(sValue);
                var oFormModel = this.getView().getModel("form");
                var sPolicy = this._clean(oFormModel.getProperty("/policy"));
                var oPolicy = this._findPolicy(sPolicy);
                var sProviderId = this._clean(oFormModel.getProperty("/providerId"));
                var oProvider = this._findProvider(sProviderId);
                var sToday = ClaimStore.todayISO();
                var sIncidentDate = this._clean(oFormModel.getProperty("/incidentDate"));
                var sClaimDate = this._clean(oFormModel.getProperty("/claimDate"));

                var mNames = {
                    policy: "Policy Number", firstName: "First Name", lastName: "Last Name",
                    claimDate: "Claim Date", gender: "Gender", dob: "Date of Birth",
                    claimType: "Claim Type", incidentDate: "Incident Date",
                    providerId: "Service Provider ID", providerName: "Service Provider Name",
                    providerType: "Provider Type", providerPhone: "Contact Number",
                    providerEmail: "Email Address"
                };

                if (sId === "gender" || sId === "claimType" || sId === "providerType") {
                    if (!sVal || sVal === "PLACEHOLDER") {
                        oResult.missing = true;
                    }
                } else if (!sVal) {
                    oResult.missing = true;
                } else {
                    switch (sId) {
                    case "policy":
                        if (!/^(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9-]{6,20}$/.test(sVal)) {
                            oResult.error = "Policy Number must be 6-20 alphanumeric characters (letters and digits), with no special characters except hyphen.";
                        } else if (!oPolicy) {
                            oResult.error = "Policy Number is not registered. Please select a valid policy from the list.";
                        } else if (oPolicy.status !== "Active") {
                            oResult.error = "Policy " + sVal.toUpperCase() + " is " + oPolicy.status +
                                " and cannot be used to raise a claim.";
                        }
                        break;

                    case "firstName":
                    case "lastName":
                        if (!/^[A-Za-z][A-Za-z\s'-]{1,59}$/.test(sVal)) {
                            oResult.error = mNames[sId] + " must start with a letter and contain only letters, spaces, hyphen or apostrophe (2-60 characters).";
                        } else if (oPolicy && oPolicy[sId].toLowerCase() !== sVal.toLowerCase()) {
                            oResult.error = mNames[sId] + " does not match the policy holder registered on " + oPolicy.policyNumber + " (" + oPolicy[sId] + ").";
                        }
                        break;

                    case "gender":
                        if (oPolicy && oPolicy.gender !== sVal) {
                            oResult.error = "Gender does not match the policy record (" + oPolicy.gender + ").";
                        }
                        break;

                    case "dob":
                        if (!this._isValidDate(sVal)) {
                            oResult.error = "Date of Birth must be a valid date (YYYY-MM-DD).";
                        } else if (sVal >= sToday) {
                            oResult.error = "Date of Birth must be in the past.";
                        } else if (this._ageOnDate(sVal, sIncidentDate && this._isValidDate(sIncidentDate) ? sIncidentDate : sToday) < 18) {
                            oResult.error = "Policy holder must be at least 18 years old at the time of the incident.";
                        } else if (this._ageOnDate(sVal, sToday) > 120) {
                            oResult.error = "Please enter a valid Date of Birth.";
                        } else if (oPolicy && oPolicy.dob !== sVal) {
                            oResult.error = "Date of Birth does not match the policy record (" +
                                formatter.formatDate(oPolicy.dob) + ").";
                        }
                        break;

                    case "incidentDate":
                        if (!this._isValidDate(sVal)) {
                            oResult.error = "Incident Date must be a valid date (YYYY-MM-DD).";
                        } else if (sVal > sToday) {
                            oResult.error = "Incident Date cannot be in the future.";
                        } else if (sClaimDate && this._isValidDate(sClaimDate) && sVal > sClaimDate) {
                            oResult.error = "Incident Date cannot be after the Claim Date.";
                        } else if (oPolicy && (sVal < oPolicy.validFrom || sVal > oPolicy.validUntil)) {
                            oResult.error = "Incident Date must be within policy validity (" +
                                formatter.formatDate(oPolicy.validFrom) + " to " +
                                formatter.formatDate(oPolicy.validUntil) + ").";
                        }
                        break;

                    case "claimDate":
                        if (!this._isValidDate(sVal)) {
                            oResult.error = "Claim Date must be a valid date (YYYY-MM-DD).";
                        } else if (sVal > sToday) {
                            oResult.error = "Claim Date cannot be in the future.";
                        } else if (sIncidentDate && this._isValidDate(sIncidentDate) && sVal < sIncidentDate) {
                            oResult.error = "Claim Date cannot be earlier than the Incident Date.";
                        } else if (oPolicy && sVal < oPolicy.validFrom) {
                            oResult.error = "Claim Date cannot be before the policy start date.";
                        }
                        break;

                    case "claimType":
                        if (oPolicy && oPolicy.coverageTypes.indexOf(sVal) === -1) {
                            oResult.error = "Claim Type is not covered under " + oPolicy.policyNumber +
                                ". Allowed: " + oPolicy.coverageTypes.join(", ") + ".";
                        } else if (ClaimStore.COVERAGE_TYPES.indexOf(sVal) === -1) {
                            oResult.error = "Please select a valid Claim Type.";
                        }
                        break;

                    case "providerId":
                        if (!/^[A-Za-z]{2,5}[0-9]{3,8}$/.test(sVal)) {
                            oResult.error = "Service Provider ID must be 2-5 letters followed by 3-8 digits (e.g. PRV1001).";
                        } else if (!oProvider) {
                            oResult.error = "Service Provider ID is not registered with the insurer. Please select from the list.";
                        }
                        break;

                    case "providerName":
                        if (!/^[A-Za-z][A-Za-z0-9\s.,&'/()-]{2,99}$/.test(sVal)) {
                            oResult.error = "Service Provider Name must be 3-100 characters with letters, numbers and basic punctuation.";
                        } else if (oProvider && oProvider.name.toLowerCase() !== sVal.toLowerCase()) {
                            oResult.error = "Provider Name does not match the registered name for " + oProvider.providerId + " (" + oProvider.name + ").";
                        }
                        break;

                    case "providerType":
                        if (["Hospital", "Clinic", "Diagnostic", "Pharmacy"].indexOf(sVal) === -1) {
                            oResult.error = "Please select a valid Provider Type.";
                        } else if (oProvider && oProvider.providerType !== sVal) {
                            oResult.error = "Provider Type does not match the registered type for " + oProvider.providerId + " (" + oProvider.providerType + ").";
                        }
                        break;

                    case "providerPhone":
                        if (!/^(?:[6-9][0-9]{9}|0[0-9]{2,4}[0-9]{6,8})$/.test(sVal)) {
                            oResult.error = "Contact Number must be a valid 10-digit mobile number or an STD landline number (e.g. 04023456789).";
                        } else if (oProvider && oProvider.phone !== sVal) {
                            oResult.error = "Contact Number does not match the registered number for " + oProvider.providerId + ".";
                        }
                        break;

                    case "providerEmail":
                        if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(sVal)) {
                            oResult.error = "Please enter a valid Email Address (e.g. name@domain.com).";
                        } else if (oProvider && oProvider.email.toLowerCase() !== sVal.toLowerCase()) {
                            oResult.error = "Email Address does not match the registered email for " + oProvider.providerId + ".";
                        }
                        break;
                    }
                }

                return this._setFormState(sId, oResult, mNames[sId], bForce);
            },

            _findPolicy: function (sPolicyNumber) {
                var aPolicies = ClaimStore.getPolicies();
                var sUpper = sPolicyNumber.toUpperCase();
                for (var i = 0; i < aPolicies.length; i++) {
                    if (aPolicies[i].policyNumber.toUpperCase() === sUpper) {
                        return aPolicies[i];
                    }
                }
                return null;
            },

            _findProvider: function (sProviderId) {
                var aProviders = ClaimStore.getProviders();
                var sUpper = sProviderId.toUpperCase();
                for (var i = 0; i < aProviders.length; i++) {
                    if (aProviders[i].providerId.toUpperCase() === sUpper) {
                        return aProviders[i];
                    }
                }
                return null;
            },

            // -----------------------------------------------------------------
            // FIELD CHANGE HANDLERS & AUTO-FILL
            // -----------------------------------------------------------------

            onFieldChange: function (oEvent) {
                var oControl = oEvent.getSource();
                var sId = oControl.getId().split("--").pop();
                var oFormModel = this.getView().getModel("form");

                if (sId === "policy") {
                    var oPolicy = this._findPolicy(this._clean(oControl.getValue()));
                    if (oPolicy) {
                        oFormModel.setProperty("/policy", oPolicy.policyNumber);
                        oFormModel.setProperty("/firstName", oPolicy.firstName);
                        oFormModel.setProperty("/lastName", oPolicy.lastName);
                        oFormModel.setProperty("/gender", oPolicy.gender);
                        oFormModel.setProperty("/dob", oPolicy.dob);
                        oFormModel.setProperty("/claimTypeOptions",
                            this._buildSelectOptions(oPolicy.coverageTypes, {
                                Medical: "Medical", Opto: "Opto", Dental: "Dental"
                            }));
                        if (oFormModel.getProperty("/claimType") === "PLACEHOLDER" ||
                            oPolicy.coverageTypes.indexOf(oFormModel.getProperty("/claimType")) === -1) {
                            oFormModel.setProperty("/claimType", "PLACEHOLDER");
                        }
                        this._updateCoverageHint(oPolicy);
                        this._updateBenefitOptions();
                    } else {
                        oFormModel.setProperty("/hasCoverageHint", false);
                        oFormModel.setProperty("/claimTypeOptions",
                            this._buildSelectOptions(ClaimStore.COVERAGE_TYPES, {
                                Medical: "Medical", Opto: "Opto", Dental: "Dental"
                            }));
                    }
                }

                if (sId === "claimType") {
                    this._updateBenefitOptions();
                }

                this._validateStaticField(sId, this._getValue(sId), false);

                // Re-check dependent fields once validation has begun
                if (this._bValidationStarted) {
                    var aDependent = {
                        policy: ["firstName", "lastName", "gender", "dob", "claimType", "incidentDate", "claimDate"],
                        incidentDate: ["claimDate", "dob"],
                        claimDate: ["incidentDate"],
                        dob: ["incidentDate"]
                    }[sId] || [];
                    aDependent.forEach(function (sDependentId) {
                        this._validateStaticField(sDependentId, this._getValue(sDependentId), false);
                    }, this);
                }
            },

            onPolicySuggestion: function (oEvent) {
                var oItem = oEvent.getParameter("selectedItem");
                if (oItem) {
                    this.byId("policy").setValue(oItem.getKey());
                    this._applyPolicySelection(oItem.getKey());
                }
            },

            _applyPolicySelection: function (sPolicyNumber) {
                var oPolicy = this._findPolicy(sPolicyNumber);
                var oFormModel = this.getView().getModel("form");
                if (!oPolicy) {
                    return;
                }
                oFormModel.setProperty("/policy", oPolicy.policyNumber);
                oFormModel.setProperty("/firstName", oPolicy.firstName);
                oFormModel.setProperty("/lastName", oPolicy.lastName);
                oFormModel.setProperty("/gender", oPolicy.gender);
                oFormModel.setProperty("/dob", oPolicy.dob);
                oFormModel.setProperty("/claimTypeOptions",
                    this._buildSelectOptions(oPolicy.coverageTypes, {
                        Medical: "Medical", Opto: "Opto", Dental: "Dental"
                    }));
                oFormModel.setProperty("/claimType", "PLACEHOLDER");
                this._updateCoverageHint(oPolicy);
                this._updateBenefitOptions();
                ["policy", "firstName", "lastName", "gender", "dob", "claimType"].forEach(function (sKey) {
                    this._setFormState(sKey, { missing: false, error: "" }, "", false);
                }, this);

                if (this._bValidationStarted) {
                    ["incidentDate", "claimDate"].forEach(function (sKey) {
                        this._validateStaticField(sKey, this._getValue(sKey), false);
                    }, this);
                }
            },

            onProviderSuggestion: function (oEvent) {
                var oItem = oEvent.getParameter("selectedItem");
                if (oItem) {
                    this._applyProviderSelection(oItem.getKey());
                }
            },

            _applyProviderSelection: function (sProviderId) {
                var oProvider = this._findProvider(sProviderId);
                var oFormModel = this.getView().getModel("form");
                if (!oProvider) {
                    return;
                }
                oFormModel.setProperty("/providerId", oProvider.providerId);
                oFormModel.setProperty("/providerName", oProvider.name);
                oFormModel.setProperty("/providerType", oProvider.providerType);
                oFormModel.setProperty("/providerPhone", oProvider.phone);
                oFormModel.setProperty("/providerEmail", oProvider.email);
                ["providerId", "providerName", "providerType", "providerPhone", "providerEmail"].forEach(function (sKey) {
                    this._setFormState(sKey, { missing: false, error: "" }, "", false);
                }, this);
            },

            _updateBenefitOptions: function () {
                var oFormModel = this.getView().getModel("form");
                var sClaimType = oFormModel.getProperty("/claimType");
                var aOptions = this._getBenefitOptions(sClaimType);
                var aAllowed = aOptions.filter(function (oOpt) {
                    return oOpt.key !== "PLACEHOLDER";
                }).map(function (oOpt) {
                    return oOpt.key;
                });

                var oItemModel = this.getView().getModel("claimItems");
                oItemModel.setProperty("/benefitTypeOptions", aOptions);
                var aItems = oItemModel.getProperty("/items");
                aItems.forEach(function (oItem) {
                    if (oItem.benefitType !== "PLACEHOLDER" && aAllowed.indexOf(oItem.benefitType) === -1) {
                        oItem.benefitType = "PLACEHOLDER";
                        oItem.benefitTypeState = "Error";
                    }
                });
                oItemModel.setProperty("/items", aItems);
            },

            // -----------------------------------------------------------------
            // CLAIM ITEM MANAGEMENT & VALIDATION
            // -----------------------------------------------------------------

            onAddItem: function () {
                var oModel = this.getView().getModel("claimItems");
                var aItems = oModel.getProperty("/items");
                if (aItems.length >= MAX_ITEMS) {
                    MessageBox.warning("A claim can contain a maximum of " + MAX_ITEMS + " line items.");
                    return;
                }
                aItems.push({
                    service: "", serviceDate: "", icdCode: "", benefitType: "PLACEHOLDER",
                    qty: "", billedAmount: "",
                    serviceState: "None", serviceDateState: "None", icdCodeState: "None",
                    benefitTypeState: "None", qtyState: "None", billedAmountState: "None"
                });
                oModel.setProperty("/items", aItems);
                MessageToast.show("New claim item added");
            },

            onDeleteClaimItem: function (oEvent) {
                var oContext = oEvent.getSource().getBindingContext("claimItems");
                if (!oContext) {
                    return;
                }
                var iIndex = parseInt(oContext.getPath().split("/").pop(), 10);
                var oModel = this.getView().getModel("claimItems");
                var aItems = oModel.getProperty("/items");
                aItems.splice(iIndex, 1);
                oModel.setProperty("/items", aItems);
                this._updateTotal();
                MessageToast.show("Claim item deleted");
            },

            _validateItemValue: function (sProperty, sRawValue, oContextData) {
                var sVal = this._clean(sRawValue);
                var oResult = { missing: false, error: "" };
                var oFormModel = this.getView().getModel("form");
                var sPolicyNumber = this._clean(oFormModel.getProperty("/policy"));
                var oPolicy = this._findPolicy(sPolicyNumber);
                var sClaimType = oFormModel.getProperty("/claimType");
                var sIncidentDate = this._clean(oFormModel.getProperty("/incidentDate"));
                var sClaimDate = this._clean(oFormModel.getProperty("/claimDate"));
                var sToday = ClaimStore.todayISO();
                var mNames = {
                    service: "Service / Treatment", serviceDate: "Service Date",
                    icdCode: "ICD Code", benefitType: "Benefit Type",
                    qty: "Unit", billedAmount: "Billed Amount"
                };

                if (sProperty === "benefitType") {
                    if (!sVal || sVal === "PLACEHOLDER") {
                        oResult.missing = true;
                    } else {
                        var aAllowed = (BENEFIT_OPTIONS[sClaimType] || ALL_BENEFITS);
                        if (aAllowed.indexOf(sVal) === -1) {
                            oResult.error = "Benefit Type '" + sVal + "' is not allowed for " +
                                (sClaimType === "PLACEHOLDER" ? "this claim" : sClaimType + " claims") +
                                ". Allowed: " + aAllowed.join(", ") + ".";
                        }
                    }
                    return oResult;
                }

                if (!sVal) {
                    oResult.missing = true;
                    return oResult;
                }

                switch (sProperty) {
                case "service":
                    if (!/^[A-Za-z][A-Za-z0-9\s/()&.-]{2,99}$/.test(sVal)) {
                        oResult.error = "Service / Treatment must be 3-100 characters, start with a letter, and contain only letters, digits, spaces, / ( ) & . -";
                    }
                    break;

                case "serviceDate":
                    if (!this._isValidDate(sVal)) {
                        oResult.error = "Service Date must be a valid date (YYYY-MM-DD).";
                    } else if (sVal > sToday) {
                        oResult.error = "Service Date cannot be in the future.";
                    } else if (sIncidentDate && this._isValidDate(sIncidentDate) && sVal < sIncidentDate) {
                        oResult.error = "Service Date cannot be earlier than the Incident Date.";
                    } else if (sClaimDate && this._isValidDate(sClaimDate) && sVal > sClaimDate) {
                        oResult.error = "Service Date cannot be later than the Claim Date.";
                    } else if (oPolicy && (sVal < oPolicy.validFrom || sVal > oPolicy.validUntil)) {
                        oResult.error = "Service Date must be within policy validity (" +
                            formatter.formatDate(oPolicy.validFrom) + " to " +
                            formatter.formatDate(oPolicy.validUntil) + ").";
                    }
                    break;

                case "icdCode":
                    if (!/^[A-Z][0-9]{2,3}(?:\.[0-9A-Z]{1,4})?$/.test(sVal.toUpperCase())) {
                        oResult.error = "ICD Code must follow ICD-10 format (e.g. K219 or K21.9).";
                    }
                    break;

                case "qty":
                    if (!/^[1-9][0-9]?$/.test(sVal)) {
                        oResult.error = "Unit must be a whole number between 1 and 99.";
                    }
                    break;

                case "billedAmount":
                    if (!/^[1-9][0-9]*(?:\.[0-9]{1,2})?$/.test(sVal)) {
                        oResult.error = "Billed Amount must be greater than zero (up to 2 decimal places).";
                    } else if (Number(sVal) > MAX_ITEM_AMOUNT) {
                        oResult.error = "Billed Amount per item cannot exceed ₹ " +
                            formatter.formatCurrency(MAX_ITEM_AMOUNT) + ".";
                    }
                    break;
                }

                return oResult;
            },

            _validateItemField: function (oControl) {
                var oContext = oControl.getBindingContext("claimItems");
                if (!oContext) {
                    return { missing: false, error: "" };
                }
                var sPath = oContext.getPath();
                var oValueBinding = oControl.getBinding("value");
                var oSelectedBinding = oControl.getBinding("selectedKey");
                var sProperty = oSelectedBinding ? "benefitType" :
                    (oValueBinding ? oValueBinding.getPath().split("/").pop() : "");
                var oModel = this.getView().getModel("claimItems");
                var oItem = oModel.getProperty(sPath);

                var sValue = oSelectedBinding ? oControl.getSelectedKey() : oControl.getValue();
                var oResult = this._validateItemValue(sProperty, sValue, oItem);

                oItem[sProperty] = sValue;
                oItem[sProperty + "State"] = oResult.missing || oResult.error ? "Error" : "None";
                oModel.setProperty(sPath, oItem);

                this._setControlState(oControl, oResult, sProperty);
                this._updateTotal();
                return oResult;
            },

            onItemFieldChange: function (oEvent) {
                this._validateItemField(oEvent.getSource());
            },

            _updateTotal: function () {
                var oModel = this.getView().getModel("claimItems");
                var aItems = oModel.getProperty("/items");
                var iTotal = aItems.reduce(function (iSum, oItem) {
                    var iAmount = Number(oItem.billedAmount);
                    return iSum + (isNaN(iAmount) || iAmount < 0 ? 0 : iAmount);
                }, 0);
                oModel.setProperty("/totalAmount", formatter.formatCurrency(iTotal));
            },

            // -----------------------------------------------------------------
            // CLEAR FORM
            // -----------------------------------------------------------------

            onClear: function () {
                this._bValidationStarted = false;
                this._oPendingClaimData = null;

                var oAppModel = this.getOwnerComponent().getModel("app");
                var oUser = ClaimStore.getUserByEmail(oAppModel.getProperty("/userEmail"));
                var bPolicyHolder = oUser && oUser.role === "POLICY_HOLDER";
                var bProvider = oUser && oUser.role === "SERVICE_PROVIDER";
                var oOwnPolicy = bPolicyHolder ? ClaimStore.getPolicy(oUser.entityId) : null;
                var oOwnProvider = bProvider ? ClaimStore.getProvider(oUser.entityId) : null;
                var aCoverage = oOwnPolicy ? oOwnPolicy.coverageTypes : ClaimStore.COVERAGE_TYPES;

                var oFormModel = this.getView().getModel("form");
                var oFormData = {
                    policy: oOwnPolicy ? oOwnPolicy.policyNumber : "",
                    firstName: oOwnPolicy ? oOwnPolicy.firstName : "",
                    lastName: oOwnPolicy ? oOwnPolicy.lastName : "",
                    claimDate: ClaimStore.todayISO(),
                    gender: oOwnPolicy ? oOwnPolicy.gender : "PLACEHOLDER",
                    dob: oOwnPolicy ? oOwnPolicy.dob : "",
                    claimType: "PLACEHOLDER",
                    incidentDate: "",
                    providerId: oOwnProvider ? oOwnProvider.providerId : "",
                    providerName: oOwnProvider ? oOwnProvider.name : "",
                    providerType: oOwnProvider ? oOwnProvider.providerType : "PLACEHOLDER",
                    providerPhone: oOwnProvider ? oOwnProvider.phone : "",
                    providerEmail: oOwnProvider ? oOwnProvider.email : "",
                    claimTypeOptions: this._buildSelectOptions(aCoverage, {
                        Medical: "Medical", Opto: "Opto", Dental: "Dental"
                    })
                };
                this._setInitialStates(oFormData);
                oFormModel.setData(oFormData, true);

                var oItemModel = this.getView().getModel("claimItems");
                oItemModel.setProperty("/items", []);
                oItemModel.setProperty("/benefitTypeOptions", this._buildSelectOptions(ALL_BENEFITS, null));
                oItemModel.setProperty("/totalAmount", "0.00");

                this.getView().getModel("confirm").setData({
                    declarationChecked: false, canConfirm: false
                });

                Object.keys(oFormData).forEach(function (sKey) {
                    if (/State$/.test(sKey)) {
                        var oControl = this.byId(sKey.replace(/State$/, ""));
                        if (oControl) {
                            oControl.setValueState("None");
                            oControl.setValueStateText("");
                        }
                    }
                }, this);

                if (oOwnPolicy) {
                    this._updateCoverageHint(oOwnPolicy);
                }
            },

            // -----------------------------------------------------------------
            // SUBMIT & CONFIRMATION
            // -----------------------------------------------------------------

            onSubmit: function () {
                this._bValidationStarted = true;
                var oFormModel = this.getView().getModel("form");
                var aMissing = [];
                var aInvalid = [];
                var aStaticFields = [
                    { id: "policy", name: "Policy Number" },
                    { id: "firstName", name: "First Name" },
                    { id: "lastName", name: "Last Name" },
                    { id: "claimDate", name: "Claim Date" },
                    { id: "gender", name: "Gender" },
                    { id: "dob", name: "Date of Birth" },
                    { id: "claimType", name: "Claim Type" },
                    { id: "incidentDate", name: "Incident Date" },
                    { id: "providerId", name: "Service Provider ID" },
                    { id: "providerName", name: "Service Provider Name" },
                    { id: "providerType", name: "Provider Type" },
                    { id: "providerPhone", name: "Contact Number" },
                    { id: "providerEmail", name: "Email Address" }
                ];

                aStaticFields.forEach(function (oField) {
                    var oResult = this._validateStaticField(oField.id, this._getValue(oField.id), true);
                    if (oResult.missing) {
                        aMissing.push(oField.name);
                    }
                    if (oResult.error) {
                        aInvalid.push(oField.name + ": " + oResult.error);
                    }
                }, this);

                // ITEMS VALIDATION
                var oItemModel = this.getView().getModel("claimItems");
                var aItems = oItemModel.getProperty("/items");
                var aItemFields = [
                    { key: "service", name: "Service / Treatment" },
                    { key: "serviceDate", name: "Service Date" },
                    { key: "icdCode", name: "ICD Code" },
                    { key: "benefitType", name: "Benefit Type" },
                    { key: "qty", name: "Unit" },
                    { key: "billedAmount", name: "Billed Amount" }
                ];

                if (aItems.length === 0) {
                    aMissing.push("At least one Claim Item");
                } else if (aItems.length > MAX_ITEMS) {
                    aInvalid.push("A claim cannot contain more than " + MAX_ITEMS + " items.");
                }

                var mSeenItems = {};
                aItems.forEach(function (oItem, iIndex) {
                    aItemFields.forEach(function (oField) {
                        var oResult = this._validateItemValue(oField.key, oItem[oField.key], oItem);
                        oItem[oField.key + "State"] = oResult.missing || oResult.error ? "Error" : "None";
                        if (oResult.missing) {
                            aMissing.push("Item " + (iIndex + 1) + " - " + oField.name);
                        }
                        if (oResult.error) {
                            aInvalid.push("Item " + (iIndex + 1) + " - " + oField.name + ": " + oResult.error);
                        }
                    }, this);

                    if (oItem.service && oItem.serviceDate && oItem.icdCode) {
                        var sKey = String(oItem.service).trim().toLowerCase() + "|" +
                            oItem.serviceDate + "|" + String(oItem.icdCode).trim().toUpperCase();
                        if (mSeenItems[sKey]) {
                            oItem.serviceState = "Error";
                            aInvalid.push("Item " + (iIndex + 1) +
                                " duplicates Item " + mSeenItems[sKey] +
                                " (same service, date and ICD code).");
                        } else {
                            mSeenItems[sKey] = iIndex + 1;
                        }
                    }
                }, this);

                oItemModel.setProperty("/items", aItems);
                this._updateTotal();

                // COVERAGE LIMIT CHECK
                var sPolicyNumber = this._clean(oFormModel.getProperty("/policy"));
                var oPolicy = this._findPolicy(sPolicyNumber);
                if (oPolicy) {
                    var iTotal = aItems.reduce(function (iSum, oItem) {
                        var iAmount = Number(oItem.billedAmount);
                        return iSum + (isNaN(iAmount) || iAmount < 0 ? 0 : iAmount);
                    }, 0);
                    var iUsed = ClaimStore.getTotalClaimedForPolicy(oPolicy.policyNumber);
                    var iRemaining = oPolicy.sumInsured - iUsed;
                    if (iTotal > iRemaining) {
                        aInvalid.push("Total claimed amount (₹ " + formatter.formatCurrency(iTotal) +
                            ") exceeds the remaining policy coverage of ₹ " +
                            formatter.formatCurrency(Math.max(0, iRemaining)) + ".");
                    }
                }

                if (aMissing.length || aInvalid.length) {
                    var sMessage = "";
                    if (aInvalid.length === 0 && aMissing.length > 0 && this._hasAnyValueEntered()) {
                        sMessage = "Please fill in the following required fields:\n\n" + aMissing.join("\n");
                    } else if (aInvalid.length === 0) {
                        MessageBox.warning("Please fill in all the required details.", {
                            title: "Required Fields Missing"
                        });
                        return;
                    } else {
                        sMessage = "Please correct the following:\n\n" +
                            aInvalid.concat(aMissing).join("\n");
                    }
                    MessageBox.warning(sMessage, { title: "Validation Errors" });
                    return;
                }

                // BUILD PENDING CLAIM & SHOW CONFIRMATION POPUP
                this._oPendingClaimData = {
                    policy: sPolicyNumber.toUpperCase(),
                    firstName: this._clean(oFormModel.getProperty("/firstName")),
                    lastName: this._clean(oFormModel.getProperty("/lastName")),
                    claimDate: oFormModel.getProperty("/claimDate"),
                    gender: oFormModel.getProperty("/gender"),
                    dob: oFormModel.getProperty("/dob"),
                    claimType: oFormModel.getProperty("/claimType"),
                    incidentDate: oFormModel.getProperty("/incidentDate"),
                    providerId: this._clean(oFormModel.getProperty("/providerId")).toUpperCase(),
                    providerName: this._clean(oFormModel.getProperty("/providerName")),
                    providerType: oFormModel.getProperty("/providerType"),
                    providerPhone: this._clean(oFormModel.getProperty("/providerPhone")),
                    providerEmail: this._clean(oFormModel.getProperty("/providerEmail")).toLowerCase(),
                    items: aItems
                };

                var iTotalAmount = aItems.reduce(function (iSum, oItem) {
                    return iSum + Number(oItem.billedAmount);
                }, 0);

                this.getView().getModel("confirm").setData({
                    policy: this._oPendingClaimData.policy,
                    holderName: this._oPendingClaimData.firstName + " " + this._oPendingClaimData.lastName,
                    claimType: this._oPendingClaimData.claimType,
                    claimDate: this._oPendingClaimData.claimDate,
                    incidentDate: this._oPendingClaimData.incidentDate,
                    providerName: this._oPendingClaimData.providerName + " (" + this._oPendingClaimData.providerId + ")",
                    itemCount: aItems.length,
                    totalAmount: iTotalAmount,
                    declarationChecked: false,
                    canConfirm: false
                });

                this.byId("submitConfirmDialog").open();
            },

            _hasAnyValueEntered: function () {
                var oFormModel = this.getView().getModel("form");
                var bEntered = ["policy", "firstName", "lastName", "dob", "incidentDate",
                    "providerId", "providerName", "providerPhone", "providerEmail"]
                    .some(function (sKey) {
                        return !!this._clean(oFormModel.getProperty("/" + sKey));
                    }, this);
                if (oFormModel.getProperty("/claimType") !== "PLACEHOLDER" ||
                    oFormModel.getProperty("/gender") !== "PLACEHOLDER" ||
                    oFormModel.getProperty("/providerType") !== "PLACEHOLDER") {
                    bEntered = true;
                }
                return bEntered || this.getView().getModel("claimItems").getProperty("/items").length > 0;
            },

            onDeclarationChange: function (oEvent) {
                var bChecked = oEvent.getSource().getSelected();
                this.getView().getModel("confirm").setProperty("/declarationChecked", bChecked);
                this.getView().getModel("confirm").setProperty("/canConfirm", bChecked);
            },

            onCancelSubmit: function () {
                this.byId("submitConfirmDialog").close();
            },

            onConfirmSubmit: function () {
                var oConfirmModel = this.getView().getModel("confirm");
                if (!oConfirmModel.getProperty("/declarationChecked") || !this._oPendingClaimData) {
                    MessageToast.show("Please confirm the declaration before submitting.");
                    return;
                }

                var oClaim = ClaimStore.createClaim(this._oPendingClaimData, this._oUser);
                this.byId("submitConfirmDialog").close();
                this.onClear();

                MessageBox.success("Claim " + oClaim.claimId + " submitted successfully!\n" +
                    "Status: Submitted · Amount: ₹ " + formatter.formatCurrency(oClaim.totalAmount), {
                    title: "Claim Submitted",
                    actions: ["Track Claim", "Create Another"],
                    emphasizedAction: "Track Claim",
                    onClose: function (sAction) {
                        if (sAction === "Track Claim") {
                            this.getOwnerComponent().getRouter()
                                .navTo("ClaimTracker", { claimId: oClaim.claimId });
                        }
                    }.bind(this)
                });
            }

        }
    );
});
