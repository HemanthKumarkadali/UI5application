sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/model/formatter",
    "com/insurance/claimsClaimsManagement/model/RoleConfig"
], function (Controller, JSONModel, MessageBox, ClaimStore, formatter, RoleConfig) {
    "use strict";

    return Controller.extend("com.insurance.claimsClaimsManagement.controller.shared.ClaimTrackingBase", {

        formatter: formatter,

        _getAppModel: function () {
            return this.getOwnerComponent().getModel("app");
        },

        _getCurrentUser: function () {
            return ClaimStore.getUserByEmail(this._getAppModel().getProperty("/userEmail"));
        },

        _getRole: function () {
            return this._getAppModel().getProperty("/role");
        },

        _isAllowedToView: function (oClaim, oUser) {
            if (!oClaim || !oUser) {
                return false;
            }
            if (oUser.role === "INSURANCE_COMPANY") {
                return true;
            }
            if (oUser.role === "SERVICE_PROVIDER") {
                return oClaim.providerId === oUser.entityId;
            }
            if (oUser.role === "POLICY_HOLDER") {
                return oClaim.policyNumber === oUser.entityId;
            }
            return false;
        },

        _loadClaim: function (sClaimId) {
            var oUser = this._getCurrentUser();
            var oClaim = ClaimStore.getClaim(sClaimId);

            if (!this._isAllowedToView(oClaim, oUser)) {
                MessageBox.warning("You are not authorised to view this claim.", {
                    title: "Access Restricted",
                    onClose: function () {
                        this.getOwnerComponent().getRouter()
                            .navTo(RoleConfig.getLandingPage(this._getRole()), {}, true);
                    }.bind(this)
                });
                return null;
            }

            oClaim.canUpdateStatus = this._getAppModel().getProperty("/showStatusUpdate");
            oClaim.statusDescription = formatter.formatStatusDescription(oClaim.status);
            this.getView().setModel(new JSONModel(oClaim), "detail");
            return oClaim;
        },

        formatCurrency: formatter.formatCurrency,
        formatDate: formatter.formatDate,
        formatDateTime: formatter.formatDateTime,
        formatStatusState: formatter.formatStatusState,
        formatStatusIcon: formatter.formatStatusIcon,
        formatCoverage: formatter.formatCoverage,

        formatStepClass: function (sStatus, sCurrentStatus) {
            var oMeta = ClaimStore.STATUS_META[sStatus] || {};
            var oCurrent = ClaimStore.STATUS_META[sCurrentStatus] || {};
            if (oMeta.stage === oCurrent.stage && oMeta.stage > 0) {
                return "claimStepCurrent";
            }
            return "claimStepCompleted";
        },

        onTrackClaim: function (oEvent) {
            var oContext = oEvent.getSource().getBindingContext();
            var sClaimId = oContext ? oContext.getProperty("claimId") :
                this.getView().getModel("detail").getProperty("/claimId");
            if (sClaimId) {
                this.getOwnerComponent().getRouter().navTo("ClaimTracker", { claimId: sClaimId });
            }
        },

        onNavBackToList: function () {
            var sRoute = this._getRole() === "INSURANCE_COMPANY" ? "AllClaims" : "MyClaims";
            this.getOwnerComponent().getRouter().navTo(sRoute);
        }

    });
});
