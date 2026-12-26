export const env = {
  mcpUrl: () => process.env['MCP_URL'] || 'http://localhost:8080/mcp',
  identityUrl: () => process.env['IDENTITY_URL'] || 'http://localhost:8080',
  databaseUrl: () => process.env['DATABASE_URL'] ?? '',
};
