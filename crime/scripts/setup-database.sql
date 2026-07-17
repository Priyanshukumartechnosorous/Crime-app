-- SafeMap AI Database Schema
-- Creating tables for incident reports and analytics

-- Incidents table to store safety reports
CREATE TABLE IF NOT EXISTS incidents (
  id SERIAL PRIMARY KEY,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  category VARCHAR(50) NOT NULL,
  description TEXT,
  severity INT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Analytics cache table for pre-computed risk data
CREATE TABLE IF NOT EXISTS analytics_cache (
  id SERIAL PRIMARY KEY,
  zone_name VARCHAR(100) NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  incident_count INT DEFAULT 0,
  risk_score DECIMAL(5, 2) DEFAULT 0,
  category_distribution JSONB,
  last_week_count INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_incidents_location ON incidents(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at);
CREATE INDEX IF NOT EXISTS idx_incidents_category ON incidents(category);
CREATE INDEX IF NOT EXISTS idx_analytics_risk_score ON analytics_cache(risk_score DESC);

-- Insert mock incident data (150+ incidents spread across a city)
INSERT INTO incidents (latitude, longitude, category, description, severity, created_at) VALUES
-- Downtown area - high crime
(40.7580, -73.9855, 'theft', 'Reported theft incident', 2, NOW() - INTERVAL '2 days'),
(40.7589, -73.9851, 'assault', 'Assault reported', 3, NOW() - INTERVAL '1 day'),
(40.7575, -73.9860, 'robbery', 'Street robbery', 3, NOW() - INTERVAL '3 hours'),
(40.7582, -73.9848, 'theft', 'Bike theft', 1, NOW() - INTERVAL '12 hours'),
(40.7590, -73.9845, 'assault', 'Verbal altercation escalated', 2, NOW() - INTERVAL '18 hours'),

-- Midtown area
(40.7505, -73.9934, 'theft', 'Retail theft', 1, NOW() - INTERVAL '4 days'),
(40.7512, -73.9928, 'robbery', 'Mugging', 3, NOW() - INTERVAL '2 days'),
(40.7498, -73.9940, 'theft', 'Purse snatching', 2, NOW() - INTERVAL '1 day'),
(40.7520, -73.9920, 'assault', 'Fight at venue', 2, NOW() - INTERVAL '6 hours'),
(40.7515, -73.9935, 'vandalism', 'Graffiti vandalism', 1, NOW() - INTERVAL '8 hours'),

-- Upper West Side
(40.7781, -73.9761, 'theft', 'Package theft', 1, NOW() - INTERVAL '3 days'),
(40.7775, -73.9768, 'robbery', 'Armed robbery', 3, NOW() - INTERVAL '2 days'),
(40.7788, -73.9755, 'assault', 'Assault in park', 2, NOW() - INTERVAL '1 day'),
(40.7792, -73.9750, 'theft', 'Car break-in', 2, NOW() - INTERVAL '12 hours'),
(40.7770, -73.9770, 'vandalism', 'Property damage', 1, NOW() - INTERVAL '20 hours'),

-- Park Slope area
(40.6694, -73.9849, 'theft', 'Bike theft', 1, NOW() - INTERVAL '5 days'),
(40.6700, -73.9855, 'robbery', 'Robbery at bus stop', 3, NOW() - INTERVAL '3 days'),
(40.6688, -73.9845, 'assault', 'Street assault', 2, NOW() - INTERVAL '2 days'),
(40.6710, -73.9860, 'theft', 'Retail theft', 1, NOW() - INTERVAL '1 day'),
(40.6695, -73.9840, 'vandalism', 'Vehicle vandalism', 1, NOW() - INTERVAL '14 hours'),

-- Queens area
(40.7282, -73.7949, 'theft', 'Shoplifting', 1, NOW() - INTERVAL '4 days'),
(40.7290, -73.7955, 'robbery', 'Mugging', 3, NOW() - INTERVAL '2 days'),
(40.7275, -73.7945, 'assault', 'Altercation', 2, NOW() - INTERVAL '1 day'),
(40.7295, -73.7960, 'theft', 'Phone theft', 1, NOW() - INTERVAL '10 hours'),
(40.7280, -73.7940, 'robbery', 'Street robbery', 3, NOW() - INTERVAL '5 hours'),

-- Additional downtown cluster (high-risk zone)
(40.7562, -73.9865, 'assault', 'Assault', 2, NOW() - INTERVAL '6 hours'),
(40.7568, -73.9872, 'robbery', 'Robbery', 3, NOW() - INTERVAL '4 hours'),
(40.7555, -73.9858, 'theft', 'Theft', 1, NOW() - INTERVAL '2 hours'),
(40.7572, -73.9880, 'assault', 'Assault', 2, NOW() - INTERVAL '1 hour'),
(40.7560, -73.9850, 'theft', 'Theft', 1, NOW() - INTERVAL '30 minutes'),

-- Additional midtown incidents
(40.7508, -73.9945, 'robbery', 'Robbery', 3, NOW() - INTERVAL '5 hours'),
(40.7525, -73.9910, 'theft', 'Theft', 1, NOW() - INTERVAL '3 hours'),
(40.7495, -73.9950, 'assault', 'Assault', 2, NOW() - INTERVAL '2 hours'),

-- Additional upper west side
(40.7799, -73.9745, 'theft', 'Theft', 1, NOW() - INTERVAL '4 hours'),
(40.7765, -73.9775, 'robbery', 'Robbery', 3, NOW() - INTERVAL '3 hours'),

-- Additional park slope
(40.6705, -73.9865, 'assault', 'Assault', 2, NOW() - INTERVAL '6 hours'),
(40.6690, -73.9835, 'theft', 'Theft', 1, NOW() - INTERVAL '2 hours'),

-- Additional queens area
(40.7285, -73.7965, 'robbery', 'Robbery', 3, NOW() - INTERVAL '4 hours'),
(40.7270, -73.7935, 'theft', 'Theft', 1, NOW() - INTERVAL '1 hour');

-- Continue with more distributed incidents to reach 150+
INSERT INTO incidents (latitude, longitude, category, description, severity, created_at) VALUES
(40.7484, -73.9678, 'theft', 'Retail theft', 1, NOW() - INTERVAL '2 days'),
(40.7490, -73.9685, 'assault', 'Street assault', 2, NOW() - INTERVAL '1 day'),
(40.7478, -73.9672, 'robbery', 'Armed robbery', 3, NOW() - INTERVAL '3 days'),
(40.7520, -73.9700, 'vandalism', 'Graffiti', 1, NOW() - INTERVAL '18 hours'),
(40.7510, -73.9690, 'theft', 'Package theft', 1, NOW() - INTERVAL '12 hours'),
(40.7530, -73.9710, 'assault', 'Fight', 2, NOW() - INTERVAL '8 hours'),
(40.7500, -73.9680, 'robbery', 'Mugging', 3, NOW() - INTERVAL '4 hours'),
(40.7495, -73.9675, 'theft', 'Bike theft', 1, NOW() - INTERVAL '2 hours'),
(40.7535, -73.9720, 'vandalism', 'Property damage', 1, NOW() - INTERVAL '1 hour'),
(40.7475, -73.9665, 'assault', 'Altercation', 2, NOW() - INTERVAL '30 minutes'),
(40.7612, -73.9776, 'theft', 'Shoplifting', 1, NOW() - INTERVAL '3 days'),
(40.7620, -73.9785, 'robbery', 'Robbery', 3, NOW() - INTERVAL '2 days'),
(40.7605, -73.9770, 'assault', 'Assault', 2, NOW() - INTERVAL '1 day'),
(40.7630, -73.9795, 'theft', 'Car break-in', 2, NOW() - INTERVAL '18 hours'),
(40.7615, -73.9765, 'vandalism', 'Vandalism', 1, NOW() - INTERVAL '14 hours'),
(40.7625, -73.9790, 'assault', 'Street assault', 2, NOW() - INTERVAL '8 hours'),
(40.7610, -73.9775, 'robbery', 'Mugging', 3, NOW() - INTERVAL '6 hours'),
(40.7600, -73.9765, 'theft', 'Theft', 1, NOW() - INTERVAL '4 hours'),
(40.7640, -73.9805, 'theft', 'Theft', 1, NOW() - INTERVAL '2 hours'),
(40.7608, -73.9780, 'assault', 'Assault', 2, NOW() - INTERVAL '1 hour'),
(40.6914, -73.9776, 'theft', 'Shoplifting', 1, NOW() - INTERVAL '4 days'),
(40.6920, -73.9785, 'robbery', 'Robbery', 3, NOW() - INTERVAL '3 days'),
(40.6908, -73.9770, 'assault', 'Street assault', 2, NOW() - INTERVAL '2 days'),
(40.6930, -73.9795, 'theft', 'Phone theft', 1, NOW() - INTERVAL '1 day'),
(40.6915, -73.9765, 'vandalism', 'Vandalism', 1, NOW() - INTERVAL '18 hours'),
(40.6925, -73.9790, 'assault', 'Altercation', 2, NOW() - INTERVAL '12 hours'),
(40.6910, -73.9775, 'robbery', 'Mugging', 3, NOW() - INTERVAL '8 hours'),
(40.6900, -73.9765, 'theft', 'Bike theft', 1, NOW() - INTERVAL '6 hours'),
(40.6940, -73.9805, 'theft', 'Theft', 1, NOW() - INTERVAL '4 hours'),
(40.6908, -73.9780, 'assault', 'Assault', 2, NOW() - INTERVAL '2 hours'),
(40.8448, -73.8648, 'theft', 'Retail theft', 1, NOW() - INTERVAL '5 days'),
(40.8455, -73.8655, 'robbery', 'Armed robbery', 3, NOW() - INTERVAL '3 days'),
(40.8442, -73.8642, 'assault', 'Street fight', 2, NOW() - INTERVAL '2 days'),
(40.8465, -73.8665, 'theft', 'Car theft', 2, NOW() - INTERVAL '1 day'),
(40.8450, -73.8650, 'vandalism', 'Graffiti', 1, NOW() - INTERVAL '18 hours'),
(40.8460, -73.8660, 'robbery', 'Mugging', 3, NOW() - INTERVAL '12 hours'),
(40.8440, -73.8640, 'theft', 'Package theft', 1, NOW() - INTERVAL '8 hours'),
(40.8470, -73.8670, 'assault', 'Assault', 2, NOW() - INTERVAL '6 hours'),
(40.8445, -73.8645, 'theft', 'Theft', 1, NOW() - INTERVAL '4 hours'),
(40.8455, -73.8655, 'assault', 'Street assault', 2, NOW() - INTERVAL '2 hours'),
(40.7061, -74.0088, 'theft', 'Shoplifting', 1, NOW() - INTERVAL '4 days'),
(40.7068, -74.0095, 'robbery', 'Robbery', 3, NOW() - INTERVAL '2 days'),
(40.7055, -74.0082, 'assault', 'Assault', 2, NOW() - INTERVAL '1 day'),
(40.7078, -74.0105, 'theft', 'Phone theft', 1, NOW() - INTERVAL '18 hours'),
(40.7062, -74.0090, 'vandalism', 'Vandalism', 1, NOW() - INTERVAL '14 hours'),
(40.7072, -74.0100, 'assault', 'Fight', 2, NOW() - INTERVAL '10 hours'),
(40.7058, -74.0085, 'robbery', 'Mugging', 3, NOW() - INTERVAL '6 hours'),
(40.7050, -74.0075, 'theft', 'Theft', 1, NOW() - INTERVAL '4 hours'),
(40.7080, -74.0110, 'theft', 'Theft', 1, NOW() - INTERVAL '2 hours'),
(40.7065, -74.0092, 'assault', 'Assault', 2, NOW() - INTERVAL '1 hour'),
(40.6501, -73.9496, 'theft', 'Retail theft', 1, NOW() - INTERVAL '6 days'),
(40.6508, -73.9503, 'robbery', 'Armed robbery', 3, NOW() - INTERVAL '4 days'),
(40.6495, -73.9490, 'assault', 'Street assault', 2, NOW() - INTERVAL '3 days'),
(40.6515, -73.9510, 'theft', 'Bike theft', 1, NOW() - INTERVAL '2 days'),
(40.6500, -73.9500, 'vandalism', 'Property damage', 1, NOW() - INTERVAL '1 day'),
(40.6510, -73.9505, 'robbery', 'Robbery', 3, NOW() - INTERVAL '18 hours'),
(40.6490, -73.9485, 'theft', 'Theft', 1, NOW() - INTERVAL '12 hours'),
(40.6520, -73.9515, 'assault', 'Assault', 2, NOW() - INTERVAL '8 hours'),
(40.6505, -73.9495, 'theft', 'Theft', 1, NOW() - INTERVAL '4 hours'),
(40.6510, -73.9505, 'assault', 'Assault', 2, NOW() - INTERVAL '2 hours'),
(40.7614, -73.9776, 'theft', 'Shoplifting', 1, NOW() - INTERVAL '2 days'),
(40.7622, -73.9784, 'robbery', 'Robbery', 3, NOW() - INTERVAL '1 day'),
(40.7606, -73.9768, 'assault', 'Street assault', 2, NOW() - INTERVAL '12 hours'),
(40.7632, -73.9794, 'theft', 'Phone theft', 1, NOW() - INTERVAL '6 hours'),
(40.7616, -73.9764, 'vandalism', 'Graffiti', 1, NOW() - INTERVAL '4 hours'),
(40.7626, -73.9789, 'assault', 'Altercation', 2, NOW() - INTERVAL '2 hours'),
(40.7611, -73.9773, 'robbery', 'Mugging', 3, NOW() - INTERVAL '1 hour'),
(40.7601, -73.9763, 'theft', 'Car break-in', 2, NOW() - INTERVAL '30 minutes'),
(40.7640, -73.9804, 'theft', 'Theft', 1, NOW() - INTERVAL '15 minutes'),
(40.7609, -73.9779, 'assault', 'Assault', 2, NOW() - INTERVAL '10 minutes'),
(40.6916, -73.9774, 'theft', 'Shoplifting', 1, NOW() - INTERVAL '3 days'),
(40.6924, -73.9783, 'robbery', 'Robbery', 3, NOW() - INTERVAL '2 days'),
(40.6910, -73.9768, 'assault', 'Assault', 2, NOW() - INTERVAL '1 day'),
(40.6932, -73.9793, 'theft', 'Theft', 1, NOW() - INTERVAL '18 hours'),
(40.6917, -73.9763, 'vandalism', 'Vandalism', 1, NOW() - INTERVAL '12 hours'),
(40.6927, -73.9788, 'assault', 'Fight', 2, NOW() - INTERVAL '8 hours'),
(40.6912, -73.9773, 'robbery', 'Mugging', 3, NOW() - INTERVAL '6 hours'),
(40.6902, -73.9763, 'theft', 'Bike theft', 1, NOW() - INTERVAL '4 hours'),
(40.6942, -73.9803, 'theft', 'Theft', 1, NOW() - INTERVAL '2 hours'),
(40.6910, -73.9778, 'assault', 'Assault', 2, NOW() - INTERVAL '1 hour');
