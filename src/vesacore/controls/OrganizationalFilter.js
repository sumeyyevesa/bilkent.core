sap.ui.define([
    "sap/m/Button",
    "./DateRangeSelector",
    "vesacore/utils/LibraryUtil",
    "sap/m/Text",
    "sap/m/VBox",
    "sap/m/HBox",
    "sap/m/Dialog",
    "sap/m/Input",
    "sap/m/Tree",
    "sap/m/CheckBox",
    "sap/m/CustomTreeItem",
    "sap/ui/core/Icon",
], function (
    Button,
    DateRangeSelector,
    LibraryUtil,
    Text,
    VBox,
    HBox,
    Dialog,
    Input,
    Tree,
    CheckBox,
    CustomTreeItem,
    Icon
) {
    "use strict";

    return Button.extend("vesacore.controls.OrganizationalFilter", {

        renderer: {
            apiVersion: 2,
            render: sap.m.ButtonRenderer.render
        },
        metadata: {
            properties: {
                "dateRangeSelectorId": { type: "string", defaultValue: "" },
                "searchMode": { type: "string", defaultValue: "" },
            },
            events: {
                "selectionChange": {
                    parameters: { items: { type: "any[]" } }
                },
            }
        },

        _badge: undefined,
        _controller: undefined,
        _view: undefined,
        _firstInit: true,
        _lastFilters: [],

        /**
         * @override
         */
        init: function () {
            Button.prototype.init.apply(this, arguments);

            this.setText("Organizasyonel Filtre");
            this.setIcon("sap-icon://employee-lookup");
            this.attachEvent("press", this.openTreeDialog);

            // this._badge = new sap.m.BadgeCustomData({
            //     key: "badge",
            // });
            // this.addCustomData(this._badge);

            this.setVisible();


        },

        /**
         * @override
         * @param {boolean} [bVisible] <p>New value for property <code>visible</code></p>
         * @returns {this}
         */
        setVisible: function (bVisible) {
            return Button.prototype.setVisible.apply(this, [!LibraryUtil.isHR() && !LibraryUtil.isEmployee()]);
            // return Button.prototype.setVisible.apply(this, [false]);
        },

        /**
         * @override
         * @param {jQuery.Event} oEvent <p>onBeforeRendering event object</p>
         * @returns {void|undefined}
         */
        onBeforeRendering: function (oEvent) {
            var vReturn = Button.prototype.onBeforeRendering.apply(this, arguments);
            var that = this;
            if (this._firstInit === true) {
                this._controller = LibraryUtil.getController(this);
                this._view = LibraryUtil.getView(this);
                this._firstInit = false;
                if ((LibraryUtil.isTopManager() || LibraryUtil.isAdmMng() || LibraryUtil.isAcc()) && (!that._lastFilters || (that._lastFilters && that._lastFilters[0]?.otype === "T"))) {
                    this.openTreeDialog(undefined);
                    // this.setSearchMode("A"); //All
                }
                // this._controller.request("GetDepartmentTree", {
                //     begda: this._controller.dateToDatum(new Date()),
                //     endda: this._controller.dateToDatum(new Date()),
                //     mode: "T" //Sabit sadece kendi ekibim //this.getSearchMode()
                // }).then((oData) => {
                //     if (LibraryUtil.isManager()) {
                //         let myDep = oData.struc.find(s => s.level === 1 && s.otype === "O");
                //         that.fireSelectionChange([{ otype: myDep.otype, objid: myDep.objid }]);
                //     }
                //     // if (oData.struc.length === 0 && oData.object.length === 0) {
                //     //     this.setVisible(false);
                //     // }
                // });
            }

            return vReturn;
        },

        onAfterRendering: function (oEvent) {
            Button.prototype.onAfterRendering.apply(this, arguments);
            // var that = this;
            // if (this._firstInit === true) {
            //     this._controller = LibraryUtil.getController(this);
            //     this._view = LibraryUtil.getView(this);
            //     this._firstInit = false;
            //     // this._controller.request("IsManager", {}).then((vVal)=>{
            //     //     if (vVal !== "M" ) {
            //     //         this.setVisible(false);
            //     //     }
            //     // })
            //     this._controller.request("GetDepartmentTree", {
            //         begda: this._controller.dateToDatum(new Date()),
            //         endda: this._controller.dateToDatum(new Date()),
            //         mode: this.getSearchMode()
            //     }).then((oData) => {
            //         if (LibraryUtil.isManager()) {
            //             let myDep = oData.struc.find(s => s.level === 1 && s.otype === "O");
            //             that.fireSelectionChange([{ otype: myDep.otype, objid: myDep.objid }]);
            //         }
            //         // if (oData.struc.length === 0 && oData.object.length === 0) {
            //         //     this.setVisible(false);
            //         // }
            //     });
            // }
        },

        openTreeDialog: async function (vDateRangeSelectorId) {
            let oDateRangeSelector;
            if (vDateRangeSelectorId && typeof vDateRangeSelectorId === "string") {
                oDateRangeSelector = this._view.byId(vDateRangeSelectorId);
            }
            let _controller = this._controller;
            let that = this;

            const oModel = _controller.oViewModel;
            // _controller.oDateRangeSelector öğesi verilirse onu al aksi halde view de instance arayarak bul
            if (!(oDateRangeSelector instanceof DateRangeSelector)) {
                oDateRangeSelector = this.getDateRangeSelector();
            }

            let startDate, endDate;
            if (oDateRangeSelector) {
                startDate = oDateRangeSelector.getStartDate();
                endDate = oDateRangeSelector.getEndDate();
            } else {
                startDate = new Date();
                endDate = new Date();
            }
            if (LibraryUtil.isTopManager() || LibraryUtil.isAdmMng() || LibraryUtil.isAcc()) {
                // this.openTreeDialog(undefined);
                this.setSearchMode("A"); //All
            } else if (LibraryUtil.isManager()) {
                this.setSearchMode("S"); //Sub Teams
            }

            let oData = await _controller.request("GetDepartmentTree", {
                begda: _controller.dateToDatum(startDate),
                endda: _controller.dateToDatum(endDate),
                mode: this.getSearchMode()
            });
            // _controller.openTreeDialog(departmentTreeDatas);

            // 1. Veri işleme (object ve struc'u ağaç yapısına dönüştür)
            function buildTree(object, struc) {
                const idMap = {};
                object.forEach(obj => {
                    // const isSelected = lastKeys.some((x) => x.objid === obj.objid && x.otype === obj.otype);
                    idMap[obj.otype + obj.objid] = {
                        key: obj.objid,
                        text: obj.stext,
                        type: obj.otype,
                        selected: false,
                        enabled: true,
                        children: [],
                        expanded: obj.otype === "O" // departmanlar varsayılan açık
                    };
                });

                // Personel verilerini pozisyonlara bağla
                const personelMap = object.filter(o => o.otype === "P").reduce((map, p) => {
                    map[p.realo] = {
                        key: p.objid,
                        text: p.stext,
                        type: p.otype,
                        selected: false,
                        enabled: true,
                        children: []
                    };
                    return map;
                }, {});

                let getIcon = function (node) {
                    let icon, iconTooltip;
                    switch (node.otype) {
                        case "O":
                            [icon, iconTooltip] = ["sap-icon://building", "Organizasyon"]; break;
                        case "S":
                            if (node.vpriox === "AA") [icon, iconTooltip] = ["sap-icon://manager", "Yönetici"];
                            else[icon, iconTooltip] = ["sap-icon://employee", "Pozisyon"]; break;
                        case "P":
                            [icon, iconTooltip] = ["sap-icon://group", "Çalışan"]; break;
                    }
                    return [icon, iconTooltip];
                }

                struc.forEach(rel => {
                    if (rel.otype === "P") {
                        let findedStruc = struc.find(x => x.seqnr === rel.pup) ?? {};
                        const parent = idMap[findedStruc.otype + findedStruc.objid];
                        const child = personelMap[rel.objid];
                        if (parent && child) {
                            [child.icon, child.iconTooltip] = getIcon(rel);
                            parent.children.push(child);
                        }
                    }
                });

                const typeOrder = { S: 0, P: 1, O: 2 };

                let rootNodes = [];
                struc.forEach(node => {
                    const currentItem = idMap[node.otype + node.objid];
                    if (!currentItem) return;
                    [currentItem.icon, currentItem.iconTooltip] = getIcon(node);
                    currentItem.vpriox = node.vpriox;
                    if (node.pup) {
                        let findedStruc = struc.find(x => x.seqnr === node.pup) ?? {};
                        const parentItem = idMap[findedStruc.otype + findedStruc.objid];
                        // const parentItem = idMap[struc.find(x => x.seqnr === node.pup)?.objid];
                        if (parentItem) {
                            parentItem.children.push(currentItem);
                            parentItem.children.sort((a, b) => typeOrder[a.type] - typeOrder[b.type]);
                        } else {
                            rootNodes.push(currentItem);
                        }
                    } else {
                        rootNodes.push(currentItem);
                    }
                });

                // rootNodes[0]?.children.forEach((element, i, arr) => {
                //     [arr[i].icon, arr[i].iconTooltip] = getIcon(element);
                // });

                return rootNodes;
            }
            function restoreSelections(nodes, lastKeys) {
                if (lastKeys.length === 0) {
                    return nodes;
                }
                // return nodes;
                return nodes.map(node => {
                    const isSelected = lastKeys.some((x) => x.objid === node.key && x.otype === node.type);
                    const updatedChildren = node.children ? restoreSelections(node.children, lastKeys) : [];

                    if (isSelected) {
                        updatedChildren.forEach(child => {
                            if (child.type !== "O") {
                                child.selected = false;
                                child.enabled = false;
                            }
                        });
                    }

                    return {
                        ...node,
                        selected: isSelected,
                        enabled: true,
                        children: updatedChildren
                    };
                });
            }

            function collectSelectedKeys(nodes) {
                let keys = [];
                nodes.forEach(n => {
                    if (n.selected) keys.push({ otype: n.type, objid: n.key });
                    if (n.children) keys = keys.concat(collectSelectedKeys(n.children));
                });
                return keys;
            }

            const validKeys = oModel.getProperty("/lastFilters") ?? [];
            const treeData = restoreSelections(buildTree(oData.object, oData.struc), validKeys);

            //new JSONModel({ tree: treeData });
            // treeData[0].children[0].type = "L";
            console.log("Tree:", treeData);
            oModel.setProperty("/tree", treeData);

            // oModel.setDefaultBindingMode(BindingMode.TwoWay);
            let filterByQuery = function (query) {
                if (query?.length === 0) {
                    return;
                }
                query = (query || "").toLocaleLowerCase("tr-TR").trim();
                const filtered = filterTree(treeData, query);
                oTree.collapseAll();
                if (query.length > 2) {
                    oTree.expandToLevel(99);
                } else {
                    oTree.expandToLevel(1);
                }
                that._lastQuery = query;
                oModel.setData({ tree: filtered });
            }
            // 2. Arayüz elemanları
            const oSearchInput = new Input({
                placeholder: "Filtrele (isim, pozisyon, departman)",
                liveChange: function (oEvent) {
                    const query = oEvent.getParameter("value").toLowerCase();
                    filterByQuery(query);
                }
            });

            // 3. Tree kontrolü
            const oTree = new Tree({
                growing: true,
                growingThreshold: 100,          // render 100 items, then wait for scroll
                growingScrollToLoad: true,
                items: {
                    path: "/tree",
                    template: new CustomTreeItem({
                        content: new HBox({
                            items: [
                                new CheckBox({
                                    selected: "{selected}",
                                    enabled: "{enabled}",
                                    select: function (oEvent) {
                                        const context = oEvent.getSource().getBindingContext();
                                        let selected = oEvent.getParameter("selected");
                                        const path = context.getPath();
                                        const data = context.getModel().getProperty(path);
                                        // if (!data.selectionState) {
                                        //     data.selectionState = selected === true ? 0 : 2;
                                        // }
                                        // data.selectionState = (data.selectionState + 1) % 3;
                                        // selected = data.selectionState > 0;

                                        context.getModel().setProperty(path + "/selected", selected);

                                        function updateChildren(children, isEnabled) {
                                            children.forEach(child => {
                                                if (child.type !== "O") {
                                                    child.enabled = !selected && isEnabled;
                                                    child.selected = false;
                                                }
                                            });
                                        }
                                        updateChildren(data.children || [], true);

                                        // function updateChildren(children, isEnabled) {
                                        //     children.forEach(child => {
                                        //         if (child.type !== "O") {
                                        //             child.enabled = !selected && isEnabled;
                                        //             child.selected = false;
                                        //         }
                                        //         if (data.selectionState !== 1 && child.type === "O") {
                                        //             child.selected = data.selectionState === 0 ? false : true;
                                        //             if (child.children) updateChildren(child.children, !selected && isEnabled);
                                        //         }
                                        //         // if (child.children) updateChildren(child.children, !selected && isEnabled);
                                        //     });
                                        // }
                                        // if (data.children && data.children.length > 0) {
                                        //     updateChildren(data.children || [], true);
                                        // } else if (data.selectionState === 1) {
                                        //     data.selectionState === 2;
                                        // }

                                        context.getModel().refresh();
                                        console.log(data);
                                    }
                                }),
                                new Button({
                                    tooltip: "{= ${selected} !== true ? 'Tümünü seç' : 'Seçimi Kaldır' }",
                                    visible: "{= ${type} === 'O' }",
                                    icon: "{= ${selected} !== true ? 'sap-icon://multiselect-all' : 'sap-icon://multiselect-none' }",
                                    type: "Transparent",
                                    press: (oEvent) => {
                                        const context = oEvent.getSource().getBindingContext();
                                        const path = context.getPath();
                                        const data = context.getModel().getProperty(path);
                                        const selected = data.selected = !data.selected;

                                        function updateChildren(children, isEnabled) {
                                            children.forEach(child => {
                                                if (child.type !== "O") {
                                                    child.enabled = !selected && isEnabled;
                                                    child.selected = false;
                                                }
                                                if (child.type === "O") {
                                                    child.selected = selected;
                                                    if (child.children) updateChildren(child.children, !selected && isEnabled);
                                                }
                                            });
                                        }
                                        updateChildren(data.children || [], true);
                                        context.getModel().refresh();
                                    }
                                }),
                                // new Icon({
                                //     visible: "{= ${selectionState} === 2 ? true : false}",
                                //     src: "{= ${selectionState} === 2 ? 'sap-icon://multi-select' : ''}",
                                //     decorative: false
                                // }).addStyleClass("sapUiTinyMargin"),
                                new Icon({
                                    src: "{icon}",
                                    tooltip: "{iconTooltip}",
                                    decorative: false
                                }).addStyleClass("sapUiTinyMargin"),
                                new Text({ text: "{text}" }).addStyleClass("sapUiTinyMargin")
                            ]
                        })
                    }),
                    parameters: {
                        arrayNames: ["children"]
                    }
                }
            });
            oTree.setModel(oModel);
            oTree.expandToLevel(1);
            // filterByQuery(that._lastQuery);
            // oSearchInput.setValue(this._lastQuery);

            // 4. Dialog tanımı
            const oDialog = new Dialog({
                title: "Organizasyon Ağacı",
                contentWidth: "500px",
                contentHeight: "600px",
                content: [
                    new VBox({
                        items: [oSearchInput, oTree]
                    })
                ],
                buttons: [
                    new Button({
                        text: "Filtrele",
                        press: function () {
                            const selectedItems = [];

                            function collectSelected(nodes) {
                                nodes.forEach(n => {
                                    if (n.selected) selectedItems.push(n);
                                    if (n.children) collectSelected(n.children);
                                });
                            }

                            collectSelected(oModel.getProperty("/tree"));
                            console.log("Seçilenler:", selectedItems);

                            const rememberedKeys = collectSelectedKeys(oModel.getProperty("/tree"));
                            oModel.setProperty("/lastFilters", rememberedKeys);
                            that._lastFilters = rememberedKeys;

                            oDialog.close();
                            // _controller.oMainModel.setProperty("/ospFilterCount", rememberedKeys.length);
                            // that._badge.setValue(rememberedKeys.length);
                            // resolve(rememberedKeys);
                            that.fireSelectionChange(rememberedKeys);

                        }
                    }),
                    new Button({
                        text: "Temizle",
                        press: function () {
                            that._lastFilters = [];
                            oModel.setProperty("/lastFilters", that._lastFilters);
                            // that._badge.setValue(0);
                            that.fireSelectionChange([]);
                            oDialog.close();
                        }
                    }),
                    new Button({
                        text: "İptal",
                        press: function () {
                            oDialog.close();
                            // that.fireSelectionChange(rememberedKeys);
                        }
                    })
                ],
                afterClose: function () {
                    oDialog.destroy();
                }
            });

            oDialog.open();

            // 5. Filtreleme fonksiyonu
            function filterTree(nodes, query) {
                return nodes
                    .map(node => {
                        const children = filterTree(node.children || [], query);
                        const match = node.text.toLocaleLowerCase("tr-TR").trim().includes(query);
                        if (match || children.length > 0) {
                            return {
                                ...node,
                                children
                            };
                        }
                        return null;
                    })
                    .filter(Boolean);
            }
        },

        getDateRangeSelector: function () {
            if (!this.oDateRangeSelector) {
                this.oDateRangeSelector = LibraryUtil.findControlByInstance(this._controller, DateRangeSelector);
            }
            return this.oDateRangeSelector;
        },

        getLastFilters: function () {
            switch (true) {
                case LibraryUtil.isManager():
                    if (this._lastFilters.length === 0) {
                        this._lastFilters = [{
                            otype: "M", //Yönetici girişinde ekibi listele
                            objid: "00000000"
                        }];
                    }
                    break;
                case LibraryUtil.isHR():
                    this._lastFilters = [];
                    // let proxyUser = this._controller.oMainModel.getProperty("/proxyUser");
                    // if (!proxyUser || proxyUser !== "") { //Proxy user seçili değilse 
                    //     // this._lastFilters = [{
                    //     //     otype: "H",
                    //     //     objid: "00000000"
                    //     // }];
                    //     this._lastFilters = [];
                    // } else {
                    //     this._lastFilters = []; // Proxy olduğu user gelsin.
                    // }

                    break;
                case LibraryUtil.isTopManager() || LibraryUtil.isAdmMng() || LibraryUtil.isAcc():
                    if (this._lastFilters.length === 0) {
                        this._lastFilters = [{
                            otype: "T",
                            objid: "00000000"
                        }];
                    }

                    break;
                default:
                    break;
            }
            return this._lastFilters || [];
        },

        setLastFilters: function (aFilters) {
            this._lastFilters = Array.isArray(aFilters) ? aFilters : [];

            // Badge güncelle
            // this._badge.setValue(this._lastFilters.length);

            // Eğer model varsa, anında güncelle (isteğe bağlı)
            const oModel = this._controller?.oViewModel;
            if (oModel) {
                oModel.setProperty("/lastFilters", this._lastFilters);
                // this.fireSelectionChange(mEventParams)
            }
        }



    });
});