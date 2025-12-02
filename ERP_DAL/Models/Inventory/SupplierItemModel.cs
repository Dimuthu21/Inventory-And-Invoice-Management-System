namespace ERP_DAL.Models.Inventory
{
    public class SupplierItemModel
    {
        public int Supplier_Item_ID { get; set; }
        public int Supplier_ID { get; set; }

        public int Product_ID { get; set; }
        public string Product_Code { get; set; }
        public string Product_Name { get; set; }
        public string Unit_Of_Measure { get; set; }
        public decimal Default_Price { get; set; }
    }
}
