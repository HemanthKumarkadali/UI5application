sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/model/formatter"
], function (Controller, JSONModel, Filter, FilterOperator, ClaimStore, formatter) {
    "use strict";

    return Controller.extend(
        "com.insurance.claimsClaimsManagement.controller.insuranceCompany.AllClaims",
        {
            formatter: formatter,
            formatCurrency: formatter.formatCurrency,
            formatDate: formatter.formatDate,
            formatStatusState: formatter.formatStatusState,

            onInit: function () {
                this.getView().setModel(new JSONModel({ total: 0, showing: 0 }), "view");
                this.getView().setModel(new JSONModel({ claims: [] }), "claims");
                this.getOwnerComponent().getRouter()
                    .getRoute("AllClaims")
                    .attachPatternMatched(this._onRouteMatched, this);
                this._loadClaims();
            },

            _onRouteMatched: function () {
                this._loadClaims();
            },

            _loadClaims: function () {
                var aClaims = ClaimStore.getClaims();
                this.getView().getModel("claims").setProperty("/claims", aClaims);
                this.getView().getModel("view").setProperty("/total", aClaims.length);
                this.onClearFilters();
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
                        filters: ["claimId", "firstName", "lastName", "policyNumber", "providerName"]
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

            onTrackClaim: function (oEvent) {
                var oContext = oEvent.getSource().getBindingContext("claims");
                if (oContext) {
                    this.getOwnerComponent().getRouter().navTo("ClaimTracker", {
                        claimId: oContext.getProperty("claimId")
                    });
                }
            },

            onUpdateFinished: function (oEvent) {
                this.getView().getModel("view")
                    .setProperty("/showing", oEvent.getParameter("total"));
            },

            formatAmount: formatter.formatCurrency
        }
    );
});
