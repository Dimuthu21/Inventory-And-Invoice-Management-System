using System;

namespace ERP_DAL.Models.Inventory
{
    public class InvoiceItemModel
    {
        public int Invoice_Item_ID { get; set; }
        public int Invoice_ID { get; set; }

        public int Product_ID { get; set; }
        public string Product_Code { get; set; }
        public string Product_Name { get; set; }
        public string Unit_Of_Measure { get; set; }

        public decimal Qty { get; set; }
        public decimal Unit_Price { get; set; }
        public decimal Line_Total { get; set; }

        public bool Is_Deleted { get; set; }  // 👈 needed by repository DataTable
    }
}
