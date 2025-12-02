using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using System.Linq;
using System.Threading.Tasks;
using Dapper;
using ERP_DAL.Models.Inventory;

namespace ERP_DAL.Implementations.Inventory
{
    public class InvoiceRepository
    {
        private readonly string _connectionString;

        public InvoiceRepository(string connectionString = null)
        {
            _connectionString = connectionString
                ?? ConfigurationManager.ConnectionStrings["DefaultConnection"].ConnectionString;
        }

        private IDbConnection CreateConnection()
        {
            return new SqlConnection(_connectionString);
        }

        #region Helpers

        private DataTable CreateInvoiceItemsDataTable(IEnumerable<InvoiceItemModel> items)
        {
            var dt = new DataTable();
            dt.Columns.Add("Invoice_Item_ID", typeof(int));
            dt.Columns.Add("Product_ID", typeof(int));
            dt.Columns.Add("Product_Code", typeof(string));
            dt.Columns.Add("Product_Name", typeof(string));
            dt.Columns.Add("Unit_Of_Measure", typeof(string));
            dt.Columns.Add("Qty", typeof(decimal));
            dt.Columns.Add("Unit_Price", typeof(decimal));
            dt.Columns.Add("Line_Total", typeof(decimal));
            dt.Columns.Add("Is_Deleted", typeof(bool));

            if (items != null)
            {
                foreach (var item in items)
                {
                    var row = dt.NewRow();
                    row["Invoice_Item_ID"] = item.Invoice_Item_ID;
                    row["Product_ID"] = item.Product_ID;
                    row["Product_Code"] = item.Product_Code ?? string.Empty;
                    row["Product_Name"] = item.Product_Name ?? string.Empty;
                    row["Unit_Of_Measure"] = item.Unit_Of_Measure ?? string.Empty;
                    row["Qty"] = item.Qty;
                    row["Unit_Price"] = item.Unit_Price;
                    row["Line_Total"] = item.Line_Total;
                    row["Is_Deleted"] = item.Is_Deleted;
                    dt.Rows.Add(row);
                }
            }

            return dt;
        }

        #endregion

        #region Save / GetInvoice

        public async Task<int> SaveInvoiceAsync(InvoiceModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));

            using (var conn = CreateConnection())
            {
                var p = new DynamicParameters();

                p.Add("@Invoice_ID", model.Invoice_ID == 0 ? (object)DBNull.Value : model.Invoice_ID, DbType.Int32);
                p.Add("@Invoice_No", model.Invoice_No, DbType.String);
                p.Add("@Invoice_Date", model.Invoice_Date, DbType.Date);
                p.Add("@Customer_ID", model.Customer_ID, DbType.Int32);
                p.Add("@Sales_Type", model.Sales_Type, DbType.String);
                p.Add("@Currency", model.Currency, DbType.String);
                p.Add("@Remarks", model.Remarks, DbType.String);
                p.Add("@Status", model.Status, DbType.String);
                p.Add("@UserName", userName, DbType.String);

                var itemsTable = CreateInvoiceItemsDataTable(model.Items);
                p.Add("@Items", itemsTable.AsTableValuedParameter("dbo.UDT_InvoiceItem"));

                var newId = await conn.ExecuteScalarAsync<int>(
                    "dbo.Sp_Invoice_Save",
                    p,
                    commandType: CommandType.StoredProcedure
                );

                return newId;
            }
        }

        public async Task<InvoiceModel> GetInvoiceByIdAsync(int invoiceId)
        {
            using (var conn = CreateConnection())
            {
                var p = new DynamicParameters();
                p.Add("@Invoice_ID", invoiceId, DbType.Int32);

                using (var multi = await conn.QueryMultipleAsync(
                    "dbo.Sp_Invoice_GetById",
                    p,
                    commandType: CommandType.StoredProcedure))
                {
                    var header = await multi.ReadFirstOrDefaultAsync<InvoiceModel>();
                    if (header == null) return null;

                    var items = (await multi.ReadAsync<InvoiceItemModel>()).ToList();
                    header.Items = items;

                    return header;
                }
            }
        }

        #endregion

        #region List

        public async Task<List<InvoiceListItemModel>> GetInvoiceListAsync(InvoiceFilterModel filter)
        {
            if (filter == null) filter = new InvoiceFilterModel();

            using (var conn = CreateConnection())
            {
                var p = new DynamicParameters();
                p.Add("@From_Date", filter.From_Date, DbType.Date);
                p.Add("@To_Date", filter.To_Date, DbType.Date);
                p.Add("@Customer_ID", filter.Customer_ID, DbType.Int32);
                p.Add("@Status", filter.Status, DbType.String);
                p.Add("@Invoice_No", filter.Invoice_No, DbType.String);

                var list = await conn.QueryAsync<InvoiceListItemModel>(
                    "dbo.Sp_Invoice_GetList",
                    p,
                    commandType: CommandType.StoredProcedure
                );

                return list.ToList();
            }
        }

        #endregion

        #region Finish / Delete

        public async Task FinishInvoiceAsync(int invoiceId, string userName)
        {
            using (var conn = CreateConnection())
            {
                var p = new DynamicParameters();
                p.Add("@Invoice_ID", invoiceId, DbType.Int32);
                p.Add("@UserName", userName, DbType.String);

                await conn.ExecuteAsync(
                    "dbo.Sp_Invoice_Finish",
                    p,
                    commandType: CommandType.StoredProcedure
                );
            }
        }

        public async Task DeleteInvoiceAsync(int invoiceId, string userName)
        {
            using (var conn = CreateConnection())
            {
                var p = new DynamicParameters();
                p.Add("@Invoice_ID", invoiceId, DbType.Int32);
                p.Add("@UserName", userName, DbType.String);

                await conn.ExecuteAsync(
                    "dbo.Sp_Invoice_Delete",
                    p,
                    commandType: CommandType.StoredProcedure
                );
            }
        }

        #endregion

        #region Customer + Product lookups

        public async Task<List<CustomerModel>> SearchCustomersAsync(string keyword)
        {
            using (var conn = CreateConnection())
            {
                var p = new DynamicParameters();
                p.Add("@Keyword", keyword, DbType.String);

                var list = await conn.QueryAsync<CustomerModel>(
                    "dbo.Sp_Invoice_CustomerLookup",
                    p,
                    commandType: CommandType.StoredProcedure
                );

                return list.ToList();
            }
        }

        public async Task<List<InvoiceProductLookupModel>> SearchInvoiceProductsAsync(string keyword)
        {
            using (var conn = CreateConnection())
            {
                var p = new DynamicParameters();
                p.Add("@Keyword", keyword, DbType.String);

                var list = await conn.QueryAsync<InvoiceProductLookupModel>(
                    "dbo.Sp_Invoice_ProductLookup",
                    p,
                    commandType: CommandType.StoredProcedure
                );

                return list.ToList();
            }
        }

        public async Task<InvoiceProductLookupModel> GetProductByCodeAsync(string code)
        {
            using (var conn = CreateConnection())
            {
                var p = new DynamicParameters();
                p.Add("@Product_Code", code, DbType.String);

                var product = await conn.QueryFirstOrDefaultAsync<InvoiceProductLookupModel>(
                    "dbo.Sp_Invoice_GetProductByCode",
                    p,
                    commandType: CommandType.StoredProcedure
                );

                return product;
            }
        }

        #endregion
    }
}
