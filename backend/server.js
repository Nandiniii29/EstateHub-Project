
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

require("dotenv").config();

const app = express();

app.use(cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// Generate login token
function generateToken(user) {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
}

// Authentication middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({ message: "Login required." });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                message: "Invalid or expired token."
            });
        }

        req.user = user;
        next();
    });
}

// Optional authentication (allows guest inquiries)
function optionalAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return next();
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                message: "Invalid or expired token."
            });
        }

        req.user = user;
        next();
    });
}

// Test backend and MySQL
app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            message: "Backend connected to MySQL successfully!"
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

// =====================================
// PROPERTIES API
// =====================================

// Get all properties
app.get("/api/properties", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM properties"
        );

        res.json(rows);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Error fetching properties"
        });
    }
});

// =====================================
// AUTHENTICATION APIs
// =====================================

// REGISTER USER
app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, phone, city, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [existingUsers] = await db.execute(
            "SELECT id FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const userId = `user-${Date.now()}`;

        await db.execute(
            `INSERT INTO users
            (id, name, email, phone, city, password_hash, role)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                name.trim(),
                normalizedEmail,
                phone || null,
                city || null,
                passwordHash,
                "user"
            ]
        );

        const user = {
            id: userId,
            name: name.trim(),
            email: normalizedEmail,
            phone: phone || "",
            city: city || "",
            role: "user"
        };

        const token = generateToken(user);

        res.status(201).json({
            message: "Registration successful!",
            token,
            user
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Registration failed."
        });
    }
});

// LOGIN USER
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [users] = await db.execute(
            "SELECT * FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const account = users[0];

        const passwordMatches = await bcrypt.compare(
            password,
            account.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = {
            id: account.id,
            name: account.name,
            email: account.email,
            phone: account.phone,
            city: account.city,
            role: account.role
        };

        const token = generateToken(user);

        res.json({
            message: "Login successful!",
            token,
            user
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed."
        });
    }
});

// =====================================
// FAVORITES APIs
// =====================================

// GET: Fetch logged-in user's favorites
app.get("/api/favorites", authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.execute(
            "SELECT property_id FROM favorites WHERE user_id = ?",
            [req.user.id]
        );

        res.json(rows);
    } catch (error) {
        console.error("Fetch favorites error:", error);

        res.status(500).json({
            message: "Unable to fetch favorites."
        });
    }
});

// POST: Add a property to favorites
app.post("/api/favorites", authenticateToken, async (req, res) => {
    try {
        const { propertyId } = req.body;

        if (!propertyId) {
            return res.status(400).json({
                message: "Property ID is required."
            });
        }

        await db.execute(
            `INSERT IGNORE INTO favorites
            (user_id, property_id)
            VALUES (?, ?)`,
            [req.user.id, propertyId]
        );

        res.json({
            message: "Property added to favorites."
        });
    } catch (error) {
        console.error("Add favorite error:", error);

        res.status(500).json({
            message: "Unable to add favorite."
        });
    }
});

// DELETE: Remove a property from favorites
app.delete(
    "/api/favorites/:propertyId",
    authenticateToken,
    async (req, res) => {
        try {
            await db.execute(
                `DELETE FROM favorites
                 WHERE user_id = ? AND property_id = ?`,
                [req.user.id, req.params.propertyId]
            );

            res.json({
                message: "Property removed from favorites."
            });
        } catch (error) {
            console.error("Remove favorite error:", error);

            res.status(500).json({
                message: "Unable to remove favorite."
            });
        }
    }
);

// =====================================
// RECENTLY VIEWED APIs
// =====================================

// GET: Fetch logged-in user's recently viewed properties
app.get(
    "/api/recently-viewed",
    authenticateToken,
    async (req, res) => {
        try {
            const [rows] = await db.execute(
                `SELECT property_id, viewed_at
                 FROM recently_viewed
                 WHERE user_id = ?
                 ORDER BY viewed_at DESC
                 LIMIT 10`,
                [req.user.id]
            );

            res.json(rows);
        } catch (error) {
            console.error("Fetch recently viewed error:", error);

            res.status(500).json({
                message: "Unable to fetch recently viewed properties."
            });
        }
    }
);

// POST: Add or update a recently viewed property
app.post(
    "/api/recently-viewed",
    authenticateToken,
    async (req, res) => {
        try {
            const { propertyId } = req.body;

            if (!propertyId) {
                return res.status(400).json({
                    message: "Property ID is required."
                });
            }

            await db.execute(
                `INSERT INTO recently_viewed
                 (user_id, property_id, viewed_at)
                 VALUES (?, ?, CURRENT_TIMESTAMP)
                 ON DUPLICATE KEY UPDATE
                 viewed_at = CURRENT_TIMESTAMP`,
                [req.user.id, propertyId]
            );

            res.json({
                message: "Recently viewed property saved successfully."
            });
        } catch (error) {
            console.error("Save recently viewed error:", error);

            res.status(500).json({
                message: "Unable to save recently viewed property."
            });
        }
    }
);

// =====================================
// INQUIRIES APIs
// =====================================

// POST: Submit an inquiry or Schedule Tour request
// Guests and logged-in users can submit inquiries
app.post("/api/inquiries", optionalAuth, async (req, res) => {
    try {
        const {
            propertyId,
            propertyTitle,
            propertyLocation,
            propertyPrice,
            propertyPurpose,
            propertyImage,
            recipientType,
            recipientName,
            seekerName,
            seekerEmail,
            seekerPhone,
            inquiryType,
            preferredDate,
            message
        } = req.body;

        if (
            !seekerName ||
            !seekerEmail ||
            !seekerPhone ||
            !message
        ) {
            return res.status(400).json({
                message: "Name, email, phone and message are required."
            });
        }

        if (seekerName.trim().length < 2) {
            return res.status(400).json({
                message: "Please enter a valid name."
            });
        }

        if (!/^\S+@\S+\.\S+$/.test(seekerEmail.trim())) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        if (!/^\d{10}$/.test(seekerPhone.trim())) {
            return res.status(400).json({
                message: "Please enter a valid 10-digit phone number."
            });
        }

        if (message.trim().length < 10) {
            return res.status(400).json({
                message: "Message must contain at least 10 characters."
            });
        }

        const inquiryId = `inq-${Date.now()}`;

        const normalizedEmail = seekerEmail.trim().toLowerCase();

        const safePreferredDate = preferredDate || null;

        await db.execute(
            `INSERT INTO inquiries (
                id,
                user_id,
                property_id,
                property_title,
                property_location,
                property_price,
                property_purpose,
                property_image,
                recipient_type,
                recipient_name,
                seeker_name,
                seeker_email,
                seeker_phone,
                inquiry_type,
                preferred_date,
                message,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                inquiryId,
                req.user?.id || null,
                propertyId || null,
                propertyTitle || "",
                propertyLocation || "",
                propertyPrice || 0,
                propertyPurpose || "Buy",
                propertyImage || "",
                recipientType || "Agent",
                recipientName || "Property Representative",
                seekerName.trim(),
                normalizedEmail,
                seekerPhone.trim(),
                inquiryType || "Ask Question",
                safePreferredDate,
                message.trim(),
                "Pending"
            ]
        );

        res.status(201).json({
            success: true,
            message: "Inquiry submitted successfully!",
            inquiryId
        });

    } catch (error) {
        console.error("Submit inquiry error:", error);

        res.status(500).json({
            message: "Unable to submit inquiry."
        });
    }
});

// GET: Fetch inquiries
// Admins can see all inquiries.
// Normal users can see only their own inquiries.
app.get("/api/inquiries", authenticateToken, async (req, res) => {
    try {
        let rows;

        if (req.user.role === "admin") {
            [rows] = await db.execute(
                `SELECT * FROM inquiries
                 ORDER BY created_at DESC`
            );
        } else {
            [rows] = await db.execute(
                `SELECT * FROM inquiries
                 WHERE user_id = ? OR seeker_email = ?
                 ORDER BY created_at DESC`,
                [req.user.id, req.user.email]
            );
        }

        res.json(rows);

    } catch (error) {
        console.error("Fetch inquiries error:", error);

        res.status(500).json({
            message: "Unable to fetch inquiries."
        });
    }
});

// PUT: Update inquiry status
// Admins can update any inquiry.
// Users can only cancel their own inquiries.
app.put(
    "/api/inquiries/:id/status",
    authenticateToken,
    async (req, res) => {
        try {
            const { status } = req.body;
            const inquiryId = req.params.id;

            if (!status) {
                return res.status(400).json({
                    message: "Inquiry status is required."
                });
            }

            if (req.user.role === "admin") {
                await db.execute(
                    `UPDATE inquiries
                     SET status = ?
                     WHERE id = ?`,
                    [status, inquiryId]
                );
            } else {
                if (status !== "Cancelled") {
                    return res.status(403).json({
                        message: "You can only cancel your own inquiry."
                    });
                }

                const [result] = await db.execute(
                    `UPDATE inquiries
                     SET status = 'Cancelled'
                     WHERE id = ? AND user_id = ?`,
                    [inquiryId, req.user.id]
                );

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Inquiry not found."
                    });
                }
            }

            res.json({
                success: true,
                message: "Inquiry status updated successfully."
            });

        } catch (error) {
            console.error("Update inquiry status error:", error);

            res.status(500).json({
                message: "Unable to update inquiry status."
            });
        }
    }
);

// DELETE: Delete an inquiry (admin only)
app.delete(
    "/api/inquiries/:id",
    authenticateToken,
    async (req, res) => {
        try {
            if (req.user.role !== "admin") {
                return res.status(403).json({
                    message: "Only admins can delete inquiries."
                });
            }

            const [result] = await db.execute(
                "DELETE FROM inquiries WHERE id = ?",
                [req.params.id]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Inquiry not found."
                });
            }

            res.json({
                success: true,
                message: "Inquiry deleted successfully."
            });

        } catch (error) {
            console.error("Delete inquiry error:", error);

            res.status(500).json({
                message: "Unable to delete inquiry."
            });
        }
    }
);


// =====================================
// ADMIN + PROFILE + PROPERTY MANAGEMENT APIs
// =====================================

function requireAdmin(req, res, next) {
    if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required." });
    }
    next();
}

// Get registered accounts for the admin dashboard.
app.get("/api/admin/users", authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT id, name, email, phone, city, role
             FROM users
             ORDER BY name ASC`
        );
        res.json(rows.map((row) => ({ ...row, joined: "Member", status: "Active" })));
    } catch (error) {
        console.error("Fetch admin users error:", error);
        res.status(500).json({ message: "Unable to fetch registered users." });
    }
});

// Get all favorites grouped by user (admin dashboard only).
app.get("/api/admin/favorites", authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [rows] = await db.execute(
            "SELECT user_id, property_id FROM favorites ORDER BY user_id"
        );
        res.json(rows);
    } catch (error) {
        console.error("Fetch admin favorites error:", error);
        res.status(500).json({ message: "Unable to fetch favorites." });
    }
});

// Update the currently logged-in user's profile.
app.put("/api/profile", authenticateToken, async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const email = String(req.body.email || "").trim().toLowerCase();
        const phone = String(req.body.phone || "").trim();
        const city = String(req.body.city || "").trim();

        if (!name || !email || !phone || !city) {
            return res.status(400).json({ message: "Name, email, phone and city are required." });
        }
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            return res.status(400).json({ message: "Please enter a valid email address." });
        }
        if (!/^\d{10}$/.test(phone)) {
            return res.status(400).json({ message: "Please enter a valid 10-digit phone number." });
        }

        const [existing] = await db.execute(
            "SELECT id FROM users WHERE email = ? AND id <> ?",
            [email, req.user.id]
        );
        if (existing.length) {
            return res.status(409).json({ message: "That email address is already in use." });
        }

        await db.execute(
            "UPDATE users SET name = ?, email = ?, phone = ?, city = ? WHERE id = ?",
            [name, email, phone, city, req.user.id]
        );

        const [rows] = await db.execute(
            "SELECT id, name, email, phone, city, role FROM users WHERE id = ?",
            [req.user.id]
        );
        if (!rows.length) return res.status(404).json({ message: "User account not found." });

        res.json({ message: "Profile updated successfully.", user: rows[0] });
    } catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({ message: "Unable to update profile." });
    }
});

function toJson(value) {
    return JSON.stringify(Array.isArray(value) ? value : []);
}

function propertyValues(property) {
    return [
        property.title || "",
        property.purpose || "Buy",
        property.type || "Apartment",
        property.city || "",
        property.locality || "",
        property.address || "",
        Number(property.price || 0),
        Number(property.beds || 0),
        Number(property.baths || 0),
        Number(property.area || 0),
        property.floor ?? null,
        property.furnishing || "",
        property.possession || "",
        property.ageOfProperty ?? null,
        Boolean(property.featured),
        property.description || "",
        toJson(property.highlights),
        toJson(property.amenities),
        toJson(property.images),
        property.status || "Pending",
        property.rejectionReason || null
    ];
}

const PROPERTY_UPDATE_SQL = `
    title = ?, purpose = ?, type = ?, city = ?, locality = ?, address = ?,
    price = ?, beds = ?, baths = ?, area = ?, floor = ?, furnishing = ?,
    possession = ?, ageOfProperty = ?, featured = ?, description = ?,
    highlights = ?, amenities = ?, images = ?, status = ?, rejectionReason = ?
`;

// Create a property listing (admin only).
app.post("/api/properties", authenticateToken, requireAdmin, async (req, res) => {
    try {
        const property = req.body || {};
        if (!String(property.title || "").trim() || !String(property.city || "").trim()) {
            return res.status(400).json({ message: "Property title and city are required." });
        }
        const id = `prop-${Date.now()}`;
        const values = propertyValues(property);
        await db.execute(
            `INSERT INTO properties (
                id, title, purpose, type, city, locality, address, price, beds, baths,
                area, floor, furnishing, possession, ageOfProperty, featured, description,
                highlights, amenities, images, status, rejectionReason
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, ...values]
        );
        const [rows] = await db.execute("SELECT * FROM properties WHERE id = ?", [id]);
        res.status(201).json({ message: "Property created successfully.", property: rows[0] });
    } catch (error) {
        console.error("Create property error:", error);
        res.status(500).json({ message: "Unable to create property. Check the properties table columns." });
    }
});

// Update a property listing (admin only).
app.put("/api/properties/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
        const property = req.body || {};
        const [result] = await db.execute(
            `UPDATE properties SET ${PROPERTY_UPDATE_SQL} WHERE id = ?`,
            [...propertyValues(property), req.params.id]
        );
        if (!result.affectedRows) {
            const [existing] = await db.execute("SELECT * FROM properties WHERE id = ?", [req.params.id]);
            if (!existing.length) return res.status(404).json({ message: "Property not found." });
        }
        const [rows] = await db.execute("SELECT * FROM properties WHERE id = ?", [req.params.id]);
        res.json({ message: "Property updated successfully.", property: rows[0] });
    } catch (error) {
        console.error("Update property error:", error);
        res.status(500).json({ message: "Unable to update property. Check the properties table columns." });
    }
});

// Delete a property listing (admin only). Keep inquiry records intact.
app.delete("/api/properties/:id", authenticateToken, requireAdmin, async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await connection.execute(
            "UPDATE inquiries SET property_id = NULL WHERE property_id = ?",
            [req.params.id]
        );
        const [result] = await connection.execute(
            "DELETE FROM properties WHERE id = ?",
            [req.params.id]
        );
        if (!result.affectedRows) {
            await connection.rollback();
            return res.status(404).json({ message: "Property not found." });
        }
        await connection.commit();
        res.json({ message: "Property deleted successfully." });
    } catch (error) {
        await connection.rollback();
        console.error("Delete property error:", error);
        res.status(500).json({ message: "Unable to delete property." });
    } finally {
        connection.release();
    }
});


// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
});
