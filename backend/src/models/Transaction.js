const mongoose = require("mongoose");

const transactionItemSchema = new mongoose.Schema(
    {
        productName: {
            type: String,
            trim: true,
            required: true,
        },
        quantity: {
            type: Number,
            min: 0.01,
            required: true,
        },
        unitPrice: {
            type: Number,
            min: 0,
            required: true,
        },
        lineTotal: {
            type: Number,
            min: 0,
            required: true,
        },
    },
    { _id: false }
);

const transactionSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: ["credit", "debit"],
            required: true,
        },
        amount: {
            type: Number,
            required: true,
            min: 1,
        },
        paymentMethod: {
            type: String,
            enum: ["cash", "upi", "bank", "card", "other"],
            default: "cash",
        },
        items: {
            type: [transactionItemSchema],
            default: [],
        },
        note: {
            type: String,
            trim: true,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Transaction", transactionSchema);
