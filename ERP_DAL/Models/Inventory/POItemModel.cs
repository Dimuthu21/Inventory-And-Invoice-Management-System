namespace ERP_DAL.Models.Inventory
{
    public class POItemModel
    {
        public int PO_Item_ID { get; set; }
        public int PO_ID { get; set; }
        public int Product_ID { get; set; }
        public string Product_Code { get; set; }
        public string Product_Name { get; set; }
        public string Unit_Of_Measure { get; set; }
        public decimal Ordered_Qty { get; set; }

        public decimal Received_Qty { get; set; }
        public decimal Pending_Qty { get; set; }

        public decimal Price_Per_Unit { get; set; }
        public decimal Line_Total { get; set; }
    }
}
