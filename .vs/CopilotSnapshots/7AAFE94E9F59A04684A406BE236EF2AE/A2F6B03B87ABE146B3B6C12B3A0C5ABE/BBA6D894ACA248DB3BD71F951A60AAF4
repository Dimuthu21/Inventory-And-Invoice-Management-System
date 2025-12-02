using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Web.Mvc;
using ERP_DAL.Models.Inventory;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace ERP_WEB.Controllers
{
    public partial class InventoryController : Controller
    {
        // PO Create / Edit page
        public async Task<ActionResult> POCreate(int? poId)
        {
            ViewBag.ActiveTab = "POCreate";

            var suppliers = await _supplierService.GetAllSuppliersAsync();
            ViewBag.Suppliers = suppliers ?? new List<SupplierModel>();

            var model = new POModel
            {
                PO_Date = DateTime.Now,
                Currency = "LKR",
                Status = "Pending"
            };


            if (poId.HasValue && poId.Value > 0)
            {
                var poResult = await _poService.GetPOByIdAsync(poId.Value);
                var po = poResult.po;

                if (po != null)
                {
                    model.PO_ID = po.PO_ID;
                    model.PO_No = po.PO_No;
                    model.PO_Date = po.PO_Date;
                    model.Supplier_ID = po.Supplier_ID;
                    model.Currency = po.Currency;
                    model.Remarks = po.Remarks;
                    model.Status = po.Status;
                }
            }

            return View(model);
        }

        // Get POs by Supplier (dropdown)
        [HttpPost]
        public async Task<JsonResult> GetPOsBySupplier(int supplierId)
        {
            var filter = new POFilterModel
            {
                Supplier_ID = supplierId,
                PageNumber = 1,
                PageSize = 9999
            };

            var list = await _poService.GetPOListAsync(filter);

            return Json(new
            {
                success = true,
                data = list.Select(p => new
                {
                    poId = p.po.PO_ID,
                    poNo = p.po.PO_No,
                    poDate = p.po.PO_Date.ToString("dd/MM/yyyy"),
                    currency = p.po.Currency,
                    hasItems = true,
                    isCompleted = p.status == "Completed"
                })
            });
        }

        // Load PO details (Create GRN screen)
        [HttpPost]
        public async Task<JsonResult> GetPODetails(int poId)
        {
            var poResult = await _poService.GetPOByIdAsync(poId);
            var po = poResult.po;
            var items = poResult.items;

            if (po == null)
                return Json(new { success = false, message = "PO not found" });

            // supplier items (for default price)
            var supplierItems = await _supplierItemService.GetItemsBySupplierAsync(po.Supplier_ID);

            // compute received from aggregated GRNs for this PO
            var grnsForPO = await _grnService.GetGRNListAsync(new GRNFilterModel { PO_No = po.PO_No });

            // key: Product_ID, value: (totalReceived, totalDamaged)
            var productReceived = new Dictionary<int, Tuple<decimal, decimal>>();

            foreach (var g in grnsForPO)
            {
                if (g.Items == null) continue;

                foreach (var item in g.Items)
                {
                    if (!productReceived.ContainsKey(item.Product_ID))
                    {
                        productReceived[item.Product_ID] = Tuple.Create(0m, 0m);
                    }

                    var pr = productReceived[item.Product_ID];

                    productReceived[item.Product_ID] = Tuple.Create(
                        pr.Item1 + item.Received_Qty,  // total RECEIVED (includes damaged)
                        pr.Item2 + item.Damaged_Qty    // total DAMAGED
                    );
                }
            }

            var productsDto = items.Select(i =>
            {
                Tuple<decimal, decimal> rec;
                if (!productReceived.TryGetValue(i.Product_ID, out rec))
                {
                    rec = Tuple.Create(0m, 0m);
                }

                var totalReceived = rec.Item1;              // physical received qty
                var totalDamaged = rec.Item2;
                var goodReceived = totalReceived - totalDamaged;
                if (goodReceived < 0) goodReceived = 0;

                var pendingQty = i.Ordered_Qty - totalReceived;
                if (pendingQty < 0) pendingQty = 0;

                var defaultPrice = supplierItems
                    .FirstOrDefault(s => s.Product_ID == i.Product_ID)?.Default_Price
                    ?? i.Price_Per_Unit;

                return new
                {
                    productId = i.Product_ID,
                    productCode = i.Product_Code,
                    productName = i.Product_Name,
                    unit = i.Unit_Of_Measure,
                    orderedQty = i.Ordered_Qty,
                    receivedQty = totalReceived,    // used by UI
                    goodReceived = goodReceived,    // for info if you want
                    pendingQty = pendingQty,        // RECEIVED-based pending
                    defaultPrice
                };
            }).ToList();


            return Json(new
            {
                success = true,
                currency = po.Currency,
                hasReceivedItems = false,
                products = productsDto,
                receivedItems = new List<object>()
            });
        }

        // PO List Page
        public async Task<ActionResult> POList()
        {
            var suppliers = await _supplierService.GetAllSuppliersAsync();
            ViewBag.Suppliers = suppliers ?? new List<SupplierModel>();
            return View();
        }

        // Save PO (Create + Update)
        [HttpPost]
        public async Task<JsonResult> SavePO()
        {
            try
            {
                string json = new StreamReader(Request.InputStream).ReadToEnd();
                var jobj = JObject.Parse(json);

                var poId = (int?)(jobj["PO_ID"]) ?? 0;

                var model = new POModel
                {
                    PO_ID = poId,
                    PO_No = (string)jobj["PO_No"] ?? "",
                    Supplier_ID = (int?)(jobj["Supplier_ID"]) ?? 0,
                    Currency = (string)jobj["Currency"] ?? "LKR",
                    Remarks = (string)jobj["Remarks"] ?? ""
                };

                if (DateTime.TryParse((string)jobj["PO_Date"], out DateTime d))
                    model.PO_Date = d;
                else
                    model.PO_Date = DateTime.Now;

                var itemsToken = jobj["Items"];
                var items = new List<POItemModel>();

                if (itemsToken != null && itemsToken.Type == JTokenType.Array)
                {
                    items = JsonConvert.DeserializeObject<List<POItemModel>>(itemsToken.ToString());
                }

                var userName = User?.Identity?.Name ?? "SYSTEM";

                int savedId = await _poService.SavePOAsync(model, items, "Pending", userName);

                return Json(new
                {
                    success = true,
                    poId = savedId,
                    poNo = model.PO_No
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        // PO List (AJAX)
        // PO List (AJAX)
        [HttpPost]
        public async Task<JsonResult> GetPOList(int? supplierId, string status)
        {
            var filter = new POFilterModel
            {
                Supplier_ID = supplierId,
                Status = string.IsNullOrWhiteSpace(status) ? null : status,
                PageNumber = 1,
                PageSize = 9999
            };

            var list = await _poService.GetPOListAsync(filter);

            return Json(new
            {
                success = true,
                data = list.Select(x => new
                {
                    poId = x.po.PO_ID,
                    poNo = x.po.PO_No,
                    poDate = x.po.PO_Date.ToString("dd/MM/yyyy"),
                    supplierId = x.po.Supplier_ID,
                    supplierName = x.supplierName,
                    currency = x.po.Currency,
                    totalAmount = x.totalAmount,
                    isCompleted = x.status == "Completed"
                })
            });
        }



        // Delete PO
        [HttpPost]
        public async Task<JsonResult> DeletePO(int id)
        {
            var userName = User?.Identity?.Name ?? "SYSTEM";
            await _poService.DeletePOAsync(id, userName);

            return Json(new { success = true, message = "Purchase Order deleted successfully" });
        }

        // Get PO by id (for alerts or UI loading)
        [HttpPost]
        public async Task<JsonResult> GetPOById(int id)
        {
            var result = await _poService.GetPOByIdAsync(id);
            if (result.po == null)
                return Json(new { success = false, message = "PO not found" });

            var po = result.po;
            var items = result.items ?? new List<POItemModel>();

            return Json(new
            {
                success = true,
                po = new
                {
                    poId = po.PO_ID,
                    poNo = po.PO_No,
                    poDate = po.PO_Date.ToString("yyyy-MM-dd"),
                    supplierId = po.Supplier_ID,
                    currency = po.Currency,
                    remarks = po.Remarks,
                    status = po.Status
                },
                items = items.Select(i => new
                {
                    productId = i.Product_ID,
                    productName = i.Product_Name,
                    unit = i.Unit_Of_Measure,
                    qty = i.Ordered_Qty,
                    price = i.Price_Per_Unit
                })
            });
        }
    }
}
