sap.ui.define([
    "sap/ui/core/Control",
    "vesacore/utils/LibraryUtil",
    "sap/m/Page",
    "sap/m/OverflowToolbar",
    "sap/m/IconTabHeader",
    "sap/m/IconTabFilter",
    "sap/m/App",
    "sap/m/Button",
    "sap/m/ActionSheet",
    "sap/m/ToolbarSpacer",
    "vesacore/controls/MessageManager",
    "vesacore/controls/PernrSearchHelp",
    "sap/ui/core/UIComponent",
    "sap/m/Label",
    "sap/m/HBox",
    "sap/m/VBox",
    "sap/ui/core/routing/HashChanger",
    "sap/m/MessageBox",
    "sap/ui/Device",
    "sap/m/Text",
    "vesacore/controls/ReportToolbar",
    "vesacore/controls/Table2Excel",
    "sap/ui/table/Table",
    "sap/ui/table/TreeTable"
], function (
    Control,
    LibraryUtil,
    Page,
    OverflowToolbar,
    IconTabHeader,
    IconTabFilter,
    App,
    Button,
    ActionSheet,
    ToolbarSpacer,
    MessageManager,
    PernrSearchHelp,
    UIComponent,
    Label,
    HBox,
    VBox,
    HashChanger,
    MessageBox,
    Device,
    Text,
    ReportToolbar,
    Table2Excel,
    Table,
    TreeTable
) {
    "use strict";

    return Page.extend("vesacore.controls.CustomPage", {
        metadata: {
            properties: {
                menuItems: { type: "array", defaultValue: [] },
                proxyEnabled: { type: "boolean", defaultValue: true },
            }
        },
        renderer: {
            apiVersion: 1,
            render: sap.m.PageRenderer.render
        },

        _controller: undefined,
        _selectedRoute: undefined,
        _firstInit: true,
        _messageManager: undefined,

        init: function () {
            Page.prototype.init.apply(this, arguments);
            window.ActiveView = this;

            LibraryUtil.pauseRequests();

            this.setShowFooter(true);
            this.setShowHeader(false);
            this.setShowSubHeader(true);

            this.proxySelectionHelper = new PernrSearchHelp({
                required: true
            });


            this.setBusyIndicatorDelay(50); // Opsiyonel: hemen göster
            this.bindProperty("busy", {
                path: "main>/busy"
            });

            let sAppId = LibraryUtil.createId(this, "App--app"); //byId yaparken App view içindeki app olarak alıyor
            this.app = new App(sAppId, {
                height: "calc(100vh - 7rem)"
            });

            // this.app.addStyleClass("appHeightClass");

            this.addContent(this.app);
            this.app.setVisible(false);

            this.oActionSheet = new ActionSheet({
                showCancelButton: true,
                placement: "Bottom"
            });

            let oButtonMenu = new Button({
                icon: "sap-icon://menu2",
                visible: "{= ${device>/system/phone} === true }",
                press: () => this.oActionSheet.openBy(oButtonMenu)
            });
            oButtonMenu.addDependent(this.oActionSheet);

            let sMMId = LibraryUtil.createId(this, "App--idMessageManager");
            this._messageManager = new MessageManager(sMMId);

            let rowCountText = new Text({
                text: "{main>/rowsCount}",
                visible: "{= ${device>/system/phone} === false }"
            }).addStyleClass("sapUiTinyMarginBegin");

            this.setFooter(new OverflowToolbar({
                content: [
                    // new HBox({ width: "0rem" }),
                    // new Image({ src: this.image }),
                    this._messageManager,
                    rowCountText,
                    new ToolbarSpacer(),
                    oButtonMenu
                ]
            }));
        },

        /**
         * @override
         * @param {jQuery.Event} oEvent <p>onBeforeRendering event object</p>
         */
        onBeforeRendering: function (oEvent) {
            Page.prototype.onBeforeRendering.apply(this, arguments);

            if (this._firstInit) {
                this.setTitle("");
                // this._controller = LibraryUtil.getController(this);

                this._firstInit = false;
                return;
            }


        },

        /**
         * @override
         * @param {jQuery.Event} oEvent <p>onAfterRendering event object</p>
         */
        onAfterRendering: async function (oEvent) {
            Page.prototype.onAfterRendering.apply(this, arguments);
            let that = this;
            // this.app.getDomRef().style.height = "calc(100vh - 7rem)";
            if (!this._controller) {
                this._controller = LibraryUtil.getController(this);
            }
            // attachRouteMatched her zaman eklenmeli
            if (!this._routeMatchedAttached) {
                this._controller.getRouter().attachRouteMatched((oEvent) => {
                    if (this.oIconTabHeader) {
                        this.oIconTabHeader.setSelectedKey(oEvent.getParameters().name);
                    }
                    // this.setRowCount();
                }, this._controller);
                this._routeMatchedAttached = true;
            }

            await this.setProxyUser();
            
        },

        setRowCount: function () {
            let that = this;
            that._controller.oMainModel.setProperty("/rowsCount", "");
            setTimeout(() => {
                let oTable2Excel = LibraryUtil.findControlByInstance(LastActiveController, vesacore.controls.Table2Excel);
                let oTable = LastActiveController.byId(oTable2Excel?.getTableId());
                if (!oTable) {
                    oTable = LibraryUtil.findControlByInstance(LastActiveController, Table);
                }
                if (oTable && oTable2Excel) { // oTable2Excel ile İşimiz yok, sadece rapor sayfası mı anlamak için
                    oTable.getColumns().forEach((element, i, arr) => {
                        if (element.getFilterProperty() === "pernr") {
                            element.setDefaultFilterOperator(sap.ui.model.FilterOperator.EQ);
                        }
                    });
                    if (oTable._rowsUpdatedHandler) {
                        oTable.detachRowsUpdated(oTable._rowsUpdatedHandler);
                    }
                    oTable._rowsUpdatedHandler = function () {
                        var mainCount = 0;
                        if (oTable instanceof TreeTable) {
                            // TreeTable ise ana kayıtları modelden say
                            var oBinding = oTable.getBinding("rows");
                            var oModel = oBinding && oBinding.getModel();
                            var sPath = oBinding && oBinding.getPath ? oBinding.getPath() : "/";
                            var aData = oModel ? oModel.getProperty(sPath) : [];
                            if (Array.isArray(aData)) {
                                aData.forEach(function (oData) {
                                    if (!oData.parentId) {
                                        mainCount++;
                                    }
                                });
                            }
                        } else {
                            // Diğer tüm tablo tiplerinde 
                            var oBinding = oTable.getBinding("items") || oTable.getBinding("rows");
                            mainCount = oBinding ? oBinding.getLength() : 0;
                        }
                        that._controller.oMainModel.setProperty("/rowsCount", mainCount > 0 ? mainCount + " kayıt listeleniyor" : "");
                    };
                    oTable.attachRowsUpdated(oTable._rowsUpdatedHandler);

                    // --- İlk açılışta da sayaç güncellensin ---
                    oTable._rowsUpdatedHandler();
                }
            }, 500);
        },

        setProxyUser: async function () {
            if (this.proxyIsEnabled()) {
                // this._controller.request("SetProxyUser", { pernr: "" });
                let oldProxyUser = await this._controller.request("GetProxyUser", {});
                if (oldProxyUser.ename && oldProxyUser.ename.length > 0) {
                    this._controller.oMainModel.setProperty("/proxyUser", oldProxyUser.pernr);
                    this.proxySelectionHelper.setValue(oldProxyUser.ename);
                    LibraryUtil.continueRequests();
                    this.firstSelection = true;
                }
                this.proxySelectionHelper.attachSelect(async function (oEvent) {
                    let params = oEvent.getParameters();
                    if (params.ename
                        || (!params.ename && this._controller.oMainModel.getProperty("/proxyUser"))) {
                        console.log("User Selected", params.ename);
                        this._controller.oMainModel.setProperty("/proxyUser", params.pernr);
                        await this._controller.request("SetProxyUser", { pernr: params.pernr });
                        if (!this.firstSelection) { // İlk değer için duran requestleri devam ettir yeter
                            LibraryUtil.continueRequests();
                            this.firstSelection = true;
                        } else {
                            this.refreshScreen();
                        }
                    }
                }, this);
            } else {
                this._controller.request("SetProxyUser", { pernr: "" }).then((res) => {
                    LibraryUtil.continueRequests();
                });
            }
        },

        refreshScreen: function () {
            let sHash = HashChanger.getInstance().getHash().split("/")[0];
            // let routeName = this._controller.getRouter().getRouteByHash(sHash)?._oConfig?.name;
            if (sHash !== undefined) { // Boş hash refresh tetiklemiyor
                // this._controller.getRouter().navTo(routeName, {/* params */ }, true); // replace=true => history'de aynı    
                this._controller.getRouter().parse(sHash);
                LibraryUtil.runRefreshList();
            } else { // Son çare
                location.reload();
            }
        },

        setMenuItems: function (aMenuItems) {
            window.ActiveView = this;

            let lastSelectedKey = this.oIconTabHeader?.getSelectedKey();
            this.setProperty("menuItems", aMenuItems, true);
            this.removeAllHeaderContent();
            if (!Array.isArray(aMenuItems)) {
                return;
            }
            if (aMenuItems.length === 0) {
                return;
            }
            this.oIconTabHeader = new IconTabHeader({
                visible: "{= ${device>/system/phone} === false }",
                mode: "Inline",
                selectedKey: "{main>/selectedIconTabHeader}",
                select: (oEvent) => {
                    this.navTo(this.oIconTabHeader.getSelectedKey());
                }
            });

            var aToolbarContent = [];

            if (this.proxyIsEnabled()) {
                aToolbarContent.push(new Label({ text: "Personel Seçimi:" }).addStyleClass("sapUiSmallMarginBegin"));
                aToolbarContent.push(this.proxySelectionHelper);
            }

            aToolbarContent.push(new ToolbarSpacer());
            aToolbarContent.push(this.oIconTabHeader);


            this.setSubHeader(new OverflowToolbar({
                content: aToolbarContent
            }));


            let aAuthMenuItems = [];
            aMenuItems.forEach((element, i, arr) => {
                // let hasRole = false;
                // element.roles?.forEach(role => {
                //     if (!hasRole) {
                //         switch (role) {
                //             case "E": hasRole = LibraryUtil.isEmployee(); break;
                //             case "M": hasRole = LibraryUtil.isManager(); break;
                //             case "H": hasRole = LibraryUtil.isHR(); break;
                //             case "T": hasRole = LibraryUtil.isTopManager(); break;
                //             case "A": hasRole = LibraryUtil.isAdmMng(); break;
                //             case "C": hasRole = LibraryUtil.isAcc(); break;
                //             case "S": hasRole = LibraryUtil.isSurvey(); break;
                //             case "D": hasRole = LibraryUtil.isDefense(); break;
                //             default:
                //                 break;
                //         }
                //     }
                // });
                // if (!element.roles || (element.roles && element.roles.length === 0)) {
                //     hasRole = true;
                // }
                // if (hasRole) {
                //     aAuthMenuItems.push(element);
                // }
                aAuthMenuItems.push(element);
            });

            if (aAuthMenuItems.length === 0) {
                MessageBox.warning("Yetkiniz bulunmuyor!", {
                    onClose: function (oAction) {
                        history.back(); // Alternatif olarak
                    }
                });
                return;
            }

            aAuthMenuItems.forEach((element, i, arr) => {
                if (sap.ui.Device.system.phone) {
                    this.oActionSheet.addButton(new Button({ text: element.text, icon: element.icon, press: () => this.navTo(element.route) }));
                } else {
                    this.oIconTabHeader.addItem(
                        new IconTabFilter({ key: element.route, text: element.text })
                    );
                }
            }, this);

            let sHash = HashChanger.getInstance().getHash().split("/")[0];
            // let initialRouteName = LibraryUtil.getActiveController().getRouter().getRouteByHash(sHash)?._oConfig?.name;
            // HashChanger.getInstance().replaceHash("");
            LibraryUtil.getActiveController().getRouter().initialize();
            // let finded = !!aAuthMenuItems.find(m => m.route === initialRouteName); //Seçili route yetki listemde var mı?
            // if (!finded) LibraryUtil.getActiveController().getRouter().navTo(aAuthMenuItems[0]?.route, {}, true);
            // else LibraryUtil.getActiveController().getRouter().navTo(initialRouteName, {}, true);
            setTimeout(() => {
                this.app.setVisible(true);
            }, 200); // 200ms gibi kısa bir gecikme önerilir   


            if (lastSelectedKey) {
                this.oIconTabHeader.setSelectedKey(lastSelectedKey);
            }
        },

        getMessageManager: function () {
            return this._messageManager;
        },

        navTo: function (routeName) {
            this.getRouter().navTo(routeName);
            this._controller.oMainModel.setProperty("/route", routeName);
        },
        getRouter: function () {
            return UIComponent.getRouterFor(this._controller);
        },
        proxyIsEnabled: function () {
            return LibraryUtil.isHR() && this.getProxyEnabled();
        }
    });
});
