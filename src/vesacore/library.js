sap.ui.define([
    'sap/ui/core/library',
], function (lib) {
    'use strict';

    sap.ui.getCore().initLibrary({
        name: "vesacore",
        version: "${version}",
        dependencies: ["sap.ui.core"],
        types: [],
        interfaces: [],
        controls: [
            "vesacore.controls.MessageManager",
            "vesacore.controls.DateRangeSelector",
            "vesacore.controls.OrganizationalFilter",
            "vesacore.controls.Table2Excel",
            "vesacore.controls.MyInfo",
            "vesacore.controls.UtilControl",
            "vesacore.controls.CustomPage",
            "vesacore.controls.ReportToolbar",
            "vesacore.controls.FileReader",
            "vesacore.controls.PernrSearchHelp",
            "vesacore.utils.ExcelUtil",
            "vesacore.utils.LibraryUtil",
            "vesacore.controls.FlowPopupRowActionItem",
            "vesacore.controls.OrgehSearchHelp",
        ],
        elements: [

        ],
        noLibraryCSS: true
    });

    return vesacore;
});