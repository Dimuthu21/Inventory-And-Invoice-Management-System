namespace ERP_DAL.Models.Inventory
{
    public class ProductModel
    {
        public int Product_ID { get; set; }
        public string Product_Code { get; set; }
        public string Product_Name { get; set; }
        public string Unit_Of_Measure { get; set; }
        public decimal Current_Stock { get; set; }
    }
}
