using System;
using System.Collections.Generic;

namespace ERP_DAL.Models.Inventory
{
    public class InvoiceModel
    {
        public int Invoice_ID { get; set; }
        public string Invoice_No { get; set; }

        public DateTime Invoice_Date { get; set; }

        public int Customer_ID { get; set; }
        public string Customer_Name { get; set; }
        public string Customer_Address { get; set; }
        public string Customer_Phone { get; set; }

        public string Sales_Type { get; set; }    // "Cash" / "Credit"
        public string Currency { get; set; }      // e.g. "LKR"
        public string Remarks { get; set; }       // 👈 needed by repo/service

        public decimal Total_Amount { get; set; }
        public string Status { get; set; }        // "Pending" / "Completed"
        public bool Is_Deleted { get; set; }

        public List<InvoiceItemModel> Items { get; set; }

        public InvoiceModel()
        {
            Items = new List<InvoiceItemModel>();
            Currency = "LKR";
            Status = "Pending";
            Invoice_Date = DateTime.Now;
        }
    }
}
