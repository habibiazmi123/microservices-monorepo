-- Create databases for services
CREATE DATABASE userdb;
CREATE DATABASE orderdb;

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE userdb TO postgres;
GRANT ALL PRIVILEGES ON DATABASE orderdb TO postgres;