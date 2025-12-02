// ========================================
// GRN PRINT PAGE - JavaScript
// ========================================

// Print the report
function printReport() {
    window.print();
}

// Generate PDF
function generatePDF() {
    var element = document.getElementById('printableArea');

    var opt = {
        margin: 10,
        filename: 'GRN_' + new Date().getTime() + '.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // Show loading message
    alert('Generating PDF... Please wait.');

    html2pdf().set(opt).from(element).save().then(function () {
        alert('PDF generated successfully!');
    }).catch(function (error) {
        alert('Error generating PDF: ' + error);
    });
}

// Go back to previous page
function goBack() {
    window.history.back();
}