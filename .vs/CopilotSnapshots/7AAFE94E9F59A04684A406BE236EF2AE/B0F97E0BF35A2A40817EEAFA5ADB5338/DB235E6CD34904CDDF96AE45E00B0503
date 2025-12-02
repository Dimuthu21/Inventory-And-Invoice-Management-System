using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using ERP_DAL.Implementations.Inventory;
using ERP_DAL.Models.Inventory;

namespace ERP_BAL.Services.Inventory
{
    public class POService
    {
        private readonly PORepository _poRepository;

        public POService()
        {
            _poRepository = new PORepository();
        }

        // Create / Update PO
        public Task<int> SavePOAsync(POModel po, List<POItemModel> items, string status, string userName)
        {
            if (po == null) throw new ArgumentNullException(nameof(po));
            if (items == null || !items.Any())
                throw new ArgumentException("Purchase order must have at least one item.", nameof(items));

            if (po.Supplier_ID <= 0)
                throw new ArgumentException("Supplier is required.", nameof(po.Supplier_ID));

            foreach (var item in items)
            {
                if (item.Product_ID <= 0)
                    throw new ArgumentException("Product is required for each item.", nameof(item.Product_ID));
                if (item.Ordered_Qty <= 0)
                    throw new ArgumentException("Ordered quantity must be greater than zero.", nameof(item.Ordered_Qty));
                if (item.Price_Per_Unit < 0)
                    throw new ArgumentException("Price per unit cannot be negative.", nameof(item.Price_Per_Unit));
            }

            return _poRepository.SaveAsync(po, items, status, userName);
        }

        // New: update PO status only
        public Task UpdateStatusAsync(int poId, string status, string userName)
        {
            if (poId <= 0) throw new ArgumentException("Invalid PO id.", nameof(poId));
            return _poRepository.UpdateStatusAsync(poId, status, userName);
        }

        // Get single PO with items
        public Task<(POModel po, List<POItemModel> items)> GetPOByIdAsync(int poId)
        {
            if (poId <= 0) throw new ArgumentException("Invalid PO id.", nameof(poId));
            return _poRepository.GetByIdAsync(poId);
        }

        // Get list for PO List page
        public Task<List<(POModel po, decimal totalAmount, string supplierName, string status)>> GetPOListAsync(POFilterModel filter)
        {
            // you can add extra validation here if needed
            return _poRepository.GetListAsync(filter);
        }

        public Task DeletePOAsync(int poId, string userName)
        {
            if (poId <= 0) throw new ArgumentException("Invalid PO id.", nameof(poId));
            return _poRepository.DeleteAsync(poId, userName);
        }
    }
}
