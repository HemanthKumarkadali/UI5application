sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function(Controller) {
    "use strict";

    return Controller.extend(
        "com.insurance.claimsClaimsManagement.controller.serviceProvider.Home", {

            onCreateClaim: function() {
                this.getOwnerComponent()
                    .getRouter()
                    .navTo("CreateClaim");
            },

            onViewMyClaims: function() {
                this.getOwnerComponent()
                    .getRouter()
                    .navTo("MyClaims");
            }

        }
    );
});