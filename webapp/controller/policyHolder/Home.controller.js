sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/model/formatter"
], function (Controller, JSONModel, ClaimStore, formatter) {
    "use strict";

    return Controller.extend("com.insurance.claimsClaimsManagement.controller.policyHolder.Home", {

        formatter: formatter,
        formatCurrency: formatter.formatCurrency,
        formatDate: formatter.formatDate,

        onInit: function () {
            this.getOwnerComponent().getRouter()
                .getRoute("PolicyHome")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function () {
            var oAppModel = this.getOwnerComponent().getModel("app");
            var oUser = ClaimStore.getUserByEmail(oAppModel.getProperty("/userEmail"));
            var oPolicy = oUser ? ClaimStore.getPolicy(oUser.entityId) : null;

            if (oPolicy) {
                var aClaims = ClaimStore.getClaimsByPolicy(oPolicy.policyNumber);
                oPolicy.claimCount = aClaims.length;
                oPolicy.claimedAmount = ClaimStore.getTotalClaimedForPolicy(oPolicy.policyNumber);
                oPolicy.coverageTypes = oPolicy.coverageTypes.map(function (sType) {
                    return { name: sType };
                });
            }

            this.getView().setModel(new JSONModel(oPolicy || {}), "policy");
        },

        formatPolicyState: function (sStatus) {
            return sStatus === "Active" ? "Success" : "Error";
        },

        onCreateClaim: function () {
            this.getOwnerComponent().getRouter().navTo("CreateClaim");
        },

        onTrackClaims: function () {
            this.getOwnerComponent().getRouter().navTo("MyClaims");
        }

    });
});
