using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using ERP_DAL.Implementations.Inventory;
using ERP_DAL.Models.Inventory;

namespace ERP_BAL.Services.Inventory
{
    public class SupplierItemService
    {
        private readonly SupplierItemRepository _supplierItemRepository;

        public SupplierItemService()
        {
            _supplierItemRepository = new SupplierItemRepository();
        }

        public Task<List<SupplierItemModel>> GetItemsBySupplierAsync(int supplierId)
        {
            if (supplierId <= 0) throw new ArgumentException("Invalid supplier id.", nameof(supplierId));
            return _supplierItemRepository.GetBySupplierAsync(supplierId);
        }

        public Task<int> SaveSupplierItemAsync(SupplierItemModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));
            if (model.Supplier_ID <= 0) throw new ArgumentException("Supplier is required.", nameof(model.Supplier_ID));
            if (string.IsNullOrWhiteSpace(model.Product_Name))
                throw new ArgumentException("Product name is required.", nameof(model.Product_Name));
            if (model.Default_Price < 0)
                throw new ArgumentException("Default price cannot be negative.", nameof(model.Default_Price));

            // If Supplier_Item_ID > 0 we should update existing record, otherwise insert new
            if (model.Supplier_Item_ID > 0)
            {
                return _supplierItemRepository.UpdateAsync(model, userName);
            }

            return _supplierItemRepository.SaveAsync(model, userName);
        }

        public Task DeleteSupplierItemAsync(int supplierItemId, string userName)
        {
            if (supplierItemId <= 0) throw new ArgumentException("Invalid supplier item id.", nameof(supplierItemId));
            return _supplierItemRepository.DeleteAsync(supplierItemId, userName);
        }
    }
}
