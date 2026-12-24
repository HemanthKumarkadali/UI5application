sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/model/formatter"
], function (Controller, JSONModel, MessageBox, MessageToast, ClaimStore, formatter) {
    "use strict";

    return Controller.extend(
        "com.insurance.claimsClaimsManagement.controller.serviceProvider.QueryClaim", {

            formatter: formatter,
            formatCurrency: formatter.formatCurrency,
            formatStatusState: formatter.formatStatusState,
            formatDate: formatter.formatDate,

            onInit: function () {
                this.getView().setModel(new JSONModel({
                    showResult: false,
                    claimId: "",
                    status: "",
                    message: "",
                    holder: "",
                    claimType: "",
                    totalAmount: ""
                }), "query");
            },

            onSearchClaim: function () {
                var sClaimId = this._clean(this.byId("claimIdInput").getValue()).toUpperCase();
                var sExternal = this._clean(this.byId("externalClaimInput").getValue()).toUpperCase();
                var sCertificate = this._clean(this.byId("certificateNoInput").getValue()).toUpperCase();
                var sFrom = this.byId("fromDatePicker").getValue();
                var sTo = this.byId("toDatePicker").getValue();
                var oModel = this.getView().getModel("query");

                if (sFrom && sTo && sFrom > sTo) {
                    MessageBox.warning("From Date cannot be later than To Date.", { title: "Invalid Date Range" });
                    return;
                }
                if (!sClaimId && !sExternal && !sCertificate && !sFrom && !sTo) {
                    MessageBox.warning("Please enter at least one search criterion.", { title: "Search Claim" });
                    return;
                }

                var oAppModel = this.getOwnerComponent().getModel("app");
                var sRole = oAppModel.getProperty("/role");
                var sEntityId = oAppModel.getProperty("/entityId");

                var aClaims = ClaimStore.getClaims().filter(function (oClaim) {
                    if (sRole === "SERVICE_PROVIDER" && oClaim.providerId !== sEntityId) {
                        return false;
                    }
                    return true;
                });

                var aMatches = aClaims.filter(function (oClaim) {
                    if (sClaimId && oClaim.claimId.toUpperCase() !== sClaimId) {
                        return false;
                    }
                    if (sExternal && oClaim.policyNumber.toUpperCase() !== sExternal &&
                        oClaim.claimId.toUpperCase() !== sExternal) {
                        return false;
                    }
                    if (sCertificate) {
                        var sPolicy = sCertificate.indexOf("CERT") === 0 ?
                            sCertificate.replace(/^CERT/, "POL") : sCertificate;
                        if (oClaim.policyNumber.toUpperCase() !== sPolicy) {
                            return false;
                        }
                    }
                    if (sFrom && oClaim.claimDate < sFrom) {
                        return false;
                    }
                    if (sTo && oClaim.claimDate > sTo) {
                        return false;
                    }
                    return true;
                });

                if (!aMatches.length) {
                    oModel.setProperty("/showResult", false);
                    MessageToast.show("No claim found for the entered criteria");
                    return;
                }

                var oClaim = aMatches[0];
                oModel.setData({
                    showResult: true,
                    claimId: oClaim.claimId,
                    status: oClaim.status,
                    message: oClaim.remarks + (aMatches.length > 1 ?
                        " (" + aMatches.length + " claims matched; showing " + oClaim.claimId + ")" : ""),
                    holder: oClaim.firstName + " " + oClaim.lastName,
                    claimType: oClaim.claimType,
                    totalAmount: formatter.formatCurrency(oClaim.totalAmount)
                });
            },

            onTrackClaim: function () {
                var sClaimId = this.getView().getModel("query").getProperty("/claimId");
                if (sClaimId) {
                    this.getOwnerComponent().getRouter().navTo("ClaimTracker", { claimId: sClaimId });
                }
            },

            _clean: function (sValue) {
                return String(sValue === null || sValue === undefined ? "" : sValue).trim();
            }

        }
    );
});
