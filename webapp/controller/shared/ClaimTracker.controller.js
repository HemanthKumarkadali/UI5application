sap.ui.define([
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/controller/shared/ClaimTrackingBase"
], function (MessageBox, MessageToast, ClaimStore, ClaimTrackingBase) {
    "use strict";

    return ClaimTrackingBase.extend("com.insurance.claimsClaimsManagement.controller.shared.ClaimTracker", {

        onInit: function () {
            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("ClaimTracker").attachPatternMatched(this._onRouteMatched, this);
            oRouter.getRoute("ClaimDetails").attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            var sClaimId = oEvent.getParameter("arguments").claimId;
            if (this._loadClaim(sClaimId)) {
                this.byId("newStatusSelect").setSelectedKey(
                    this.getView().getModel("detail").getProperty("/status")
                );
                this.byId("statusRemarksInput").setValue("");
            }
        },

        onUpdateStatus: function () {
            if (!this._getAppModel().getProperty("/showStatusUpdate")) {
                MessageBox.warning("Only insurance company users can update claim status.");
                return;
            }
            var oDetail = this.getView().getModel("detail");
            var sClaimId = oDetail.getProperty("/claimId");
            var sNewStatus = this.byId("newStatusSelect").getSelectedKey();
            var sRemarks = this.byId("statusRemarksInput").getValue().trim();
            var oUser = this._getCurrentUser();

            var oUpdated = ClaimStore.updateClaimStatus(
                sClaimId, sNewStatus, sRemarks, oUser ? oUser.email : "claims.admin@insurance.com"
            );
            if (oUpdated) {
                oUpdated.canUpdateStatus = true;
                oUpdated.statusDescription = this.formatter.formatStatusDescription(oUpdated.status);
                oDetail.setData(oUpdated);
                this.byId("statusRemarksInput").setValue("");
                MessageToast.show("Claim " + sClaimId + " moved to '" + sNewStatus + "'");
            }
        }

    });
});
