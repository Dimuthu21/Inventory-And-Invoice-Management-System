using System.Configuration;
using System.Data.SqlClient;
using System.Threading.Tasks;

namespace ERP_DAL.Connection
{
    public class MsSqlConnection
    {
        private readonly string _connectionString;

        public MsSqlConnection(string connectionName = "DefaultConnection")
        {
            _connectionString = ConfigurationManager.ConnectionStrings[connectionName]?.ConnectionString;

            if (string.IsNullOrWhiteSpace(_connectionString))
                throw new System.Exception($"Connection string '{connectionName}' not found in Web.config.");
        }

        public SqlConnection CreateConnection()
        {
            return new SqlConnection(_connectionString);
        }

        public async Task<SqlConnection> CreateOpenConnectionAsync()
        {
            var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();
            return conn;
        }

        // Good for sync DAL methods if needed
        public SqlConnection CreateOpenConnection()
        {
            var conn = new SqlConnection(_connectionString);
            conn.Open();
            return conn;
        }
    }
}
