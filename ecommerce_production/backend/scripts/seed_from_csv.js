const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const parse = require('csv-parse/lib/sync');
require('dotenv').config();

async function main(){
  const dbUrl = process.env.DATABASE_URL;
  if(!dbUrl){ console.error('DATABASE_URL not set in .env'); process.exit(1); }
  const pool = mysql.createPool({ uri: dbUrl, waitForConnections:true, connectionLimit:10 });

  const csvPath = path.join(__dirname, '..', 'db', 'seed_products.csv');
  const raw = fs.readFileSync(csvPath, 'utf8');
  const records = parse(raw, { columns: true, skip_empty_lines: true });

  for(const r of records){
    // convert price to integer (assumes csv price is paise)
    const price = parseInt(r.price, 10) || 0;
    try {
      await pool.query(
        `INSERT INTO products (sku,title,brand,category,subcategory,description,price,image_url,vendor)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE title=VALUES(title), brand=VALUES(brand), price=VALUES(price), image_url=VALUES(image_url), updated_at=CURRENT_TIMESTAMP`,
        [r.sku, r.title, r.brand, r.category, r.subcategory, r.description, price, r.image_url, r.vendor]
      );
      console.log('Upserted', r.sku);
    } catch(err){
      console.error('Error upserting', r.sku, err.message);
    }
  }
  await pool.end();
  console.log('Seeding complete');
}

main().catch(err=>{ console.error(err); process.exit(1); });
