using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using ERP_DAL.Implementations.Inventory;
using ERP_DAL.Models.Inventory;

namespace ERP_BAL.Services.Inventory
{
    public class InvoiceService
    {
        private readonly InvoiceRepository _invoiceRepository;

        public InvoiceService()
        {
            _invoiceRepository = new InvoiceRepository();
        }

        #region Create / Edit (InvoiceCreate page)

        public async Task<InvoiceModel> GetInvoiceByIdAsync(int invoiceId)
        {
            if (invoiceId <= 0) throw new ArgumentException("Invalid invoice id.", nameof(invoiceId));
            return await _invoiceRepository.GetInvoiceByIdAsync(invoiceId);
        }

        public async Task<int> SaveNewInvoiceAsync(InvoiceModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));
            model.Invoice_ID = 0;
            model.Status = string.IsNullOrWhiteSpace(model.Status) ? "Pending" : model.Status;

            // Recalculate totals (safety)
            if (model.Items != null && model.Items.Any())
            {
                foreach (var item in model.Items)
                {
                    item.Line_Total = item.Qty * item.Unit_Price;
                }
                model.Total_Amount = model.Items.Sum(x => x.Line_Total);
            }

            return await _invoiceRepository.SaveInvoiceAsync(model, userName);
        }

        public async Task<int> UpdateInvoiceAsync(InvoiceModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));
            if (model.Invoice_ID <= 0) throw new ArgumentException("Invoice_ID required for update.");

            model.Status = string.IsNullOrWhiteSpace(model.Status) ? "Pending" : model.Status;

            if (model.Items != null && model.Items.Any())
            {
                foreach (var item in model.Items)
                {
                    item.Line_Total = item.Qty * item.Unit_Price;
                }
                model.Total_Amount = model.Items.Sum(x => x.Line_Total);
            }

            return await _invoiceRepository.SaveInvoiceAsync(model, userName);
        }

        #endregion

        #region List (InvoiceList page)

        public async Task<List<InvoiceListItemModel>> GetInvoiceListAsync(InvoiceFilterModel filter)
        {
            var list = await _invoiceRepository.GetInvoiceListAsync(filter);
            return list;
        }

        #endregion

        #region Finish / Delete

        public async Task FinishInvoiceAsync(int invoiceId, string userName)
        {
            if (invoiceId <= 0) throw new ArgumentException("Invalid invoice id.", nameof(invoiceId));
            await _invoiceRepository.FinishInvoiceAsync(invoiceId, userName);
        }

        public async Task DeleteInvoiceAsync(int invoiceId, string userName)
        {
            if (invoiceId <= 0) throw new ArgumentException("Invalid invoice id.", nameof(invoiceId));
            await _invoiceRepository.DeleteInvoiceAsync(invoiceId, userName);
        }

        #endregion

        #region Customer + Product lookup (for modals & product code enter)

        public Task<List<CustomerModel>> SearchCustomersAsync(string keyword)
        {
            keyword = keyword ?? string.Empty;
            return _invoiceRepository.SearchCustomersAsync(keyword);
        }

        public Task<List<InvoiceProductLookupModel>> SearchInvoiceProductsAsync(string keyword)
        {
            keyword = keyword ?? string.Empty;
            return _invoiceRepository.SearchInvoiceProductsAsync(keyword);
        }

        public Task<InvoiceProductLookupModel> GetProductByCodeAsync(string code)
        {
            if (string.IsNullOrWhiteSpace(code))
                throw new ArgumentException("Code is required.", nameof(code));

            return _invoiceRepository.GetProductByCodeAsync(code);
        }

        #endregion
    }
}
