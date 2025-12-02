using System;
using System.Collections.Generic;

namespace ERP_DAL.Models.Inventory
{
    public class GRNModel
    {
        public int GRN_ID { get; set; }
        public string GRN_No { get; set; }
        public DateTime GRN_Date { get; set; }
        public int Supplier_ID { get; set; }
        public string Supplier_Name { get; set; }

        public int PO_ID { get; set; }
        public string PO_No { get; set; }

        public string Currency { get; set; }
        public string Remarks { get; set; }
        public decimal Total_Received_Qty { get; set; }
        public decimal Total_Damaged_Qty { get; set; }
        public decimal Total_Amount { get; set; }
        public bool Is_Deleted { get; set; }
        public DateTime Created_Date { get; set; }
        public int Created_By { get; set; }
        public string Status { get; set; }

        public List<GRNItemModel> Items { get; set; }

        public GRNModel()
        {
            Items = new List<GRNItemModel>();
            Currency = "LKR";
            GRN_Date = DateTime.Now;
            Status = "Pending";
        }
    }
}
