const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    port: 3306,
    user: "root",
    password: "",
    database: "ewu_campus_maintenance"
});

db.connect((err) => {
    if (err) {
        console.log("Local MySQL connection failed:", err.message);
        return;
    }

    console.log("Local XAMPP MySQL Connected Successfully!");
});

module.exports = db;