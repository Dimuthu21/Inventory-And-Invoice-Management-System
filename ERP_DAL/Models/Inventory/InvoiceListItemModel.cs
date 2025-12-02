using System;

namespace ERP_DAL.Models.Inventory
{
    public class InvoiceListItemModel
    {
        public int Invoice_ID { get; set; }
        public string Invoice_No { get; set; }

        public DateTime Invoice_Date { get; set; }  // non-nullable so ToString("dd/MM/yyyy") works

        public string Customer_Name { get; set; }
        public string Sales_Type { get; set; }
        public string Currency { get; set; }

        public decimal Total_Amount { get; set; }
        public string Status { get; set; }
    }
}
