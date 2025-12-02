$(document).ready(function () {
    $('#ddlSupItemSupplier').change(function () {
        clearSupplierItemForm();
        loadSupplierItems();
    });

    // Edit item - populate form without removing row
    $(document).on('click', '#tblSupplierItems .edit-item', function () {
        var row = $(this).closest('tr');
        // Use attr to reliably get data attributes as strings, then parse
        var supplierItemId = parseInt(row.attr('data-id')) || 0;
        var productId = parseInt(row.attr('data-productid')) || 0;
        var code = row.find('td:eq(0)').text().trim();
        var name = row.find('td:eq(1)').text().trim();
        var unit = row.find('td:eq(2)').text().trim();
        var price = parseFloat(row.find('td:eq(3)').attr('data-val')) || 0;

        $('#hdnSupplierItemId').val(supplierItemId);
        $('#hdnSupplierProductId').val(productId);
        $('#txtSupItemCode').val(code);
        $('#txtSupItemName').val(name);
        $('#txtSupItemUnit').val(unit);
        $('#txtSupItemPrice').val(price);

        // Change button to Update mode
        $('#btnSaveIcon').removeClass('fa-save').addClass('fa-edit');
        $('#btnSaveText').text(' Update Item');
    });

    // Delete item - no alerts, direct delete
    $(document).on('click', '#tblSupplierItems .delete-item', function () {
        var id = parseInt($(this).closest('tr').attr('data-id')) || 0;
        if (!id) return;
        $.post('/Inventory/DeleteSupplierItem', { id: id }, function (res) {
            if (res.success) {
                loadSupplierItems();
                clearSupplierItemForm();
            }
        });
    });
});

function loadSupplierItems() {
    var supplierId = $('#ddlSupItemSupplier').val();
    if (!supplierId) {
        $('#tblSupplierItems tbody').html('<tr><td colspan="5" style="text-align:center;color:#999;">Select a supplier</td></tr>');
        return;
    }

    $.post('/Inventory/GetSupplierItems', { supplierId: supplierId }, function (res) {
        if (!res.success) return;
        var tbody = $('#tblSupplierItems tbody');
        tbody.empty();

        if (!res.data || res.data.length === 0) {
            tbody.append('<tr><td colspan="5" style="text-align:center;color:#999;">No items</td></tr>');
            return;
        }

        $.each(res.data, function (i, it) {
            var priceVal = parseFloat(it.Default_Price) || 0;
            var row = '<tr data-id="' + it.Supplier_Item_ID + '" data-productid="' + (it.Product_ID || 0) + '">' +
                '<td>' + (it.Product_Code || '') + '</td>' +
                '<td>' + (it.Product_Name || '') + '</td>' +
                '<td>' + (it.Unit_Of_Measure || '') + '</td>' +
                '<td style="text-align:right;" data-val="' + priceVal + '">' + priceVal.toFixed(2) + '</td>' +
                '<td style="text-align:center;">' +
                '<i class="fas fa-edit edit-item" style="cursor:pointer;margin-right:8px;color:#3498db;" title="Edit"></i>' +
                '<i class="fas fa-trash delete-item" style="cursor:pointer;color:#e74c3c;" title="Delete"></i>' +
                '</td>' +
                '</tr>';
            tbody.append(row);
        });
    });
}

function saveSupplierItem() {
    var supplierId = $('#ddlSupItemSupplier').val();
    if (!supplierId) {
        alert('Select supplier first');
        return;
    }

    var productCode = $('#txtSupItemCode').val().trim();
    var productName = $('#txtSupItemName').val().trim();
    var unit = $('#txtSupItemUnit').val().trim();
    var price = parseFloat($('#txtSupItemPrice').val()) || 0;

    if (!productCode || !productName || !unit) {
        alert('Please fill all fields');
        return;
    }

    if (price <= 0) {
        alert('Price must be greater than 0');
        return;
    }

    var supplierItemId = parseInt($('#hdnSupplierItemId').val()) || 0;
    var productId = parseInt($('#hdnSupplierProductId').val()) || 0;

    var model = {
        Supplier_Item_ID: supplierItemId,
        Supplier_ID: parseInt(supplierId),
        Product_ID: productId,
        Product_Code: productCode,
        Product_Name: productName,
        Unit_Of_Measure: unit,
        Default_Price: price
    };

    $.ajax({
        url: '/Inventory/SaveSupplierItem',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(model),
        success: function (res) {
            if (res.success) {
                // reload list after save
                loadSupplierItems();

                // Reset form and button to Save mode
                clearSupplierItemForm();
            } else {
                alert(res.message || 'Error saving item');
            }
        },
        error: function () {
            alert('Error saving item');
        }
    });
}

function clearSupplierItemForm() {
    $('#hdnSupplierItemId').val('');
    $('#hdnSupplierProductId').val('');
    $('#txtSupItemCode').val('');
    $('#txtSupItemName').val('');
    $('#txtSupItemUnit').val('');
    $('#txtSupItemPrice').val('');

    // Reset save button to default Save mode
    $('#btnSaveIcon').removeClass('fa-edit').addClass('fa-save');
    $('#btnSaveText').text(' Save Item');
}