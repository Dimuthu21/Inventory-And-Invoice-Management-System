using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using ERP_DAL.Implementations.Inventory;
using ERP_DAL.Models.Inventory;

namespace ERP_BAL.Services.Inventory
{
    public class SupplierService
    {
        private readonly SupplierRepository _supplierRepository;

        public SupplierService()
        {
            _supplierRepository = new SupplierRepository();
        }

        public Task<List<SupplierModel>> GetAllSuppliersAsync()
        {
            return _supplierRepository.GetAllAsync();
        }

        public Task<SupplierModel> GetSupplierByIdAsync(int supplierId)
        {
            if (supplierId <= 0) throw new ArgumentException("Invalid supplier id.", nameof(supplierId));
            return _supplierRepository.GetByIdAsync(supplierId);
        }

        public Task<int> SaveSupplierAsync(SupplierModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));
            if (string.IsNullOrWhiteSpace(model.Supplier_Name))
                throw new ArgumentException("Supplier name is required.", nameof(model.Supplier_Name));

            return _supplierRepository.SaveAsync(model, userName);
        }

        public Task DeleteSupplierAsync(int supplierId, string userName)
        {
            if (supplierId <= 0) throw new ArgumentException("Invalid supplier id.", nameof(supplierId));
            return _supplierRepository.DeleteAsync(supplierId, userName);
        }
    }
}
