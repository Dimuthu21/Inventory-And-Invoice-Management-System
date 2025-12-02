using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using System.Linq;
using System.Threading.Tasks;
using System.Web.Mvc;
using ERP_DAL.Models.Inventory;

namespace ERP_WEB.Controllers
{
    public partial class InventoryController : Controller
    {


        #region Invoice

        // GET: /Inventory/InvoiceCreate?id=123
        public async Task<ActionResult> InvoiceCreate(int? id)
        {
            ViewBag.ActiveTab = "Invoice";

            var model = new InvoiceModel();

            if (id.HasValue && id.Value > 0)
            {
                // TODO: later call _invoiceService.GetInvoiceByIdAsync(id.Value)
                // For now, just simulate edit mode with empty model
                // model = await _invoiceService.GetInvoiceByIdAsync(id.Value);

                model.Invoice_ID = id.Value;
                model.Invoice_No = "INV-" + DateTime.Now.ToString("yyyyMMddHHmmss");
                model.Invoice_Date = DateTime.Now;
                model.Sales_Type = "Cash";
                model.Currency = "LKR";
                model.Status = "Pending";

                ViewBag.IsEditMode = true;
            }
            else
            {
                // New invoice
                model.Invoice_ID = 0;
                model.Invoice_No = "INV-" + DateTime.Now.ToString("yyyyMMddHHmmss");
                model.Invoice_Date = DateTime.Now;
                model.Sales_Type = "Cash";
                model.Currency = "LKR";
                model.Status = "Pending";

                ViewBag.IsEditMode = false;
            }

            return View("InvoiceCreate", model);
        }

        // GET: /Inventory/InvoiceList
        public async Task<ActionResult> InvoiceList()
        {
            ViewBag.ActiveTab = "Invoice";

            // TODO: later load customers from DB for filter
            // ViewBag.Customers = await _customerService.GetAllCustomersAsync();
            ViewBag.Customers = new List<CustomerModel>(); // placeholder

            return View("InvoiceList");
        }

        // AJAX: invoice list for InvoiceList page
        [HttpPost]
        public async Task<JsonResult> GetInvoiceList(InvoiceFilterModel filter)
        {
            // TODO: later call _invoiceService.GetInvoiceListAsync(filter)
            // For now, return empty list to keep UI working
            var data = new List<InvoiceListItemModel>();

            int totalRecords = data.Count;
            int pageSize = filter.PageSize <= 0 ? 10 : filter.PageSize;
            int totalPages = (int)Math.Ceiling((double)totalRecords / pageSize);

            return Json(new
            {
                success = true,
                data = data.Select(i => new
                {
                    invoiceId = i.Invoice_ID,
                    invoiceNo = i.Invoice_No,
                    invoiceDate = i.Invoice_Date.ToString("dd/MM/yyyy"),
                    customerName = i.Customer_Name,
                    salesType = i.Sales_Type,
                    currency = string.IsNullOrEmpty(i.Currency) ? "LKR" : i.Currency,
                    totalAmount = i.Total_Amount,
                    status = i.Status
                }),
                totalRecords = totalRecords,
                totalPages = totalPages
            });
        }

        // AJAX: return a single invoice (for future use when double-clicking in list)
        [HttpPost]
        public async Task<JsonResult> GetInvoiceById(int id)
        {
            // TODO: later: var model = await _invoiceService.GetInvoiceByIdAsync(id);
            var model = new InvoiceModel(); // placeholder

            if (model == null)
                return Json(new { success = false, message = "Invoice not found" });

            return Json(new { success = true, data = model });
        }

        // AJAX: Save NEW invoice (Status = Pending)
        [HttpPost]
        public async Task<JsonResult> SaveInvoice()
        {
            try
            {
                // TODO: parse JSON → InvoiceModel and call _invoiceService.SaveAsync(model, false)
                // For now just return success so UI works
                int newId = 1; // placeholder

                return Json(new
                {
                    success = true,
                    invoiceId = newId,
                    message = "Invoice saved (UI stub, no DB yet)"
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        // AJAX: Update existing invoice (Status stays Pending)
        [HttpPost]
        public async Task<JsonResult> UpdateInvoice()
        {
            try
            {
                // TODO: parse JSON → InvoiceModel and call _invoiceService.SaveAsync(model, true)
                return Json(new
                {
                    success = true,
                    message = "Invoice updated (UI stub, no DB yet)"
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        // AJAX: Finish invoice (Status = Completed + adjust stock later)
        [HttpPost]
        public async Task<JsonResult> FinishInvoice(int id)
        {
            try
            {
                if (id <= 0)
                    return Json(new { success = false, message = "Invalid invoice id" });

                // TODO: later call _invoiceService.FinishInvoiceAsync(id, userName);

                return Json(new
                {
                    success = true,
                    message = "Invoice finished (UI stub, no DB yet)"
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        // AJAX: Soft delete invoice
        [HttpPost]
        public async Task<JsonResult> DeleteInvoice(int id)
        {
            try
            {
                if (id <= 0)
                    return Json(new { success = false, message = "Invalid invoice id" });

                // TODO: later call _invoiceService.DeleteInvoiceAsync(id, userName);

                return Json(new
                {
                    success = true,
                    message = "Invoice deleted (UI stub, no DB yet)"
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = "Error: " + ex.Message });
            }
        }

        // AJAX: customer search for modal
        [HttpPost]
        public async Task<JsonResult> SearchCustomers(string keyword)
        {
            try
            {
                var list = new List<CustomerModel>();
                var connStr = ConfigurationManager.ConnectionStrings["DefaultConnection"]?.ConnectionString;
                if (string.IsNullOrWhiteSpace(connStr))
                {
                    return Json(new { success = true, data = new List<object>() });
                }

                using (var conn = new SqlConnection(connStr))
                using (var cmd = new SqlCommand(@"
                    SELECT Customer_ID, Customer_Name, Address, Phone
                    FROM Customer
                    WHERE Is_Deleted = 0
                      AND (Customer_Name LIKE @kw OR Phone LIKE @kw)
                    ORDER BY Customer_Name", conn))
                {
                    var kw = string.IsNullOrWhiteSpace(keyword) ? "%" : "%" + keyword.Trim() + "%";
                    cmd.Parameters.AddWithValue("@kw", kw);

                    await conn.OpenAsync();
                    using (var reader = await cmd.ExecuteReaderAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            list.Add(new CustomerModel
                            {
                                Customer_ID = reader.GetInt32(reader.GetOrdinal("Customer_ID")),
                                Customer_Name = reader["Customer_Name"] == DBNull.Value ? null : reader["Customer_Name"].ToString(),
                                Address = reader["Address"] == DBNull.Value ? null : reader["Address"].ToString(),
                                Phone = reader["Phone"] == DBNull.Value ? null : reader["Phone"].ToString(),
                                Is_Deleted = false
                            });
                        }
                    }
                }

                return Json(new
                {
                    success = true,
                    data = list.Select(c => new
                    {
                        customerId = c.Customer_ID,
                        customerName = c.Customer_Name,
                        address = c.Address,
                        phone = c.Phone
                    })
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        // AJAX: product search for modal (from Inventory table)
        [HttpPost]
        public async Task<JsonResult> SearchInvoiceProducts(string keyword)
        {
            // TODO: later call an InventoryService to search products in stock
            var list = new List<InvoiceProductLookupModel>(); // placeholder

            return Json(new
            {
                success = true,
                data = list.Select(p => new
                {
                    productId = p.Product_ID,
                    productCode = p.Product_Code,
                    productName = p.Product_Name,
                    unitOfMeasure = p.Unit_Of_Measure,
                    availableStock = p.Available_Stock,
                    unitPrice = p.Unit_Price
                })
            });
        }


        // AJAX: single product by code (for Enter on product code)
        [HttpPost]
        public async Task<JsonResult> GetProductByCode(string code)
        {
            if (string.IsNullOrWhiteSpace(code))
                return Json(new { success = false, message = "Invalid code" });

            try
            {
                var p = await _invoiceService.GetProductByCodeAsync(code);
                if (p == null)
                    return Json(new { success = false, message = "Product not found" });

                return Json(new
                {
                    success = true,
                    data = new
                    {
                        productId = p.Product_ID,
                        productCode = p.Product_Code,
                        productName = p.Product_Name,
                        unitOfMeasure = p.Unit_Of_Measure,
                        availableStock = p.Available_Stock,
                        unitPrice = p.Unit_Price
                    }
                });
            }
            catch (Exception ex)
            {
                return Json(new { success = false, message = ex.Message });
            }
        }

        // Print page (later we’ll build proper view)
        public async Task<ActionResult> InvoicePrint(int id)
        {
            // TODO: later load full invoice and return a print view
            // For now redirect back to list
            return RedirectToAction("InvoiceList");
        }

        #endregion
    }
}
