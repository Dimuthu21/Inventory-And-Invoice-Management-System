// ===============================================
// GRN CREATE - COMPLETE CORRECTED VERSION
// ===============================================

var itemsArray = [];
var availableProducts = [];
var currentCurrency = 'LKR';
var currentPOId = null;
var previousSupplierId = null;
var previousPOId = null;

$(document).ready(function () {
    previousSupplierId = $('#ddlSupplier').val();
    previousPOId = $('#ddlPONo').val();

    loadExistingItems();

    // If opening page in edit mode and there are existing items, prefill the add-item panel with first item
    var isEditMode = $('#hdnIsEditMode').val() === 'true';
    if (isEditMode && itemsArray && itemsArray.length > 0) {
        var first = itemsArray[0];
        rebuildProductDropdown(first.productId);
        $('#ddlProduct').prop('disabled', false).val(first.productId);
        $('#txtUnit').val(first.unit);
        $('#txtOrderedQty').val((first.orderedQty || 0).toFixed(2));
        $('#lblPendingQty').text((first.orderedQty - (first.receivedQty + first.damagedQty) || 0).toFixed(2) + ' ' + first.unit);
        $('#txtReceivedQty').val(first.receivedQty);
        $('#txtDamagedQty').val(first.damagedQty);
        $('#txtPrice').val(first.price);
        $('#txtComments').val(first.comments);
    }

    calculateSummary();
    updateButtonVisibility();

    // If PO is pre-selected, load its details
    var poId = $('#ddlPONo').val();
    if (poId) {
        currentPOId = poId;
        loadPODetails(poId);
    }

    $('#ddlSupplier').change(function () {
        var supplierId = $(this).val();

        if (itemsArray.length > 0) {
            Swal.fire({
                title: 'Changing supplier will clear added items',
                text: 'Do you want to continue?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Yes, continue'
            }).then((result) => {
                if (result.isConfirmed) {
                    previousSupplierId = supplierId;
                    $('#ddlPONo').html('<option value="">-- Select PO --</option>').prop('disabled', true);
                    $('#ddlProduct').html('<option value="">-- Select PO First --</option>').prop('disabled', true);
                    $('#txtCurrency').val('');
                    clearItemFields();
                    itemsArray = [];
                    refreshTable();
                    calculateSummary();
                    updateButtonVisibility();

                    if (supplierId) {
                        loadPOsBySupplier(supplierId);
                    }
                } else {
                    $('#ddlSupplier').val(previousSupplierId);
                }
            });
            return;
        }

        $('#ddlPONo').html('<option value="">-- Select PO --</option>').prop('disabled', true);
        $('#ddlProduct').html('<option value="">-- Select PO First --</option>').prop('disabled', true);
        $('#txtCurrency').val('');
        clearItemFields();

        previousSupplierId = supplierId;

        if (supplierId) {
            loadPOsBySupplier(supplierId);
        }
    });

    $('#ddlPONo').change(function () {
        var poId = $(this).val();

        if (itemsArray.length > 0) {
            Swal.fire({
                title: 'Changing PO will clear added items',
                text: 'Do you want to continue?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Yes, continue'
            }).then((result) => {
                if (result.isConfirmed) {
                    previousPOId = poId;
                    currentPOId = poId;
                    $('#ddlProduct').html('<option value="">-- Select Product --</option>').prop('disabled', true);
                    $('#txtCurrency').val('');
                    clearItemFields();
                    itemsArray = [];
                    refreshTable();
                    calculateSummary();
                    updateButtonVisibility();

                    if (poId) {
                        loadPODetails(poId);
                    }
                } else {
                    $('#ddlPONo').val(previousPOId);
                }
            });
            return;
        }

        currentPOId = poId;

        $('#ddlProduct').html('<option value="">-- Select Product --</option>').prop('disabled', true);
        $('#txtCurrency').val('');
        clearItemFields();

        previousPOId = poId;

        if (poId) {
            loadPODetails(poId);
        }
    });

    // FIXED: Product change handler - ALWAYS set default price
    $('#ddlProduct').change(function () {
        var productId = $(this).val();

        if (productId) {
            var product = availableProducts.find(p => String(p.productId) == String(productId));
            if (product) {
                $('#txtUnit').val(product.unit);
                $('#txtOrderedQty').val((product.orderedQty || 0).toFixed(2));
                $('#lblPendingQty').text((product.pendingQty || 0).toFixed(2) + ' ' + product.unit);

                // CRITICAL FIX: Always set default price from supplier items
                $('#txtPrice').val((product.defaultPrice || 0).toFixed(2));
            }
        } else {
            $('#txtUnit').val('');
            $('#txtOrderedQty').val('');
            $('#lblPendingQty').text('0');
            $('#txtPrice').val('');
        }
    });

    // Double-click row to edit item
    $(document).on('dblclick', '#tblItems tbody tr', function () {
        var pid = $(this).data('productid');
        var rowIndex = itemsArray.findIndex(function (it) { return String(it.productId) === String(pid); });
        if (rowIndex === -1) rowIndex = $(this).data('index') || $(this).index();
        editRow(rowIndex);
    });
});

function loadExistingItems() {
    itemsArray = [];
    $('#tblItems tbody tr').each(function () {
        var $row = $(this);
        if ($row.find('td').length > 1 && $row.data('productid')) {
            itemsArray.push({
                productId: $row.data('productid'),
                productName: $row.find('td:eq(0)').text(),
                unit: $row.find('td:eq(1)').text(),
                orderedQty: parseFloat($row.find('td:eq(2)').text().replace(/,/g, '')) || 0,
                receivedQty: parseFloat($row.find('td:eq(3)').text().replace(/,/g, '')) || 0,
                damagedQty: parseFloat($row.find('td:eq(4)').text().replace(/,/g, '')) || 0,
                price: parseFloat($row.find('td:eq(5)').text().replace(/,/g, '')) || 0,
                lineTotal: parseFloat($row.find('td:eq(6)').text().replace(/,/g, '')) || 0,
                comments: $row.find('td:eq(7)').text()
            });
        }
    });
}

function mapItemsForServer(items) {
    return items.map(function (it) {
        return {
            Product_ID: parseInt(it.productId) || 0,
            Product_Name: it.productName || '',
            Unit_Of_Measure: it.unit || '',
            Ordered_Qty: parseFloat(it.orderedQty) || 0,
            Received_Qty: parseFloat(it.receivedQty) || 0,
            Damaged_Qty: parseFloat(it.damagedQty) || 0,
            Price_Per_Unit: parseFloat(it.price) || 0,
            Line_Total: parseFloat(it.lineTotal) || 0,
            Comments: it.comments || ''
        };
    });
}

function updateButtonVisibility() {
    var hasItems = ($('#hdnHasItems').val() === 'true') || itemsArray.length > 0;
    var isEditMode = $('#hdnIsEditMode').val() === 'true';
    var status = ($('#hdnStatus').val() || '').toLowerCase();
    var isCompleted = status === 'completed';

    // If completed → view only
    if (isCompleted) {
        $('#btnSave, #btnUpdate, #btnDelete, #btnFinish').hide();

        // disable header + detail inputs
        $('#txtDate, #ddlSupplier, #ddlPONo, #ddlProduct, #txtReceivedQty, #txtDamagedQty, #txtPrice, #txtComments, #txtRemarks')
            .prop('disabled', true);

        // disable item add/clear buttons
        $('.button-group button').prop('disabled', true);

        // hide row edit/delete icons
        $('#tblItems .edit-icon, #tblItems .delete-icon').hide();

        return;
    }

    // Not completed → editable
    $('#txtDate, #ddlSupplier, #ddlPONo, #ddlProduct, #txtReceivedQty, #txtDamagedQty, #txtPrice, #txtComments, #txtRemarks')
        .prop('disabled', false);
    $('.button-group button').prop('disabled', false);
    $('#tblItems .edit-icon, #tblItems .delete-icon').show();

    if (isEditMode) {
        // Edit pending GRN → Update + Delete + Finish
        $('#btnSave').hide();
        $('#btnUpdate').show();
        $('#btnDelete').show();
        $('#btnFinish').show();
    } else {
        // New GRN → Save + Finish
        $('#btnSave').show();
        $('#btnUpdate').hide();
        $('#btnDelete').hide();
        $('#btnFinish').show();
    }
}




function loadPOsBySupplier(supplierId) {
    $.ajax({
        url: '/Inventory/GetPOsBySupplier',
        type: 'POST',
        data: { supplierId: supplierId },
        success: function (response) {
            if (response.success) {
                var html = '<option value="">-- Select PO --</option>';

                if (response.data.length === 0) {
                    html = '<option value="">-- No POs Available --</option>';
                    $('#ddlPONo').html(html).prop('disabled', true);
                    return;
                }

                $.each(response.data, function (i, po) {
                    html += '<option value="' + po.poId + '">' + po.poNo + ' (' + po.poDate + ')</option>';
                });
                $('#ddlPONo').html(html).prop('disabled', false);
            }
        },
        error: function () {
            Swal.fire('Error', 'Error loading POs', 'error');
        }
    });
}

function rebuildProductDropdown(includeProductId) {
    if (!availableProducts || availableProducts.length === 0) {
        $('#ddlProduct').html('<option value="">-- Select PO First --</option>').prop('disabled', true);
        return;
    }

    var filtered = availableProducts.filter(function (p) {
        return (p.pendingQty || 0) > 0;
    });

    var html = '<option value="">-- Select Product --</option>';
    var added = {};

    $.each(filtered, function (i, product) {
        added[String(product.productId)] = true;
        html += '<option value="' + product.productId + '">' +
            product.productCode + ' - ' + product.productName +
            ' (Pending: ' + (product.pendingQty || 0).toFixed(2) + ' ' + product.unit + ')' +
            '</option>';
    });

    if (includeProductId) {
        var inc = availableProducts.find(function (p) { return String(p.productId) === String(includeProductId); });
        if (inc && !added[String(inc.productId)]) {
            html += '<option value="' + inc.productId + '">' + inc.productCode + ' - ' + inc.productName + ' (0 ' + inc.unit + ')' + '</option>';
        }
    }

    $('#ddlProduct').html(html).prop('disabled', false);
}

function loadPODetails(poId) {
    $.ajax({
        url: '/Inventory/GetPODetails',
        type: 'POST',
        data: { poId: poId },
        success: function (response) {
            if (response.success) {
                currentCurrency = response.currency;
                $('#txtCurrency').val(response.currency);

                availableProducts = response.products;

                var isEditMode = $('#hdnIsEditMode').val() === 'true';
                if (isEditMode && (itemsArray == null || itemsArray.length === 0) && response.hasReceivedItems && response.receivedItems.length > 0) {
                    itemsArray = [];
                    $.each(response.receivedItems, function (i, item) {
                        itemsArray.push({
                            productId: item.productId,
                            productName: item.productName,
                            unit: item.unit,
                            orderedQty: item.orderedQty,
                            receivedQty: item.receivedQty,
                            damagedQty: item.damagedQty,
                            price: item.price,
                            lineTotal: item.lineTotal,
                            comments: item.comments || ''
                        });
                    });
                    refreshTable();
                    calculateSummary();
                    updateButtonVisibility();
                }

                rebuildProductDropdown();
            } else {
                Swal.fire('Error', response.message, 'error');
            }
        },
        error: function () {
            Swal.fire('Error', 'Error loading PO details', 'error');
        }
    });
}

function addItem() {
    var productId = $('#ddlProduct').val();
    var productName = $('#ddlProduct option:selected').text().split('(Pending')[0].trim();
    var unit = $('#txtUnit').val();
    var orderedQty = parseFloat($('#txtOrderedQty').val()) || 0;
    var pendingQtyText = $('#lblPendingQty').text();
    var pendingQty = parseFloat(pendingQtyText) || 0;
    var receivedQty = parseFloat($('#txtReceivedQty').val()) || 0;
    var damagedQty = parseFloat($('#txtDamagedQty').val()) || 0;
    var price = parseFloat($('#txtPrice').val()) || 0;

    var goodQty = receivedQty - damagedQty;
    if (goodQty < 0) goodQty = 0;

    // Line total uses GOOD qty only
    var lineTotal = price * goodQty;

    var comments = $('#txtComments').val();

    // Validations
    if (!productId) {
        Swal.fire('Validation Error', 'Please select a product', 'warning');
        return;
    }

    if (receivedQty < 0) {
        Swal.fire('Validation Error', 'Received quantity cannot be negative', 'warning');
        return;
    }

    if (damagedQty < 0) {
        Swal.fire('Validation Error', 'Damaged quantity cannot be negative', 'warning');
        return;
    }

    if (receivedQty === 0) {
        Swal.fire('Validation Error', 'Please enter received quantity', 'warning');
        return;
    }

    // Damaged must be <= received (damaged are part of received)
    if (damagedQty > receivedQty) {
        Swal.fire({
            icon: 'error',
            title: 'Invalid Quantities',
            text: 'Damaged quantity (' + damagedQty + ') cannot be more than received quantity (' + receivedQty + ')',
            confirmButtonText: 'OK'
        });
        return;
    }

    // Received cannot exceed pending
    if (receivedQty > pendingQty) {
        Swal.fire({
            icon: 'warning',
            title: 'Quantity Exceeds Pending',
            html: '<p>You are trying to receive <strong>' + receivedQty + ' ' + unit + '</strong></p>' +
                '<p>But only <strong>' + pendingQty + ' ' + unit + '</strong> is pending!</p>',
            confirmButtonText: 'OK'
        });
        return;
    }

    if (price <= 0) {
        Swal.fire('Validation Error', 'Price must be greater than 0', 'warning');
        return;
    }

    // Line total should be based on received items (damaged are part of received)
    var lineTotal = price * goodQty;


    var item = {
        productId: productId,
        productName: productName,
        unit: unit,
        orderedQty: orderedQty,
        receivedQty: receivedQty,
        damagedQty: damagedQty,
        price: price,
        lineTotal: lineTotal,
        comments: comments
    };

    itemsArray.push(item);

    if (availableProducts && availableProducts.length > 0) {
        var prod = availableProducts.find(function (p) { return String(p.productId) === String(productId); });
        if (prod) {
            // decrement pending by received (damaged are subset)
            prod.pendingQty = Math.max(0, (prod.pendingQty || 0) - receivedQty);
        }
    }

    refreshTable();
    clearItemFields();
    calculateSummary();
    updateButtonVisibility();
    rebuildProductDropdown();
}

function refreshTable() {
    var tbody = $('#tblItems tbody');
    tbody.empty();

    if (itemsArray.length === 0) {
        tbody.append('<tr><td colspan="9" style="text-align: center; color: #999;">No items added yet</td></tr>');
        return;
    }

    for (var i = 0; i < itemsArray.length; i++) {
        var item = itemsArray[i];
        var row = '<tr data-productid="' + item.productId + '" data-index="' + i + '">' +
            '<td>' + item.productName + '</td>' +
            '<td>' + item.unit + '</td>' +
            '<td style="text-align: right;">' + item.orderedQty.toFixed(2) + '</td>' +
            '<td style="text-align: right;">' + item.receivedQty.toFixed(2) + '</td>' +
            '<td style="text-align: right;">' + item.damagedQty.toFixed(2) + '</td>' +
            '<td style="text-align: right;">' + item.price.toFixed(2) + '</td>' +
            '<td style="text-align: right;">' + item.lineTotal.toFixed(2) + '</td>' +
            '<td>' + item.comments + '</td>' +
            '<td class="action-cell">' +
            '<i class="fas fa-edit edit-icon" title="Edit"></i> ' +
            '<i class="fas fa-trash delete-icon" title="Delete"></i>' +
            '</td>' +
            '</tr>';
        tbody.append(row);
    }
}

function editRow(index) {
    if (index < 0 || index >= itemsArray.length) return;

    var item = itemsArray[index];

    rebuildProductDropdown(item.productId);

    $('#ddlProduct').prop('disabled', false).val(item.productId);
    $('#txtUnit').val(item.unit);
    $('#txtOrderedQty').val(item.orderedQty);
    $('#lblPendingQty').text(item.orderedQty + ' ' + item.unit);
    $('#txtReceivedQty').val(item.receivedQty);
    $('#txtDamagedQty').val(item.damagedQty);
    $('#txtPrice').val(item.price);
    $('#txtComments').val(item.comments);

    itemsArray.splice(index, 1);
    refreshTable();
    calculateSummary();
    updateButtonVisibility();
}

function deleteRow(index) {
    if (index < 0 || index >= itemsArray.length) return;

    var removed = itemsArray.splice(index, 1)[0];

    if (availableProducts && availableProducts.length > 0 && removed) {
        var prod = availableProducts.find(function (p) { return String(p.productId) === String(removed.productId); });
        if (prod) {
            // restore pending by received (damaged are subset)
            prod.pendingQty = (prod.pendingQty || 0) + removed.receivedQty;
        }
    }

    refreshTable();
    calculateSummary();
    updateButtonVisibility();
    rebuildProductDropdown();
}

function clearItemFields() {
    $('#ddlProduct').val('');
    $('#txtUnit').val('');
    $('#txtOrderedQty').val('');
    $('#lblPendingQty').text('0');
    $('#txtReceivedQty').val('');
    $('#txtDamagedQty').val('0');
    $('#txtPrice').val('');
    $('#txtComments').val('');
}

function calculateSummary() {
    if (itemsArray.length === 0) {
        $('#summaryContent').html('<p style="text-align: center; color: #fff;">No items added yet</p>');
        $('#lblTotalAmount').text('0.00');
        $('#lblGoodQty').text('0.00');   // 🔹 reset good qty
        return;
    }

    var unitGroups = {};
    var totalAmount = 0;
    var totalGoodQty = 0; // 🔹 overall good quantity

    itemsArray.forEach(function (item) {
        if (!unitGroups[item.unit]) {
            unitGroups[item.unit] = { received: 0, damaged: 0 };
        }

        unitGroups[item.unit].received += item.receivedQty;
        unitGroups[item.unit].damaged += item.damagedQty;
        totalAmount += item.lineTotal;

        var good = item.receivedQty - item.damagedQty;
        if (good < 0) good = 0;
        totalGoodQty += good; // 🔹 accumulate good
    });

    var html = '<div style="color: white;">';
    html += '<h4 style="margin-bottom: 10px; border-bottom: 2px solid rgba(255,255,255,0.3); padding-bottom: 5px;">Items Summary:</h4>';

    for (var unit in unitGroups) {
        html += '<div style="padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.2);">';
        html += '<strong>' + unit + ':</strong> ';
        html += unitGroups[unit].received.toFixed(2) + ' received, ';
        html += unitGroups[unit].damaged.toFixed(2) + ' damaged';
        html += '</div>';
    }

    html += '</div>';

    $('#summaryContent').html(html);
    $('#lblTotalAmount').text(currentCurrency + ' ' + totalAmount.toFixed(2));
    $('#lblGoodQty').text(totalGoodQty.toFixed(2)); // 🔹 show Good Quantity
}


// Replace saveInventory success handler to not switch to edit mode; clear form after save
function saveInventory() {
    if (!validateForm()) return;

    var $btn = $('#btnSave');
    if ($btn.data('processing')) return;
    $btn.data('processing', true).prop('disabled', true);

    var grnData = {
        GRN_ID: 0,
        GRN_No: $('#txtGRNNo').val(),
        GRN_Date: $('#txtDate').val(),
        Supplier_ID: parseInt($('#ddlSupplier').val()) || 0,
        PO_ID: parseInt($('#ddlPONo').val()) || currentPOId || 0,
        Currency: $('#txtCurrency').val(),
        Remarks: $('#txtRemarks').val(),
        Status: 'Pending', // NEW
        Items: mapItemsForServer(itemsArray)
    };


    $.ajax({
        url: '/Inventory/SaveGRN',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(grnData),
        success: function (response) {
            $btn.data('processing', false).prop('disabled', false);
            if (response.success) {
                var savedId = response.grnId;
                // Show success with print option; do NOT switch to edit mode here
                Swal.fire({
                    title: 'Success!',
                    text: 'Inventory saved successfully. Do you want to get the printout?',
                    icon: 'success',
                    showCancelButton: true,
                    confirmButtonText: 'Yes',
                    cancelButtonText: 'No'
                }).then((result) => {
                    if (result.isConfirmed) {
                        window.location.href = '/Inventory/GRNPrint/' + savedId;
                    } else {
                        // Clear form to new blank GRN
                        clearAll();
                        $('#hdnIsEditMode').val('false');
                        $('#hdnHasItems').val('false');
                        updateButtonVisibility();
                    }
                });
            } else {
                Swal.fire('Error', response.message, 'error');
            }
        },
        error: function () {
            $btn.data('processing', false).prop('disabled', false);
            Swal.fire('Error', 'Failed to save inventory', 'error');
        }
    });
}

function updateInventory() {
    if (!validateForm()) return;

    var $btn = $('#btnUpdate');
    if ($btn.data('processing')) return;
    $btn.data('processing', true).prop('disabled', true);

    Swal.fire({
        title: 'Are you sure?',
        text: 'Do you want to update this inventory?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Yes, Update'
    }).then((result) => {
        if (result.isConfirmed) {
            var grnData = {
                GRN_ID: parseInt($('#hdnGRNId').val()) || 0,
                GRN_No: $('#txtGRNNo').val(),
                GRN_Date: $('#txtDate').val(),
                Supplier_ID: parseInt($('#ddlSupplier').val()) || 0,
                PO_ID: parseInt($('#ddlPONo').val()) || currentPOId || 0,
                Currency: $('#txtCurrency').val(),
                Remarks: $('#txtRemarks').val(),
                Items: mapItemsForServer(itemsArray)
            };

            $.ajax({
                url: '/Inventory/UpdateGRN',
                type: 'POST',
                contentType: 'application/json',
                data: JSON.stringify(grnData),
                success: function (response) {
                    $btn.data('processing', false).prop('disabled', false);
                    if (response.success) {
                        Swal.fire({
                            title: 'Updated!',
                            text: response.message,
                            icon: 'success'
                        }).then(() => {
                            window.location.href = '/Inventory/GRNList';
                        });
                    } else {
                        Swal.fire('Error', response.message, 'error');
                    }
                },
                error: function () {
                    $btn.data('processing', false).prop('disabled', false);
                    Swal.fire('Error', 'Failed to update', 'error');
                }
            });
        } else {
            $btn.data('processing', false).prop('disabled', false);
        }
    });
}

function deleteInventory() {
    var $btn = $('#btnDelete');
    if ($btn.data('processing')) return;

    Swal.fire({
        title: 'Are you sure?',
        text: 'Do you want to delete this inventory?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Delete',
        confirmButtonColor: '#d33'
    }).then((result) => {
        if (result.isConfirmed) {
            $btn.data('processing', true).prop('disabled', true);
            var grnId = $('#hdnGRNId').val();

            $.ajax({
                url: '/Inventory/DeleteGRN',
                type: 'POST',
                data: { id: grnId },
                success: function (response) {
                    $btn.data('processing', false).prop('disabled', false);
                    if (response.success) {
                        Swal.fire({
                            title: 'Deleted!',
                            text: response.message,
                            icon: 'success'
                        }).then(() => {
                            window.location.href = '/Inventory/GRNList';
                        });
                    } else {
                        Swal.fire('Error', response.message, 'error');
                    }
                },
                error: function () {
                    $btn.data('processing', false).prop('disabled', false);
                    Swal.fire('Error', 'Failed to delete', 'error');
                }
            });
        }
    });
}

// FINISH GRN click handler shows single confirmation
$(document).off('click', '#btnFinish');
$(document).on('click', '#btnFinish', function () {
    if (!validateForm()) return;
    var $btn = $(this);
    if ($btn.data('processing')) return; // prevent double

    Swal.fire({
        title: 'Finish Inventory?',
        text: 'Once finished, this GRN cannot be updated or deleted.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Finish'
    }).then((result) => {
        if (result.isConfirmed) {
            $btn.data('processing', true).prop('disabled', true);
            finishInventory();
        }
    });
});

function finishInventory() {
    if (!validateForm()) return;   // use your existing validation

    var currentId = parseInt($('#hdnGRNId').val()) || 0;
    var isNew = currentId === 0;

    if (!itemsArray || itemsArray.length === 0) {
        Swal.fire('Warning', 'Please add at least one item before finishing.', 'warning');
        return;
    }

    var grnData = buildGrnPayload();
    var saveUrl = isNew ? '/Inventory/SaveGRN' : '/Inventory/UpdateGRN';

    // 1) First save/update the GRN
    $.ajax({
        url: saveUrl,
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(grnData),
        success: function (response) {
            if (!response || !response.success) {
                // re-enable button
                $('#btnFinish').data('processing', false).prop('disabled', false);
                Swal.fire('Error', (response && response.message) || 'Failed to save inventory before finish.', 'error');
                return;
            }

            // For new GRN, we need the new ID from SaveGRN
            var grnId = currentId;
            if (isNew) {
                grnId = response.grnId || 0;
                if (!grnId) {
                    $('#btnFinish').data('processing', false).prop('disabled', false);
                    Swal.fire('Error', 'Inventory saved, but GRN id was not returned.', 'error');
                    return;
                }
                $('#hdnGRNId').val(grnId);
            }

            // 2) Now call FinishGRN with that GRN_ID
            $.ajax({
                url: '/Inventory/FinishGRN',
                type: 'POST',
                contentType: 'application/json',
                data: JSON.stringify({ GRN_ID: grnId }),
                success: function (finishRes) {
                    // re-enable button
                    $('#btnFinish').data('processing', false).prop('disabled', false);

                    if (!finishRes || !finishRes.success) {
                        Swal.fire('Error', (finishRes && finishRes.message) || 'Failed to finish inventory.', 'error');
                        return;
                    }

                    Swal.fire({
                        title: 'Finished!',
                        text: 'Inventory finished successfully. Do you want to get the printout?',
                        icon: 'success',
                        showCancelButton: true,
                        confirmButtonText: 'Print',
                        cancelButtonText: 'No'
                    }).then(function (pRes) {
                        if (pRes.isConfirmed) {
                            window.location.href = '/Inventory/GRNPrint/' + grnId;
                        } else {
                            window.location.href = '/Inventory/GRNList';
                        }
                    });
                },
                error: function () {
                    // re-enable button
                    $('#btnFinish').data('processing', false).prop('disabled', false);
                    Swal.fire('Error', 'Failed to finish inventory.', 'error');
                }
            });
        },
        error: function () {
            // re-enable button
            $('#btnFinish').data('processing', false).prop('disabled', false);
            Swal.fire('Error', 'Failed to save inventory before finish.', 'error');
        }
    });
}

function buildGrnPayload() {
    return {
        GRN_ID: parseInt($('#hdnGRNId').val()) || 0,
        GRN_No: $('#txtGRNNo').val(),
        GRN_Date: $('#txtDate').val(),
        Supplier_ID: parseInt($('#ddlSupplier').val()) || 0,
        PO_ID: parseInt($('#ddlPONo').val()) || 0,
        Currency: $('#txtCurrency').val(),
        Remarks: $('#txtRemarks').val(),
        Status: 'Pending',
        Items: mapItemsForServer(itemsArray)
    };
}


// FINISH GRN click handler shows single confirmation
$(document).off('click', '#btnFinish');
$(document).on('click', '#btnFinish', function () {
    if (!validateForm()) return;
    var $btn = $(this);
    if ($btn.data('processing')) return; // prevent double

    Swal.fire({
        title: 'Finish Inventory?',
        text: 'Once finished, this GRN cannot be updated or deleted.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Finish'
    }).then((result) => {
        if (result.isConfirmed) {
            $btn.data('processing', true).prop('disabled', true);
            finishInventory();
        }
    });
});

function deleteInventory() {
    Swal.fire({
        title: 'Are you sure?',
        text: 'Do you want to delete this inventory?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Delete',
        confirmButtonColor: '#d33'
    }).then((result) => {
        if (result.isConfirmed) {
            var grnId = $('#hdnGRNId').val();

            $.ajax({
                url: '/Inventory/DeleteGRN',
                type: 'POST',
                data: { id: grnId },
                success: function (response) {
                    if (response.success) {
                        Swal.fire({
                            title: 'Deleted!',
                            text: response.message,
                            icon: 'success'
                        }).then(() => {
                            window.location.href = '/Inventory/GRNList';
                        });
                    } else {
                        Swal.fire('Error', response.message, 'error');
                    }
                },
                error: function () {
                    Swal.fire('Error', 'Failed to delete', 'error');
                }
            });
        }
    });
}

function clearAll() {
    $('#ddlSupplier').val('');
    $('#ddlPONo').html('<option value="">-- Select Supplier First --</option>').prop('disabled', true);
    $('#txtCurrency').val('');
    $('#txtRemarks').val('');

    itemsArray = [];
    refreshTable();
    clearItemFields();
    calculateSummary();
    updateButtonVisibility();
}

function goToList() {
    window.location.href = '/Inventory/GRNList';
}

function validateForm() {
    if ($('#hdnHasItems').val() !== 'true' && itemsArray.length === 0) {
        Swal.fire('Validation Error', 'Please add at least one item', 'warning');
        return false;
    }
    return true;
}

function finishGRN() {
    var grnData = {
        GRN_ID: parseInt($('#hdnGRNId').val()) || 0,
        GRN_No: $('#txtGRNNo').val(),
        GRN_Date: $('#txtDate').val(),
        Supplier_ID: parseInt($('#ddlSupplier').val()),
        PO_ID: parseInt($('#ddlPONo').val()),
        Currency: $('#txtCurrency').val(),
        Remarks: $('#txtRemarks').val(),
        Items: mapItemsForServer(itemsArray)
    };

    $.ajax({
        url: '/Inventory/FinishGRN',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(grnData),
        success: function (response) {
            if (response.success) {
                Swal.fire({
                    title: 'Completed!',
                    text: 'Inventory finished successfully. Do you want the printout?',
                    icon: 'success',
                    showCancelButton: true,
                    confirmButtonText: 'Yes',
                    cancelButtonText: 'No'
                }).then((result) => {
                    if (result.isConfirmed) {
                        window.location.href = '/Inventory/GRNPrint/' + response.grnId;
                    } else {
                        window.location.href = '/Inventory/GRNList';
                    }
                });
            } else {
                Swal.fire('Error', response.message, 'error');
            }
        },
        error: function () {
            Swal.fire('Error', 'Failed to finish inventory', 'error');
        }
    });
}

// Delegated click handlers for edit/delete icons
$(document).on('click', '#tblItems .edit-icon', function () {
    var row = $(this).closest('tr');
    var pid = row.data('productid');
    var rowIndex = itemsArray.findIndex(function (it) { return String(it.productId) === String(pid); });
    if (rowIndex === -1) {
        rowIndex = row.data('index') || row.index();
    }
    editRow(rowIndex);
});

$(document).on('click', '#tblItems .delete-icon', function () {
    var row = $(this).closest('tr');
    var pid = row.data('productid');
    var rowIndex = itemsArray.findIndex(function (it) { return String(it.productId) === String(pid); });
    if (rowIndex === -1) {
        rowIndex = row.data('index') || row.index();
    }
    deleteRow(rowIndex);
});
// FINISH GRN
$(document).off('click', '#btnFinish');
$(document).on('click', '#btnFinish', function () {
    if (!validateForm()) return;
    var $btn = $(this);
    if ($btn.data('processing')) return; // prevent double

    Swal.fire({
        title: 'Finish Inventory?',
        text: 'Once finished, this GRN cannot be updated or deleted.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Finish'
    }).then((result) => {
        if (result.isConfirmed) {
            $btn.data('processing', true).prop('disabled', true);
            finishInventory();
        }
    });
});
