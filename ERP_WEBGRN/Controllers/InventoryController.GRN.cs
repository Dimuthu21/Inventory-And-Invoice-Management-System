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
        // PAGE 1: Create/Edit GRN
        public async Task<ActionResult> GRNCreate(int? id, int? poId)
        {
            var model = new GRNModel();

            if (id.HasValue && id.Value > 0)
            {
                // EDIT MODE - Load existing GRN from DB
                model = await _grnService.GetGRNByIdAsync(id.Value);
                if (model == null)
                {
                    return RedirectToAction("GRNList");
                }

                ViewBag.IsEditMode = true;
                ViewBag.HasItems = model.Items != null && model.Items.Count > 0;

                // Recompute totals for the model in edit mode (just to be safe)
                if (model.Items != null && model.Items.Any())
                {
                    model.Total_Received_Qty = model.Items.Sum(x => x.Received_Qty);
                    model.Total_Damaged_Qty = model.Items.Sum(x => x.Damaged_Qty);
                    model.Total_Amount = model.Items.Sum(x => x.Line_Total);
                }
            }
            else if (poId.HasValue && poId.Value > 0)
            {
                // NEW GRN for specific PO
                model.GRN_No = "GRN-" + DateTime.Now.ToString("yyyyMMddHHmmss");
                model.PO_ID = poId.Value;

                // Load PO from DB
                var poResult = await _poService.GetPOByIdAsync(poId.Value);
                var po = poResult.po;

                if (po != null)
                {
                    model.Supplier_ID = po.Supplier_ID;
                    model.Currency = po.Currency;
                    model.PO_No = po.PO_No;

                    // Load supplier name from DB
                    var supplier = await _supplierService.GetSupplierByIdAsync(po.Supplier_ID);
                    if (supplier != null)
                    {
                        model.Supplier_Name = supplier.Supplier_Name;
                    }
                }

                ViewBag.IsEditMode = false;
                ViewBag.HasItems = false;
            }
            else
            {
                // NEW MODE - Empty form
                model.GRN_No = "GRN-" + DateTime.Now.ToString("yyyyMMddHHmmss");
                ViewBag.IsEditMode = false;
                ViewBag.HasItems = false;
            }

            // Load suppliers from DB for dropdown
            var suppliers = await _supplierService.GetAllSuppliersAsync();
            ViewBag.Suppliers = suppliers ?? new List<SupplierModel>();

            return View(model);
        }

        // PAGE 2: GRN List
        public async Task<ActionResult> GRNList()
        {
            // For filter dropdown
            var suppliers = await _supplierService.GetAllSuppliersAsync();
            ViewBag.Suppliers = suppliers ?? new List<SupplierModel>();
            return View();
        }

        // PAGE 3: Print Page
        public async Task<ActionResult> GRNPrint(int id)
        {
            var model = await _grnService.GetGRNByIdAsync(id);
            if (model == null)
            {
                return RedirectToAction("GRNList");
            }
            return View(model);
        }

        // Get GRN List (for GRNList page)
        [HttpPost]
        public async Task<JsonResult> GetGRNList(GRNFilterModel filter)
        {
            // Load from DB using filter
            var data = await _grnService.GetGRNListAsync(filter) ?? new List<GRNModel>();

            // Additional filter by PO_No in controller (optional)
            if (!string.IsNullOrWhiteSpace(filter.PO_No))
            {
                data = data
                    .Where(x => !string.IsNullOrEmpty(x.PO_No) &&
                                x.PO_No.Contains(filter.PO_No))
                    .ToList();
            }

            // Paging
            int totalRecords = data.Count;
            var pagedData = data
                .OrderByDescending(x => x.GRN_Date)
                .Skip((filter.PageNumber - 1) * filter.PageSize)
                .Take(filter.PageSize)
                .ToList();

            return Json(new
            {
                success = true,
                data = pagedData.Select(g => new
                {
                    grnId = g.GRN_ID,
                    grnNo = g.GRN_No,
                    poNo = string.IsNullOrEmpty(g.PO_No) ? "N/A" : g.PO_No,
                    grnDate = g.GRN_Date.ToString("dd/MM/yyyy"),
                    supplierName = g.Supplier_Name,
                    totalAmount = g.Total_Amount,
                    currency = string.IsNullOrEmpty(g.Currency) ? "LKR" : g.Currency,
                    status = g.Status,

                    // 🔹 NEW fields for summary
                    totalReceived = g.Total_Received_Qty,
                    totalDamaged = g.Total_Damaged_Qty,
                    goodQty = g.Total_Received_Qty - g.Total_Damaged_Qty
                }),

                totalRecords = totalRecords,
                totalPages = (int)Math.Ceiling((double)totalRecords / filter.PageSize)
            });
        }

        // Save GRN (Create)
        [HttpPost]
        public async Task<JsonResult> SaveGRN()
        {
            try
            {
                string json = new StreamReader(Request.InputStream).ReadToEnd();
                if (string.IsNullOrWhiteSpace(json))
                    return Json(new { success = false, message = "Invalid request" });

                var jobj = JObject.Parse(json);

                var model = new GRNModel();

                model.GRN_No = (string)jobj["GRN_No"] ?? (string)jobj["grnNo"] ?? model.GRN_No;

                DateTime dt;
                if (DateTime.TryParse((string)jobj["GRN_Date"] ?? (string)jobj["grnDate"], out dt))
                    model.GRN_Date = dt;
                else
                    model.GRN_Date = DateTime.Now;

                model.Supplier_ID = (int?)(jobj["Supplier_ID"] ?? jobj["supplierId"]) ?? 0;
                model.PO_ID = (int?)(jobj["PO_ID"] ?? jobj["poId"]) ?? 0;
                model.Currency = (string)jobj["Currency"] ?? (string)jobj["currency"] ?? model.Currency;
                model.Remarks = (string)jobj["Remarks"] ?? (string)jobj["remarks"] ?? model.Remarks;

                // Status: allow Pending / Completed from client, default to Pending
                var statusFromJson = (string)jobj["Status"] ?? (string)jobj["status"];
                if (string.IsNullOrWhiteSpace(statusFromJson))
                    model.Status = "Pending";
                else
                    model.Status = statusFromJson;

                var itemsToken = jobj["Items"] ?? jobj["items"];
                List<GRNItemModel> items = null;
                if (itemsToken != null && itemsToken.Type == JTokenType.Array)
                {
                    items = JsonConvert.DeserializeObject<List<GRNItemModel>>(itemsToken.ToString());

                    foreach (var itm in items)
                    {
                        var goodQty = itm.Received_Qty - itm.Damaged_Qty;
                        if (goodQty < 0) goodQty = 0;
                        itm.Line_Total = itm.Price_Per_Unit * goodQty;
                    }
                }

                model.Items = items ?? new List<GRNItemModel>();

                if (model.Items == null || model.Items.Count == 0)
                {
                    return Json(new { success = false, message = "Please add at least one item" });
                }

                // Compute totals
                model.Total_Received_Qty = model.Items.Sum(x => x.Received_Qty);
                model.Total_Damaged_Qty = model.Items.Sum(x => x.Damaged_Qty);
                model.Total_Amount = model.Items.Sum(x => x.Line_Total);

                model.Created_Date = DateTime.Now;
                model.Is_Deleted = false;
                // DO NOT overwrite model.Status here (it came from statusFromJson)

                // Save to DB via service
                var userName = User?.Identity?.Name ?? "SYSTEM";
                var newId = await _grnService.SaveGRNAsync(model, userName);

                return Json(new
                {
                    success = true,
                    message = "Inventory saved successfully",
                    grnId = newId
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        // Update GRN (Edit)
        [HttpPost]
        public async Task<JsonResult> UpdateGRN()
        {
            try
            {
                string json = new StreamReader(Request.InputStream).ReadToEnd();
                if (string.IsNullOrWhiteSpace(json))
                    return Json(new { success = false, message = "Invalid request" });

                var jobj = JObject.Parse(json);
                int grnId = (int?)(jobj["GRN_ID"] ?? jobj["grnId"]) ?? 0;

                // Load existing GRN from DB
                var existingGRN = await _grnService.GetGRNByIdAsync(grnId);
                if (existingGRN == null)
                {
                    return Json(new { success = false, message = "GRN not found" });
                }

                // Do not allow editing a completed GRN
                if (existingGRN.Status == "Completed")
                {
                    return Json(new { success = false, message = "Completed GRN cannot be edited." });
                }

                var itemsToken = jobj["Items"] ?? jobj["items"];
                List<GRNItemModel> newItems = null;
                if (itemsToken != null && itemsToken.Type == JTokenType.Array)
                {
                    newItems = JsonConvert.DeserializeObject<List<GRNItemModel>>(itemsToken.ToString());
                    foreach (var itm in newItems)
                    {
                        var goodQty = itm.Received_Qty - itm.Damaged_Qty;
                        if (goodQty < 0) goodQty = 0;
                        itm.Line_Total = itm.Price_Per_Unit * goodQty;
                    }
                }

                DateTime dt;
                if (DateTime.TryParse((string)jobj["GRN_Date"] ?? (string)jobj["grnDate"], out dt))
                    existingGRN.GRN_Date = dt;

                existingGRN.Remarks = (string)jobj["Remarks"] ?? (string)jobj["remarks"] ?? existingGRN.Remarks;

                int newPOId = (int?)(jobj["PO_ID"] ?? jobj["poId"]) ?? existingGRN.PO_ID;
                existingGRN.PO_ID = newPOId;

                // Status: allow changing from Pending → Completed when finishing
                var statusFromJson = (string)jobj["Status"] ?? (string)jobj["status"];
                if (!string.IsNullOrWhiteSpace(statusFromJson))
                {
                    existingGRN.Status = statusFromJson;
                }

                if (newItems != null)
                {
                    existingGRN.Items = newItems;
                }

                // Recompute totals
                if (existingGRN.Items != null && existingGRN.Items.Any())
                {
                    existingGRN.Total_Received_Qty = existingGRN.Items.Sum(x => x.Received_Qty);
                    existingGRN.Total_Damaged_Qty = existingGRN.Items.Sum(x => x.Damaged_Qty);
                    existingGRN.Total_Amount = existingGRN.Items.Sum(x => x.Line_Total);
                }

                var userName = User?.Identity?.Name ?? "SYSTEM";
                await _grnService.SaveGRNAsync(existingGRN, userName);

                return Json(new { success = true, message = "Inventory updated successfully" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        // AJAX: Delete GRN (Soft Delete in DB)
        [HttpPost]
        public async Task<JsonResult> DeleteGRN(int id)
        {
            try
            {
                // Load GRN to check status
                var grn = await _grnService.GetGRNByIdAsync(id);
                if (grn == null)
                {
                    return Json(new { success = false, message = "GRN not found" });
                }

                if (grn.Status == "Completed")
                {
                    return Json(new { success = false, message = "Completed GRN cannot be deleted." });
                }

                var userName = User?.Identity?.Name ?? "SYSTEM";
                await _grnService.DeleteGRNAsync(id, userName);

                return Json(new { success = true, message = "Inventory deleted successfully" });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        // Finish GRN (Ajax)
        [HttpPost]
        public async Task<JsonResult> FinishGRN()
        {
            try
            {
                string json = new StreamReader(Request.InputStream).ReadToEnd();
                int grnId = 0;

                if (!string.IsNullOrWhiteSpace(json))
                {
                    var jobj = JObject.Parse(json);
                    grnId = (int?)(jobj["GRN_ID"] ?? jobj["grnId"] ?? jobj["id"]) ?? 0;

                    // If a full GRN object was posted, try to extract nested id
                    if (grnId == 0 && jobj["GRN"] != null)
                    {
                        grnId = (int?)(jobj["GRN"]["GRN_ID"] ?? jobj["GRN"]["grnId"]) ?? 0;
                    }
                }

                // Fallback to form/query param
                if (grnId == 0)
                {
                    int.TryParse(Request.Form["id"] ?? Request.Params["id"], out grnId);
                }

                if (grnId <= 0)
                {
                    return Json(new { success = false, message = "Invalid GRN id" });
                }

                var existing = await _grnService.GetGRNByIdAsync(grnId);
                if (existing == null)
                {
                    return Json(new { success = false, message = "GRN not found" });
                }

                if (existing.Status == "Completed")
                {
                    return Json(new { success = false, message = "GRN is already completed" });
                }

                var userName = User?.Identity?.Name ?? "SYSTEM";
                var res = await _grnService.FinishGRNAsync(grnId, userName);

                if (res <= 0)
                    return Json(new { success = false, message = "Failed to finish GRN" });

                // If this GRN belongs to a PO, mark PO as Completed
                try
                {
                    if (existing.PO_ID > 0)
                    {
                        var user = User?.Identity?.Name ?? "SYSTEM";
                        await _poService.UpdateStatusAsync(existing.PO_ID, "Completed", user);
                    }
                }
                catch
                {
                    // no-op on PO update failure; finishing GRN succeeded regardless
                }

                return Json(new { success = true, message = "GRN finished successfully", grnId = grnId });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }
    }
}
