using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using ERP_DAL.Implementations.Inventory;
using ERP_DAL.Models.Inventory;

namespace ERP_BAL.Services.Inventory
{
    public class GRNService
    {
        private readonly GRNRepository _grnRepository;

        public GRNService()
        {
            _grnRepository = new GRNRepository();
        }

        // Create / Update GRN
        public Task<int> SaveGRNAsync(GRNModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));
            if (model.Supplier_ID <= 0)
                throw new ArgumentException("Supplier is required.", nameof(model.Supplier_ID));

            if (model.Items == null || !model.Items.Any())
                throw new ArgumentException("GRN must have at least one item.", nameof(model.Items));

            foreach (var item in model.Items)
            {
                if (item.Product_ID <= 0)
                    throw new ArgumentException("Product is required for each item.", nameof(item.Product_ID));

                if (item.Received_Qty < 0)
                    throw new ArgumentException("Received quantity cannot be negative.", nameof(item.Received_Qty));

                if (item.Damaged_Qty < 0)
                    throw new ArgumentException("Damaged quantity cannot be negative.", nameof(item.Damaged_Qty));

                if (item.Damaged_Qty > item.Received_Qty)
                    throw new ArgumentException("Damaged quantity cannot be greater than received quantity.", nameof(item.Damaged_Qty));

                if (item.Price_Per_Unit < 0)
                    throw new ArgumentException("Price per unit cannot be negative.", nameof(item.Price_Per_Unit));
            }

            // Advanced rule (optional later): check not over-receiving vs PO pending qty.
            // That would require querying PO + previous GRNs.

            return _grnRepository.SaveAsync(model, userName);
        }

        public Task<int> FinishGRNAsync(int grnId, string userName)
        {
            return _grnRepository.FinishAsync(grnId, userName);
        }

        // New: aggregated received/damaged by PO
        public Task<Dictionary<int, Tuple<decimal, decimal>>> GetAggregatedReceivedByPOAsync(int poId)
        {
            return _grnRepository.GetAggregatedReceivedByPOAsync(poId);
        }

        // Get single GRN with items
        public Task<GRNModel> GetGRNByIdAsync(int grnId)
        {
            if (grnId <= 0) throw new ArgumentException("Invalid GRN id.", nameof(grnId));
            return _grnRepository.GetByIdAsync(grnId);
        }

        // List for GRN list page
        public Task<List<GRNModel>> GetGRNListAsync(GRNFilterModel filter)
        {
            return _grnRepository.GetListAsync(filter);
        }

        public Task DeleteGRNAsync(int grnId, string userName)
        {
            if (grnId <= 0) throw new ArgumentException("Invalid GRN id.", nameof(grnId));
            return _grnRepository.DeleteAsync(grnId, userName);
        }
    }
}
