sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "com/insurance/claimsClaimsManagement/model/ClaimStore",
    "com/insurance/claimsClaimsManagement/model/RoleConfig"
], function (Controller, JSONModel, MessageToast, ClaimStore, RoleConfig) {
    "use strict";

    return Controller.extend(
        "com.insurance.claimsClaimsManagement.controller.Login", {

            onInit: function () {
                this.getView().setModel(new JSONModel({
                    accounts: ClaimStore.getUsers()
                }), "login");
            },

            onLoginFieldChange: function (oEvent) {
                oEvent.getSource().setValueState("None");
                oEvent.getSource().setValueStateText("");
            },

            onDemoLogin: function (oEvent) {
                var oContext = oEvent.getSource().getBindingContext("login");
                if (!oContext) {
                    return;
                }
                var oAccount = oContext.getObject();
                this.byId("emailInput").setValue(oAccount.email);
                this.byId("passwordInput").setValue(oAccount.password);
                this._authenticateAndLogin(oAccount.email, oAccount.password);
            },

            onLogin: function () {
                var sEmail = this.byId("emailInput").getValue().trim().toLowerCase();
                var sPassword = this.byId("passwordInput").getValue();
                this._authenticateAndLogin(sEmail, sPassword);
            },

            _authenticateAndLogin: function (sEmail, sPassword) {
                var oEmailInput = this.byId("emailInput");
                var oPasswordInput = this.byId("passwordInput");

                oEmailInput.setValueState("None");
                oPasswordInput.setValueState("None");
                oEmailInput.setValueStateText("");
                oPasswordInput.setValueStateText("");

                if (!sEmail) {
                    oEmailInput.setValueState("Error");
                    oEmailInput.setValueStateText("Email is required");
                }
                if (!sPassword) {
                    oPasswordInput.setValueState("Error");
                    oPasswordInput.setValueStateText("Password is required");
                }
                if (!sEmail || !sPassword) {
                    MessageToast.show("Please enter your email and password");
                    return;
                }

                var sEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
                if (!sEmailPattern.test(sEmail)) {
                    oEmailInput.setValueState("Error");
                    oEmailInput.setValueStateText("Enter a valid email address");
                    MessageToast.show("Please enter a valid email address");
                    return;
                }

                var oUser = ClaimStore.authenticate(sEmail, sPassword);
                if (!oUser) {
                    oPasswordInput.setValueState("Error");
                    oPasswordInput.setValueStateText("Invalid email or password");
                    MessageToast.show("Invalid email or password");
                    return;
                }

                this._completeLogin(oUser);
            },

            _completeLogin: function (oUser) {
                var oComponent = this.getOwnerComponent();
                oComponent.setSessionUser(oUser);

                var oSplitApp = oComponent.getRootControl().byId("mainSplitApp");
                oSplitApp.removeStyleClass("loginMode");
                oSplitApp.showMaster();
                oSplitApp.removeAllDetailPages();

                oComponent.getRouter().navTo(RoleConfig.getLandingPage(oUser.role), {}, true);
                MessageToast.show("Signed in as " + oUser.displayName + " (" +
                    RoleConfig.getRoleLabel(oUser.role) + ")");
            },

            onResetDemo: function () {
                ClaimStore.resetDemoData();
                this.getView().getModel("login").setProperty("/accounts", ClaimStore.getUsers());
                MessageToast.show("Mock claim data restored to defaults");
            }

        }
    );
});
