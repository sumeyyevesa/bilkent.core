sap.ui.define([
    "sap/ui/core/Control",
    "vesacore/utils/LibraryUtil",
    "vesacore/utils/ExcelUtil",
    "sap/ui/model/json/JSONModel",
    "vesacore/controls/CustomPage",
    "sap/m/MessageToast",
    "sap/m/Dialog",
    "sap/m/ScrollContainer",
    "sap/m/FlexBox",
    "sap/m/PDFViewer",
    "sap/m/FlexItemData",
    "sap/m/Button",
    "sap/ui/table/Table",
    "sap/ui/layout/GridData",
    "sap/ui/table/RowAction",
    "sap/ui/table/RowActionItem",
    "sap/ui/table/Column",
    "sap/m/Label",
    "sap/m/Text",
    "sap/m/Image",
    "sap/m/VBox",
    "sap/m/Bar"
], function (
    Control,
    LibraryUtil,
    ExcelUtil,
    JSONModel,
    CustomPage,
    MessageToast,
    Dialog,
    ScrollContainer,
    FlexBox,
    PDFViewer,
    FlexItemData,
    Button,
    Table,
    GridData,
    RowAction,
    RowActionItem,
    Column,
    Label,
    Text,
    Image,
    VBox,
    Bar
) {
    "use strict";

    const UtilControl = Control.extend("vesacore.controls.UtilControl", {

        renderer: {
            apiVersion: 2,
            render: function (oRM, oControl) {
                oRM.openStart("div", oControl);
                oRM.openEnd();
                oRM.close("div");
            }
        },
        // metadata: {
        //     properties: {
        //         "tableId": { type: "string", defaultValue: "" },
        //         "fileName": { type: "string", defaultValue: "" }
        //     },
        //     events: {
        //     }
        // },


        /**
         * @override
         */
        init: function () {
            Control.prototype.init.apply(this, arguments);
            console.log("___VESACORE___UTILS___");
            window.LastActiveController = this;
            // this.oMainModel.setProperty("/dateFormat", "dd.MM.yyyy");
        },

        manuelInit: function () {
            this.getRouter().attachRouteMatched((oEvent) => {
                this.oMainModel.setProperty("/selectedIconTabHeader", oEvent.getParameters().name);
                // this.updateAppTitle();
                // this.request("PernrUserMatchCheck", {});
            });
        },
        updateAppTitle: function () {
            const splitter = " - ";
            let count = 0;
            let intervalId = setInterval(() => {
                const groupName = LibraryUtil.isManager()
                    ? "Yönetim"
                    : LibraryUtil.isTopManager()
                        ? "Üst Yönetim"
                        : LibraryUtil.isHR()
                            ? "IK" : LibraryUtil.isAdmMng()
                                ? "İdari İşler" : LibraryUtil.isAcc()
                                    ? "Muhasebe"
                                    : "";
                let appTitle = document.getElementsByClassName("sapUshellAppTitleText")[0];
                let newValue = appTitle.innerHTML.replaceAll(groupName + splitter, "");
                if (groupName) {
                    newValue = groupName + splitter + newValue;
                }
                if (appTitle.innerHTML === newValue) {
                    count++;
                }
                if (count === 100) {
                    clearInterval(intervalId);
                }
                appTitle.innerHTML = newValue;
            }, 100);


        },

        getMyInfo: async function (pernr) {
            let myInfo = this.oMainModel.getProperty("/myInfo");
            let myInfoPernr = this.oMainModel.getProperty("/myInfoPernr");
            if (!myInfo || pernr !== myInfoPernr || LibraryUtil.isHR()) {
                myInfo = await this.request("Employee_Info", { pernr: pernr });
            }
            this.oMainModel.setProperty("/myInfo", myInfo);
            this.oMainModel.setProperty("/myInfoPernr", pernr);
            return myInfo;
        },

        getPernr: async function () {
            let myInfo = this.oMainModel.getProperty("/myInfo");
            let myInfoPernr = this.oMainModel.getProperty("/myInfoPernr");
            if (!myInfo || LibraryUtil.isHR() || (myInfoPernr && myInfoPernr !== "")) {
                myInfo = await this.getMyInfo();
            }
            return myInfo.pernr;
        },

        log: function (methodName, data, success = false) {
            if (this.logActive) {
                console.log("%c" + (success === true ? "Success" : "Error")
                    + " Service Log: " + methodName,
                    success === true ? "color: #0f0" : "color: #f00");
                console.log(data);
            }
        },

        scrollTo: function (id) {
            document.getElementById(this.byId(id).sId).scrollIntoView({ behavior: "smooth" });
        },


        getBeginOfMonth: function () {
            let date = new Date();
            date.setDate(1);
            return date;
        },

        getEndOfMonth: function () {
            let date = new Date();
            date.setMonth(date.getMonth() + 1);
            date.setDate(0);
            return date;
        },
        clearDatum: function (datum) {
            datum = datum.toString();
            datum = datum.replaceAll("-", "");
            datum = datum.replaceAll("/", "");
            return datum;
        },
        clearUzeit: function (uzeit) {
            return uzeit.toString().replace(/\D/g, "");
        },
        dateToDatum: function (date) {
            if (!date) {
                return "00000000";
            }
            let year = date.getFullYear().toString();
            let month = this.pad2Char((date.getMonth() + 1).toString(), 2);
            let day = this.pad2Char(date.getDate().toString(), 2);
            let result = year + month + day;
            return result;
        },
        dateToDottedDate: function (date) {
            if (!date) {
                return "00000000";
            }
            let year = date.getFullYear().toString();
            let month = this.pad2Char((date.getMonth() + 1).toString(), 2);
            let day = this.pad2Char(date.getDate().toString(), 2);
            let result = day + "." + month + "." + year;
            return result;
        },
        dottedDateToDatum: function (dottedDate) {
            let result = (dottedDate.substring(6, 10) + dottedDate.substring(3, 5) + dottedDate.substring(0, 2));
            return result;
        },
        datumToDottedDate: function (datum) {
            datum = this.clearDatum(datum);
            let result = (datum.substring(6, 8) + "." + datum.substring(4, 6) + "." + datum.substring(0, 4));
            return result;
        },
        datumToDate: function (datum) {
            datum = this.clearDatum(datum);
            let date = new Date();
            date.setFullYear(Number.parseInt(datum.substring(0, 4)));
            date.setMonth(Number.parseInt(datum.substring(4, 6)) - 1);
            date.setDate(Number.parseInt(datum.substring(6, 8)));
            return date;
        },
        datumAndUzeitToDate: function (datum, uzeit) {
            let date = this.datumToDate(datum);
            uzeit = uzeit.toString();
            // let date = new Date();
            date.setHours(Number.parseInt(uzeit.substring(0, 2)));
            date.setMinutes(Number.parseInt(uzeit.substring(2, 4)));
            date.setSeconds(Number.parseInt(uzeit.substring(4, 6)));
            return date;
        },
        uzeitToDottedTime: function (uzeit) {
            uzeit = this.clearUzeit(uzeit);
            let result = uzeit.substring(0, 2) + ":" + uzeit.substring(2, 4);
            // + ":" + datum.substring(4, 6));
            return result;
        },
        pad2Char: function (param, padNumber = 2) {
            let result = param;
            while (result.length !== padNumber) {
                result = "0" + result;
            }
            return result;
        },
        getPictureUrlOfPersonnel: function (pernr) {
            return "/sap/opu/odata/sap/HCMFAB_COMMON_SRV/" +
                "EmployeePictureSet(ApplicationId='VESAHR',EmployeeId='" +
                pernr +
                "')/$value";
        },
        getParameterFromURL: function (parameterName) {
            let parameterValue = UriParameters.fromQuery(window.location.search).get(parameterName);
            if (parameterValue !== null) {
                parameterValue = parameterValue.replace("/", "");
            } else {
                let hash = window.location.hash;
                if (hash.indexOf('?') !== -1) {
                    let parameters = hash.split('?')[1].split("&");
                    parameters.forEach(element => {
                        if (element.indexOf('=') !== -1) {
                            parameterValue = element.split('=')[1];
                        }
                    });
                }
            }
            return parameterValue;
        },

        request: async function (processName, postData, noBusy = false) {
            window.LastActiveController = this;
            this.logActive = true;
            if (!this.service) {
                this.service = this.getOwnerComponent().getModel();
                this.oMainModel.setProperty("/busyList", []);
            }

            if (!processName.includes("Proxy") && processName !== "PernrSearchhelp") {
                await LibraryUtil.waitUntilRequestsResume();
            }

            //Random Color Generate
            let randomNumber = Math.random();
            randomNumber = randomNumber * 0.3 + 0.7;
            const randomColor = "color: #" + Math.floor(randomNumber * 16777215).toString(16) + " ";
            if (noBusy !== true) {
                this.oMainModel.setProperty("/busy", true);
                let newBusyList = this.oMainModel.getProperty("/busyList");
                newBusyList.push(processName);
                this.oMainModel.setProperty("/busyList", newBusyList);
            }

            let setBusyFalse = () => {
                setTimeout(() => {
                    let busyList = this.oMainModel.getProperty("/busyList");
                    busyList.splice(busyList.indexOf(processName), 1);
                    this.oMainModel.setProperty("/busyList", busyList);
                    if (busyList.length === 0) {
                        that.oMainModel.setProperty("/busy", false);
                    }
                }, 50);
            }

            //Create REq Model
            let requestData = {};
            requestData.Processname = processName;
            requestData.Jsondata = JSON.stringify(postData);
            let that = this;
            return new Promise(function (resolve, reject) {
                if (that.logActive) {
                    console.log("%c" + "Method Started: " + processName, randomColor);
                    console.log(postData);
                }
                that.service.create("/GenericEntitySet", requestData, {
                    groupId: "myGroup" + randomNumber,
                    changeSetId: "ChangeSet" + randomNumber,
                    success: (oData) => { //oData -> Jsondata, Processname, Success
                        // that.oMainModel.setProperty("/busy", false);
                        setBusyFalse();
                        let resultObject = that.jsonParse(oData.Jsondata);
                        if (that.logActive) {
                            console.log("%c" + "Method ended with Success: " + processName, randomColor);
                            console.log(resultObject);
                        }
                        resolve(resultObject);
                    },
                    error: (oResponse) => {
                        // that.oMainModel.setProperty("/busy", false);
                        setBusyFalse();
                        // that.handleError(oResponse);
                        if (that.logActive) {
                            console.log("%c" + "Method ended with Error: " + processName, randomColor);
                            // that.log(processName, oResponse, false);
                        }
                        reject(oResponse);
                    },
                });
            });
        },
        jsonParse: function (jsonString) {
            // while (jsonString.includes(":0")) {
            //     jsonString = jsonString.replaceAll(":0", ":");
            // }
            while (jsonString.includes(":,")) {
                jsonString = jsonString.replaceAll(":,", ":null,");
            }
            while (jsonString.includes(":}")) {
                jsonString = jsonString.replaceAll(":}", ":null}");
            }
            return jsonString ? JSON.parse(jsonString) : {};
        },

        handleError: function (oResponse) {
            try {
                var error = this.jsonParse(oResponse.responseText).error;
                error.innererror.errordetails.forEach(element => {
                    this.getMessageManager().addServiceError(element.code, element.message);
                });
            } catch (error) {
                this.getMessageManager().addServiceError("UNKNOWN", "Bilinmeyen Hata!");
            }
        },

        listFiles: async function (awref, prjid, bprid) {
            let res = await this.request("ListDocument", { prjid: prjid, awref: awref, bprid: bprid });
            if (res.length === 1) {
                this.getFile(res[0].pguid, "DOWNLOAD");
                return;
            }
            res.forEach((element, i, arr) => {
                arr[i].uploadDate = this.datumToDottedDate(element.aedtm) + " " + this.uzeitToDottedTime(element.uzeit);
            });
            let oModel = new JSONModel();
            oModel.setData({ files: res });

            let oTable = new Table({
                rows: res,
                selectionMode: "None",
                rowActionCount: 2,
                visibleRowCountMode: "Fixed",
                visibleRowCount: res.length,
                rowActionTemplate: new RowAction({
                    items: [
                        new RowActionItem({
                            type: "Custom",
                            icon: "sap-icon://show",
                            press: (oEvent) => {
                                const ctx = oEvent.getSource().getBindingContext();
                                const data = ctx.getObject();
                                this.getFile(data.pguid, "SHOW");
                            }
                        }),
                        new RowActionItem({
                            type: "Custom",
                            icon: "sap-icon://download",
                            press: (oEvent) => {
                                const ctx = oEvent.getSource().getBindingContext();
                                const data = ctx.getObject();
                                this.getFile(data.pguid, "DOWNLOAD");
                            }
                        }),
                    ]
                }),
                columns: [
                    new Column({
                        width: "5rem",
                        filterProperty: "seqnr",
                        label: new Label({
                            text: "Sıra No"
                        }),
                        template: new Text({
                            text: "{seqnr}",
                            wrapping: false
                        })
                    }),
                    new Column({
                        filterProperty: "objtx",
                        label: new Label({
                            text: "Dosya Adı"
                        }),
                        template: new Text({
                            text: "{objxt}",
                            wrapping: false
                        })
                    }),
                    new Column({
                        width: "5rem",
                        filterProperty: "mtype",
                        label: new Label({
                            text: "Uzantı"
                        }),
                        template: new Text({
                            text: "{mtype}",
                            wrapping: false
                        })
                    }),
                    new Column({
                        width: "10rem",
                        filterProperty: "mtype",
                        label: new Label({
                            text: "Yüklenme Tarihi"
                        }),
                        template: new Text({
                            text: "{uploadDate}",
                            wrapping: false
                        })
                    }),
                ]
            });

            oTable.setModel(oModel);
            oTable.bindRows("/files");

            let oDialog = new Dialog({
                contentWidth: "900px",
                contentHeight: "600px",
                draggable: true,
                title: "Belge No: " + awref,
                content: [
                    oTable
                ],
                endButton: new Button({
                    text: "Kapat",
                    press: () => {
                        oDialog.close();
                        oDialog.destroy();
                    }
                })
            });
            // oDialog.setVisible(true);
            oDialog.open();
        },

        getFile: async function (guid, mode = "DOWNDLOAD") {
            var file = await this.request("GetDocument", {
                guid: guid
            });

            var D = document,
                A = arguments,
                a = D.createElement("a"),
                n = A[1];

            var fileType = file.ftype;
            this.oMainModel.setProperty("/fileType", fileType);
            var base64Index = file.bs64c.indexOf("base64");
            if (!fileType) {
                fileType = file.bs64c.substring(4, base64Index);
            }
            if (base64Index != -1) {
                file.bs64c = file.bs64c.split("base64")[1];
            }

            const blobUrl = await this.b64toBlob(file.bs64c, fileType, file.objxt + "." + file.mtype.toLowerCase());
            jQuery.sap.addUrlWhitelist("blob");
            this.oMainModel.setProperty("/filePath", blobUrl);
            a.href = blobUrl;

            // desteklenen görüntü formatları
            const supportedImageTypes = ['image/png', 'image/jpeg', 'image/jpg'];

            if (mode == "DOWNLOAD" || (mode == "SHOW" && !supportedImageTypes.includes(fileType) && fileType != 'application/pdf')) {
                if ('download' in a) {
                    a.setAttribute("download", n);
                    a.innerHTML = "downloading...";
                    a.download = file.objxt + "." + file.mtype.toLowerCase();
                    D.body.appendChild(a);
                    setTimeout(function () {
                        var e = D.createEvent("MouseEvents");
                        e.initMouseEvent("click", true, false, window, 0, 0, 0, 0, 0, false, false, false, false, 0, null);
                        a.dispatchEvent(e);
                        D.body.removeChild(a);
                    }, 66);
                    return true;
                }
            } else if (mode == "SHOW" && (fileType == 'application/pdf' || supportedImageTypes.includes(fileType))) {
                let oDialog = new Dialog({
                    contentWidth: "900px",
                    contentHeight: "600px",
                    draggable: true,
                    resizable: true,
                    customHeader: new Bar({
                        contentLeft: [
                            new Text({
                                text: file.objxt,
                                wrapping: false
                            }).addStyleClass("sapUiTinyMarginBegin sapUiTinyMarginTopBottom")
                        ],
                        contentRight: [
                            new Button({
                                icon: "sap-icon://download",
                                tooltip: "İndir",
                                press: () => {
                                    const link = document.createElement("a");
                                    link.href = blobUrl;
                                    link.download = file.objxt;
                                    link.click();
                                }
                            })
                        ]
                    }),
                    content: [
                        new ScrollContainer({
                            height: "100%",
                            width: "100%",
                            horizontal: true,
                            vertical: true,
                            content: [
                                new FlexBox({
                                    direction: "Column",
                                    items: [
                                        fileType === 'application/pdf'
                                            ? new PDFViewer({
                                                source: blobUrl,
                                                title: "",
                                                height: "500px",
                                                showDownloadButton: false
                                            }).setLayoutData(new FlexItemData({ growFactor: 1 }))
                                            : new Image({
                                                src: blobUrl,
                                                width: "100%",
                                                height: "100%",
                                                decorative: false,
                                                densityAware: false
                                            })
                                    ]
                                }).addStyleClass("sapUiTinyMargin")
                            ]
                        })
                    ],
                    endButton: new Button({
                        text: "Kapat",
                        press: () => {
                            oDialog.close();
                            oDialog.destroy();
                        }
                    })
                });

                oDialog.open();
                this.oMainModel.setProperty("/pdfHeight", document.getElementById(oDialog.sId).clientHeight * 0.85 + "px");
            } else {
                open(blobUrl, "_blank");
            }
        },
        b64toBlob: async function (b64Data, contentType = '', fileName) {
            var blob = "";
            try {
                blob = new Blob([this.s2ab(atob(b64Data))], {
                    type: contentType + ";"
                });
            } catch (error) {
                blob = new File([b64Data], fileName, { type: contentType });
            }

            const blobUrl = URL.createObjectURL(blob);
            return blobUrl;
        },
        s2ab: function (s) {
            var buf = new ArrayBuffer(s.length);
            var view = new Uint8Array(buf);
            for (var i = 0; i != s.length; ++i) view[i] = s.charCodeAt(i) & 0xFF;
            return buf;
        },
        getMessageManager: function () {
            if (!this._oMessageManager) {
                this._oMessageManager = this.getCustomPage().getMessageManager();
            }
            return this._oMessageManager;
        },

        getCustomPage: function () {
            if (!this._oCustomPage) {
                this._oCustomPage = LibraryUtil.findControlByInstance(this.getAppController(), CustomPage);
            }
            return this._oCustomPage;
        },

        getAppController: function () {
            if (!this._appController) {
                this._appController = this.getOwnerComponent().getRootControl().getController();
            }
            return this._appController;
        },

        attachRouteMatch: function (routeName, fnCallBack) {
            this.getRouter()
                .getRoute(routeName)
                .attachMatched(fnCallBack, this);
        },

        goNavBack: function () {
            let hasPrev = window.history.state.sap.history.length > 1 ? true : false;
            if (hasPrev) {
                window.history.go(-1);
            }
        },

        navTo: function (routeName) {
            this.getRouter().navTo(routeName);
        },

        setModels: async function () {
            /* Main Model */
            this.oMainModel = this.getOwnerComponent().getModel("main");
            this.oMainModel.setSizeLimit(999999);
            this.oMainModel.setProperty("/dateFormat", "dd.MM.yyyy"); //31.12.9999
            /* Main Model */

            /* View Model */
            let oModel = new JSONModel();
            oModel.setSizeLimit(999999);
            this.getView()?.setModel(oModel);
            this.oViewModel = this.getView()?.getModel();
            /* View Model */
            this.viewState = {}
            this.i18nModel = await this.getOwnerComponent().getModel("i18n");
            if (this.i18nModel) {
                this.i18n = await this.i18nModel.getResourceBundle();
            }
        },
        RefreshViewState: function () {
            this.oViewModel.setData(this.viewState, false);
        },
        addToView: function (odata) {
            this.oViewModel.setData(odata, true);
        },
        getProp: function (prop) {
            return this.oViewModel.getProperty(prop);
        },
        setProp: function (prop, data) {
            return this.oViewModel.setProperty(prop, data);
        },
        setBusy: function (busy) {
            this.setProp("/busy", busy);
        },
        getRouter: function () {
            return this.getOwnerComponent().getRouter();
        },
        showToast: function (vMsg) {
            MessageToast.show(vMsg);
        },
        isHR: function () {
            return LibraryUtil.isHR();
        },
        isManager: function () {
            return LibraryUtil.isManager();
        },
        isTopManager: function () {
            return LibraryUtil.isTopManager();
        },
        isEmployee: function () {
            return LibraryUtil.isEmployee();
        },
        isAcc: function () {
            return LibraryUtil.isAcc();
        },
        isSurvey: function () {
            return LibraryUtil.isSurvey();
        },
        isDefense: function () {
            return LibraryUtil.isDefense();
        },
        whoAmI: function () {
            return LibraryUtil.whoAmI();
        },



    });

    UtilControl.loadUtils = function (oController) {
        let instance = new UtilControl();
        // Tüm fonksiyonları controller'a bind ederek ekle
        Object.getOwnPropertyNames(UtilControl.prototype).forEach(function (fnName) {
            if (typeof instance[fnName] === "function" && fnName !== "constructor") {
                oController[fnName] = instance[fnName];//.bind(oController);
            }
        });

        //init
        oController.setModels();
        oController.manuelInit();

        return instance;
    };

    return UtilControl;
});