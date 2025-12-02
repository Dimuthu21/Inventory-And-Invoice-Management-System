// ===============================
// Invoice List JS
// ===============================

var invCurrentPage = 1;
var invTotalPages = 1;

$(document).ready(function () {

    // Default status = Pending
    $('#ddlInvStatus').val('Pending');

    // Events
    $('#btnSearchInvoice').on('click', function () {
        invCurrentPage = 1;
        loadInvoiceList();
    });

    $('#btnClearFilter').on('click', function () {
        clearInvoiceFilters();
        invCurrentPage = 1;
        loadInvoiceList();
    });

    $('#btnPrevPage').on('click', function () {
        if (invCurrentPage > 1) {
            invCurrentPage--;
            loadInvoiceList();
        }
    });

    $('#btnNextPage').on('click', function () {
        if (invCurrentPage < invTotalPages) {
            invCurrentPage++;
            loadInvoiceList();
        }
    });

    // double click row → open invoice
    $(document).on('dblclick', '#tblInvoiceList tbody tr[data-id]', function () {
        var id = $(this).data('id');
        if (id) {
            var urlBase = $('#urlInvoiceCreate').val() || '/Inventory/InvoiceCreate';
            window.location.href = urlBase + '?id=' + id;
        }
    });

    // print icon
    $(document).on('click', '.inv-print', function () {
        var id = $(this).closest('tr').data('id');
        if (!id) return;

        var urlBase = $('#urlInvoicePrint').val() || '/Inventory/InvoicePrint';
        window.location.href = urlBase + '/' + id;
    });

    // initial load
    loadInvoiceList();
});

function goToNewInvoice() {
    var urlBase = $('#urlInvoiceCreate').val() || '/Inventory/InvoiceCreate';
    window.location.href = urlBase;
}

function clearInvoiceFilters() {
    $('#txtFromDate').val('');
    $('#txtToDate').val('');
    $('#ddlCustomer').val('');
    $('#ddlInvStatus').val('Pending');
    $('#txtInvoiceNoFilter').val('');
    $('#txtPageSize').val('10');
}

function loadInvoiceList() {
    var url = $('#urlGetInvoiceList').val();
    if (!url) {
        Swal.fire('Error', 'Invoice list URL not configured', 'error');
        return;
    }

    var pageSize = parseInt($('#txtPageSize').val()) || 10;

    var filter = {
        From_Date: $('#txtFromDate').val() || null,
        To_Date: $('#txtToDate').val() || null,
        Customer_ID: parseInt($('#ddlCustomer').val()) || null,
        Status: $('#ddlInvStatus').val() || null,
        Invoice_No: $('#txtInvoiceNoFilter').val() || null,
        PageNumber: invCurrentPage,
        PageSize: pageSize
    };

    $.ajax({
        url: url,
        type: 'POST',
        data: filter,
        success: function (res) {
            if (!res.success) {
                Swal.fire('Error', res.message || 'Failed to load invoice list', 'error');
                return;
            }

            var tbody = $('#tblInvoiceList tbody');
            tbody.empty();

            var list = res.data || [];
            if (list.length === 0) {
                tbody.append('<tr><td colspan="7" style="text-align:center;color:#999;">No records</td></tr>');
            } else {
                $.each(list, function (i, inv) {
                    var total = parseFloat(inv.totalAmount) || 0;
                    var statusText = inv.status || 'Pending';
                    var statusHtml = statusText.toLowerCase() === 'completed'
                        ? '<span class="status-completed">Completed</span>'
                        : '<span class="status-pending">Pending</span>';

                    var row = '<tr data-id="' + inv.invoiceId + '" data-status="' + statusText + '">' +
                        '<td>' + (inv.invoiceNo || '') + '</td>' +
                        '<td>' + (inv.invoiceDate || '') + '</td>' +
                        '<td>' + (inv.customerName || '') + '</td>' +
                        '<td>' + (inv.salesType || '') + '</td>' +
                        '<td style="text-align:right;">' + (inv.currency || '') + ' ' + formatInvAmount(total) + '</td>' +
                        '<td>' + statusHtml + '</td>' +
                        '<td style="text-align:center;">' +
                        '<i class="fas fa-print inv-print" title="Print" style="cursor:pointer;color:#2ecc71;"></i>' +
                        '</td>' +
                        '</tr>';
                    tbody.append(row);
                });
            }

            var totalRecords = res.totalRecords || 0;
            invTotalPages = res.totalPages || 1;
            if (invTotalPages < 1) invTotalPages = 1;

            $('#lblPageInfo').text('Page ' + invCurrentPage + ' / ' + invTotalPages);
            $('#lblInvoiceSummary').text('Total records: ' + totalRecords);
        },
        error: function () {
            Swal.fire('Error', 'Error loading invoice list', 'error');
        }
    });
}

function formatInvAmount(val) {
    var num = parseFloat(val) || 0;
    // thousand separator with spaces
    return num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).replace(/,/g, ' ');
}
