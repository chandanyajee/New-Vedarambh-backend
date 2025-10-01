// // mongoose library को import करो। यह MongoDB के साथ communication आसान बनाती है।
// const mongoose = require('mongoose');

// // .env file से environment variables पढ़ने के लिए (password जैसी secret चीजें वहाँ रखेंगे)
// require('dotenv').config();

// // MongoDB connection string। process.env.DB_CONNECTION एक variable है जो हम .env file में define करेंगे।
// const mongoURI = process.env.MONGO_URI;

// // Database se connect karne ke liye function define karo
// const connectToMongo = () => {
//   // mongoose.connect() function se connection start karo
//   mongoose.connect(mongoURI)
//     .then(() => {
//       // Agar connection successful hai toh ye message dikhao
//       console.log('✅ Connected to MongoDB  Successfully!');
//     })
//     .catch((error) => {
//       // Agar error aati hai connection mein toh error message dikhao
//       console.error('❌ Error connecting to MongoDB:', error.message);
//     });
// };

// // Is function ko dusri files mein use karne ke liye export karo
// module.exports = connectToMongo;

// require ki jagah import use karo
import mongoose from 'mongoose';
import 'dotenv/config';

const mongoURI = process.env.MONGO_URI;

const connectToMongo = () => {
  console.log('🔗 Attempting MongoDB connection...');
  
  mongoose.connect(mongoURI)
    .then(() => {
      console.log('✅ Connected to MongoDB Atlas Successfully!');
      
      // Connection status check
      const db = mongoose.connection;
      console.log('📊 DB Connection state:', db.readyState);
      // 1 = connected, 2 = connecting, 3 = disconnecting, 0 = disconnected
    })
    .catch((error) => {
      console.error('❌ Error connecting to MongoDB:', error.message);
      console.log('🔗 Connection string:', mongoURI ? 'Present' : 'Missing');
    });
};

export default connectToMongo;