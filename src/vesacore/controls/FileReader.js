sap.ui.define([
    "sap/ui/unified/FileUploader",
    "vesacore/utils/LibraryUtil",
    "sap/m/Button",
    "sap/m/Dialog",
    "sap/m/Text",
    "sap/m/Image",
    "sap/m/PDFViewer",
    "sap/ui/core/Core",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/m/HBox",
    "sap/ui/model/json/JSONModel"
], function (
    FileUploader,
    LibraryUtil,
    Button,
    Dialog,
    Text,
    Image,
    PDFViewer,
    Core,
    Table,
    Column,
    ColumnListItem,
    HBox,
    JSONModel
) {
    "use strict";

    return FileUploader.extend("vesacore.controls.FileReader", {
        renderer: {
            apiVersion: 2,
            render: sap.ui.unified.FileUploaderRenderer.render 
        },

        metadata: {
            properties: {
                "required": { type: "boolean", defaultValue: false },
                "multiple": { type: "boolean", defaultValue: false },
                "showPreviewButton": { type: "boolean", defaultValue: false }
            },
            events: {
                "fileChange": {
                    parameters: {
                        file: { type: "object" },
                        files: { type: "object[]" }
                    }
                }
            }
        },

        init: function () {
            FileUploader.prototype.init.apply(this, arguments);
            this.attachChange(this._fileChange);
            this.setMultiple(this.getMultiple());
            this._createPreviewDialog();
            this._createMultiplePreviewDialog();
            this._initPreviewButton();
        },

        onAfterRendering: function () {
            FileUploader.prototype.onAfterRendering.apply(this, arguments);
            this.reset();
            this._oPreviewButton?.setVisible(false);
            // this.file = null;
            // this.fileRaw = null;
            // this.files = [];
        },

        _initPreviewButton: function () {
            this._oPreviewButton = new Button({
                icon: "sap-icon://display",
                tooltip: "Dosyayı Görüntüle",
                visible: false,
                press: function () {
                    if (this.getMultiple() && this.files?.length > 1) {
                        this.openMultiFileDialog();
                    } else {
                        const file = this.getMultiple() ? this.files?.[0] : this.file;
                        if (file) {
                            this._showFilePreview(file);
                        }
                    }
                }.bind(this)
            }).addStyleClass("fileReaderPreviewBtn");

            this.addDependent(this._oPreviewButton);
        },

        reset: function () {
            this._updatePreviewButton([]);

            const oMessageManager = LibraryUtil.getController(this)?.getMessageManager();
            oMessageManager?.removeMessage("fileRequiredErrorId");
        },

        _createPreviewDialog: function () {
            this._oPreviewDialog = new Dialog({
                title: "Dosya Önizleme",
                contentWidth: "600px",
                contentHeight: "600px",
                content: [
                    new Text({ text: "Dosya önizleme desteklenmiyor." }),
                    new Image(),
                    new PDFViewer({
                        source: "",
                        height: "100%",
                        width: "100%",
                        showDownloadButton: false
                    }).addStyleClass("noDownloadPdfViewer")
                ],
                endButton: new Button({
                    text: "Kapat",
                    press: function () {
                        this._oPreviewDialog.close();
                    }.bind(this)
                })
            });
        },

        _createMultiplePreviewDialog: function () {
            this._oMultiplePreviewDialog = new Dialog({
                title: "Yüklenen Dosyalar",
                contentWidth: "700px",
                contentHeight: "500px",
                content: [
                    new Table({
                        columns: [
                            new Column({ header: new Text({ text: "Sıra No" }) }),
                            new Column({ header: new Text({ text: "Dosya Adı" }) }),
                            new Column({ header: new Text({ text: "Uzantı" }) }),
                            new Column({ header: new Text({ text: "İşlem" }) })
                        ],
                        items: {
                            path: "/",
                            template: new ColumnListItem({
                                cells: [
                                    new Text({ text: "{seqnr}" }),
                                    new Text({ text: "{objxt}" }),
                                    new Text({ text: "{mtype}" }),
                                    new HBox({
                                        items: [
                                            new Button({
                                                icon: "sap-icon://display",
                                                type: "Transparent",
                                                press: function (oEvent) {
                                                    const oCtx = oEvent.getSource().getBindingContext();
                                                    const oFile = oCtx.getObject();
                                                    this._showFilePreview(oFile);
                                                }.bind(this)
                                            })
                                        ]
                                    })
                                ]
                            })
                        }
                    }).setModel(new JSONModel())
                ],
                endButton: new Button({
                    text: "Kapat",
                    press: function () {
                        this._oMultiplePreviewDialog.close();
                    }.bind(this)
                })
            });
        },

        _fileChange: function (oEvent) {
            const oFiles = Array.from(oEvent.getParameters().files || []);

            if (!oFiles.length) {
                this._oPreviewButton?.setVisible(false);
                return;
            }

            if (this.getMultiple()) {
                this._processMultipleFiles(oFiles).then((results) => {
                    this.fireFileChange({ files: results });
                    this._updatePreviewButton(results);
                });
            } else {
                this.fileRaw = oFiles[0];
                this.getFile().then(() => {
                    this.fireFileChange({ file: this.file });
                    this._updatePreviewButton([this.file]);
                });
            }
        },

        _updatePreviewButton: function (aFiles) {
            if (this.getShowPreviewButton() && aFiles.length > 0) {
                this._oPreviewButton.setVisible(true);
                Core.byId(this.getId())?.$().next(".fileReaderPreviewBtn").insertAfter(this.$());
            } else {
                this._oPreviewButton.setVisible(false);
            }
        },

        _showFilePreview: function (oFile) {
            if (!oFile) return;

            const sFileType = oFile.mtype.toLowerCase();
            const sContent = oFile.bs64c;
            const oDialog = this._oPreviewDialog;
            const aContent = oDialog.getContent();

            aContent.forEach(function (oContent) {
                oContent.setVisible(false);
            });

            if (sFileType.match(/(jpg|jpeg|png)$/)) {
                const oImage = aContent[1];
                oImage.setSrc("data:image/" + sFileType + ";base64," + sContent);
                oImage.setVisible(true);
            } else if (sFileType === "pdf") {
                const byteCharacters = atob(sContent);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: "application/pdf" });
                const objectUrl = URL.createObjectURL(blob);

                const oPdfViewer = aContent[2];
                oPdfViewer.setSource(objectUrl);
                oPdfViewer.setVisible(true);
            } else {
                const oText = aContent[0];
                oText.setText("Dosya türü (" + sFileType + ") önizleme için desteklenmiyor.");
                oText.setVisible(true);
            }

            oDialog.open();
        },

        openMultiFileDialog: function () {
            if (!this._oMultiplePreviewDialog) {
                this._createMultiplePreviewDialog();
            }
            const oData = this.files || [];
            console.log("Yüklenen dosyalar:", oData);
            const oModel = this._oMultiplePreviewDialog.getContent()[0].getModel();
            oModel.setData(oData);
            this._oMultiplePreviewDialog.open();
        },

        readFile: function (file) {
            let reader = new FileReader();
            return new Promise(function (resolve, reject) {
                reader.onload = async function (e) {
                    let vContent = e.currentTarget.result;
                    let fileNames = file.name.split(".");
                    let fileType = fileNames[fileNames.length - 1];
                    let fileName = file.name.substring(0, file.name.indexOf(fileType) - 1);
                    let mimeType = vContent.substring(5, vContent.indexOf(';base64'));
                    vContent = vContent.split("base64,")[1];
                    resolve({
                        prjid: "SA",
                        awref: "",
                        objxt: fileName,
                        mtype: fileType,
                        ftype: mimeType,
                        bs64c: vContent,
                        indeu: "I"
                    });
                }
                reader.readAsDataURL(file);
            });
        },

        _processMultipleFiles: async function (aFiles) {
            const readPromises = aFiles.map((file, index) => {
                return this.readFile(file).then(fileObj => {
                    fileObj.seqnr = index + 1;
                    return fileObj;
                });
            });
            const results = await Promise.all(readPromises);
            this.files = results;

            const oMessageManager = LibraryUtil.getController(this)?.getMessageManager();
            const fileRequiredErrorId = "fileRequiredErrorId";

            if (this.getRequired() && (!results || !results.length)) {
                oMessageManager?.addWarningMessage(
                    fileRequiredErrorId,
                    "Doküman Yükleme Zorunluluğu",
                    "Talebiniz için en az bir doküman yüklemelisiniz!",
                    ""
                );
                return [];
            } else {
                oMessageManager?.removeMessage(fileRequiredErrorId);
            }

            return results;
        },

        getFile: async function () {
            let fileRequiredErrorId = "fileRequiredErrorId";
            let oMessageManager = LibraryUtil.getController(this)?.getMessageManager();

            if (this.fileRaw) {
                this.file = await this.readFile(this.fileRaw);
            }

            if (oMessageManager && this.getRequired()) {
                if (!this.file) {
                    oMessageManager.addWarningMessage(
                        fileRequiredErrorId,
                        "Doküman Yükleme Zorunluluğu",
                        "Talebiniz için destekleyici bir doküman yüklemelisiniz!",
                        ""
                    );
                    return {};
                } else {
                    oMessageManager.removeMessage(fileRequiredErrorId);
                }
            }
            return this.file || {};
        },

        exit: function () {
            if (this._oPreviewDialog) {
                this._oPreviewDialog.destroy();
            }
            if (this._oMultiplePreviewDialog) {
                this._oMultiplePreviewDialog.destroy();
            }
            if (this._oPreviewButton) {
                this._oPreviewButton.destroy();
            }
            FileUploader.prototype.exit.apply(this, arguments);
        },

    });
});
