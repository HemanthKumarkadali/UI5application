sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/m/MessageBox",
	"com/insurance/claimsClaimsManagement/model/RoleConfig"
], function (Controller, MessageBox, RoleConfig) {
	"use strict";

	return Controller.extend(
		"com.insurance.claimsClaimsManagement.controller.App", {

			onInit: function () {
				var oSplitApp = this.byId("mainSplitApp");
				var oAppModel = this.getOwnerComponent().getModel("app");

				if (oAppModel.getProperty("/isAuthenticated")) {
					oSplitApp.removeStyleClass("loginMode");
					oSplitApp.showMaster();
				} else {
					oSplitApp.addStyleClass("loginMode");
					oSplitApp.hideMaster();
				}
			},

			onNavHome: function () {
				this.navigateTo("Home");
			},

			onNavPolicyHome: function () {
				this.navigateTo("PolicyHome");
			},

			onNavDashboard: function () {
				this.navigateTo("Dashboard");
			},

			onNavAllClaims: function () {
				this.navigateTo("AllClaims");
			},

			onNavMyClaims: function () {
				this.navigateTo("MyClaims");
			},

			onNavQueryClaim: function () {
				this.navigateTo("QueryClaim");
			},

			onNavCertificateSearch: function () {
				this.navigateTo("CertificateSearch");
			},

			onNavCreateClaim: function () {
				this.navigateTo("CreateClaim");
			},

			onNavContactUs: function () {
				this.navigateTo("ContactUs");
			},

			navigateTo: function (sRoute) {
				this.getOwnerComponent().getRouter().navTo(sRoute);
			},

			onLogout: function () {
				var oComponent = this.getOwnerComponent();

				// Clear saved login session
				oComponent.clearSession();

				// Reset application model and all role-based flags
				var oAppModel = oComponent.getModel("app");
				var oData = {
					isAuthenticated: false,
					role: "",
					userEmail: "",
					displayName: "",
					entityId: "",
					roleLabel: ""
				};
				var oFlags = RoleConfig.getNavigationFlags("");
				Object.keys(oFlags).forEach(function (sKey) {
					oData[sKey] = oFlags[sKey];
				});
				oAppModel.setData(oData);

				var oSplitApp = this.byId("mainSplitApp");
				oSplitApp.addStyleClass("loginMode");
				oSplitApp.hideMaster();
				oSplitApp.removeAllDetailPages();

				oComponent.getRouter().navTo("Default", {}, true);
			},

			onToggleMenu: function () {
				var oSplitApp = this.byId("mainSplitApp");
				if (oSplitApp.hasStyleClass("sidebarCollapsed")) {
					oSplitApp.removeStyleClass("sidebarCollapsed");
				} else {
					oSplitApp.addStyleClass("sidebarCollapsed");
				}
			},

			onProfile: function () {
				var oAppModel = this.getOwnerComponent().getModel("app");
				MessageBox.information(
					"Signed in as " + oAppModel.getProperty("/displayName") + "\n" +
					"Email: " + oAppModel.getProperty("/userEmail") + "\n" +
					"Role: " + oAppModel.getProperty("/roleLabel") + "\n" +
					"Reference: " + oAppModel.getProperty("/entityId") + "\n\n" +
					"Screens are restricted according to your role.",
					{ title: "User Profile" }
				);
			}

		}
	);
});
