sap.ui.define([
    "sap/m/Button",
    "sap/ui/core/Core",
    "sap/m/MessagePopover",
    "sap/m/MessageItem",
    "sap/ui/core/message/Message",
    "sap/ui/core/MessageType",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/ValidateException",
    "sap/m/ButtonType"
], function (
    Button,
    Core,
    MessagePopover,
    MessageItem,
    Message,
    MessageType,
    JSONModel,
    ValidateException,
    ButtonType
) {
    "use strict";

    return Button.extend("vesacore.controls.MessageManager", {

        renderer: {
            apiVersion: 2,
            render: sap.m.ButtonRenderer.render
        },

        _serviceErrorText: ":::SERVICE_ERROR:::",

        /**
         * @override
         */
        init: function () {
            Button.prototype.init.apply(this, arguments);
            this.setVisible(false);
            this.attachEvent("press", this._onButtonHandleMessagePopoverPress);
            this._getMessageManager().removeAllMessages();

            let oMessageModel = this._getMessageManager().getMessageModel();
            this.setModel(oMessageModel, "message");

            this.createMessagePopover();

        },
        _getMessageManager: function () {
            if (!this._MessageManager) {
                this._MessageManager = Core.getMessageManager();
                this.core = Core;
            }
            return this._MessageManager;
        },
        _onButtonHandleMessagePopoverPress: function (oEvent) {
            if (!this._oMp) {
                this.createMessagePopover();
            }
            this._oMp.toggle(oEvent.getSource());
        },

        createMessagePopover: function () {
            var that = this;

            this._oMp = new MessagePopover({
                activeTitlePress: function (oEvent) {
                    var oItem = oEvent.getParameter("item"),
                        oPage = that._getView().byId("page"),
                        oMessage = oItem.getBindingContext("message").getObject(),
                        oControl = Element.registry.get(oMessage.getControlId());

                    if (oControl) {
                        oPage.scrollToElement(oControl.getDomRef(), 200, [0, -100]);
                        setTimeout(function () {
                            var bIsBehindOtherElement = isBehindOtherElement(oControl.getDomRef());
                            if (bIsBehindOtherElement) {
                                this.close();
                            }
                            if (oControl.isFocusable()) {
                                oControl.focus();
                            }
                        }.bind(this), 300);
                    }
                },
                items: {
                    path: "message>/",
                    template: new MessageItem(
                        {
                            title: "{message>message}",
                            subtitle: "{= ${message>code} ? ${message>code} : ${message>additionalText}}", //code for service errors other options custom error
                            // groupName: { parts: [{ path: 'message>controlIds' }], formatter: this.getGroupName },
                            // activeTitle: { parts: [{ path: 'message>controlIds' }], formatter: this.isPositionable },
                            type: "{message>type}",
                            description: "{message>description}"
                        })
                },
                // groupItems: true
            });

            this.addDependent(this._oMp);
            // this._open();
            // this.close();

            this._oMp.getBinding("items").attachChange(function (oEvent) {

                //message modele müdahele alanı
                let oMessageModel = this.getModel("message");
                let oMessageData = oMessageModel.getData();
                // oMessageData.forEach((element, i, arr) => {
                //     if (element.code) {
                //         arr[i].code = "Hata Kodu: " + element.code;//.split("/")[1];
                //     }
                // });
                oMessageModel.setData(oMessageData);



                // this._oMp.navigateBack();
                var type = this._buttonTypeFormatter();
                var icon = this._buttonIconFormatter();
                var text = this._highestSeverityMessages();
                this.setType(type);
                this.setIcon(icon);
                this.setText(text);
                if (!type) {
                    this.close();
                } else {
                    this._open();
                }
            }.bind(this));
        },
        _getView: function () {
            var oView = this.getParent();
            while (!oView.getController) {
                oView = oView.getParent();
            }
            return oView;
        },
        _getController: function () {
            var oView = this._getView();
            return oView.getController();
        },

        getGroupName: function (sControlId) {
            // the group name is generated based on the current layout
            // and is specific for each use case
            var oControl = Element.registry.get(sControlId);

            if (oControl) {
                var sFormSubtitle = oControl.getParent().getParent().getTitle().getText(),
                    sFormTitle = oControl.getParent().getParent().getParent().getTitle();

                return sFormTitle + ", " + sFormSubtitle;
            }
        },

        isPositionable: function (sControlId) {
            // Such a hook can be used by the application to determine if a control can be found/reached on the page and navigated to.
            return sControlId ? true : true;
        },


        _handleRequiredField: function (oControl) {
            var hasError = false;
            var sTarget = oControl.getId() + "handleRequiredField";
            this._removeMessageFromTarget(sTarget);

            try {
                var value = null;
                var controlType = oControl.getMetadata().getName();
                var label = oControl.getLabels?.().filter(l => l instanceof sap.m.Label)[0]?.getText()
                    || oControl.getParent()?.getLabel?.()?.getText()
                    || oControl.getParent()?.getText?.()
                    || oControl.getTooltip?.();

                switch (controlType) {
                    case "sap.m.Input":
                    case "sap.m.TextArea":
                    case "sap.m.ComboBox":
                    case "sap.m.MultiInput":
                    case "sap.m.MaskInput":
                    case "sap.m.SearchField":
                        value = oControl.getValue();
                        break;

                    case "sap.m.MultiComboBox":
                        value = oControl.getSelectedItems();
                        break;

                    case "sap.m.Select":
                        value = oControl.getSelectedKey();
                        break;

                    case "sap.m.DatePicker":
                    case "sap.m.TimePicker":
                        value = oControl.getDateValue?.() || oControl.getValue();
                        break;

                    case "sap.m.DateRangeSelection":
                        var from = oControl.getDateValue();
                        var to = oControl.getSecondDateValue();
                        value = from && to;
                        break;

                    case "sap.m.CheckBox":
                    case "sap.m.RadioButton":
                    case "sap.m.Switch":
                        value = oControl.getSelected();
                        break;

                    case "sap.m.Slider":
                    case "sap.m.StepInput":
                        value = oControl.getValue();
                        break;

                    case "sap.m.SegmentedButton":
                        value = oControl.getSelectedKey();
                        break;

                    case "sap.m.Tokenizer":
                        value = oControl.getTokens();
                        break;

                    case "sap.m.RatingIndicator":
                        value = oControl.getValue();
                        break;

                    case "sap.m.Text":
                        value = oControl.getText();
                        break;
                    case "vesacore.controls.FileReader":
                        value = oControl.fileRaw;
                        break;
                    default:
                        console.warn("Desteklenmeyen kontrol:", controlType);
                        return false;
                }

                var isEmpty =
                    value === "" ||
                    value === null ||
                    value === undefined ||
                    (typeof value === "boolean" && value === false) ||
                    (Array.isArray(value) && value.length === 0);

                if (isEmpty) {
                    hasError = true;

                    this._getMessageManager().addMessages(
                        new sap.ui.core.message.Message({
                            message: "Zorunlu alan",
                            type: sap.ui.core.MessageType.Error,
                            additionalText: `"${label || 'Bu alan'}" doldurulmalıdır`,
                            target: sTarget,
                            processor: this.getModel(),
                            code: ""
                        })
                    );
                }

            } catch (e) {
                console.error("Zorunlu alan kontrolü hatası:", e);
            }

            return hasError;
        },


        _checkInputConstraints: function (oInput) {
            var hasError = false;
            var oBinding = oInput.getBinding("value"),
                sValueState = "None",
                sTarget = oInput.sId + "checkInputConstraints";

            this._removeMessageFromTarget(sTarget);

            try {
                oBinding.getType()?.validateValue(oInput.getValue());
            } catch (oException) {
                if (oException instanceof ValidateException) {
                    sValueState = "Warning";
                    hasError = true;
                    this._getMessageManager().addMessages(
                        new Message({
                            message: this.getMessageOfInput(oInput),
                            type: MessageType.Warning,
                            additionalText: oInput.getLabels()[0].getText(),
                            description: this.getDescriptionOfInput(oInput),
                            target: sTarget,
                            processor: this.getModel(),
                            code: ""
                        })
                    );
                }
            }

            oInput.setValueState(sValueState);
            return hasError;
        },

        getMessageOfInput: function (oInput) {
            return this.getCustomDataOfInput(oInput, "message");
        },
        getDescriptionOfInput: function (oInput) {
            return this.getCustomDataOfInput(oInput, "description");
        },
        getCustomDataOfInput: function (oInput, key) {
            var datas = oInput.getCustomData();
            var val = "";
            datas.forEach(element => {
                if (element.getKey() === key) {
                    val = element.getValue();
                    return;
                }
            });
            if (!val) {
                var label = oInput.getLabels()[0].getText();
                return `Custom Data "${key}" undefined for ${label}`;
            } else {
                return val;
            }

        },

        _getMessageData: function () {
            return this._getMessageManager().getMessageModel().getData();
        },

        _removeMessageFromTarget: function (sTarget) {
            this._getMessageData().forEach(function (oMessage) {
                if (oMessage.target === sTarget) {
                    this._getMessageManager().removeMessages(oMessage);
                }
            }.bind(this));
        },

        _removeAllServiceMessages: function () {
            this._getMessageData().forEach(function (oMessage) {
                if (oMessage.target.startsWith(this._serviceErrorText)) {
                    this._getMessageManager().removeMessages(oMessage);
                }
            }.bind(this));
        },

        _removeAllMessages: function () {
            this._getMessageData().forEach(function (oMessage) {
                this._getMessageManager().removeMessages(oMessage);
            }.bind(this));
        },

        // Display the button type according to the message with the highest severity
        // The priority of the message types are as follows: Error > Warning > Success > Info
        _buttonTypeFormatter: function () {
            var sHighestSeverity;
            var aMessages = this._getMessageManager().getMessageModel().oData;
            aMessages.forEach(function (sMessage) {
                switch (sMessage.type) {
                    case "Error":
                        sHighestSeverity = ButtonType.Reject;
                        break;
                    case "Warning":
                        sHighestSeverity = sHighestSeverity !== ButtonType.Reject ? ButtonType.Emphasized : sHighestSeverity;
                        break;
                    case "Success":
                        sHighestSeverity = sHighestSeverity !== ButtonType.Reject && sHighestSeverity !== ButtonType.Emphasized ? ButtonType.Accept : sHighestSeverity;
                        break;
                    default:
                        sHighestSeverity = !sHighestSeverity ? ButtonType.Default : sHighestSeverity;
                        break;
                }
            });

            return sHighestSeverity;
        },

        // Display the number of messages with the highest severity
        _highestSeverityMessages: function () {
            var sHighestSeverityIconType = this._buttonTypeFormatter();
            var sHighestSeverityMessageType;

            switch (sHighestSeverityIconType) {
                case "Negative":
                    sHighestSeverityMessageType = "Error";
                    break;
                case "Critical":
                    sHighestSeverityMessageType = "Warning";
                    break;
                case "Success":
                    sHighestSeverityMessageType = "Success";
                    break;
                default:
                    sHighestSeverityMessageType = !sHighestSeverityMessageType ? "Information" : sHighestSeverityMessageType;
                    break;
            }

            return this._getMessageManager().getMessageModel().oData.reduce(function (iNumberOfMessages, oMessageItem) {
                return oMessageItem.type === sHighestSeverityMessageType ? ++iNumberOfMessages : iNumberOfMessages;
            }, 0) || "";
        },

        // Set the button icon according to the message with the highest severity
        _buttonIconFormatter: function () {
            var sIcon;

            var aMessages = this._getMessageManager().getMessageModel().oData;

            aMessages.forEach(function (sMessage) {
                switch (sMessage.type) {
                    case "Error":
                        sIcon = "sap-icon://error";
                        break;
                    case "Warning":
                        sIcon = sIcon !== "sap-icon://error" ? "sap-icon://alert" : sIcon;
                        break;
                    case "Success":
                        sIcon = sIcon !== "sap-icon://error" && sIcon !== "sap-icon://alert" ? "sap-icon://sys-enter-2" : sIcon;
                        break;
                    default:
                        sIcon = !sIcon ? "sap-icon://information" : sIcon;
                        break;
                }
            });

            return sIcon;
        },

        _getRandomId: function () {
            return "id" + (Math.random() * 999999999999999);
        },

        checkInput: function (oInput) {

            this.setVisible(true);

            var hasErrorCon = this._checkInputConstraints(oInput);
            if (hasErrorCon === false) { //Kural hatası yoksa zorunluluğa bak
                if ((oInput.getRequired && oInput.getRequired()) || oInput.getLabels()[0].getRequired()) {
                    var hasErrorReq = this._handleRequiredField(oInput);
                }
            }
            var messages = this._getMessageData();
            if (messages.length > 0) {
                this.open();
            } else {
                this.close();
            }
        },
        checkInputById: function (thisArg, id) {
            this.checkInput(thisArg.byId(id));
        },
        _open: function () {
            this.setVisible(true);
            setTimeout(function () {
                this._oMp.openBy(this);
            }.bind(this), 200);
        },
        open: function () {
            var messages = this._getMessageData();
            if (messages.length > 0) {
                this._open();
            }
        },
        close: function () {
            // setTimeout(() => {
            this.setVisible(false);
            this._oMp.close();
            // }, 100);
        },

        clear: function () {
            this._removeAllMessages();
        },

        addMessage: function (id, type, message, additionalText, description) {
            var msgId = id ?? this._getRandomId();
            this._getMessageManager().addMessages(
                new Message({
                    message: message,
                    type: type,
                    additionalText: additionalText,
                    description: description,
                    target: msgId,
                    processor: this.getModel()
                })
            );
            this.open();
            return msgId;
        },

        addSuccessMessage: function (id, message, additionalText, description) {
            return this.addMessage(id, MessageType.Success, message, additionalText, description);
        },

        addErrorMessage: function (id, message, additionalText, description) {
            return this.addMessage(id, MessageType.Error, message, additionalText, description);
        },

        addWarningMessage: function (id, message, additionalText, description) {
            return this.addMessage(id, MessageType.Warning, message, additionalText, description);
        },

        addErrorMessageWithId: function (id, message, additionalText, description) {
            return this.addMessage(id, MessageType.Error, message, additionalText, description);
        },

        addServiceError: function (code, message) {
            // this._getMessageManager().removeAllMessages();
            var serviceErrorCode = this._serviceErrorText + code;
            this.addErrorMessageWithId(serviceErrorCode, message, code, "");
        },

        removeMessage(messageId) {
            this._removeMessageFromTarget(messageId);
        },

        removeAllServiceErrors: function () {
            this._removeAllServiceMessages();
        },

        hasError: function () {
            if (this._getMessageData().filter(m => !m.technical).length > 0) {
                return true;
            } else {
                return false;
            }
        }

    });
});