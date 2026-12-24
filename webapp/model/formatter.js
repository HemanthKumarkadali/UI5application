sap.ui.define([
    "com/insurance/claimsClaimsManagement/model/ClaimStore"
], function (ClaimStore) {
    "use strict";

    return {

        formatCurrency: function (iAmount) {
            var iValue = Number(iAmount || 0);
            return iValue.toLocaleString("en-IN");
        },

        formatDate: function (sDate) {
            if (!sDate) {
                return "";
            }
            var aParts = String(sDate).split("-");
            if (aParts.length !== 3) {
                return sDate;
            }
            if (aParts[0].length === 4) {
                return aParts[2] + "-" + aParts[1] + "-" + aParts[0];
            }
            return sDate;
        },

        formatDateTime: function (sDateTime) {
            if (!sDateTime) {
                return "";
            }
            var aParts = String(sDateTime).split("T");
            var sDate = this.formatDate(aParts[0]);
            return aParts.length > 1 ? sDate + "  " + aParts[1].slice(0, 5) : sDate;
        },

        formatStatusState: function (sStatus) {
            return (ClaimStore.STATUS_META[sStatus] || {}).state || "None";
        },

        formatStatusIcon: function (sStatus) {
            return (ClaimStore.STATUS_META[sStatus] || {}).icon || "sap-icon://status-inactive";
        },

        formatStatusDescription: function (sStatus) {
            return (ClaimStore.STATUS_META[sStatus] || {}).description || "";
        },

        formatActiveStepState: function (sHistoryStatus, sCurrentStatus) {
            var oHistoryMeta = ClaimStore.STATUS_META[sHistoryStatus] || { stage: 0 };
            var oCurrentMeta = ClaimStore.STATUS_META[sCurrentStatus] || { stage: 0 };
            if (oHistoryMeta.stage === oCurrentMeta.stage) {
                return "Current";
            }
            if (oHistoryMeta.stage < oCurrentMeta.stage &&
                sCurrentStatus !== "Rejected" &&
                sCurrentStatus !== "Cancelled" &&
                sCurrentStatus !== "On Hold") {
                return "Completed";
            }
            return "Completed";
        },

        formatCoverage: function (aCoverage) {
            return aCoverage && aCoverage.length ? aCoverage.join(" · ") : "None";
        },

        formatRoleLabel: function (sRole) {
            var mRoles = {
                "INSURANCE_COMPANY": "Insurance Company",
                "SERVICE_PROVIDER": "Service Provider",
                "POLICY_HOLDER": "Policy Holder"
            };
            return mRoles[sRole] || sRole || "";
        }
    };
});
