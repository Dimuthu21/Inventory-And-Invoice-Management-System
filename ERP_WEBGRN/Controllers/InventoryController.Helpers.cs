using System.Web.Mvc;
using ERP_BAL.Services.Inventory;

namespace ERP_WEB.Controllers
{
    public partial class InventoryController : Controller
    {
        // Services – defined ONCE here for the whole partial controller
        private readonly GRNService _grnService;
        private readonly POService _poService;
        private readonly SupplierService _supplierService;
        private readonly SupplierItemService _supplierItemService;
        private readonly InvoiceService _invoiceService;

        public InventoryController()
        {
            _grnService = new GRNService();
            _poService = new POService();
            _supplierService = new SupplierService();
            _supplierItemService = new SupplierItemService();
            _invoiceService = new InvoiceService();
        }
    }
}
