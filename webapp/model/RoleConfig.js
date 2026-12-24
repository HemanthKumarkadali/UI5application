sap.ui.define([], function () {
    "use strict";

    var ROLES = {
        "INSURANCE_COMPANY": {
            label: "Insurance Company",
            landingPage: "Dashboard",
            flags: {
                showHome: false,
                showPolicyHome: false,
                showDashboard: true,
                showAllClaims: true,
                showMyClaims: false,
                showCreateClaim: true,
                showQueryClaim: false,
                showCertificateSearch: false,
                showContactUs: false,
                showStatusUpdate: true
            },
            allowedRoutes: [
                "Login", "Default", "Dashboard", "AllClaims", "ClaimDetails",
                "ClaimTracker", "CreateClaim"
            ]
        },
        "SERVICE_PROVIDER": {
            label: "Service Provider",
            landingPage: "Home",
            flags: {
                showHome: true,
                showPolicyHome: false,
                showDashboard: false,
                showAllClaims: false,
                showMyClaims: true,
                showCreateClaim: true,
                showQueryClaim: true,
                showCertificateSearch: true,
                showContactUs: true,
                showStatusUpdate: false
            },
            allowedRoutes: [
                "Login", "Default", "Home", "MyClaims", "ClaimTracker",
                "CreateClaim", "QueryClaim", "CertificateSearch", "ContactUs"
            ]
        },
        "POLICY_HOLDER": {
            label: "Policy Holder",
            landingPage: "PolicyHome",
            flags: {
                showHome: false,
                showPolicyHome: true,
                showDashboard: false,
                showAllClaims: false,
                showMyClaims: true,
                showCreateClaim: true,
                showQueryClaim: false,
                showCertificateSearch: false,
                showContactUs: true,
                showStatusUpdate: false
            },
            allowedRoutes: [
                "Login", "Default", "PolicyHome", "MyClaims", "ClaimTracker",
                "CreateClaim", "ContactUs"
            ]
        }
    };

    return {
        getRole: function (sRole) {
            return ROLES[sRole] || null;
        },

        getNavigationFlags: function (sRole) {
            var oRole = ROLES[sRole];
            var oFlags = {
                showHome: false,
                showPolicyHome: false,
                showDashboard: false,
                showAllClaims: false,
                showMyClaims: false,
                showCreateClaim: false,
                showQueryClaim: false,
                showCertificateSearch: false,
                showContactUs: false,
                showStatusUpdate: false
            };
            if (oRole) {
                Object.keys(oFlags).forEach(function (sKey) {
                    oFlags[sKey] = oRole.flags[sKey];
                });
            }
            return oFlags;
        },

        canAccessRoute: function (sRole, sRouteName) {
            var oRole = ROLES[sRole];
            if (!oRole) {
                return sRouteName === "Login" || sRouteName === "Default";
            }
            return oRole.allowedRoutes.indexOf(sRouteName) !== -1;
        },

        getLandingPage: function (sRole) {
            return ROLES[sRole] ? ROLES[sRole].landingPage : "Login";
        },

        getRoleLabel: function (sRole) {
            return ROLES[sRole] ? ROLES[sRole].label : "";
        }
    };
});
