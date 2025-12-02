using System;

namespace ERP_DAL.Models.Inventory
{
    public class POFilterModel
    {
        public DateTime? From_Date { get; set; }
        public DateTime? To_Date { get; set; }
        public int? Supplier_ID { get; set; }
        public string PO_No { get; set; }

        public string Status { get; set; }   

        public int PageNumber { get; set; }
        public int PageSize { get; set; }

        public POFilterModel()
        {
            PageNumber = 1;
            PageSize = 10;
        }
    }

}
