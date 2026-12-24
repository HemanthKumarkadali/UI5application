sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"com/insurance/claimsClaimsManagement/model/ClaimStore"
], function (Controller, JSONModel, MessageBox, MessageToast, ClaimStore) {
	"use strict";

	return Controller.extend(
		"com.insurance.claimsClaimsManagement.controller.serviceProvider.CertificateSearch", {

			formatStatusState: function (sStatus) {
				return sStatus === "Active" ? "Success" : "Error";
			},

			onInit: function () {
				this.getView().setModel(new JSONModel({
					showResult: false,
					certificateNo: "",
					policyNo: "",
					holder: "",
					status: "",
					coverage: ""
				}), "certificate");
			},

			onSearchCertificate: function () {
				var sInput = String(this.byId("certificateInput").getValue() || "").trim().toUpperCase();
				var sSearchType = this.byId("searchType").getSelectedKey();
				var oModel = this.getView().getModel("certificate");

				if (!sInput) {
					MessageBox.warning("Please enter a certificate or policy number.", { title: "Search Certificate" });
					return;
				}

				var aCertificates = ClaimStore.getPolicies().map(function (oPolicy) {
					return {
						certificateNo: "CERT" + oPolicy.policyNumber.replace(/^POL/, ""),
						policyNo: oPolicy.policyNumber,
						holder: oPolicy.firstName + " " + oPolicy.lastName,
						status: oPolicy.status,
						coverage: oPolicy.coverageTypes.join(", "),
						validUntil: oPolicy.validUntil
					};
				});

				var oCertificate = null;
				for (var i = 0; i < aCertificates.length; i++) {
					if ((sSearchType === "certificate" && aCertificates[i].certificateNo === sInput) ||
						(sSearchType === "policy" && aCertificates[i].policyNo === sInput)) {
						oCertificate = aCertificates[i];
						break;
					}
				}

				if (oCertificate) {
					oModel.setData({
						showResult: true,
						certificateNo: oCertificate.certificateNo,
						policyNo: oCertificate.policyNo,
						holder: oCertificate.holder,
						status: oCertificate.status,
						coverage: oCertificate.coverage
					});
				} else {
					oModel.setProperty("/showResult", false);
					MessageToast.show("No certificate found");
				}
			}

		}
	);
});
