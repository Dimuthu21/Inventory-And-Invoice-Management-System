using System;
using System.Collections.Generic;
using System.Data;
using System.Data.SqlClient;
using System.Threading.Tasks;
using ERP_DAL.Models.Inventory;
using ERP_DAL.Connection;

namespace ERP_DAL.Implementations.Inventory
{
    public class SupplierRepository
    {
        private readonly MsSqlConnection _connection;

        public SupplierRepository()
        {
            _connection = new MsSqlConnection();
        }

        private SupplierModel MapSupplier(IDataReader reader)
        {
            return new SupplierModel
            {
                Supplier_ID = Convert.ToInt32(reader["Supplier_ID"]),
                Supplier_Name = reader["Supplier_Name"].ToString(),

                // Map Phone → Contact_No (model property)
                Contact_No = reader["Phone"] == DBNull.Value ? null : reader["Phone"].ToString()
            };
        }

        #region CRUD

        public async Task<List<SupplierModel>> GetAllAsync()
        {
            var list = new List<SupplierModel>();

            using (var conn = _connection.CreateOpenConnection())
            using (var cmd = new SqlCommand(
                @"SELECT 
                      Supplier_ID, 
                      Supplier_Name, 
                      Phone
                  FROM Supplier
                  WHERE Is_Deleted = 0
                  ORDER BY Supplier_Name", conn))
            {
                using (var reader = await cmd.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        list.Add(MapSupplier(reader));
                    }
                }
            }

            return list;
        }

        public async Task<SupplierModel> GetByIdAsync(int supplierId)
        {
            using (var conn = _connection.CreateOpenConnection())
            using (var cmd = new SqlCommand(
                @"SELECT 
                      Supplier_ID, 
                      Supplier_Name, 
                      Phone
                  FROM Supplier
                  WHERE Supplier_ID = @ID AND Is_Deleted = 0", conn))
            {
                cmd.Parameters.AddWithValue("@ID", supplierId);

                using (var reader = await cmd.ExecuteReaderAsync())
                {
                    if (await reader.ReadAsync())
                        return MapSupplier(reader);
                }
            }
            return null;
        }

        public async Task<int> SaveAsync(SupplierModel model, string userName)
        {
            using (var conn = _connection.CreateOpenConnection())
            using (var cmd = new SqlCommand("sp_Supplier_Save", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.AddWithValue("@Supplier_ID",
                    model.Supplier_ID == 0 ? (object)DBNull.Value : model.Supplier_ID);

                cmd.Parameters.AddWithValue("@Supplier_Name", model.Supplier_Name);

                // IMPORTANT: Map Contact_No → Phone
                cmd.Parameters.AddWithValue("@Phone",
                    (object)model.Contact_No ?? DBNull.Value);

                cmd.Parameters.AddWithValue("@UserName",
                    (object)userName ?? DBNull.Value);

                var result = await cmd.ExecuteScalarAsync();
                return Convert.ToInt32(result);
            }
        }

        public async Task DeleteAsync(int supplierId, string userName)
        {
            using (var conn = _connection.CreateOpenConnection())
            using (var cmd = new SqlCommand("sp_Supplier_Delete", conn))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.AddWithValue("@Supplier_ID", supplierId);
                cmd.Parameters.AddWithValue("@UserName",
                    (object)userName ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();
            }
        }

        #endregion
    }
}
