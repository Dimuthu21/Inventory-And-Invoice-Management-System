using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using System.Threading.Tasks;
using ERP_DAL.Models.Inventory;

namespace ERP_DAL.Implementations.Inventory
{
    public class PORepository
    {
        private readonly string _connectionString;

        public PORepository(string connectionString = null)
        {
            _connectionString = connectionString
                                ?? ConfigurationManager
                                       .ConnectionStrings["DefaultConnection"]
                                       .ConnectionString;
        }

        private SqlConnection CreateConnection()
        {
            return new SqlConnection(_connectionString);
        }

        private DataTable CreatePOItemsDataTable(IEnumerable<POItemModel> items)
        {
            var dt = new DataTable();
            dt.Columns.Add("PO_Item_ID", typeof(int));
            dt.Columns.Add("Product_ID", typeof(int));
            dt.Columns.Add("Product_Name", typeof(string));
            dt.Columns.Add("Unit_Of_Measure", typeof(string));
            dt.Columns.Add("Ordered_Qty", typeof(decimal));
            dt.Columns.Add("Price_Per_Unit", typeof(decimal));
            dt.Columns.Add("Is_Deleted", typeof(bool));

            if (items != null)
            {
                foreach (var i in items)
                {
                    var row = dt.NewRow();
                    row["PO_Item_ID"] = i.PO_Item_ID == 0 ? (object)DBNull.Value : i.PO_Item_ID;
                    row["Product_ID"] = i.Product_ID;
                    row["Product_Name"] = i.Product_Name ?? string.Empty;
                    row["Unit_Of_Measure"] = i.Unit_Of_Measure ?? string.Empty;
                    row["Ordered_Qty"] = i.Ordered_Qty;
                    row["Price_Per_Unit"] = i.Price_Per_Unit;
                    row["Is_Deleted"] = false;
                    dt.Rows.Add(row);
                }
            }

            return dt;
        }

        private POModel MapPOHeader(IDataReader reader)
        {
            return new POModel
            {
                PO_ID = reader.GetInt32(reader.GetOrdinal("PO_ID")),
                PO_No = reader["PO_No"].ToString(),
                Supplier_ID = reader.GetInt32(reader.GetOrdinal("Supplier_ID")),
                PO_Date = reader.GetDateTime(reader.GetOrdinal("PO_Date")),
                Currency = reader["Currency"].ToString(),
                Remarks = reader["Remarks"] == DBNull.Value ? null : reader["Remarks"].ToString(),
                Status = reader["Status"].ToString()   
            };
        }


        private POItemModel MapPOItem(IDataReader reader)
        {
            return new POItemModel
            {
                PO_Item_ID = reader.GetInt32(reader.GetOrdinal("PO_Item_ID")),
                PO_ID = reader.GetInt32(reader.GetOrdinal("PO_ID")),
                Product_ID = reader.GetInt32(reader.GetOrdinal("Product_ID")),
                Product_Name = reader["Product_Name"].ToString(),
                Unit_Of_Measure = reader["Unit_Of_Measure"].ToString(),
                Ordered_Qty = Convert.ToDecimal(reader["Ordered_Qty"]),
                Price_Per_Unit = Convert.ToDecimal(reader["Price_Per_Unit"]),
                Line_Total = Convert.ToDecimal(reader["Line_Total"])
            };
        }

        public async Task<int> SaveAsync(POModel model, List<POItemModel> items, string status, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));

            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("dbo.PO_Save", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.AddWithValue("@PO_ID", model.PO_ID == 0 ? (object)DBNull.Value : model.PO_ID);
                cmd.Parameters.AddWithValue("@PO_No", model.PO_No ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("@PO_Date", model.PO_Date);
                cmd.Parameters.AddWithValue("@Supplier_ID", model.Supplier_ID);
                cmd.Parameters.AddWithValue("@Currency", model.Currency ?? "LKR");
                cmd.Parameters.AddWithValue("@Remarks", (object)model.Remarks ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Status", (object)status ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@UserName", (object)userName ?? DBNull.Value);

                var dtItems = CreatePOItemsDataTable(items);
                var itemsParam = cmd.Parameters.Add("@Items", SqlDbType.Structured);
                itemsParam.TypeName = "dbo.UDT_POItem";
                itemsParam.Value = dtItems;

                await conn.OpenAsync();
                var result = await cmd.ExecuteScalarAsync();
                return Convert.ToInt32(result);
            }
        }

        public async Task<(POModel po, List<POItemModel> items)> GetByIdAsync(int poId)
        {
            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("dbo.PO_GetById", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@PO_ID", poId);

                await conn.OpenAsync();
                using (var reader = await cmd.ExecuteReaderAsync())
                {
                    POModel po = null;
                    var items = new List<POItemModel>();

                    if (await reader.ReadAsync())
                    {
                        po = MapPOHeader(reader);
                    }

                    if (po == null)
                        return (null, items);

                    if (await reader.NextResultAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            items.Add(MapPOItem(reader));
                        }
                    }

                    return (po, items);
                }
            }
        }

        public async Task<List<(POModel po, decimal totalAmount, string supplierName, string status)>> GetListAsync(POFilterModel filter)
        {
            var result = new List<(POModel, decimal, string, string)>();

            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("dbo.PO_GetList", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.AddWithValue("@Supplier_ID",
                    filter?.Supplier_ID.HasValue == true ? (object)filter.Supplier_ID.Value : DBNull.Value);
                cmd.Parameters.AddWithValue("@From_Date",
                    filter?.From_Date.HasValue == true ? (object)filter.From_Date.Value : DBNull.Value);
                cmd.Parameters.AddWithValue("@To_Date",
                    filter?.To_Date.HasValue == true ? (object)filter.To_Date.Value : DBNull.Value);
                cmd.Parameters.AddWithValue("@Status",
                     string.IsNullOrWhiteSpace(filter.Status) ? (object)DBNull.Value : filter.Status);


                await conn.OpenAsync();
                using (var reader = await cmd.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        var po = new POModel
                        {
                            PO_ID = reader.GetInt32(reader.GetOrdinal("PO_ID")),
                            PO_No = reader["PO_No"].ToString(),
                            PO_Date = reader.GetDateTime(reader.GetOrdinal("PO_Date")),
                            Supplier_ID = reader.GetInt32(reader.GetOrdinal("Supplier_ID")),
                            Currency = reader["Currency"].ToString(),
                            Remarks = null // list doesn’t need remarks
                        };

                        var total = reader["Total_Amount"] == DBNull.Value ? 0 : Convert.ToDecimal(reader["Total_Amount"]);
                        var supplierName = reader["Supplier_Name"].ToString();
                        var status = reader["Status"].ToString();

                        result.Add((po, total, supplierName, status));
                    }
                }
            }

            return result;
        }

        public async Task DeleteAsync(int poId, string userName)
        {
            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("dbo.PO_Delete", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@PO_ID", poId);
                cmd.Parameters.AddWithValue("@UserName", (object)userName ?? DBNull.Value);

                await conn.OpenAsync();
                await cmd.ExecuteNonQueryAsync();
            }
        }

        public async Task UpdateStatusAsync(int poId, string status, string userName)
        {
            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("UPDATE PO SET Status = @Status WHERE PO_ID = @PO_ID", conn))
            {
                cmd.CommandType = CommandType.Text;
                cmd.Parameters.AddWithValue("@Status", (object)status ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@PO_ID", poId);

                await conn.OpenAsync();
                await cmd.ExecuteNonQueryAsync();
            }
        }
    }
}
