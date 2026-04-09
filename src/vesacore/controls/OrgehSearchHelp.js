sap.ui.define([
	"sap/m/Input",
	"vesacore/utils/LibraryUtil",
	"sap/m/Column"
], function (Input, LibraryUtil, Column) {
	"use strict";

	return Input.extend("vesacore.controls.OrgehSearchHelp", {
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
						orgeh: { type: "string" },
						orgtx: { type: "string" }
					}
				}
			}
		},

		_firstInit: true,

		init: function () {
			Input.prototype.init.apply(this, arguments);
			this.setFilterSuggests(false);
			this._debouncedInputChange = this._debounce(this._inputChange.bind(this), 300);
			this.attachLiveChange(this._debouncedInputChange);
			this.attachSuggestionItemSelected(this._onSuggestionSelected, this);
			this.setWidth("12rem");
			this.setMaxSuggestionWidth("40rem");
			this.setPlaceholder("Birim kodu, adı giriniz");

			this.removeAllSuggestionColumns();

			this.addSuggestionColumn(new Column({ header: new sap.m.Label({ text: "Birim Adı" }) }));
			this.addSuggestionColumn(new Column({ header: new sap.m.Label({ text: "Birim Kodu" }) }));

			this.bindAggregation("suggestionRows", {
				path: "main>/results",
				template: new sap.m.ColumnListItem({
					cells: [
						new sap.m.Text({ text: "{main>orgtx}" }),
						new sap.m.Text({ text: "{main>orgeh}" })
					]
				})
			});

			this._prevValue = this.getValue();
		},

		onBeforeRendering: function () {
			Input.prototype.onBeforeRendering.apply(this, arguments);
		},

		onAfterRendering: function () {
			Input.prototype.onAfterRendering.apply(this, arguments);
			if (this._firstInit) {
				this._controller = LibraryUtil.getController(this);
				this._view = LibraryUtil.getView(this);
				this._firstInit = false;
			}
		},

		onfocusin: function () {
			Input.prototype.onfocusin.apply(this, arguments);
			this._prevValue = this.getValue();
			setTimeout(() => {
				const domRef = this.getDomRef("inner");
				if (domRef) {
					domRef.select();
				}
			}, 0);
		},

		onChange: function (oEvent, mParameters, sNewValue) {
			const newVal = this.getValue();
			if (newVal === this._prevValue) return;
			this._prevValue = newVal;

			const vReturn = Input.prototype.onChange.apply(this, arguments);
			if (!this.getSelectedRow()) {
				this._selected = {};
				this.setValue("");
				this.fireSelect(this._selected);
			}
			return vReturn;
		},

		_inputChange: async function (oParams) {
			const value = oParams.value;

			if (value.length > 0) {
				this.setShowSuggestion(true);
				let result = await this._controller.request("OrgehSearchhelp", { input: value }, true);
				this._controller.oMainModel.setProperty("/results", result);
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
				orgeh: data.orgeh,
				orgtx: data.orgtx
			};

			this.fireSelect(this._selected);
		},

		getSelected: function () {
			return this._selected || {};
		},

		_debounce: function (fn, delay) {
			let timer;
			return function (oEvent) {
				const params = oEvent.getParameters();
				clearTimeout(timer);
				timer = setTimeout(() => {
					fn.call(this, params);
				}, delay);
			};
		}
	});
});
