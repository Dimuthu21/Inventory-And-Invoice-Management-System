using System;

namespace ERP_DAL.Models.Inventory
{
    public class GRNFilterModel
    {
        public DateTime? From_Date { get; set; }
        public DateTime? To_Date { get; set; }
        public int? Supplier_ID { get; set; }
        public string PO_No { get; set; }

        public int PageNumber { get; set; }
        public int PageSize { get; set; }

        public string Status { get; set; }   // NEW

        public GRNFilterModel()
        {
            PageNumber = 1;
            PageSize = 10;
            Status = "Pending";              // default
        }
    }


}
