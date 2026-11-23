CREATE TABLE booking_lock (
    id TINYINT UNSIGNED PRIMARY KEY
) ENGINE=InnoDB;
INSERT INTO booking_lock VALUES (1);

CREATE TABLE room_types (
    code VARCHAR(24) CHARACTER SET ascii PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    season_paise INT UNSIGNED NOT NULL,
    off_season_paise INT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO room_types VALUES
    ('hobbit-hole', 'Hobbit Hole', 450000, 336000),
    ('teepee', 'Teepee', 350000, 280000),
    ('tent', 'Camping Tent', 250000, 224000);

CREATE TABLE room_units (
    type_code VARCHAR(24) CHARACTER SET ascii NOT NULL,
    unit_no TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (type_code, unit_no),
    FOREIGN KEY (type_code) REFERENCES room_types (code)
) ENGINE=InnoDB;

INSERT INTO room_units (type_code, unit_no)
SELECT room_types.code, ones.n + tens.n + 1
FROM room_types
CROSS JOIN (
    SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
    UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9
) ones
CROSS JOIN (SELECT 0 n UNION ALL SELECT 10 UNION ALL SELECT 20) tens
WHERE ones.n + tens.n < CASE WHEN room_types.code = 'tent' THEN 30 ELSE 10 END;

CREATE TABLE nightly_rates (
    type_code VARCHAR(24) CHARACTER SET ascii NOT NULL,
    stay_date DATE NOT NULL,
    amount_paise INT UNSIGNED NOT NULL,
    PRIMARY KEY (type_code, stay_date),
    FOREIGN KEY (type_code) REFERENCES room_types (code)
) ENGINE=InnoDB;

CREATE TABLE bookings (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reference CHAR(19) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    source ENUM('web', 'phone', 'walk-in', 'ota', 'block') NOT NULL,
    type_code VARCHAR(24) CHARACTER SET ascii NOT NULL,
    check_in DATE NOT NULL,
    check_out DATE NOT NULL,
    unit_count TINYINT UNSIGNED NOT NULL,
    adults TINYINT UNSIGNED NOT NULL,
    child_ages TEXT NOT NULL,
    guest_name VARCHAR(120),
    guest_email VARCHAR(254),
    guest_phone VARCHAR(24),
    notes VARCHAR(500),
    selected_units TEXT NOT NULL,
    price_snapshot TEXT,
    total_paise BIGINT UNSIGNED,
    status ENUM('confirmed', 'cancelled') NOT NULL DEFAULT 'confirmed',
    version INT UNSIGNED NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    cancelled_at DATETIME,
    INDEX (check_out),
    FOREIGN KEY (type_code) REFERENCES room_types (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE occupied_nights (
    type_code VARCHAR(24) CHARACTER SET ascii NOT NULL,
    unit_no TINYINT UNSIGNED NOT NULL,
    stay_date DATE NOT NULL,
    booking_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (type_code, unit_no, stay_date),
    INDEX (type_code, stay_date),
    INDEX (booking_id),
    FOREIGN KEY (type_code, unit_no) REFERENCES room_units (type_code, unit_no),
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
) ENGINE=InnoDB;

CREATE TABLE booking_requests (
    scope ENUM('public', 'staff') NOT NULL,
    request_key VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    request_hash BINARY(32) NOT NULL,
    booking_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (scope, request_key),
    UNIQUE (booking_id),
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
) ENGINE=InnoDB;

CREATE TABLE booking_rate_limits (
    ip_hash BINARY(32) PRIMARY KEY,
    window_start BIGINT UNSIGNED NOT NULL,
    attempts TINYINT UNSIGNED NOT NULL,
    INDEX (window_start)
) ENGINE=InnoDB;
