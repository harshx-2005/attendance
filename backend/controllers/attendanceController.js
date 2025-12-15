const db = require('../db');

exports.markAttendance = async (req, res) => {
    // Expected: userId, type (in/out), location lat/lng, image file
    const { userId, type, lat, lng } = req.body;
    const image = req.file ? req.file.path : null;

    if (!userId || !type || !lat || !lng || !image) {
        return res.status(400).json({ message: 'Missing required data' });
    }

    const date = new Date().toISOString().split('T')[0];
    const time = new Date().toTimeString().split(' ')[0];

    try {
        if (type === 'in') {
            // Check if already marked in
            const [existing] = await db.query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, date]);
            if (existing.length > 0) {
                return res.status(400).json({ message: 'Attendance already marked for today' });
            }

            await db.query(`
        INSERT INTO attendance (user_id, date, in_time, in_location_lat, in_location_lng, in_image)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [userId, date, time, lat, lng, image]);

            res.status(201).json({ message: 'Clock In Successful' });
        } else if (type === 'out') {
            const [initial] = await db.query('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, date]);
            if (initial.length === 0) {
                return res.status(400).json({ message: 'You need to clock in first' });
            }

            if (initial[0].out_time) {
                return res.status(400).json({ message: 'Attendance already marked for today' });
            }

            await db.query(`
        UPDATE attendance SET out_time = ?, out_location_lat = ?, out_location_lng = ?, out_image = ?
        WHERE id = ?
      `, [time, lat, lng, image, initial[0].id]);

            res.json({ message: 'Clock Out Successful' });
        } else {
            res.status(400).json({ message: 'Invalid type' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.getReports = async (req, res) => {
    const { date } = req.query;
    const reportDate = date || new Date().toISOString().split('T')[0];

    // Select all 'user' role users, and join their attendance for the specific date
    // If no attendance exists for that date, columns like in_time will be NULL
    const query = `
        SELECT u.id as user_id, u.name, u.email, a.*
        FROM users u
        LEFT JOIN attendance a ON u.id = a.user_id AND a.date = ?
        WHERE u.role = 'user'
        ORDER BY u.name ASC
    `;

    try {
        const [rows] = await db.query(query, [reportDate]);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
