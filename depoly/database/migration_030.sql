-- Profile photos: when Cloudinary is not configured the avatar is stored as a
-- small (256px, client-resized) data URI, which does not fit in VARCHAR(500).
ALTER TABLE users MODIFY avatar_url MEDIUMTEXT DEFAULT NULL;
