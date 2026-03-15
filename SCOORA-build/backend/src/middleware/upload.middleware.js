const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { uploadFile, useLocalStorage } = require('../config/s3');
const env = require('../config/env');

const allowedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const allowedVideoTypes = ['video/mp4', 'video/quicktime', 'video/webm'];
const allowedTypes = [...allowedImageTypes, ...allowedVideoTypes];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error(`File type ${file.mimetype} is not allowed`), false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: env.MAX_FILE_SIZE },
});

const processUpload = (folder = 'general') => async (req, res, next) => {
    try {
        if (!req.file && (!req.files || req.files.length === 0)) return next();

        const files = req.file ? [req.file] : req.files;
        const uploaded = [];

        for (const file of files) {
            const ext = path.extname(file.originalname);
            const key = `${folder}/${uuidv4()}${ext}`;
            const url = await uploadFile(file.buffer, key, file.mimetype);
            uploaded.push({
                url,
                key,
                type: file.mimetype.startsWith('video/') ? 'video' : 'image',
                mimetype: file.mimetype,
                size: file.size,
                originalname: file.originalname,
            });
        }

        req.uploadedFiles = uploaded;
        next();
    } catch (err) {
        next(err);
    }
};

const uploadSingle = (fieldName = 'file', folder = 'general') => [
    upload.single(fieldName),
    processUpload(folder),
];

const uploadMultiple = (fieldName = 'files', maxCount = 10, folder = 'general') => [
    upload.array(fieldName, maxCount),
    processUpload(folder),
];

module.exports = { upload, uploadSingle, uploadMultiple, processUpload };
