sap.ui.define([
    "sap/m/HBox",
    "sap/m/Button",
    "sap/m/DateRangeSelection"
], function (
    HBox,
    Button,
    DateRangeSelection
) {
    "use strict";

    return HBox.extend("vesacore.controls.DateRangeSelector", {
        renderer: {
            apiVersion: 2,
            render: sap.m.HBoxRenderer.render
        },
        metadata: {
            properties: {
                "type": { type: "string", defaultValue: "Month" }
            },
            events: {
                "dateRangeChange": {
                    parameters: {
                        startDate: { type: "object" },
                        endDate: { type: "object" }
                    }
                },
            }
        },

        _previousButton: undefined,
        _nextButton: undefined,
        _dateRange: undefined,
        _startDate: undefined,
        _endDate: undefined,
        _firstInit: true,
        _firstSet: true,
        _lastType: undefined,

        init: function () {
            HBox.prototype.init.apply(this, arguments);
            this._setPreviousButton();
            this._setDateRange();
            this._setNextButton();
            this._setDateRangeForType(0);
        },
        /**
         * @override
         * @param {jQuery.Event} oEvent <p>onBeforeRendering event object</p>
         */
        onBeforeRendering: function (oEvent) {
            HBox.prototype.onBeforeRendering.apply(this, arguments);
            if (this._firstInit === true) {
                // For initial values
                // this._setDateRangeForType(0);
                this._firstInit = false;
            }

        },

        _setPreviousButton: function () {
            this._previousButton = new Button({
                icon: "sap-icon://navigation-left-arrow",
                tooltip: "Önceki",
                press: (oEvent) => {
                    this._setDateRangeForType(-1);
                    this.fireDateRangeChange({
                        startDate: this._startDate,
                        endDate: this._endDate,
                    });
                }
            });
            this.addItem(this._previousButton);
        },

        _setDateRange: function () {
            this._dateRange = new DateRangeSelection({
                displayFormat: "dd.MM.yyyy",
                width: "13rem",
                editable: true,
                change: (oEvent) => {
                    this.setStartDate(this._dateRange.getDateValue());
                    this.setEndDate(this._dateRange.getSecondDateValue());

                    this.fireDateRangeChange({
                        startDate: this.getStartDate(),
                        endDate: this.getEndDate(),
                    });
                }
            });
            this.addItem(this._dateRange);
        },

        _setNextButton: function () {
            this._nextButton = new Button({
                icon: "sap-icon://navigation-right-arrow",
                tooltip: "Sonraki",
                press: (oEvent) => {
                    this._setDateRangeForType(1);
                    this.fireDateRangeChange({
                        startDate: this._startDate,
                        endDate: this._endDate,
                    });
                }
            });
            this.addItem(this._nextButton);
        },

        _setDateRangeForType: function (step) {

            let currentDate = this._startDate || new Date();

            const type = this.getType();
            if (this._lastType && type === this._lastType && step === 0) {
                return;
            }
            if (type != this._lastType) { // If type changed, reset startDate
                currentDate = new Date();
                this._lastType = type;
            }


            switch (type) {
                case "Day":
                    currentDate.setDate(currentDate.getDate() + step);
                    this.setStartDate(new Date(currentDate));
                    this.setEndDate(new Date(currentDate));
                    break;

                case "Week":
                    currentDate.setDate(currentDate.getDate() + (step * 7));
                    const week = this._getWeekStartEnd(currentDate);
                    this.setStartDate(week.weekStart);
                    this.setEndDate(week.weekEnd);
                    break;

                case "Month":
                case "One Month":
                    currentDate.setMonth(currentDate.getMonth() + step);
                    const monthStart = this._getMonthStart(currentDate);
                    const monthEnd = this._getMonthEnd(currentDate);
                    this.setStartDate(monthStart);
                    this.setEndDate(monthEnd);
                    break;

                case "Year":
                    currentDate.setFullYear(currentDate.getFullYear() + step);
                    const yearStart = this._getYearStart(currentDate);
                    const yearEnd = this._getYearEnd(currentDate);
                    this.setStartDate(yearStart);
                    this.setEndDate(yearEnd);
                    break;

                case "ThreeMonth":
                    currentDate.setMonth(currentDate.getMonth() + (step < 0 ? step * 2 : step * 4));
                    const previousMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
                    const nextMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 2, 0);
                    this.setStartDate(previousMonth);
                    this.setEndDate(nextMonth);
                    break;

                case "Period":
                    // pk için sabit: 21/20 - aylık
                    const periodStart = 21;
                    const periodEnd = 20;

                    let startDate = new Date(currentDate);
                    let endDate = new Date(currentDate);

                    // startDate.setMonth(startDate.getMonth() + step, periodStart);
                    // endDate.setMonth(endDate.getMonth() + step + 1, periodEnd);

                    const currentDay = currentDate.getDate();
                    //console.log("currentDay",currentDay)

                    if (currentDay >= periodStart) {
                        // Eğer bugünün tarihi 21'inden büyükse içinde bulunulan ayın 21'i ile sonraki ayın 20'si arasında demektir
                        startDate.setMonth(startDate.getMonth() + step, periodStart); // p.s. aynı ay için ,
                        endDate.setMonth(endDate.getMonth() + step + 1, periodEnd);   // p.e. bir sonraki ay için set edilmeli
                    } else {
                        // Eğer bugünün tarihi 21'inden küçükse bir önceki ayın 21'i ile içinde bulunulan ayın 20'si arasında demektir
                        startDate.setMonth(startDate.getMonth() - 1 + step, periodStart); // p.s. bir önceki ay için ,
                        endDate.setMonth(endDate.getMonth() + step, periodEnd);           // p.e. bu ay için set edilmeli
                    }
                    this.setStartDate(startDate);
                    this.setEndDate(endDate);
                    break;
            }
        },

        _getWeekStartEnd: function (refDate) {
            const dayOfWeek = refDate.getDay();
            const startDiff = (dayOfWeek === 0 ? -6 : 1 - dayOfWeek);
            const endDiff = (dayOfWeek === 0 ? 0 : 7 - dayOfWeek);
            const weekStart = new Date(refDate);
            const weekEnd = new Date(refDate);
            weekStart.setDate(refDate.getDate() + startDiff);
            weekEnd.setDate(refDate.getDate() + endDiff);
            return { weekStart, weekEnd };
        },

        _getMonthStart: function (date) {
            return new Date(date.getFullYear(), date.getMonth(), 1);
        },

        _getMonthEnd: function (date) {
            return new Date(date.getFullYear(), date.getMonth() + 1, 0);
        },

        _getYearStart: function (date) {
            return new Date(date.getFullYear(), 0, 1);
        },

        _getYearEnd: function (date) {
            return new Date(date.getFullYear(), 11, 31);
        },

        getStartDate: function () {
            return this._startDate;
        },

        getEndDate: function () {
            return this._endDate;
        },

        setStartDate: function (oDate) {
            this._startDate = oDate;
            this._dateRange.setDateValue(oDate);
        },

        setEndDate: function (oDate) {
            this._endDate = oDate;
            this._dateRange.setSecondDateValue(oDate);
        },

        setType: function (sType) {
            // const oldValue = this.getType();
            this.setProperty("type", sType, true);
            // if (!this._firstSet && oldValue !== sType) {
            //     this._firstInit = true;
            this._setDateRangeForType(0);  // Update the date range
            // if (this._lastType !== sType) {
            //     this.fireDateRangeChange({
            //         startDate: this.getStartDate(),
            //         endDate: this.getEndDate(),
            //     });
            // }
            //     this._firstInit = false;
            // } else {
            //     this._firstSet = false;
            // }

        },

        resetDateRange: function () {

            this.setType("Day")
            this._firstInit = true;
            this._setDateRangeForType(0);
            this._firstInit = false;

        }
    });
});
