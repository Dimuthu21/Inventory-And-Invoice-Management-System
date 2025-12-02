using System;

namespace ERP_DAL.Models.Inventory
{
    public class POModel
    {
        public int PO_ID { get; set; }
        public string PO_No { get; set; }
        public int Supplier_ID { get; set; }
        public DateTime PO_Date { get; set; }
        public string Currency { get; set; }
        public string Remarks { get; set; }
        public string Status { get; set; }
    }
}
