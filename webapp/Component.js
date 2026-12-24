sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel",
    "com/insurance/claimsClaimsManagement/model/models",
    "com/insurance/claimsClaimsManagement/model/RoleConfig"
], function (UIComponent, JSONModel, models, RoleConfig) {
    "use strict";

    return UIComponent.extend(
        "com.insurance.claimsClaimsManagement.Component", {

            metadata: {
                manifest: "json"
            },

            init: function () {
                UIComponent.prototype.init.apply(this, arguments);

                this.setModel(models.createDeviceModel(), "device");

                // Restore previously saved login session
                var oSession = this._readSession();
                var bValidRole = !!RoleConfig.getRole(oSession.role);
                if (!bValidRole) {
                    oSession = {};
                }

                var oFlags = RoleConfig.getNavigationFlags(oSession.role);

                var oAppModel = new JSONModel({
                    isAuthenticated: bValidRole,
                    role: oSession.role || "",
                    userEmail: oSession.email || "",
                    displayName: oSession.displayName || "",
                    entityId: oSession.entityId || "",
                    roleLabel: RoleConfig.getRoleLabel(oSession.role),
                    showStatusUpdate: oFlags.showStatusUpdate
                });
                Object.keys(oFlags).forEach(function (sKey) {
                    oAppModel.setProperty("/" + sKey, oFlags[sKey]);
                }, this);

                this.setModel(oAppModel, "app");

                // Guard routes before views are displayed
                this.getRouter().attachBeforeRouteMatched(this._onBeforeRouteMatched, this);
                this.getRouter().attachRouteMatched(this._onRouteMatched, this);

                this.getRouter().initialize();
            },

            _readSession: function () {
                try {
                    var sSession = window.localStorage.getItem("claimsManagementSession");
                    return sSession ? JSON.parse(sSession) : {};
                } catch (e) {
                    return {};
                }
            },

            _saveSession: function (oSession) {
                try {
                    window.localStorage.setItem("claimsManagementSession", JSON.stringify(oSession));
                } catch (e) {
                    // Storage may be unavailable
                }
            },

            clearSession: function () {
                try {
                    window.localStorage.removeItem("claimsManagementSession");
                } catch (e) {
                    // Storage may be unavailable
                }
            },

            setSessionUser: function (oUser) {
                var oFlags = RoleConfig.getNavigationFlags(oUser.role);
                var oAppModel = this.getModel("app");
                var oData = {
                    isAuthenticated: true,
                    role: oUser.role,
                    userEmail: oUser.email,
                    displayName: oUser.displayName,
                    entityId: oUser.entityId,
                    roleLabel: RoleConfig.getRoleLabel(oUser.role)
                };
                Object.keys(oFlags).forEach(function (sKey) {
                    oData[sKey] = oFlags[sKey];
                });
                oAppModel.setData(oData);

                this._saveSession({
                    role: oUser.role,
                    email: oUser.email,
                    displayName: oUser.displayName,
                    entityId: oUser.entityId
                });
            },

            _onBeforeRouteMatched: function (oEvent) {
                var sRouteName = oEvent.getParameter("name");
                var oAppModel = this.getModel("app");
                var bAuthenticated = oAppModel.getProperty("/isAuthenticated");
                var sRole = oAppModel.getProperty("/role");
                var oRouter = this.getRouter();

                if (!bAuthenticated) {
                    if (sRouteName !== "Default" && sRouteName !== "Login") {
                        oRouter.navTo("Default", {}, true);
                    }
                    return;
                }

                if (sRouteName === "Default" || sRouteName === "Login") {
                    return;
                }

                // Enforce screen restrictions for the logged-in role, including deep links
                if (!RoleConfig.canAccessRoute(sRole, sRouteName)) {
                    var oSession = this._readSession();
                    var sTargetRoute = RoleConfig.getLandingPage(sRole);
                    if (oSession.route &&
                        RoleConfig.canAccessRoute(sRole, oSession.route) &&
                        oSession.route !== "Default" &&
                        oSession.route !== "Login") {
                        sTargetRoute = oSession.route;
                    }
                    oRouter.navTo(sTargetRoute, oSession.arguments || {}, true);
                }
            },

            _onRouteMatched: function (oEvent) {
                var sRouteName = oEvent.getParameter("name");
                var oArguments = oEvent.getParameter("arguments") || {};
                var oAppModel = this.getModel("app");

                if (!oAppModel.getProperty("/isAuthenticated")) {
                    return;
                }

                if (sRouteName === "Default" || sRouteName === "Login") {
                    var oSession = this._readSession();
                    var sTargetRoute = oSession.route || RoleConfig.getLandingPage(oAppModel.getProperty("/role"));

                    if (sRouteName === "Default" && oSession.route &&
                        RoleConfig.canAccessRoute(oAppModel.getProperty("/role"), oSession.route)) {
                        sTargetRoute = oSession.route;
                    }

                    if (!RoleConfig.canAccessRoute(oAppModel.getProperty("/role"), sTargetRoute)) {
                        sTargetRoute = RoleConfig.getLandingPage(oAppModel.getProperty("/role"));
                    }

                    this.getRouter().navTo(sTargetRoute, oSession.arguments || {}, true);
                    return;
                }

                var oCurrentSession = this._readSession();
                this._saveSession({
                    role: oAppModel.getProperty("/role"),
                    email: oAppModel.getProperty("/userEmail"),
                    displayName: oAppModel.getProperty("/displayName"),
                    entityId: oAppModel.getProperty("/entityId"),
                    route: sRouteName,
                    arguments: oArguments
                });
            }

        }
    );
});
