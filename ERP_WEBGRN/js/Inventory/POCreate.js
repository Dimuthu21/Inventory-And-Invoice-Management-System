var poItems = [];
var supplierProducts = [];

$(document).ready(function () {
    var poId = parseInt($('#hdnPOId').val()) || 0;
    var supplierId = $('#ddlPOSupplier').val();

    // Default: create mode
    if (!poId) {
        $('#btnSavePO').show();
        $('#btnUpdatePO').hide();
        $('#btnDeletePO').hide();
    } else {
        // Edit mode
        $('#btnSavePO').hide();
        $('#btnUpdatePO').show();
        $('#btnDeletePO').show();

        loadExistingPO(poId);
    }

    if (supplierId) {
        loadSupplierProducts(supplierId);
    }

    $('#ddlPOSupplier').change(function () {
        supplierProducts = [];
        $('#ddlPOProduct').html('<option value="">-- Select --</option>');
        poItems = [];
        refreshPOItems();
        calculatePOTotal();

        var sid = $(this).val();
        if (sid) loadSupplierProducts(sid);
    });

    $('#ddlPOProduct').change(function () {
        var pid = $(this).val();
        var prod = supplierProducts.find(p => String(p.productId) === String(pid));
        if (prod) {
            $('#txtPOUnit').val(prod.unit);
            var currentPrice = $('#txtPOPrice').val();
            if (!currentPrice || currentPrice === '0' || currentPrice.trim() === '') {
                $('#txtPOPrice').val((prod.defaultPrice || 0).toFixed(2));
            }
        } else {
            $('#txtPOUnit').val('');
            $('#txtPOPrice').val('');
        }
    });

    $(document).on('click', '#tblPOItems .edit-icon', function () {
        var row = $(this).closest('tr');
        var idx = row.data('index');
        editPOItem(idx);
    });

    $(document).on('click', '#tblPOItems .delete-icon', function () {
        var row = $(this).closest('tr');
        var idx = row.data('index');
        deletePOItem(idx);
    });

    $("#btnDeletePO").click(function () {
        deletePO();
    });

    $("#btnClearPO").click(function () {
        clearPOForm();
    });

    $("#btnUpdatePO").click(function () {
        updatePO();
    });
});


function loadSupplierProducts(supplierId) {
    $.post('/Inventory/GetSupplierItems', { supplierId: supplierId }, function (res) {
        if (!res.success) return;
        supplierProducts = $.map(res.data, function (x) {
            return {
                productId: x.Product_ID,
                name: x.Product_Name,
                code: x.Product_Code,
                unit: x.Unit_Of_Measure,
                defaultPrice: x.Default_Price
            };
        });

        var html = '<option value="">-- Select --</option>';
        $.each(supplierProducts, function (i, p) {
            html += '<option value="' + p.productId + '" data-price="' + p.defaultPrice + '">' + p.code + ' - ' + p.name + '</option>';
        });
        $('#ddlPOProduct').html(html);
    });
}

function addPOItem() {
    var pid = $('#ddlPOProduct').val();
    var prod = supplierProducts.find(p => String(p.productId) === String(pid));

    if (!pid || !prod) {
        Swal.fire('Validation', 'Select product', 'warning');
        return;
    }

    var qty = parseFloat($('#txtPOQty').val()) || 0;
    var price = parseFloat($('#txtPOPrice').val()) || 0;

    if (qty <= 0 || price <= 0) {
        Swal.fire('Validation', 'Quantity and price must be > 0', 'warning');
        return;
    }

    var lineTotal = qty * price;

    // If product already exists in poItems, update existing row instead of adding new
    var existing = poItems.find(p => String(p.productId) === String(pid));
    if (existing) {
        // update quantity and price (price overwritten by latest), recalc line total
        existing.qty = parseFloat(existing.qty || 0) + qty;
        existing.price = price;
        existing.lineTotal = existing.qty * existing.price;
    } else {
        poItems.push({
            productId: pid,
            productName: prod.name,
            unit: prod.unit,
            qty: qty,
            price: price,
            lineTotal: lineTotal
        });
    }

    // Clear product selection and input values (avoid old values showing)
    $('#ddlPOProduct').val('');
    $('#txtPOUnit').val('');
    $('#txtPOQty').val('');
    $('#txtPOPrice').val('');

    refreshPOItems();
    calculatePOTotal();
}

function clearPOItemForm() {
    $('#ddlPOProduct').val('');
    $('#txtPOUnit').val('');
    $('#txtPOQty').val('');
    $('#txtPOPrice').val('');
}

function refreshPOItems() {
    var tbody = $('#tblPOItems tbody');
    tbody.empty();

    if (poItems.length === 0) {
        tbody.append('<tr><td colspan="6" style="text-align:center;color:#999;">No items</td></tr>');
        return;
    }

    $.each(poItems, function (i, it) {
        var row = '<tr data-index="' + i + '">' +
            '<td>' + it.productName + '</td>' +
            '<td>' + it.unit + '</td>' +
            '<td style="text-align:right;">' + it.qty.toFixed(2) + '</td>' +
            '<td style="text-align:right;">' + it.price.toFixed(2) + '</td>' +
            '<td style="text-align:right;">' + it.lineTotal.toFixed(2) + '</td>' +
            '<td style="text-align:center;">' +
            '<i class="fas fa-edit edit-icon" style="cursor:pointer;margin-right:6px;"></i>' +
            '<i class="fas fa-trash delete-icon" style="cursor:pointer;color:#e74c3c;"></i>' +
            '</td>' +
            '</tr>';
        tbody.append(row);
    });
}

function editPOItem(index) {
    if (index < 0 || index >= poItems.length) return;
    var it = poItems[index];

    $('#ddlPOProduct').val(it.productId);
    $('#txtPOUnit').val(it.unit);
    $('#txtPOQty').val(it.qty);
    $('#txtPOPrice').val(it.price);

    poItems.splice(index, 1);
    refreshPOItems();
    calculatePOTotal();
}

function deletePOItem(index) {
    if (index < 0 || index >= poItems.length) return;
    poItems.splice(index, 1);
    refreshPOItems();
    calculatePOTotal();
}

function calculatePOTotal() {
    var total = 0;
    $.each(poItems, function (i, it) {
        total += it.lineTotal;
    });
    $('#lblPOTotal').text(total.toFixed(2));
}
function loadExistingPO(poId) {
    $.post('/Inventory/GetPOById', { id: poId }, function (res) {
        if (!res || !res.success) {
            Swal.fire('Error', res.message || 'Failed to load PO', 'error');
            return;
        }

        var po = res.po;
        var items = res.items || [];

        var status = po.status || 'Pending';
        $('#hdnPOStatus').val(status);

        // fill header fields
        $('#hdnPOId').val(po.poId);
        $('#txtPONo').val(po.poNo);
        $('#txtPODate').val(po.poDate);
        $('#ddlPOSupplier').val(po.supplierId);
        $('#txtPOCurrency').val(po.currency);
        $('#txtPORemarks').val(po.remarks);

        // if completed, lock the form
        if (status === 'Completed') {
            $('#btnSavePO').hide();
            $('#btnUpdatePO').hide();
            $('#btnDeletePO').hide();

            $('#txtPONo').prop('disabled', true);
            $('#txtPODate').prop('disabled', true);
            $('#ddlPOSupplier').prop('disabled', true);
            $('#txtPOCurrency').prop('disabled', true);
            $('#txtPORemarks').prop('disabled', true);

            $('#ddlPOProduct').prop('disabled', true);
            $('#txtPOUnit').prop('disabled', true);
            $('#txtPOQty').prop('disabled', true);
            $('#txtPOPrice').prop('disabled', true);
        }


        // Load supplier products for this supplier (for adding new items later)
        if (po.supplierId) {
            loadSupplierProducts(po.supplierId);
        }

        // build poItems for table
        poItems = $.map(items, function (it) {
            var qty = parseFloat(it.qty) || 0;
            var price = parseFloat(it.price) || 0;
            return {
                productId: it.productId,
                productName: it.productName,
                unit: it.unit,
                qty: qty,
                price: price,
                lineTotal: qty * price
            };
        });

        refreshPOItems();
        calculatePOTotal();
    }).fail(function () {
        Swal.fire('Error', 'Failed to load PO', 'error');
    });
}

function savePO() {
    var poId = parseInt($('#hdnPOId').val()) || 0;
    if (poItems.length === 0) {
        Swal.fire('Validation', 'Add at least one item', 'warning');
        return;
    }

    var supplierId = $('#ddlPOSupplier').val();
    if (!supplierId) {
        Swal.fire('Validation', 'Select supplier', 'warning');
        return;
    }

    var poData = {
        PO_ID: poId,
        PO_No: $('#txtPONo').val(),
        PO_Date: $('#txtPODate').val(),
        Supplier_ID: parseInt(supplierId),
        Currency: $('#txtPOCurrency').val(),
        Remarks: $('#txtPORemarks').val(),
        Items: $.map(poItems, function (it) {
            return {
                Product_ID: parseInt(it.productId),
                Product_Name: it.productName,
                Unit_Of_Measure: it.unit,
                Ordered_Qty: it.qty,
                Price_Per_Unit: it.price
            };
        })
    };

    $.ajax({
        url: '/Inventory/SavePO',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(poData),
        success: function (res) {
            if (res.success) {
                // Show success and clear form to present a new blank PO (do not switch to edit mode here)
                Swal.fire('Saved', 'PO saved successfully', 'success').then(function () {
                    clearPOForm();
                });
            } else {
                Swal.fire('Error', res.message || 'Failed to save PO', 'error');
            }
        },
        error: function () {
            Swal.fire('Error', 'Failed to save PO', 'error');
        }
    });
}
function updatePO() {
    var poId = parseInt($('#hdnPOId').val()) || 0;
    if (!poId) {
        Swal.fire('Error', 'No PO selected to update', 'error');
        return;
    }

    if (poItems.length === 0) {
        Swal.fire('Validation', 'Add at least one item', 'warning');
        return;
    }

    var supplierId = $('#ddlPOSupplier').val();
    if (!supplierId) {
        Swal.fire('Validation', 'Select supplier', 'warning');
        return;
    }

    var poData = {
        PO_ID: poId,
        PO_No: $('#txtPONo').val(),
        PO_Date: $('#txtPODate').val(),
        Supplier_ID: parseInt(supplierId),
        Currency: $('#txtPOCurrency').val(),
        Remarks: $('#txtPORemarks').val(),
        Items: $.map(poItems, function (it) {
            return {
                Product_ID: parseInt(it.productId),
                Product_Name: it.productName,
                Unit_Of_Measure: it.unit,
                Ordered_Qty: it.qty,
                Price_Per_Unit: it.price
            };
        })
    };

    $.ajax({
        url: '/Inventory/SavePO',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(poData),
        success: function (res) {
            if (res.success) {
                Swal.fire('Updated', 'PO updated successfully', 'success')
                    .then(function () {
                        window.location.href = '/Inventory/POList';
                    });
            } else {
                Swal.fire('Error', res.message || 'Failed to update PO', 'error');
            }
        },
        error: function () {
            Swal.fire('Error', 'Failed to update PO', 'error');
        }
    });
}

// Add deletePO function and improve savePO to handle update vs create
function deletePO() {
    var poId = parseInt($('#hdnPOId').val()) || 0;
    if (!poId) {
        Swal.fire('Error', 'No PO selected to delete', 'error');
        return;
    }

    Swal.fire({
        title: 'Delete PO? ',
        text: 'Are you sure you want to delete this PO?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, delete',
        confirmButtonColor: '#d33'
    }).then((result) => {
        if (result.isConfirmed) {
            $.post('/Inventory/DeletePO', { id: poId }, function (res) {
                if (res.success) {
                    Swal.fire('Deleted', 'PO deleted', 'success').then(() => {
                        window.location.href = '/Inventory/POList';
                    });
                } else {
                    Swal.fire('Error', res.message || 'Failed to delete', 'error');
                }
            }).fail(function () { Swal.fire('Error', 'Failed to delete', 'error'); });
        }
    });
}

function clearPOForm() {
    $('#hdnPOId').val('0');
    $('#txtPONo').val('');
    $('#txtPODate').val(new Date().toISOString().substring(0, 10));
    $('#ddlPOSupplier').val('');
    $('#txtPOCurrency').val('LKR');
    $('#txtPORemarks').val('');
    poItems = [];
    refreshPOItems();
    calculatePOTotal();
    $('#btnSavePO').show();
    $('#btnUpdatePO').hide();
    $('#btnDeletePO').hide();
}
