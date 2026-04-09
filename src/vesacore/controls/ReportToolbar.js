sap.ui.define([
    "sap/m/Button",
    "vesacore/controls/DateRangeSelector",
    "vesacore/controls/OrganizationalFilter",
    "vesacore/controls/Table2Excel",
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
    "sap/m/Select",
    "sap/ui/core/Item",
], function (
    Button,
    DateRangeSelector,
    OrganizationalFilter,
    Table2Excel,
    LibraryUtil,
    Text,
    VBox,
    HBox,
    Dialog,
    Input,
    Tree,
    CheckBox,
    CustomTreeItem,
    Icon,
    Select,
    Item
) {
    "use strict";

    return HBox.extend("vesacore.controls.ReportToolbar", {

        renderer: {
            apiVersion: 2,
            render: sap.m.HBoxRenderer.render
        },
        metadata: {
            properties: {
                "tableId": { type: "string", defaultValue: "" },
                "fileName": { type: "string", defaultValue: "" },
                "rangeType": { type: "string", defaultValue: "One Month" },
                "searchMode": { type: "string", defaultValue: "" },
                "hideOrgFilter": { type: "boolean", defaultValue: false },
            },
            events: {
                "filtersChange": {
                    parameters: {
                        startDate: { type: "object" },
                        endDate: { type: "object" },
                        ospData: { type: "object" }
                    }
                },
            }
        },

        _controller: undefined,
        _view: undefined,
        _firstInit: true,
        _lastFilers: {},
        dateRangeSelectorId: "",

        /**
         * @override
         */
        init: function () {
            HBox.prototype.init.apply(this, arguments);

            this.dateRangeSelectorId = "dateRangeSelectorId" + Math.random();

            this._organizationalFilter = new OrganizationalFilter(
                {
                    dateRangeSelectorId: this.dateRangeSelectorId,
                    selectionChange: this._filtersChange.bind(this),
                    searchMode: this.getSearchMode()
                });
            this._organizationalFilter.addStyleClass("sapUiTinyMarginEnd");

            this._rangeTypeSelect = new Select({
                forceSelection: true,
                selectedKey: "",
                items: [
                    new Item({
                        key: "Week",
                        text: "Hafta"
                    }),
                    new Item({
                        key: "One Month",
                        text: "Ay"
                    }),
                    new Item({
                        key: "ThreeMonth",
                        text: "3 Ay"
                    }),
                    new Item({
                        key: "Year",
                        text: "Yıl"
                    }),
                ],
                change: (oEvent) => {
                    let sRangeType = this._rangeTypeSelect.getSelectedKey();
                    this.setProperty("rangeType", sRangeType, true);
                    this._dateRangeSelector.setType(sRangeType);
                    this._filtersChange(oEvent);
                }

            });
            this._rangeTypeSelect.addStyleClass("sapUiTinyMarginEnd");

            this._dateRangeSelector = new DateRangeSelector(this.dateRangeSelectorId, { dateRangeChange: this._filtersChange.bind(this) });
            this._dateRangeSelector.addStyleClass("sapUiTinyMarginEnd");
            this._restoreFiltersFromCache();
        },

        /**
         * @override
         * @param {jQuery.Event} oEvent <p>onBeforeRendering event object</p>
         */
        onBeforeRendering: function (oEvent) {
            HBox.prototype.onBeforeRendering.apply(this, arguments);
            if (this._firstInit === true) {
                if (!this.getHideOrgFilter()) {
                    this._organizationalFilter.setSearchMode(this.getSearchMode());
                    this.addItem(this._organizationalFilter);
                    // this._organizationalFilter.fireSelectionChange(mEventParams);
                }
                this.addItem(this._rangeTypeSelect);

                this.addItem(this._dateRangeSelector);

                this.setRangeType(this.getRangeType());

                let tableId = this.getTableId();
                if (tableId) {
                    this._table2Excel = new Table2Excel({ tableId: tableId, fileName: this.getFileName() });
                    this._table2Excel.addStyleClass("sapUiTinyMarginEnd");
                    this.addItem(this._table2Excel);
                }
                // if (restored) {
                //     this._filtersChange(null);
                // }
                this._controller = LibraryUtil.getController(this);
                this._view = LibraryUtil.getView(this);
                this._firstInit = false;
            }

        },

        onAfterRendering: function (oEvent) {
            HBox.prototype.onAfterRendering.apply(this, arguments);
            if (!this._controller) {
                this._controller = LibraryUtil.getController(this);
                this._view = LibraryUtil.getView(this);

            }
        },

        setRangeType: function (sRangeType) {
            this.setProperty("rangeType", sRangeType, true);
            this._rangeTypeSelect.setSelectedKey(sRangeType);
            this._dateRangeSelector.setType(sRangeType);
        },


        setFileName: function (sFileName) {
            this.setProperty("fileName", sFileName, true); // silent = true, re-render etmesin
            if (this._table2Excel) {
                this._table2Excel.setFileName(sFileName);
            }
        },

        setTableId: function (sTableId) {
            this.setProperty("tableId", sTableId, true);
            if (this._table2Excel) {
                this._table2Excel.setTableId(sTableId);
            }
        },

        _filtersChange: function (oEvent) {
            let filters = this.getFilters();
            this._saveFiltersToCache(filters);
            this.fireFiltersChange(filters);
        },
        getFilters: function () {
            let rangeType = this._rangeTypeSelect.getSelectedKey();
            let startDate = this._dateRangeSelector.getStartDate();
            let endDate = this._dateRangeSelector.getEndDate();
            let ospData = this._organizationalFilter.getLastFilters();
            this._lastFilers = {
                startDate: startDate,
                endDate: endDate,
                ospData: ospData,
                rangeType: rangeType
            };
            let appTitle = this._controller?.i18n?.getText("appTitle");
            if (appTitle) {
                let fileName = `${appTitle} (${this._controller.dateToDottedDate(startDate)}-${this._controller.dateToDottedDate(endDate)})`;
                this.setFileName(fileName);
            }

            return this._lastFilers;
        },

        _getCacheKey: function () {
            return "ReportToolbarFilters_" + window.location.hash.split("?")[0];
        },
        _saveFiltersToCache: function (filters) {
            if (!LibraryUtil.isTopManager()) return;
            const key = this._getCacheKey();
            try {
                localStorage.setItem(key, JSON.stringify({
                    startDate: filters.startDate?.toISOString(),
                    endDate: filters.endDate?.toISOString(),
                    ospData: filters.ospData,
                    rangeType: filters.rangeType
                }));
            } catch (e) {
                console.warn("ReportToolbar: Could not save filters to cache", e);
            }
        },

        _restoreFiltersFromCache: function () {
            const key = this._getCacheKey();
            const data = localStorage.getItem(key);
            if (!data) return;

            try {
                const parsed = JSON.parse(data);
                if (parsed.rangeType) {
                    this.setRangeType(parsed.rangeType); // Select ve DateRangeSelector
                }
                if (parsed.startDate && parsed.endDate) {
                    this._dateRangeSelector.setStartDate(new Date(parsed.startDate));
                    this._dateRangeSelector.setEndDate(new Date(parsed.endDate));
                }
                if (parsed.ospData) {
                    this._organizationalFilter.setLastFilters(parsed.ospData); // Bu metot varsa uygula
                }
                return true;
            } catch (e) {
                console.warn("ReportToolbar: Could not restore filters from cache", e);
            }
        },


    });
});