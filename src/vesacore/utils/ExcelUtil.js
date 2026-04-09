sap.ui.define(["./xlsx.bundle"], function () {
    "use strict";

    window.vesacore.utils.ExcelUtil = {
        exportExcelFromTable(fileName, oTable) {
            const oBinding = oTable.getBinding("rows"); // sap.ui.table.Table için
            const aFilteredContexts = oBinding.getContexts(0, oBinding.getLength()); // tüm filtrelenmiş kayıtlar
            const aFilteredData = aFilteredContexts.map(function (ctx) {
                return ctx.getObject();
            });

            const aColumns = oTable
                .getColumns()
                .map(function (col) {
                    const sLabel = col.getLabel
                        ? col.getLabel().getText()
                        : col.getProperty("label");
                    let sProperty;

                    const oTemplate = col.getTemplate();
                    if (oTemplate && oTemplate.getMetadata().getName() === "sap.m.Text") {
                        const oBindingInfo = oTemplate.getBindingInfo("text");
                        if (oBindingInfo?.parts?.length === 1) {
                            sProperty = oBindingInfo.parts[0].path;
                        }
                    }
                    return {
                        label: sLabel,
                        property: sProperty,
                    };
                })
                .filter(function (col) {
                    return !!col.property;
                });

            this.exportExcelFromModel(fileName, aColumns, aFilteredData);
        },
        exportExcelFromModel(fileName, aColumns, aRows) {
            const data = aRows.map((row) => {
                const formattedRow = {};
                aColumns.forEach((col) => {
                    let val = row[col.property];

                    // Tarih formatlama
                    if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
                        const [y, m, d] = val.split("-");
                        val = `${d}.${m}.${y}`;
                    }

                    formattedRow[col.label] = val || "";
                });
                return formattedRow;
            });

            const worksheet = XLSX.utils.json_to_sheet(data);

            // Header (başlık) stilleri
            const headerRange = XLSX.utils.decode_range(worksheet['!ref']);
            for (let c = headerRange.s.c; c <= headerRange.e.c; c++) {
                const cellAddr = XLSX.utils.encode_cell({ r: 0, c });
                if (!worksheet[cellAddr]) continue;
                worksheet[cellAddr].s = {
                    font: { bold: true, color: { rgb: "FFFFFF" } }, // beyaz yazı
                    fill: { fgColor: { rgb: "00789B" } }, // mavi arka plan
                    border: {
                        top: { style: "thin", color: { auto: 1 } },
                        right: { style: "thin", color: { auto: 1 } },
                        bottom: { style: "thin", color: { auto: 1 } },
                        left: { style: "thin", color: { auto: 1 } }
                    },
                    alignment: {
                        vertical: "center",
                        horizontal: "center",
                        wrapText: true
                    }
                };
            }

            // Sütun genişlikleri
            if (data[0]) {
                const columnWidths = Object.keys(data[0]).map((key) => ({
                    wch: Math.max(key.length, ...data.map((item) => (item[key] || "").toString().length)) + 2
                }));
                worksheet['!cols'] = columnWidths;
            }
            Object.keys(worksheet).forEach((key) => {
                if (!key.startsWith("!") && !key.match(/^[A-Z]+1$/)) {
                    const cell = worksheet[key];

                    // Satır numarasını çek
                    const row = parseInt(key.match(/\d+/)?.[0] || "0", 10);
                    const isEven = row % 2 === 0;

                    // Arka plan rengi
                    const bgColor = isEven ? "F6FCFE" : "FFFFFF"; // dönüşümlü

                    cell.z = "@";
                    cell.s = {
                        fill: { fgColor: { rgb: bgColor } },
                        border: {
                            top: { style: "thin", color: { auto: 1 } },
                            right: { style: "thin", color: { auto: 1 } },
                            bottom: { style: "thin", color: { auto: 1 } },
                            left: { style: "thin", color: { auto: 1 } }
                        },
                        alignment: {
                            vertical: "center",
                            horizontal: "center",
                            wrapText: true
                        }
                    };
                }
            });
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Export");
            XLSX.writeFile(workbook, fileName + ".xlsx");
            // const data = aRows.map((row) => {
            //     const formattedRow = {};
            //     aColumns.forEach((col) => {
            //         let val = row[col.property];

            //         // Tarih formatlama
            //         if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
            //             const [y, m, d] = val.split("-");
            //             val = `${d}.${m}.${y}`;
            //         }

            //         formattedRow[col.label] = val || "";
            //     });
            //     return formattedRow;
            // });
            // const worksheet = XLSX.utils.json_to_sheet(data);

            // // style
            // const headerRange = XLSX.utils.decode_range(worksheet["!ref"]);
            // for (let c = headerRange.s.c; c <= headerRange.e.c; c++) {
            //     const cellAddr = XLSX.utils.encode_cell({ r: 0, c });
            //     if (!worksheet[cellAddr]) continue;
            //     worksheet[cellAddr].s = {
            //         font: { bold: true, color: { rgb: "FFFFFF" } }, // beyaz yazı
            //         fill: {
            //             fgColor: { rgb: "102090" }, // laci arka plan
            //         },
            //     };
            // }

            // if (data[0]) {
            //     // Sütun genişlikleri
            //     const columnWidths = Object.keys(data[0]).map((key) => ({
            //         wch:
            //             Math.max(
            //                 key.length,
            //                 ...data.map((item) => (item[key] || "").toString().length)
            //             ) + 2,
            //     }));
            //     worksheet["!cols"] = columnWidths;
            // }

            // // Hücreler metin formatı
            // Object.keys(worksheet).forEach((key) => {
            //     if (!key.startsWith("!")) {
            //         worksheet[key].z = "@";
            //     }
            // });

            // const workbook = XLSX.utils.book_new();
            // XLSX.utils.book_append_sheet(workbook, worksheet, "Export");
            // XLSX.writeFile(workbook, fileName + ".xlsx");
        }
    };

    return window.vesacore.utils.ExcelUtil;

});
