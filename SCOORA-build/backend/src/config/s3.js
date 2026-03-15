const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const env = require('./env');
const path = require('path');
const fs = require('fs');

let s3Client = null;
const useLocalStorage = !env.AWS_ACCESS_KEY_ID || env.isDev();

if (!useLocalStorage) {
    s3Client = new S3Client({
        region: env.AWS_REGION,
        credentials: {
            accessKeyId: env.AWS_ACCESS_KEY_ID,
            secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
        },
    });
    console.log('✅ AWS S3 configured');
} else {
    // Create local upload directory
    const uploadDir = path.join(__dirname, '..', '..', env.UPLOAD_DIR);
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
    }
    console.log('⚠️  Using local file storage (uploads/)');
}

const uploadFile = async (fileBuffer, key, contentType) => {
    if (useLocalStorage) {
        const filePath = path.join(__dirname, '..', '..', env.UPLOAD_DIR, key);
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(filePath, fileBuffer);
        return `/uploads/${key}`;
    }

    const command = new PutObjectCommand({
        Bucket: env.AWS_S3_BUCKET,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
    });
    await s3Client.send(command);
    return `https://${env.AWS_S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
};

const getFileUrl = async (key) => {
    if (useLocalStorage) return `/uploads/${key}`;
    const command = new GetObjectCommand({ Bucket: env.AWS_S3_BUCKET, Key: key });
    return getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

const deleteFile = async (key) => {
    if (useLocalStorage) {
        const filePath = path.join(__dirname, '..', '..', env.UPLOAD_DIR, key);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        return;
    }
    const command = new DeleteObjectCommand({ Bucket: env.AWS_S3_BUCKET, Key: key });
    await s3Client.send(command);
};

module.exports = { uploadFile, getFileUrl, deleteFile, useLocalStorage };
