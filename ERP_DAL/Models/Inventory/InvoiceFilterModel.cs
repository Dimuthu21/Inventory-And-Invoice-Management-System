using System;

namespace ERP_DAL.Models.Inventory
{
    public class InvoiceFilterModel
    {
        public DateTime? From_Date { get; set; }
        public DateTime? To_Date { get; set; }

        public int? Customer_ID { get; set; }
        public string Invoice_No { get; set; }
        public string Status { get; set; }   // "Pending"/"Completed"/null

        public int PageNumber { get; set; }
        public int PageSize { get; set; }

        public InvoiceFilterModel()
        {
            PageNumber = 1;
            PageSize = 10;
        }
    }
}
