using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using System.Threading.Tasks;
using ERP_DAL.Models.Inventory;

namespace ERP_DAL.Implementations.Inventory
{
    public class GRNRepository
    {
        private readonly string _connectionString;

        public GRNRepository(string connectionString = null)
        {
            _connectionString = connectionString
                                ?? ConfigurationManager
                                       .ConnectionStrings["DefaultConnection"]
                                       .ConnectionString;
        }

        #region Helpers

        private SqlConnection CreateConnection()
        {
            return new SqlConnection(_connectionString);
        }

        private DataTable CreateGRNItemsDataTable(IEnumerable<GRNItemModel> items)
        {
            var dt = new DataTable();
            dt.Columns.Add("GRN_Item_ID", typeof(int));
            dt.Columns.Add("Product_ID", typeof(int));
            dt.Columns.Add("Product_Name", typeof(string));
            dt.Columns.Add("Unit_Of_Measure", typeof(string));
            dt.Columns.Add("Ordered_Qty", typeof(decimal));
            dt.Columns.Add("Received_Qty", typeof(decimal));
            dt.Columns.Add("Damaged_Qty", typeof(decimal));
            dt.Columns.Add("Price_Per_Unit", typeof(decimal));
            dt.Columns.Add("Comments", typeof(string));
            dt.Columns.Add("Is_Deleted", typeof(bool));

            if (items != null)
            {
                foreach (var i in items)
                {
                    var row = dt.NewRow();
                    row["GRN_Item_ID"] = i.GRN_Item_ID == 0 ? (object)DBNull.Value : i.GRN_Item_ID;
                    row["Product_ID"] = i.Product_ID;
                    row["Product_Name"] = i.Product_Name ?? string.Empty;
                    row["Unit_Of_Measure"] = i.Unit_Of_Measure ?? string.Empty;
                    row["Ordered_Qty"] = i.Ordered_Qty;
                    row["Received_Qty"] = i.Received_Qty;
                    row["Damaged_Qty"] = i.Damaged_Qty;
                    row["Price_Per_Unit"] = i.Price_Per_Unit;
                    row["Comments"] = (object)i.Comments ?? DBNull.Value;
                    row["Is_Deleted"] = false;   // for now
                    dt.Rows.Add(row);
                }
            }

            return dt;
        }

        private GRNModel MapGRNHeader(IDataReader reader)
        {
            return new GRNModel
            {
                GRN_ID = reader.GetInt32(reader.GetOrdinal("GRN_ID")),
                GRN_No = reader["GRN_No"].ToString(),
                GRN_Date = reader.GetDateTime(reader.GetOrdinal("GRN_Date")),

                Supplier_ID = reader.GetInt32(reader.GetOrdinal("Supplier_ID")),
                Supplier_Name = reader["Supplier_Name"] == DBNull.Value
                                    ? null
                                    : reader["Supplier_Name"].ToString(),

                PO_ID = reader["PO_ID"] == DBNull.Value
                            ? 0
                            : Convert.ToInt32(reader["PO_ID"]),
                PO_No = reader["PO_No"] == DBNull.Value
                            ? null
                            : reader["PO_No"].ToString(),

                Currency = reader["Currency"].ToString(),
                Remarks = reader["Remarks"] == DBNull.Value ? null : reader["Remarks"].ToString(),
                Total_Received_Qty = reader["Total_Received_Qty"] == DBNull.Value ? 0 : Convert.ToDecimal(reader["Total_Received_Qty"]),
                Total_Damaged_Qty = reader["Total_Damaged_Qty"] == DBNull.Value ? 0 : Convert.ToDecimal(reader["Total_Damaged_Qty"]),
                Total_Amount = reader["Total_Amount"] == DBNull.Value ? 0 : Convert.ToDecimal(reader["Total_Amount"]),
                Status = reader["Status"].ToString()
            };
        }


        private GRNItemModel MapGRNItem(IDataReader reader)
        {
            return new GRNItemModel
            {
                GRN_Item_ID = reader.GetInt32(reader.GetOrdinal("GRN_Item_ID")),
                GRN_ID = reader.GetInt32(reader.GetOrdinal("GRN_ID")),
                Product_ID = reader.GetInt32(reader.GetOrdinal("Product_ID")),
                Product_Name = reader["Product_Name"].ToString(),
                Unit_Of_Measure = reader["Unit_Of_Measure"].ToString(),
                Ordered_Qty = Convert.ToDecimal(reader["Ordered_Qty"]),
                Received_Qty = Convert.ToDecimal(reader["Received_Qty"]),
                Damaged_Qty = Convert.ToDecimal(reader["Damaged_Qty"]),
                Price_Per_Unit = Convert.ToDecimal(reader["Price_Per_Unit"]),
                Line_Total = Convert.ToDecimal(reader["Line_Total"]),
                Comments = reader["Comments"] == DBNull.Value ? null : reader["Comments"].ToString()
            };
        }

        #endregion

        #region Public Methods (Async, model-based)

        public async Task<int> SaveAsync(GRNModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));

            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("dbo.GRN_Save", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.AddWithValue("@GRN_ID",
                model.GRN_ID == 0 ? (object)DBNull.Value : model.GRN_ID);

                cmd.Parameters.AddWithValue("@GRN_No", model.GRN_No ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("@GRN_Date", model.GRN_Date);
                cmd.Parameters.AddWithValue("@Supplier_ID", model.Supplier_ID);
                cmd.Parameters.AddWithValue("@PO_ID", model.PO_ID == 0 ? (object)DBNull.Value : model.PO_ID);
                cmd.Parameters.AddWithValue("@Currency", model.Currency ?? "LKR");
                cmd.Parameters.AddWithValue("@Remarks", (object)model.Remarks ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Status", (object)model.Status ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@UserName", (object)userName ?? DBNull.Value);

                var dtItems = CreateGRNItemsDataTable(model.Items);
                var itemsParam = cmd.Parameters.Add("@Items", SqlDbType.Structured);
                itemsParam.TypeName = "dbo.UDT_GRNItem";
                itemsParam.Value = dtItems;

                await conn.OpenAsync();
                var result = await cmd.ExecuteScalarAsync();

                // SP returns SELECT @GRN_ID AS GRN_ID
                return Convert.ToInt32(result);
            }
        }
        public async Task<int> FinishAsync(int grnId, string userName)
        {
            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("Sp_GRN_Finish", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@GRN_ID", grnId);
                cmd.Parameters.AddWithValue("@UserName", userName ?? (object)DBNull.Value);

                await conn.OpenAsync();
                var result = await cmd.ExecuteScalarAsync();
                return Convert.ToInt32(result);
            }
        }


        public async Task<GRNModel> GetByIdAsync(int grnId)
        {
            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("dbo.GRN_GetById", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@GRN_ID", grnId);

                await conn.OpenAsync();
                using (var reader = await cmd.ExecuteReaderAsync())
                {
                    GRNModel grn = null;

                    // 1st result set: header
                    if (await reader.ReadAsync())
                    {
                        grn = MapGRNHeader(reader);
                    }

                    if (grn == null)
                        return null;

                    grn.Items = new List<GRNItemModel>();

                    // 2nd result set: items
                    if (await reader.NextResultAsync())
                    {
                        while (await reader.ReadAsync())
                        {
                            grn.Items.Add(MapGRNItem(reader));
                        }
                    }

                    return grn;
                }
            }
        }

        public async Task<List<GRNModel>> GetListAsync(GRNFilterModel filter)
        {
            var result = new List<GRNModel>();

            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("dbo.GRN_GetList", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.AddWithValue("@Supplier_ID",
                (object)filter.Supplier_ID ?? DBNull.Value);

                cmd.Parameters.AddWithValue("@From_Date",
                    (object)filter.From_Date ?? DBNull.Value);

                cmd.Parameters.AddWithValue("@To_Date",
                    (object)filter.To_Date ?? DBNull.Value);

                cmd.Parameters.AddWithValue("@Status",
                 string.IsNullOrWhiteSpace(filter?.Status) ? (object)DBNull.Value : filter.Status);


                await conn.OpenAsync();
                using (var reader = await cmd.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        var grn = new GRNModel
                        {
                            GRN_ID = reader.GetInt32(reader.GetOrdinal("GRN_ID")),
                            GRN_No = reader["GRN_No"].ToString(),
                            GRN_Date = reader.GetDateTime(reader.GetOrdinal("GRN_Date")),
                            Supplier_ID = reader.GetInt32(reader.GetOrdinal("Supplier_ID")),
                            Supplier_Name = reader["Supplier_Name"].ToString(),
                            PO_ID = reader["PO_ID"] == DBNull.Value ? 0 : Convert.ToInt32(reader["PO_ID"]),
                            PO_No = reader["PO_No"] == DBNull.Value ? null : reader["PO_No"].ToString(),
                            Currency = reader["Currency"].ToString(),

                            // 🔹 NEW mappings
                            Total_Received_Qty = reader["Total_Received_Qty"] == DBNull.Value
              ? 0
              : Convert.ToDecimal(reader["Total_Received_Qty"]),
                            Total_Damaged_Qty = reader["Total_Damaged_Qty"] == DBNull.Value
              ? 0
              : Convert.ToDecimal(reader["Total_Damaged_Qty"]),

                            Total_Amount = reader["Total_Amount"] == DBNull.Value
              ? 0
              : Convert.ToDecimal(reader["Total_Amount"]),

                            Status = reader["Status"].ToString()
                        };



                        result.Add(grn);
                    }
                }
            }

            return result;
        }

        public async Task DeleteAsync(int grnId, string userName)
        {
            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand("dbo.GRN_Delete", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@GRN_ID", grnId);
                cmd.Parameters.AddWithValue("@UserName", (object)userName ?? DBNull.Value);

                await conn.OpenAsync();
                await cmd.ExecuteNonQueryAsync();
            }
        }

        // New helper: aggregated received/damaged by PO
        public async Task<Dictionary<int, Tuple<decimal, decimal>>> GetAggregatedReceivedByPOAsync(int poId)
        {
            var result = new Dictionary<int, Tuple<decimal, decimal>>();

            using (var conn = CreateConnection())
            using (var cmd = new SqlCommand(@"
                SELECT GI.Product_ID,
                       SUM(GI.Received_Qty) AS TotalReceived,
                       SUM(GI.Damaged_Qty) AS TotalDamaged
                FROM GRN G
                INNER JOIN GRN_Items GI ON G.GRN_ID = GI.GRN_ID
                WHERE G.PO_ID = @PO_ID AND G.Is_Deleted = 0
                GROUP BY GI.Product_ID", conn))
            {
                cmd.CommandType = CommandType.Text;
                cmd.Parameters.AddWithValue("@PO_ID", poId);

                await conn.OpenAsync();
                using (var reader = await cmd.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        int pid = reader.GetInt32(reader.GetOrdinal("Product_ID"));
                        decimal totRec = reader["TotalReceived"] == DBNull.Value ? 0 : Convert.ToDecimal(reader["TotalReceived"]);
                        decimal totDam = reader["TotalDamaged"] == DBNull.Value ? 0 : Convert.ToDecimal(reader["TotalDamaged"]);

                        result[pid] = Tuple.Create(totRec, totDam);
                    }
                }
            }

            return result;
        }

        #endregion
    }
}
