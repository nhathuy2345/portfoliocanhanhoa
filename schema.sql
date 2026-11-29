-- Cloudflare D1 (SQLite) Schema cho Portfolio
CREATE TABLE IF NOT EXISTS ProfileSettings (
    Id INTEGER PRIMARY KEY DEFAULT 1,
    FullName TEXT NOT NULL,
    Headline TEXT,
    Bio TEXT,
    Location TEXT,
    AvailabilityStatus INTEGER DEFAULT 1,
    StatusText TEXT,
    Email TEXT,
    GithubUrl TEXT,
    LinkedinUrl TEXT,
    SoundCloudUrl TEXT,
    UpdatedAt TEXT
);

CREATE TABLE IF NOT EXISTS Projects (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Title TEXT NOT NULL,
    Slug TEXT NOT NULL,
    ShortDescription TEXT,
    DetailedDescription TEXT,
    Highlights TEXT,
    TechStack TEXT,
    LiveDemoUrl TEXT,
    GithubUrl TEXT,
    ThumbnailUrl TEXT,
    IsFeatured INTEGER DEFAULT 0,
    DisplayOrder INTEGER DEFAULT 0,
    CreatedAt TEXT
);

CREATE TABLE IF NOT EXISTS Skills (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Category TEXT NOT NULL,
    DisplayOrder INTEGER DEFAULT 0,
    IsVisible INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS Experiences (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Period TEXT NOT NULL,
    RoleOrDegree TEXT NOT NULL,
    Organization TEXT,
    Description TEXT,
    DisplayOrder INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS ContactMessages (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    SenderName TEXT NOT NULL,
    SenderEmail TEXT NOT NULL,
    Subject TEXT,
    Message TEXT NOT NULL,
    IsRead INTEGER DEFAULT 0,
    CreatedAt TEXT
);
