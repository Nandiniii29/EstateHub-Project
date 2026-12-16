
const fs = require("fs");
const path = require("path");
const db = require("./db");

async function importProperties() {
    try {
        // Read existing React project JSON file
        const filePath = path.join(
            __dirname,
            "../public/properties.json"
        );

        const properties = JSON.parse(
            fs.readFileSync(filePath, "utf8")
        );

        const sql = `
            INSERT INTO properties (
                id, title, purpose, type, city, locality,
                address, price, beds, baths, area, floor,
                furnishing, possession, ageOfProperty,
                featured, description, highlights, amenities, images
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                title = VALUES(title),
                purpose = VALUES(purpose),
                type = VALUES(type),
                city = VALUES(city),
                locality = VALUES(locality),
                address = VALUES(address),
                price = VALUES(price),
                beds = VALUES(beds),
                baths = VALUES(baths),
                area = VALUES(area),
                floor = VALUES(floor),
                furnishing = VALUES(furnishing),
                possession = VALUES(possession),
                ageOfProperty = VALUES(ageOfProperty),
                featured = VALUES(featured),
                description = VALUES(description),
                highlights = VALUES(highlights),
                amenities = VALUES(amenities),
                images = VALUES(images)
        `;

        for (const p of properties) {
            const values = [
                p.id,
                p.title,
                p.purpose,
                p.type,
                p.city,
                p.locality,
                p.address,
                p.price,
                p.beds ?? 0,
                p.baths ?? 0,
                p.area,
                p.floor,
                p.furnishing,
                p.possession,
                p.ageOfProperty,
                p.featured ?? false,
                p.description,
                JSON.stringify(p.highlights ?? []),
                JSON.stringify(p.amenities ?? []),
                JSON.stringify(p.images ?? [])
            ];

            await db.execute(sql, values);
        }

        console.log(`${properties.length} properties imported successfully!`);
    } catch (error) {
        console.error("Import failed:", error);
    } finally {
        await db.end();
    }
}

importProperties();
