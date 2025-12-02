using System;

namespace ERP_DAL.Models.Inventory
{
    public class GRNItemModel
    {
        public int GRN_Item_ID { get; set; }
        public int GRN_ID { get; set; }
        public int Product_ID { get; set; }
        public string Product_Name { get; set; }
        public string Unit_Of_Measure { get; set; }
        public decimal Ordered_Qty { get; set; }
        public decimal Received_Qty { get; set; }
        public decimal Damaged_Qty { get; set; }
        public decimal Price_Per_Unit { get; set; }
        public decimal Line_Total { get; set; }
        public string Comments { get; set; }
    }
}
