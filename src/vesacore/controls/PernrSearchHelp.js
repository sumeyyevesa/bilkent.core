sap.ui.define([
    "sap/m/Input",
    "vesacore/utils/LibraryUtil",
    "sap/m/SuggestionItem",
    "sap/m/Column"
], function (
    Input,
    LibraryUtil,
    SuggestionItem,
    Column
) {
    "use strict";

    return Input.extend("vesacore.controls.PernrSearchHelp", {
        renderer: {
            apiVersion: 2,
            render: sap.m.InputRenderer.render
        },
        metadata: {
            properties: {
                "required": { type: "boolean", defaultValue: false }
            },
            events: {
                "select": {
                    parameters: {
                        pernr: { type: "string" },
                        ename: { type: "string" },
                        plntx: { type: "string" },
                        orgtx: { type: "string" },
                        bukrstx: { type: "string" },
                        stat2: { type: "string" },
                    }
                },
            }
        },
        _firstInit: true,
        stat2Texts: {
            "0": "İşten ayrıldı",
            "1": "Çalışmıyor",
            "2": "Emekliler",
            "3": "Etkin",
        },

        /**
         * @override
         */
        init: function () {
            Input.prototype.init.apply(this, arguments);
            this.setFilterSuggests(false); // Önemli!
            this.setShowTableSuggestionValueHelp(false);
            // this.attachLiveChange(this._inputChange);
            this._debouncedInputChange = this._debounce(this._inputChange.bind(this), 300);
            this.attachLiveChange(this._debouncedInputChange);
            this.attachSuggestionItemSelected(this._onSuggestionSelected, this);
            this.setWidth("12rem");
            this.setMaxSuggestionWidth("40rem");
            this.setPlaceholder("Sicil No, Adı Soyadı, Departman, Pozisyon giriniz")

            //Sütünlar
            this.removeAllSuggestionColumns();

            this.addSuggestionColumn(new sap.m.Column({ header: new sap.m.Label({ text: "Adı Soyadı" }) }));
            this.addSuggestionColumn(new sap.m.Column({ header: new sap.m.Label({ text: "Şirket" }) }));
            this.addSuggestionColumn(new sap.m.Column({ header: new sap.m.Label({ text: "Departman" }) }));
            this.addSuggestionColumn(new sap.m.Column({ header: new sap.m.Label({ text: "Pozisyon" }) }));
            this.addSuggestionColumn(new sap.m.Column({ header: new sap.m.Label({ text: "Sicil No" }), width: "5rem" }));
            this.addSuggestionColumn(new sap.m.Column({ header: new sap.m.Label({ text: "İstihdam Durumu" }), width: "6rem" }));
            //Satırlar
            this.bindAggregation("suggestionRows", {
                path: "main>/results",
                template: new sap.m.ColumnListItem({
                    cells: [
                        new sap.m.Text({ text: "{main>ename}" }),
                        new sap.m.Text({ text: "{main>bukrstx}" }),
                        new sap.m.Text({ text: "{main>orgtx}" }),
                        new sap.m.Text({ text: "{main>plntx}" }),
                        new sap.m.Text({ text: "{main>pernr}" }),
                        new sap.m.Text({ text: "{main>stat2Text}" }),
                    ]
                })
            });

            this._prevValue = this.getValue();

        },

        /**
         * @override
         * @param {jQuery.Event} oEvent <p>onBeforeRendering event object</p>
         */
        onBeforeRendering: function (oEvent) {
            Input.prototype.onBeforeRendering.apply(this, arguments);


        },

        /**
         * @override
         * @param {jQuery.Event} oEvent <p>onAfterRendering event object</p>
         */
        onAfterRendering: function (oEvent) {
            Input.prototype.onAfterRendering.apply(this, arguments);
            if (this._firstInit === true) {
                this._controller = LibraryUtil.getController(this);
                this._view = LibraryUtil.getView(this);
                this._firstInit = false;
            }

        },
        /**
         * @override
         * @param {jQuery.Event} oEvent <p>On focus in event.</p>
         */
        onfocusin: function (oEvent) {
            Input.prototype.onfocusin.apply(this, arguments);
            this._prevValue = this.getValue();
            let that = this;
            setTimeout(function () {
                var domRef = that.getDomRef("inner");
                if (domRef) {
                    domRef.select();
                }
            }, 0);

        },
        /**
         * @override
         * @param {object} oEvent 
         * @param {object} [mParameters] <p>Additional event parameters to be passed in to the change event handler if the value has changed</p>
         * @param {string} sNewValue <p>Passed value on change</p>
         * @returns {boolean|undefined}
         */
        onChange: function (oEvent, mParameters, sNewValue) {
            // if (sNewValue || "" === this._prevValue) {
            //     return; // Değişiklik yoksa çık
            // }
            // this._prevValue = sNewValue;
            // get the new value
            const newVal = this.getValue();
            // if nothing really changed, don’t fire anything
            if (newVal === this._prevValue) {
                return;
            }
            // otherwise update the snapshot
            this._prevValue = newVal;

            // now call the base class
            var vReturn = Input.prototype.onChange.apply(this, arguments);
            if (!this.getSelectedRow()) {
                this._selected = {};
                this.setValue("");
                this.fireSelect(this._selected);
            }

            return vReturn;
        },

        _inputChange: async function (oParams) {
            let value = oParams.value;

            if (value.length > 0) {
                this.setShowSuggestion(true);
                let result = await this._controller.request("PernrSearchhelp", { input: value }, true);
                result.forEach((element, i, arr) => {
                    arr[i].stat2Text = this.stat2Texts[element.stat2];
                });
                this._controller.oMainModel.setProperty("/results", result || []);
            } else {
                this.setShowSuggestion(false);
                this._controller.oMainModel.setProperty("/results", []);
            }

        },

        _onSuggestionSelected: function (oEvent) {
            const item = oEvent.getParameter("selectedRow");
            const context = item.getBindingContext("main");
            const data = context.getObject();
            this._selected = {
                pernr: data.pernr,
                ename: data.ename,
                plntx: data.plntx,
                orgtx: data.orgtx,
                bukrstx: data.bukrstx,

            };
            this.fireSelect(this._selected);
        },
        getSelected: function () {
            return this._selected || {};
        },
        _debounce: function (fn, delay) {
            let timer;
            return function (oEvent) {
                let params = oEvent.getParameters();
                clearTimeout(timer);
                timer = setTimeout(() => {
                    fn.call(this, params);
                }, delay);
            };
        },



    });
});