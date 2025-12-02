// POList.js

$(document).ready(function () {
    // Default status = Pending
    if ($('#ddlPOStatus').length) {
        $('#ddlPOStatus').val('Pending');
    }

    loadPOList();

    // Reload when supplier or status changes
    $('#ddlPOListSupplier').change(function () {
        loadPOList();
    });

    $('#ddlPOStatus').change(function () {
        loadPOList();
    });

    // Double-click row to open PO for edit (only if NOT completed)
    $(document).on('dblclick', '#tblPOList tbody tr', function () {
        var id = $(this).data('poid');
        var isCompleted = String($(this).data('iscompleted')) === 'true';

        if (!id) return;

        if (isCompleted) {
            Swal.fire(
                'Not Allowed',
                'This PO is completed and cannot be edited.',
                'warning'
            );
            return;
        }

        window.location.href = '/Inventory/POCreate?poId=' + id;
    });
});

function loadPOList() {
    var supplierId = $('#ddlPOListSupplier').val();
    var status = $('#ddlPOStatus').val(); // 'Pending' / 'Completed' / ''(all)

    $.post('/Inventory/GetPOList', { supplierId: supplierId, status: status }, function (res) {
        if (!res.success) {
            Swal.fire('Error', 'Failed to load PO list', 'error');
            return;
        }

        var tbody = $('#tblPOList tbody');
        tbody.empty();

        if (!res.data || res.data.length === 0) {
            tbody.append('<tr><td colspan="5" style="text-align:center;color:#999;">No POs</td></tr>');
            return;
        }

        $.each(res.data, function (i, p) {
            var total = parseFloat(p.totalAmount) || 0;
            var statusHtml = p.isCompleted
                ? '<span class="status-completed">Completed</span>'
                : '<span class="status-pending">Pending</span>';

            var row = '<tr data-poid="' + p.poId + '" data-iscompleted="' + (p.isCompleted ? 'true' : 'false') + '">' +
                '<td>' + p.poNo + '</td>' +
                '<td>' + p.poDate + '</td>' +
                '<td>' + (p.supplierName || '') + '</td>' +
                '<td style="text-align:right;">' + p.currency + ' ' + total.toFixed(2) + '</td>' +
                '<td style="text-align:center;">' + statusHtml + '</td>' +
                '</tr>';
            tbody.append(row);
        });
    }).fail(function () {
        Swal.fire('Error', 'Failed to load PO list', 'error');
    });
}
