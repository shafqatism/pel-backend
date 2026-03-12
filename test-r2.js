const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const dotenv = require('dotenv');
dotenv.config();

async function testR2() {
  const s3Client = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
  });

  try {
    console.log('Testing R2 connection...');
    await s3Client.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: 'test-connectivity-' + Date.now() + '.txt',
        Body: 'Connectivity test',
        ContentType: 'text/plain',
      }),
    );
    console.log('R2 connection successful!');
  } catch (err) {
    console.error('R2 connection failed:', err);
  }
}

testR2();
