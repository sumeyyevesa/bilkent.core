sap.ui.define([
    "sap/ui/table/RowActionItem",
    "sap/m/Dialog",
    "sap/m/OverflowToolbar",
    "sap/m/ToolbarSpacer",
    "sap/m/Title",
    "sap/m/Button",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/Text",
    "sap/ui/model/json/JSONModel",
    "sap/ui/Device",
    "vesacore/utils/LibraryUtil"
], function (
    RowActionItem,
    Dialog,
    OverflowToolbar,
    ToolbarSpacer,
    Title,
    MButton,
    Table,
    Column,
    Text,
    JSONModel,
    Device,
    LibraryUtil
) {
    "use strict";

    return RowActionItem.extend("vesacore.controls.FlowPopupRowActionItem", {
        metadata: {
            properties: {
                prjid: { type: "string", defaultValue: "" },
                bprid: { type: "string", defaultValue: "" },
                awref: { type: "any", defaultValue: "" }
            },
            events: {
                afterOpen: {}
            }
        },

        init: function () {
            RowActionItem.prototype.init.apply(this, arguments);
            this.setIcon("sap-icon://approvals");
            this.setText("İşlem Geçmişi");
            this.attachPress(this._openDialog.bind(this));
            this._firstInit = false;
        },

        onAfterRendering: function () {
            RowActionItem.prototype.onAfterRendering.apply(this, arguments);
            // if (!this._firstInit) {
            //     // this._controller = LibraryUtil.getController(this);
            //     // this._view = LibraryUtil.getView(this);

            //     this._firstInit = true;
            // }
        },

        _openDialog: async function (oEvent) {
            this._controller = LibraryUtil.getController(this);
            LibraryUtil.bindViewModel(this);

            const oContext = oEvent.getSource().getBindingContext();
            const oObject = oContext ? oContext.getObject() : {};

            const bprid = this.getBprid();
            const prjid = this.getPrjid();
            const awref = this.getAwref() || oObject.awref;

            try {
                const flowData = await this._controller.request("ApprovalFlow", {
                    prjid: prjid,
                    bprid: bprid,
                    awref: awref
                });

                flowData.forEach(item => {
                    if (item.aedtm && item.aedtm.length === 8) {
                        item.dateTime = item.aedtm.substr(6, 2) + "." + item.aedtm.substr(4, 2) + "." + item.aedtm.substr(0, 4)
                            + " - " + item.uzeit.substr(0, 2) + ":" + item.uzeit.substr(2, 2) + ":" + item.uzeit.substr(4, 2);
                    }
                });

                const oModel = new JSONModel({
                    flow: flowData,
                    visibleRowCount: flowData.length,
                    noteWidth: Device.system.phone ? "15rem" : Device.system.tablet ? "20rem" : "30rem"
                });

                if (this._dialog) {
                    this._dialog.destroy();
                    this._dialog = null;
                }

                this._dialog = new Dialog({
                    draggable: true,
                    showHeader: false,
                    contentWidth: Device.system.phone ? "100%" : "70%",
                    customHeader: new OverflowToolbar({
                        content: [
                            new ToolbarSpacer(),
                            new Title({ text: "İşlem Geçmişi" }),
                            new ToolbarSpacer(),
                            new MButton({
                                icon: "sap-icon://decline",
                                press: () => this._dialog.close()
                            })
                        ]
                    }),
                    content: [
                        new Table({
                            columns: [
                                new Column({
                                    header: new Text({ text: "Adı Soyadı" })
                                }),
                                new Column({
                                    header: new Text({ text: "Onay Durumu" })
                                }),
                                new Column({
                                    header: new Text({ text: "Tarih" })
                                }),
                                new Column({
                                    header: new Text({ text: "Açıklama" })
                                })
                            ],
                            items: {
                                path: "/flow",
                                template: new sap.m.ColumnListItem({
                                    cells: [
                                        new Text({ text: "{mangx}" }),
                                        new Text({ text: "{statx}" }),
                                        new Text({ text: "{dateTime}" }),
                                        new Text({ text: "{snote}" })
                                    ]
                                })
                            }
                        })
                    ],
                    afterOpen: () => {
                        this.fireAfterOpen();
                    }
                });


                this._dialog.setModel(oModel);
                this._dialog.open();
            } catch (error) {
                console.error("Flow verisi çekilemedi:", error);
            }
        },

        exit: function () {
            if (this._dialog) {
                this._dialog.destroy();
                this._dialog = null;
            }
        }
    });
});
