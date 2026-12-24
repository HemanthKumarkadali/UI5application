sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/model/formatter"
], function (Controller, JSONModel, ClaimStore, formatter) {
    "use strict";

    var MONTHS = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"];

    return Controller.extend(
        "com.insurance.claimsClaimsManagement.controller.insuranceCompany.Dashboard", {

            formatter: formatter,
            formatCurrency: formatter.formatCurrency,
            formatDate: formatter.formatDate,
            formatStatusState: formatter.formatStatusState,

            onInit: function () {
                this.getOwnerComponent().getRouter()
                    .getRoute("Dashboard")
                    .attachPatternMatched(this._onRouteMatched, this);
                this._loadDashboard();
            },

            _onRouteMatched: function () {
                this._loadDashboard();
            },

            _loadDashboard: function () {
                var aClaims = ClaimStore.getClaims();
                var iTotal = aClaims.length;
                var iSettled = aClaims.filter(function (o) { return o.status === "Settled"; }).length;
                var iApproved = aClaims.filter(function (o) { return o.status === "Approved"; }).length;
                var iPending = aClaims.filter(function (o) {
                    return ["Submitted", "Under Review", "Document Verification", "On Hold"]
                        .indexOf(o.status) !== -1;
                }).length;
                var iRejected = aClaims.filter(function (o) { return o.status === "Rejected"; }).length;
                var iSettledAmount = aClaims.reduce(function (iSum, oClaim) {
                    return iSum + Number(oClaim.approvedAmount || 0);
                }, 0);

                var oData = {
                    kpis: [
                        { title: "Total Claims", description: "All registered claims", icon: "sap-icon://documents", value: iTotal, state: "None" },
                        { title: "Approved / Settled", description: "Claims approved or paid", icon: "sap-icon://complete", value: iApproved + iSettled, state: "Success" },
                        { title: "In Progress", description: "Awaiting action", icon: "sap-icon://pending", value: iPending, state: "Warning" },
                        { title: "Rejected", description: "Rejected claims", icon: "sap-icon://decline", value: iRejected, state: "Error" },
                        { title: "Amount Settled (₹)", description: "Total approved payouts", icon: "sap-icon://money-bills", value: formatter.formatCurrency(iSettledAmount), state: "Success" }
                    ],
                    statusData: this._buildStatusData(aClaims),
                    monthlyData: this._buildMonthlyData(aClaims, "2026"),
                    yearlyMonthlyData: {
                        "2024": this._buildMonthlyData(aClaims, "2024"),
                        "2025": this._buildMonthlyData(aClaims, "2025"),
                        "2026": this._buildMonthlyData(aClaims, "2026")
                    },
                    filteredYearlyData: [],
                    recentClaims: aClaims.slice(0, 6)
                };
                oData.filteredYearlyData = oData.yearlyMonthlyData["2026"].slice();

                this.getView().setModel(new JSONModel(oData), "dashboard");
            },

            _buildStatusData: function (aClaims) {
                var iTotal = aClaims.length || 1;
                return Object.keys(ClaimStore.STATUS_META).map(function (sStatus) {
                    var oMeta = ClaimStore.STATUS_META[sStatus];
                    var iCount = aClaims.filter(function (o) {
                        return o.status === sStatus;
                    }).length;
                    return {
                        Status: sStatus,
                        Count: iCount,
                        Percentage: Math.round((iCount / iTotal) * 100),
                        State: oMeta.state
                    };
                });
            },

            _buildMonthlyData: function (aClaims, sYear) {
                var aCounts = MONTHS.map(function (sMonth, iIndex) {
                    var sPrefix = sYear + "-" + ("0" + (iIndex + 1)).slice(-2);
                    return aClaims.filter(function (oClaim) {
                        return String(oClaim.claimDate || "").indexOf(sPrefix) === 0;
                    }).length;
                });
                var iMax = Math.max.apply(null, aCounts.concat([1]));
                return MONTHS.map(function (sMonth, iIndex) {
                    return {
                        Month: sMonth,
                        Claims: aCounts[iIndex],
                        Percent: Math.round((aCounts[iIndex] / iMax) * 100)
                    };
                });
            },

            onYearFilterChange: function (oEvent) {
                var sYear = oEvent.getSource().getSelectedKey();
                var oModel = this.getView().getModel("dashboard");
                oModel.setProperty("/filteredYearlyData",
                    oModel.getProperty("/yearlyMonthlyData/" + sYear).slice());
            },

            onNavAllClaims: function () {
                this.getOwnerComponent().getRouter().navTo("AllClaims");
            },

            onTrackClaim: function (oEvent) {
                var oContext = oEvent.getSource().getBindingContext("dashboard");
                if (oContext) {
                    this.getOwnerComponent().getRouter().navTo("ClaimTracker", {
                        claimId: oContext.getProperty("claimId")
                    });
                }
            }

        }
    );
});
