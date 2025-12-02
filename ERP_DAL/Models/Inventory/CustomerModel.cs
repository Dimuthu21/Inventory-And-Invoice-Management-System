namespace ERP_DAL.Models.Inventory
{
    public class CustomerModel
    {
        public int Customer_ID { get; set; }
        public string Customer_Name { get; set; }
        public string Address { get; set; }
        public string Phone { get; set; }

        public bool Is_Deleted { get; set; }
    }
}
