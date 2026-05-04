require('dotenv').config();
const mongoose = require('mongoose');
require('./src/models/Patient'); // Register schema
const Alert = require('./src/models/Alert');

async function migrateAlerts() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB for migration');

  const alerts = await Alert.find({ status: 'active', messageAr: null }).populate('patientId', 'name');
  console.log(`Found ${alerts.length} alerts to translate`);

  for (const alert of alerts) {
    const patientName = alert.patientId?.name || 'المريض';
    let messageAr = '';

    if (alert.type === 'absence') {
      const match = alert.message.match(/missed (\d+)/);
      const count = match ? match[1] : 'عدة';
      messageAr = `تغيب ${patientName} عن ${count} جلسات متتالية`;
    } else if (alert.type === 'low_balance') {
      const match = alert.message.match(/only (\d+)/);
      const count = match ? match[1] : '';
      messageAr = `لدى المريض ${patientName} عدد ${count} جلسات فقط متبقية.`;
    } else if (alert.type === 'zero_balance') {
      messageAr = `وصل المريض ${patientName} لـ 0 جلسات ويحتاج لإعادة الشحن.`;
    }

    if (messageAr) {
      alert.messageAr = messageAr;
      await alert.save();
      console.log(`✓ Translated [${alert.type}]: ${alert.message} -> ${messageAr}`);
    }
  }

  console.log('Migration complete');
  await mongoose.disconnect();
}

migrateAlerts().catch(console.error);
