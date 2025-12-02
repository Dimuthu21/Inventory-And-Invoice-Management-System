// ===============================================
// GRN LIST - COMPLETE CORRECTED VERSION
// ===============================================

var currentPage = 1;
var pageSize = 10;

$(document).ready(function () {
    if ($('#ddlStatus').length) {
        $('#ddlStatus').val('Pending');
    }
    loadGRNList();
    $('#ddlStatus, #ddlSupplier, #txtFromDate, #txtToDate').change(function () {
        currentPage = 1;
        loadGRNList();
    });

    $('#btnSearch').click(function () {
        currentPage = 1;
        loadGRNList();
    });

    $('#btnClear').click(function () {
        $('#txtFromDate').val('');
        $('#txtToDate').val('');
        $('#ddlSupplier').val('');
        $('#txtPONo').val('');
        currentPage = 1;
        loadGRNList();
    });

    $('#btnNew').click(function () {
        window.location.href = '/Inventory/GRNCreate';
    });

    // Double-click to edit GRN
    $(document).on('dblclick', '#tblGRNList tbody tr', function () {
        var grnId = $(this).data('grnid');
        if (grnId) {
            window.location.href = '/Inventory/GRNCreate?id=' + grnId;
        }
    });
});

function loadGRNList() {
    var filter = {
        From_Date: $('#txtFromDate').val() || null,
        To_Date: $('#txtToDate').val() || null,
        Supplier_ID: parseInt($('#ddlSupplier').val()) || null,
        PO_No: $('#txtPONo').val() || null,
        Status: $('#ddlStatus').val() || null,
        PageNumber: currentPage,
        PageSize: pageSize
    };



    $.ajax({
        url: '/Inventory/GetGRNList',
        type: 'POST',
        data: filter,
        success: function (response) {
            if (response.success) {
                renderGRNTable(response.data);
                renderPagination(response.totalPages);
            } else {
                Swal.fire('Error', 'Failed to load GRN list', 'error');
            }
        },
        error: function () {
            Swal.fire('Error', 'Error loading GRN list', 'error');
        }
    });
}

function renderGRNTable(data) {
    var tbody = $('#tblGRNList tbody');
    tbody.empty();

    if (!data || data.length === 0) {
        tbody.append('<tr><td colspan="7" style="text-align: center; color: #999;">No records found</td></tr>');
        return;
    }

    $.each(data, function (i, grn) {
        var statusClass = grn.status === 'Completed' ? 'status-completed' : 'status-pending';
        var isCompleted = grn.status === 'Completed';

        var actionsHtml = '';
        if (!isCompleted) {
            actionsHtml += '<i class="fas fa-edit edit-icon" title="Edit"></i> ' +
                '<i class="fas fa-trash delete-icon" title="Delete"></i> ';
        }
        // Print is always allowed
        actionsHtml += '<i class="fas fa-print print-icon" title="Print"></i>';

        var row = '<tr data-grnid="' + grn.grnId + '" data-status="' + grn.status + '">' +
            '<td>' + grn.grnNo + '</td>' +
            '<td>' + (grn.poNo || 'N/A') + '</td>' +
            '<td>' + grn.grnDate + '</td>' +
            '<td>' + grn.supplierName + '</td>' +
            '<td style="text-align: right;">' + grn.currency + ' ' + parseFloat(grn.totalAmount).toFixed(2) + '</td>' +
            '<td style="text-align: center;"><span class="' + statusClass + '">' + grn.status + '</span></td>' +
            '<td class="action-cell">' + actionsHtml + '</td>' +
            '</tr>';


        tbody.append(row);
    });
}

function renderPagination(totalPages) {
    var pagination = $('#pagination');
    pagination.empty();

    if (totalPages <= 1) return;

    // Previous button
    if (currentPage > 1) {
        pagination.append('<button onclick="changePage(' + (currentPage - 1) + ')">Previous</button>');
    }

    // Page numbers
    for (var i = 1; i <= totalPages; i++) {
        var activeClass = (i === currentPage) ? 'class="active"' : '';
        pagination.append('<button ' + activeClass + ' onclick="changePage(' + i + ')">' + i + '</button>');
    }

    // Next button
    if (currentPage < totalPages) {
        pagination.append('<button onclick="changePage(' + (currentPage + 1) + ')">Next</button>');
    }
}

function changePage(page) {
    currentPage = page;
    loadGRNList();
}

// Edit icon click handler
$(document).on('click', '#tblGRNList .edit-icon', function () {
    var row = $(this).closest('tr');
    var grnId = row.data('grnid');
    var status = String(row.data('status'));

    if (status === 'Completed') {
        Swal.fire('Not Allowed', 'Completed inventory cannot be edited.', 'warning');
        return;
    }

    if (grnId) {
        window.location.href = '/Inventory/GRNCreate?id=' + grnId;
    }
});

// Delete icon click handler
$(document).on('click', '#tblGRNList .delete-icon', function () {
    var row = $(this).closest('tr');
    var grnId = row.data('grnid');
    var status = String(row.data('status'));
    var grnNo = row.find('td:eq(0)').text();

    if (status === 'Completed') {
        Swal.fire('Not Allowed', 'Completed inventory cannot be deleted.', 'warning');
        return;
    }

    if (grnId) {
        Swal.fire({
            title: 'Are you sure?',
            text: 'Do you want to delete GRN ' + grnNo + '?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, Delete',
            confirmButtonColor: '#d33',
            cancelButtonText: 'Cancel'
        }).then((result) => {
            if (result.isConfirmed) {
                $.ajax({
                    url: '/Inventory/DeleteGRN',
                    type: 'POST',
                    data: { id: grnId },
                    success: function (response) {
                        if (response.success) {
                            Swal.fire({
                                title: 'Deleted!',
                                text: 'GRN has been deleted successfully',
                                icon: 'success',
                                timer: 2000,
                                showConfirmButton: false
                            }).then(() => {
                                loadGRNList();
                            });
                        } else {
                            Swal.fire('Error', response.message || 'Failed to delete GRN', 'error');
                        }
                    },
                    error: function () {
                        Swal.fire('Error', 'Failed to delete GRN', 'error');
                    }
                });
            }
        });
    }
});


// Print icon click handler
$(document).on('click', '#tblGRNList .print-icon', function () {
    var row = $(this).closest('tr');
    var grnId = row.data('grnid');

    if (grnId) {
        window.location.href = '/Inventory/GRNPrint/' + grnId;
    }
});