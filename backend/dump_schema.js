
const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS, // Note: DB_PASS as per db.js
    database: process.env.DB_NAME,
    timezone: 'Z'
};

async function dumpSchema() {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [tables] = await connection.query('SHOW TABLES');

        let schema = '';
        for (const row of tables) {
            const tableName = Object.values(row)[0];
            const [createTable] = await connection.query(`SHOW CREATE TABLE \`${tableName}\``);
            schema += `${createTable[0]['Create Table']};\n\n`;
        }

        const fs = require('fs');
        fs.writeFileSync('schema.sql', schema, 'utf8');
        console.log('Schema saved to schema.sql');
        await connection.end();
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

dumpSchema();
