// ===============================
// Invoice Create JS (UI + client)
// ===============================

var invoiceItems = [];
var editingIndex = -1;

$(document).ready(function () {

    initButtons();
    initEvents();
    refreshItemsTable();
    updateSummary();
});

function initButtons() {
    var invoiceId = parseInt($('#hdnInvoiceId').val()) || 0;
    var status = ($('#hdnStatus').val() || 'Pending').toLowerCase();

    if (invoiceId > 0) {
        // Edit mode
        $('#btnSaveInvoice').hide();
        $('#btnUpdateInvoice').show();
        $('#btnDeleteInvoice').show();
    } else {
        // New
        $('#btnSaveInvoice').show();
        $('#btnUpdateInvoice').hide();
        $('#btnDeleteInvoice').hide();
    }

    if (status === 'completed') {
        // lock everything for completed invoice
        disableInvoiceEditing();
    }
}

function initEvents() {
    // customer search button
    $('#btnSearchCustomer').on('click', function () {
        openCustomerModal();
    });

    $('#btnSearchCustomerModal').on('click', function () {
        searchCustomers();
    });

    $('#txtCustomerSearch').on('keypress', function (e) {
        if (e.which === 13) {
            e.preventDefault();
            searchCustomers();
        }
    });

    // product search button
    $('#btnSearchProduct').on('click', function () {
        openProductModal();
    });

    $('#btnSearchProductModal').on('click', function () {
        searchProducts();
    });

    $('#txtProductSearch').on('keypress', function (e) {
        if (e.which === 13) {
            e.preventDefault();
            searchProducts();
        }
    });

    // product code enter → load single product
    $('#txtProductCode').on('keypress', function (e) {
        if (e.which === 13) {
            e.preventDefault();
            loadProductByCode();
        }
    });

    // add / clear item
    $('#btnAddItem').on('click', function () {
        addItemToInvoice();
    });

    $('#btnClearItem').on('click', function () {
        clearItemFields();
    });

    // save / update / delete / finish / clear all
    $('#btnSaveInvoice').on('click', function () {
        saveInvoice(false);
    });

    $('#btnUpdateInvoice').on('click', function () {
        saveInvoice(true);
    });

    $('#btnDeleteInvoice').on('click', function () {
        deleteInvoice();
    });

    $('#btnFinishInvoice').on('click', function () {
        finishInvoice();
    });

    $('#btnClearAll').on('click', function () {
        clearAllInvoice();
    });

    // table events
    $(document).on('click', '#tblInvoiceItems .edit-item', function () {
        var row = $(this).closest('tr');
        var index = parseInt(row.attr('data-index')) || 0;
        editRow(index);
    });

    $(document).on('click', '#tblInvoiceItems .delete-item', function () {
        var row = $(this).closest('tr');
        var index = parseInt(row.attr('data-index')) || 0;
        deleteRow(index);
    });
}

// ---------------------------
// Helpers
// ---------------------------

// change formatAmount to keep comma thousands separator
function formatAmount(val) {
    var num = parseFloat(val) || 0;
    // thousands separated with commas, 2 decimals
    return num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function disableInvoiceEditing() {
    // lock inputs
    $('#txtInvoiceDate').prop('disabled', true);
    $('#ddlSalesType').prop('disabled', true);

    $('#btnSearchCustomer').prop('disabled', true);
    $('#txtProductCode').prop('disabled', true);
    $('#btnSearchProduct').prop('disabled', true);
    $('#txtQty').prop('disabled', true);
    $('#txtUnitPrice').prop('disabled', true);

    $('#btnAddItem').prop('disabled', true);
    $('#btnClearItem').prop('disabled', true);

    $('#btnSaveInvoice').hide();
    $('#btnUpdateInvoice').hide();
    $('#btnDeleteInvoice').hide();
    $('#btnFinishInvoice').hide();
}

function goToInvoiceList() {
    window.location.href = '/Inventory/InvoiceList';
}

// ---------------------------
// Customer modal
// ---------------------------

function openCustomerModal() {
    $('#customerModal').modal('show');
    $('#txtCustomerSearch').val('');
    $('#tblCustomers tbody').html('<tr><td colspan="3" style="text-align:center;color:#999;">Loading...</td></tr>');
    // Load all customers initially
    searchCustomers();
}

// open modal when clicking customer name field
$(document).on('click', '#txtCustomerName', function () {
    openCustomerModal();
});

// improve searchCustomers to disable search button while loading
function searchCustomers() {
    var searchText = $('#txtCustomerSearch').val().trim();
    var url = $('#urlSearchCustomers').val();

    if (!url) return;

    var $btn = $('#btnSearchCustomerModal');
    if ($btn.data('loading')) return;
    $btn.data('loading', true).prop('disabled', true);

    $.ajax({
        url: url,
        type: 'POST',
        data: { keyword: searchText },
        success: function (res) {
            $btn.data('loading', false).prop('disabled', false);
            if (!res.success || !res.data || res.data.length === 0) {
                $('#tblCustomers tbody').html('<tr><td colspan="3" style="text-align:center;color:#999;">No customers found</td></tr>');
                return;
            }

            var tbody = $('#tblCustomers tbody');
            tbody.empty();

            $.each(res.data, function (i, c) {
                var row = '<tr class="customer-row" ' +
                    'data-id="' + c.customerId + '" ' +
                    'data-name="' + (c.customerName || '') + '" ' +
                    'data-address="' + (c.address || '') + '" ' +
                    'data-phone="' + (c.phone || '') + '">' +
                    '<td>' + (c.customerName || '') + '</td>' +
                    '<td>' + (c.address || '') + '</td>' +
                    '<td>' + (c.phone || '') + '</td>' +
                    '</tr>';
                tbody.append(row);
            });
        },
        error: function () {
            $btn.data('loading', false).prop('disabled', false);
            Swal.fire('Error', 'Error loading customers', 'error');
        }
    });
}

$(document).on('dblclick', '#tblCustomers tbody tr.customer-row', function () {
    var row = $(this);
    var id = row.data('id');
    var name = row.data('name');
    var address = row.data('address');
    var phone = row.data('phone');

    $('#hdnCustomerId').val(id);
    $('#txtCustomerName').val(name);
    $('#txtCustomerAddress').val(address);
    $('#txtCustomerPhone').val(phone);

    $('#valCustomer').hide();
    $('#customerModal').modal('hide');
});

// ---------------------------
// Product modal / lookup
// ---------------------------

function openProductModal() {
    $('#productModal').modal('show');
    $('#txtProductSearch').val('');
    $('#tblProducts tbody').html('<tr><td colspan="5" style="text-align:center;color:#999;">Type and search...</td></tr>');
}

function searchProducts() {
    var searchText = $('#txtProductSearch').val().trim();
    var url = $('#urlSearchProducts').val();

    if (!url) return;

    $.ajax({
        url: url,
        type: 'POST',
        data: { keyword: searchText },
        success: function (res) {
            if (!res.success || !res.data || res.data.length === 0) {
                $('#tblProducts tbody').html('<tr><td colspan="5" style="text-align:center;color:#999;">No products found</td></tr>');
                return;
            }

            var tbody = $('#tblProducts tbody');
            tbody.empty();

            $.each(res.data, function (i, p) {
                var row = '<tr class="product-row" ' +
                    'data-id="' + p.productId + '" ' +
                    'data-code="' + (p.productCode || '') + '" ' +
                    'data-name="' + (p.productName || '') + '" ' +
                    'data-unit="' + (p.unitOfMeasure || '') + '" ' +
                    'data-stock="' + (p.availableStock || 0) + '" ' +
                    'data-price="' + (p.unitPrice || 0) + '">' +
                    '<td>' + (p.productCode || '') + '</td>' +
                    '<td>' + (p.productName || '') + '</td>' +
                    '<td>' + (p.unitOfMeasure || '') + '</td>' +
                    '<td style="text-align:right;">' + (p.availableStock || 0) + '</td>' +
                    '<td style="text-align:right;">' + formatAmount(p.unitPrice || 0) + '</td>' +
                    '</tr>';
                tbody.append(row);
            });
        },
        error: function () {
            Swal.fire('Error', 'Error loading products', 'error');
        }
    });
}

$(document).on('dblclick', '#tblProducts tbody tr.product-row', function () {
    var row = $(this);

    $('#txtProductCode').val(row.data('code'));
    $('#txtProductName').val(row.data('name'));
    $('#txtUnit').val(row.data('unit'));
    $('#txtAvailableStock').val(row.data('stock'));
    $('#txtUnitPrice').val(row.data('price'));

    $('#valProduct').hide();
    $('#productModal').modal('hide');
});

function loadProductByCode() {
    var code = $('#txtProductCode').val().trim();
    var url = $('#urlGetProductByCode').val();

    if (!code) {
        Swal.fire('Validation', 'Please enter a product code', 'warning');
        return;
    }

    if (!url) return;

    $.ajax({
        url: url,
        type: 'POST',
        data: { code: code },
        success: function (res) {
            if (!res.success || !res.data) {
                // fallback: try product lookup by keyword (may match code)
                var searchUrl = $('#urlSearchProducts').val();
                if (searchUrl) {
                    $.ajax({
                        url: searchUrl,
                        type: 'POST',
                        data: { keyword: code },
                        success: function (sres) {
                            if (sres && sres.success && sres.data && sres.data.length > 0) {
                                var p = sres.data[0];
                                $('#txtProductCode').val(p.productCode);
                                $('#txtProductName').val(p.productName);
                                $('#txtUnit').val(p.unitOfMeasure);
                                $('#txtAvailableStock').val(p.availableStock || 0);
                                $('#txtUnitPrice').val(p.unitPrice || 0);
                                $('#valProduct').hide();
                                return;
                            }

                            Swal.fire('Error', 'Invalid product code or product not found', 'error');
                            clearProductDetails();
                        },
                        error: function () {
                            Swal.fire('Error', 'Invalid product code or product not found', 'error');
                            clearProductDetails();
                        }
                    });
                    return;
                }

                Swal.fire('Error', 'Invalid product code or product not found', 'error');
                clearProductDetails();
                return;
            }

            var p = res.data;
            $('#txtProductCode').val(p.productCode);
            $('#txtProductName').val(p.productName);
            $('#txtUnit').val(p.unitOfMeasure);
            $('#txtAvailableStock').val(p.availableStock || 0);
            $('#txtUnitPrice').val(p.unitPrice || 0);

            $('#valProduct').hide();
        },
        error: function () {
            Swal.fire('Error', 'Error loading product', 'error');
        }
    });
}

// ---------------------------
// Item handling
// ---------------------------

function clearProductDetails() {
    $('#txtProductName').val('');
    $('#txtUnit').val('');
    $('#txtAvailableStock').val('');
    $('#txtUnitPrice').val('');
}

function clearItemFields() {
    $('#txtProductCode').val('');
    clearProductDetails();
    $('#txtQty').val('');
    $('#valProduct').hide();
    $('#valQty').hide();
    $('#valUnitPrice').hide();
    editingIndex = -1;
}

function validateItem() {
    var customerId = parseInt($('#hdnCustomerId').val()) || 0;
    if (!customerId) {
        $('#valCustomer').show();
        Swal.fire('Validation', 'Please select a customer before adding items.', 'warning');
        return false;
    }

    var code = $('#txtProductCode').val().trim();
    if (!code) {
        $('#valProduct').show();
        return false;
    }

    var qty = parseFloat($('#txtQty').val());
    var stock = parseFloat($('#txtAvailableStock').val());
    if (!qty || qty <= 0 || (stock > 0 && qty > stock)) {
        $('#valQty').show();
        return false;
    } else {
        $('#valQty').hide();
    }

    var price = parseFloat($('#txtUnitPrice').val());
    if (isNaN(price) || price < 0) {
        $('#valUnitPrice').show();
        return false;
    } else {
        $('#valUnitPrice').hide();
    }

    return true;
}

function addItemToInvoice() {
    if (!validateItem()) return;

    var item = {
        productId: 0, // will come from backend on search; keep 0 for now
        productCode: $('#txtProductCode').val().trim(),
        productName: $('#txtProductName').val().trim(),
        unit: $('#txtUnit').val().trim(),
        qty: parseFloat($('#txtQty').val()) || 0,
        unitPrice: parseFloat($('#txtUnitPrice').val()) || 0
    };

    item.lineTotal = item.qty * item.unitPrice;

    if (editingIndex >= 0 && editingIndex < invoiceItems.length) {
        invoiceItems[editingIndex] = item;
    } else {
        // If same productCode exists, update its qty and lineTotal
        var existingIndex = invoiceItems.findIndex(function (it) {
            return it.productCode && it.productCode === item.productCode;
        });

        if (existingIndex !== -1) {
            var existing = invoiceItems[existingIndex];
            existing.qty = (parseFloat(existing.qty) || 0) + item.qty;
            existing.unitPrice = item.unitPrice; // update price to latest
            existing.lineTotal = existing.qty * existing.unitPrice;
            invoiceItems[existingIndex] = existing;
        } else {
            invoiceItems.push(item);
        }
    }

    editingIndex = -1;
    refreshItemsTable();
    updateSummary();
    clearItemFields();
}

function refreshItemsTable() {
    var tbody = $('#tblInvoiceItems tbody');
    tbody.empty();

    if (!invoiceItems || invoiceItems.length === 0) {
        tbody.append('<tr><td colspan="5" style="text-align:center;color:#999;">No items added yet</td></tr>');
        return;
    }

    for (var i = 0; i < invoiceItems.length; i++) {
        var it = invoiceItems[i];
        var row = '<tr data-index="' + i + '">' +
            '<td>' + (it.productName || '') + '</td>' +
            '<td style="text-align:right;">' + it.qty.toFixed(2) + '</td>' +
            '<td style="text-align:right;">' + formatAmount(it.unitPrice) + '</td>' +
            '<td style="text-align:right;">' + formatAmount(it.lineTotal) + '</td>' +
            '<td class="action-cell">' +
            '<i class="fas fa-edit edit-item" title="Edit" style="cursor:pointer;margin-right:8px;color:#3498db;"></i>' +
            '<i class="fas fa-trash delete-item" title="Delete" style="cursor:pointer;color:#e74c3c;"></i>' +
            '</td>' +
            '</tr>';
        tbody.append(row);
    }
}

function editRow(index) {
    if (index < 0 || index >= invoiceItems.length) return;

    var it = invoiceItems[index];
    editingIndex = index;

    $('#txtProductCode').val(it.productCode);
    $('#txtProductName').val(it.productName);
    $('#txtUnit').val(it.unit);
    $('#txtQty').val(it.qty);
    $('#txtUnitPrice').val(it.unitPrice);

    // available stock not stored per row; keep current or clear
    $('#txtAvailableStock').val($('#txtAvailableStock').val());

    $('#valProduct').hide();
    $('#valQty').hide();
    $('#valUnitPrice').hide();
}

function deleteRow(index) {
    if (index < 0 || index >= invoiceItems.length) return;
    invoiceItems.splice(index, 1);
    refreshItemsTable();
    updateSummary();
}

// ---------------------------
// Summary
// ---------------------------

function updateSummary() {
    var totalItems = invoiceItems.length;
    var totalQty = 0;
    var totalAmount = 0;

    for (var i = 0; i < invoiceItems.length; i++) {
        totalQty += invoiceItems[i].qty;
        totalAmount += invoiceItems[i].lineTotal;
    }

    $('#lblTotalItems').text(totalItems);
    $('#lblTotalQty').text(totalQty.toFixed(2));

    var curr = $('#txtCurrency').val() || 'LKR';
    $('#lblTotalAmount').text(curr + ' ' + formatAmount(totalAmount));

    if (totalItems === 0) {
        $('#summaryContent').html('<p style="text-align:center;color:#fff;">No items added yet</p>');
    } else {
        $('#summaryContent').html('<p style="text-align:center;color:#fff;">Invoice ready with ' + totalItems + ' item(s).</p>');
    }
}

// ---------------------------
// Save / Update / Delete / Finish
// ---------------------------

function validateHeaderBeforeSave() {
    var customerId = parseInt($('#hdnCustomerId').val()) || 0;
    if (!customerId) {
        $('#valCustomer').show();
        Swal.fire('Validation', 'Please select a customer.', 'warning');
        return false;
    }

    var invDate = $('#txtInvoiceDate').val();
    if (!invDate) {
        Swal.fire('Validation', 'Please select invoice date.', 'warning');
        return false;
    }

    if (!invoiceItems || invoiceItems.length === 0) {
        Swal.fire('Validation', 'Please add at least one item.', 'warning');
        return false;
    }

    return true;
}

function buildInvoicePayload(isUpdate, statusOverride) {
    var invoiceId = parseInt($('#hdnInvoiceId').val()) || 0;
    var status = statusOverride || ($('#hdnStatus').val() || 'Pending');

    var itemsForServer = [];
    for (var i = 0; i < invoiceItems.length; i++) {
        var it = invoiceItems[i];
        itemsForServer.push({
            Invoice_Item_ID: 0,
            Product_ID: it.productId || 0,
            Product_Code: it.productCode,
            Product_Name: it.productName,
            Unit_Of_Measure: it.unit,
            Qty: it.qty,
            Unit_Price: it.unitPrice,
            Is_Deleted: 0
        });
    }

    var invObj = {
        Invoice_ID: isUpdate ? invoiceId : 0,
        Invoice_No: $('#txtInvoiceNo').val(),
        Invoice_Date: $('#txtInvoiceDate').val(),
        Customer_ID: parseInt($('#hdnCustomerId').val()) || 0,
        Customer_Name: $('#txtCustomerName').val(),
        Customer_Address: $('#txtCustomerAddress').val(),
        Customer_Phone: $('#txtCustomerPhone').val(),
        Sales_Type: $('#ddlSalesType').val(),
        Currency: $('#txtCurrency').val(),
        Status: status,
        Items: itemsForServer
    };

    return invObj;
}

function saveInvoice(isUpdate) {
    if (!validateHeaderBeforeSave()) return;

    var url = isUpdate ? $('#urlUpdateInvoice').val() : $('#urlSaveInvoice').val();
    if (!url) {
        Swal.fire('Error', 'Save URL not configured.', 'error');
        return;
    }

    var payload = buildInvoicePayload(isUpdate, 'Pending');

    $.ajax({
        url: url,
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(payload),
        success: function (res) {
            if (res.success) {
                var savedId = res.invoiceId || res.id || 0;
                $('#hdnInvoiceId').val(savedId);
                $('#hdnStatus').val('Pending');

                Swal.fire({
                    title: 'Success!',
                    text: 'Invoice saved successfully. Do you want to get the printout?',
                    icon: 'success',
                    showCancelButton: true,
                    confirmButtonText: 'Yes',
                    cancelButtonText: 'No'
                }).then(function (result) {
                    if (result.isConfirmed) {
                        window.location.href = '/Inventory/InvoicePrint/' + savedId;
                    } else {
                        // For new invoice after save: reset to new form
                        clearAllInvoice();
                    }
                });
            } else {
                Swal.fire('Error', res.message || 'Failed to save invoice', 'error');
            }
        },
        error: function () {
            Swal.fire('Error', 'Error saving invoice', 'error');
        }
    });
}

function deleteInvoice() {
    var invoiceId = parseInt($('#hdnInvoiceId').val()) || 0;
    if (!invoiceId) return;

    var url = $('#urlDeleteInvoice').val();
    if (!url) return;

    Swal.fire({
        title: 'Are you sure?',
        text: 'This will soft delete the invoice.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, delete',
        cancelButtonText: 'Cancel'
    }).then(function (result) {
        if (!result.isConfirmed) return;

        $.ajax({
            url: url,
            type: 'POST',
            data: { id: invoiceId },
            success: function (res) {
                if (res.success) {
                    Swal.fire({
                        title: 'Deleted!',
                        text: res.message || 'Invoice deleted successfully.',
                        icon: 'success'
                    }).then(function () {
                        goToInvoiceList();
                    });
                } else {
                    Swal.fire('Error', res.message || 'Failed to delete invoice', 'error');
                }
            },
            error: function () {
                Swal.fire('Error', 'Error deleting invoice', 'error');
            }
        });
    });
}

function finishInvoice() {
    var invoiceId = parseInt($('#hdnInvoiceId').val()) || 0;

    if (!invoiceId) {
        // Not saved yet -> first save as Pending, then finish
        Swal.fire({
            title: 'Invoice not saved',
            text: 'Invoice must be saved before finishing. Do you want to save now as Pending?',
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Yes, save',
            cancelButtonText: 'Cancel'
        }).then(function (result) {
            if (result.isConfirmed) {
                // call save then once success, call finish again
                saveInvoice(false);
                // user can click Finish again after save; keeps logic simple
            }
        });
        return;
    }

    var url = $('#urlFinishInvoice').val();
    if (!url) return;

    Swal.fire({
        title: 'Finish Invoice?',
        text: 'Once finished, this invoice cannot be updated or deleted. Do you want to finish?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, finish',
        cancelButtonText: 'No'
    }).then(function (result) {
        if (!result.isConfirmed) return;

        $.ajax({
            url: url,
            type: 'POST',
            data: { id: invoiceId },
            success: function (res) {
                if (res.success) {
                    $('#hdnStatus').val('Completed');
                    disableInvoiceEditing();

                    Swal.fire({
                        title: 'Finished!',
                        text: 'Invoice finished successfully.',
                        icon: 'success'
                    }).then(function () {
                        // after finish, show fresh blank invoice form
                        clearAllInvoice();
                    });
                } else {
                    Swal.fire('Error', res.message || 'Failed to finish invoice', 'error');
                }
            },
            error: function () {
                Swal.fire('Error', 'Error finishing invoice', 'error');
            }
        });
    });
}

// ---------------------------
// Clear all
// ---------------------------

function clearAllInvoice() {
    $('#hdnInvoiceId').val('0');
    $('#hdnStatus').val('Pending');
    $('#hdnCustomerId').val('0');

    $('#txtInvoiceNo').val(''); // server will generate new when you hit create again, or you can set from JS
    $('#txtInvoiceDate').val(new Date().toISOString().substring(0, 10));
    $('#ddlSalesType').val('Cash');
    $('#txtCurrency').val('LKR');

    $('#txtCustomerName').val('');
    $('#txtCustomerAddress').val('');
    $('#txtCustomerPhone').val('');
    $('#valCustomer').hide();

    clearItemFields();
    invoiceItems = [];
    refreshItemsTable();
    updateSummary();

    $('#btnSaveInvoice').show();
    $('#btnUpdateInvoice').hide();
    $('#btnDeleteInvoice').hide();
    $('#btnFinishInvoice').show();
}
