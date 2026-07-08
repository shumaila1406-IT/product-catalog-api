const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();
const app = express();
app.use(express.json());

// Simple baseline MongoDB Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/product_catalog')
  .then(() => console.log('MongoDB Connected successfully!'))
  .catch(err => console.error('Database Connection Error:', err));

// Basic Schema Matching your Slide requirements
const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true }
});
const Product = mongoose.model('Product', productSchema);

// API Endpoint with Search, Pagination, and Aggregation
app.get('/api/products', async (req, res) => {
    try {
        const { search, category, page = 1, limit = 5 } = req.query;
        let matchStage = {};

        if (search) matchStage.name = { $regex: search, $options: 'i' };
        if (category) matchStage.category = { $regex: category, $options: 'i' };

        // Aggregation framework handling page splitting limits
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const pipeline = [
            { $match: matchStage },
            {
                $facet: {
                    metadata: [{ $count: "total" }],
                    data: [{ $skip: skip }, { $limit: parseInt(limit) }]
                }
            }
        ];

        const results = await Product.aggregate(pipeline);
        const total = results[0].metadata[0] ? results[0].metadata[0].total : 0;

        res.json({ success: true, total, page: parseInt(page), data: results[0].data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/', (req, res) => res.send('API is running...'));

app.listen(8080, () => console.log('Server running on port 8080'));