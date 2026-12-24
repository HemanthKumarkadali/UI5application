sap.ui.define([
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/controller/shared/ClaimTrackingBase"
], function (JSONModel, Filter, FilterOperator, ClaimStore, ClaimTrackingBase) {
    "use strict";

    return ClaimTrackingBase.extend("com.insurance.claimsClaimsManagement.controller.shared.MyClaims", {

        onInit: function () {
            this._sSelectedClaimId = null;
            this.getView().setModel(new JSONModel({
                pageTitle: "",
                scopeLine: "",
                showDetail: false,
                total: 0,
                showing: 0
            }), "view");
            this.getView().setModel(new JSONModel({ claims: [] }), "claims");

            this.getOwnerComponent().getRouter()
                .getRoute("MyClaims")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function () {
            this._loadClaims();
        },

        _loadClaims: function () {
            var oUser = this._getCurrentUser();
            var oView = this.getView();
            var aClaims = [];
            var sTitle = "My Claims";
            var sScope = "";

            if (!oUser) {
                return;
            }

            if (oUser.role === "SERVICE_PROVIDER") {
                var oProvider = ClaimStore.getProvider(oUser.entityId);
                aClaims = ClaimStore.getClaimsByProvider(oUser.entityId);
                sTitle = "Claims Raised by Me";
                sScope = "Showing claims raised by " + (oProvider ? oProvider.name : oUser.entityId) +
                    " (" + oUser.entityId + ")";
            } else if (oUser.role === "POLICY_HOLDER") {
                var oPolicy = ClaimStore.getPolicy(oUser.entityId);
                aClaims = ClaimStore.getClaimsByPolicy(oUser.entityId);
                sTitle = "My Claims";
                sScope = "Showing claims for policy " + oUser.entityId +
                    (oPolicy ? " · Coverage: " + oPolicy.coverageTypes.join(", ") : "");
            }

            oView.getModel("claims").setProperty("/claims", aClaims);
            oView.getModel("view").setProperty("/pageTitle", sTitle);
            oView.getModel("view").setProperty("/scopeLine", sScope);
            oView.getModel("view").setProperty("/total", aClaims.length);

            if (this._sSelectedClaimId) {
                var oFresh = this._loadClaim(this._sSelectedClaimId);
                if (!oFresh) {
                    this._sSelectedClaimId = null;
                    oView.getModel("view").setProperty("/showDetail", false);
                }
            }

            this.onClearFilters();
        },

        onSelectClaim: function (oEvent) {
            var oContext = oEvent.getSource().getBindingContext("claims");
            if (!oContext) {
                return;
            }
            var sClaimId = oContext.getProperty("claimId");
            if (!this._loadClaim(sClaimId)) {
                return;
            }
            this._sSelectedClaimId = sClaimId;
            this.getView().getModel("view").setProperty("/showDetail", true);

            var oPage = this.byId("myClaimsPage");
            var oDetail = this.byId("claimDetailPanel");
            if (oPage && oDetail && oPage.scrollToElement) {
                oPage.scrollToElement(oDetail);
            }
        },

        onTrackClaim: function (oEvent) {
            var oSource = oEvent.getSource();
            var oContext = oSource.getBindingContext("claims") || oSource.getBindingContext("detail");
            var sClaimId = oContext ? oContext.getProperty("claimId") : this._sSelectedClaimId;
            if (sClaimId) {
                this.getOwnerComponent().getRouter().navTo("ClaimTracker", { claimId: sClaimId });
            }
        },

        onCloseDetail: function () {
            this._sSelectedClaimId = null;
            this.getView().getModel("view").setProperty("/showDetail", false);
        },

        onSearch: function () {
            this._applyFilters();
        },

        onStatusChange: function () {
            this._applyFilters();
        },

        _applyFilters: function () {
            var sQuery = this.byId("claimSearch").getValue().trim();
            var sStatus = this.byId("statusFilter").getSelectedKey();
            var aFilters = [];

            if (sQuery) {
                aFilters.push(new Filter({
                    filters: ["claimId", "policyNumber", "firstName", "lastName", "providerName", "claimType", "status"]
                        .map(function (sPath) {
                            return new Filter(sPath, FilterOperator.Contains, sQuery);
                        }),
                    and: false
                }));
            }
            if (sStatus !== "All") {
                aFilters.push(new Filter("status", FilterOperator.EQ, sStatus));
            }

            this.byId("claimsTable").getBinding("items").filter(aFilters);
        },

        onClearFilters: function () {
            this.byId("claimSearch").setValue("");
            this.byId("statusFilter").setSelectedKey("All");
            this._applyFilters();
        },

        onRefresh: function () {
            this._loadClaims();
        },

        onUpdateFinished: function (oEvent) {
            this.getView().getModel("view").setProperty("/showing", oEvent.getParameter("total"));
        }

    });
});
