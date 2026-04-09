sap.ui.define([
    "sap/m/Button",
    "vesacore/utils/LibraryUtil",
    "vesacore/utils/ExcelUtil"
], function (
    Button,
    LibraryUtil,
    ExcelUtil
) {
    "use strict";

    return Button.extend("vesacore.controls.Table2Excel", {

        renderer: {
            apiVersion: 2,
            render: sap.m.ButtonRenderer.render
        },
        metadata: {
            properties: {
                "tableId": { type: "string", defaultValue: "" },
                "fileName": { type: "string", defaultValue: "" }
            },
            events: {
            }
        },
        _controller: undefined,
        _view: undefined,
        _firstInit: true,

        /**
         * @override
         */
        init: function () {
            Button.prototype.init.apply(this, arguments);

            this.setText(sap.ui.Device.system.phone ? "" : "Dışa Aktar");
            this.setIcon("sap-icon://excel-attachment");
            // this.setTooltip("Tabloyu ekranda gördüğünüz şekliyle birebir dışarı aktarır")


        },

        onAfterRendering: function (oEvent) {
            Button.prototype.onAfterRendering.apply(this, arguments);

            if (this._firstInit === true) {
                this._controller = LibraryUtil.getController(this);
                this._view = LibraryUtil.getView(this);
                this.attachEvent("press", () => {
                    let fileName = this.getFileName();
                    let oTable = this._view.byId(this.getTableId());
                    ExcelUtil.exportExcelFromTable(fileName, oTable);
                });
                this._firstInit = false;
            }
        },


    });
});