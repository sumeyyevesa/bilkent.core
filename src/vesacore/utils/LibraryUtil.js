sap.ui.define([], function () {
    "use strict";

    const LibraryUtil = {
        getView: function (thisArg) {
            if (thisArg.getView) {
                return thisArg.getView();
            }
            let oView = thisArg.getParent();
            while (!oView.getController) {
                oView = oView.getParent();
            }
            return oView;
        },
        getController: function (thisArg) {
            let oView = LibraryUtil.getView(thisArg);
            return oView.getController();
        },
        getActiveController: function () {
            if (ActiveView) {
                window.ActiveController = this.getController(ActiveView);
                ActiveView = undefined;
            }
            return ActiveController;
        },
        findControlByInstance: function (thisArg, oControlName) {
            let findedControl;
            LibraryUtil.getView(thisArg).findAggregatedObjects(true).forEach(function (oControl) {
                if (oControl instanceof oControlName) {
                    findedControl = oControl;
                }
            });
            return findedControl;
        },
        createId: function (thisArg, id) {
            return sap.ui.core.Component.getOwnerComponentFor(thisArg).createId(id);
        },
        bindViewModel: function (thisArg) {
            let oView = LibraryUtil.getView(thisArg);
            if (oView) {
                thisArg.setModel(oView.getModel());
            }
        },
        isHR: function () {
            return location.href.includes("#ZHRH_");
        },
        isManager: function () {
            return location.href.includes("#ZHRM_");
        },
        isTopManager: function () {
            return location.href.includes("#ZHRT_");
        },
        isAdmMng: function () {
            return location.href.includes("#ZHRA_");
        },
        isAcc: function () {
            return location.href.includes("#ZHRC_");
        },
        isSurvey: function () {
            return location.href.includes("#ZHRS_");
        },
        isDefense: function () {
            return location.href.includes("#ZHRD_");
        },
        isEmployee: function () {
            return !this.isManager() && !this.isHR() && !this.isTopManager() && !this.isAdmMng() && !this.isAcc() && !this.isSurvey() && !this.isDefense();
        },
        whoAmI: function () {
            return this.isManager() ? "M" : this.isHR() ? "H" : this.isTopManager() ? "T" : this.isAdmMng() ? "A" : this.isAcc() ? "C" : this.isSurvey() ? "S" : this.isDefense() ? "D" : "E";
        },
        pauseRequests: function () {
            window.RequestsPaused = true;
            console.warn("Requests paused!");
        },
        continueRequests: function () {
            window.RequestsPaused = false;
            console.warn("Requests continued!");
        },
        waitUntilRequestsResume: async function () {
            while (window.RequestsPaused) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        },
        addToRefreshList: function (func) {
            if (!window.RefreshList) {
                window.RefreshList = [];
            }
            RefreshList.push(func);
        },
        runRefreshList: function () {
            if (!window.RefreshList) {
                return;
            }
            for (const func of RefreshList) {
                try {
                    func();
                } catch (err) {
                    console.error("Refresh fonksiyonu çalışırken hata:", err);
                }
            }
        }
    };
    window.vesacore.utils.LibraryUtil = LibraryUtil;

    return LibraryUtil;
});
