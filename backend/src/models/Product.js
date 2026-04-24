const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        unit: {
            type: String,
            trim: true,
            default: "pc",
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

productSchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model("Product", productSchema);
