using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using System.Web.Mvc;
using ERP_DAL.Models.Inventory;
using Newtonsoft.Json;

namespace ERP_WEB.Controllers
{
    public partial class InventoryController : Controller
    {
        // Supplier Items page
        public async Task<ActionResult> SupplierItems()
        {
            ViewBag.ActiveTab = "SupplierItems";

            // Uses _supplierService defined in InventoryController.Helpers.cs
            var suppliers = await _supplierService.GetAllSuppliersAsync();
            ViewBag.Suppliers = suppliers ?? new List<SupplierModel>();

            return View();
        }

        // Supplier Items APIs
        [HttpPost]
        public async Task<JsonResult> GetSupplierItems(int supplierId)
        {
            // Uses _supplierItemService defined in InventoryController.Helpers.cs
            var items = await _supplierItemService.GetItemsBySupplierAsync(supplierId);

            return Json(new
            {
                success = true,
                data = items ?? new List<SupplierItemModel>()
            });
        }

        [HttpPost]
        public async Task<JsonResult> SaveSupplierItem()
        {
            try
            {
                string json = new StreamReader(Request.InputStream).ReadToEnd();
                var model = JsonConvert.DeserializeObject<SupplierItemModel>(json);

                if (model == null)
                    return Json(new { success = false, message = "Invalid data" });

                var userName = User?.Identity?.Name ?? "SYSTEM";

                // Insert or update in DB
                var newId = await _supplierItemService.SaveSupplierItemAsync(model, userName);

                return Json(new
                {
                    success = true,
                    supplierItemId = newId
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        [HttpPost]
        public async Task<JsonResult> DeleteSupplierItem(int id)
        {
            try
            {
                var userName = User?.Identity?.Name ?? "SYSTEM";
                await _supplierItemService.DeleteSupplierItemAsync(id, userName);

                return Json(new { success = true });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }
    }
}
