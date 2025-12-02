using System;
using System.Collections.Generic;
using System.Data;
using System.Data.SqlClient;
using System.Threading.Tasks;
using ERP_DAL.Models.Inventory;
using ERP_DAL.Connection;

namespace ERP_DAL.Implementations.Inventory
{
    public class SupplierItemRepository
    {
        private readonly MsSqlConnection _connection;

        public SupplierItemRepository()
        {
            _connection = new MsSqlConnection();
        }

        private SupplierItemModel MapSupplierItem(IDataReader reader)
        {
            return new SupplierItemModel
            {
                Supplier_Item_ID = Convert.ToInt32(reader["Supplier_Item_ID"]),
                Supplier_ID = Convert.ToInt32(reader["Supplier_ID"]),
                Product_ID = Convert.ToInt32(reader["Product_ID"]),
                Product_Code = reader["Product_Code"].ToString(),
                Product_Name = reader["Product_Name"].ToString(),
                Unit_Of_Measure = reader["Unit_Of_Measure"].ToString(),
                Default_Price = Convert.ToDecimal(reader["Default_Price"])
            };
        }

        #region CRUD

        public async Task<List<SupplierItemModel>> GetBySupplierAsync(int supplierId)
        {
            var list = new List<SupplierItemModel>();

            using (var conn = _connection.CreateOpenConnection())
            using (var cmd = new SqlCommand("dbo.SupplierItem_GetBySupplier", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@Supplier_ID", supplierId);

                using (var reader = await cmd.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        list.Add(MapSupplierItem(reader));
                    }
                }
            }

            return list;
        }

        public async Task<int> SaveAsync(SupplierItemModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));

            using (var conn = _connection.CreateOpenConnection())
            using (var tran = conn.BeginTransaction())
            {
                try
                {
                    // If Product_ID is not provided, create a Product record first
                    if (model.Product_ID <= 0)
                    {
                        using (var cmdProd = new SqlCommand("INSERT INTO Product (Product_Code, Product_Name, Unit_Of_Measure) VALUES (@Code, @Name, @Unit); SELECT SCOPE_IDENTITY();", conn, tran))
                        {
                            cmdProd.Parameters.AddWithValue("@Code", model.Product_Code ?? (object)DBNull.Value);
                            cmdProd.Parameters.AddWithValue("@Name", model.Product_Name ?? (object)DBNull.Value);
                            cmdProd.Parameters.AddWithValue("@Unit", model.Unit_Of_Measure ?? (object)DBNull.Value);

                            var prodResult = await cmdProd.ExecuteScalarAsync();
                            model.Product_ID = Convert.ToInt32(prodResult);
                        }
                    }

                    using (var cmd = new SqlCommand("dbo.SupplierItem_Save", conn, tran))
                    {
                        cmd.CommandType = CommandType.StoredProcedure;

                        cmd.Parameters.AddWithValue("@Supplier_Item_ID",
                            model.Supplier_Item_ID == 0 ? (object)DBNull.Value : model.Supplier_Item_ID);

                        cmd.Parameters.AddWithValue("@Supplier_ID", model.Supplier_ID);
                        cmd.Parameters.AddWithValue("@Product_ID", model.Product_ID);
                        cmd.Parameters.AddWithValue("@Product_Code", model.Product_Code ?? (object)DBNull.Value);
                        cmd.Parameters.AddWithValue("@Product_Name", model.Product_Name ?? (object)DBNull.Value);
                        cmd.Parameters.AddWithValue("@Unit_Of_Measure", model.Unit_Of_Measure ?? (object)DBNull.Value);
                        cmd.Parameters.AddWithValue("@Default_Price", model.Default_Price);
                        cmd.Parameters.AddWithValue("@UserName", userName ?? (object)DBNull.Value);

                        var result = await cmd.ExecuteScalarAsync();
                        var supplierItemId = Convert.ToInt32(result);

                        tran.Commit();
                        return supplierItemId;
                    }
                }
                catch
                {
                    tran.Rollback();
                    throw;
                }
            }
        }

        public async Task<int> UpdateAsync(SupplierItemModel model, string userName)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));
            if (model.Supplier_Item_ID <= 0) throw new ArgumentException("Invalid Supplier_Item_ID for update.", nameof(model.Supplier_Item_ID));

            using (var conn = _connection.CreateOpenConnection())
            using (var cmd = new SqlCommand("UPDATE Supplier_Item SET Product_ID = @Product_ID, Product_Code = @Product_Code, Product_Name = @Product_Name, Unit_Of_Measure = @Unit_Of_Measure, Default_Price = @Default_Price, Updated_By = @UserName, Updated_Date = GETDATE() WHERE Supplier_Item_ID = @ID", conn))
            {
                cmd.Parameters.AddWithValue("@ID", model.Supplier_Item_ID);
                cmd.Parameters.AddWithValue("@Product_ID", model.Product_ID);
                cmd.Parameters.AddWithValue("@Product_Code", model.Product_Code ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("@Product_Name", model.Product_Name ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("@Unit_Of_Measure", model.Unit_Of_Measure ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("@Default_Price", model.Default_Price);
                cmd.Parameters.AddWithValue("@UserName", userName ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();
                return model.Supplier_Item_ID;
            }
        }

        public async Task DeleteAsync(int supplierItemId, string userName)
        {
            using (var conn = _connection.CreateOpenConnection())
            using (var cmd = new SqlCommand("UPDATE Supplier_Item SET Is_Deleted = 1, Updated_By = @UserName, Updated_Date = GETDATE() WHERE Supplier_Item_ID = @ID", conn))
            {
                cmd.Parameters.AddWithValue("@ID", supplierItemId);
                cmd.Parameters.AddWithValue("@UserName", userName ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();
            }
        }

        #endregion
    }
}
