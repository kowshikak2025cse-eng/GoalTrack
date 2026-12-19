const app=require('./app');
const connectDb=require('./config/db');
require('dotenv').config();

const startServer = async () => {
    await connectDb();

    app.listen(process.env.PORT || 3030, () => {
        console.log(`Server running on port ${process.env.PORT}`);
    });
};

startServer();