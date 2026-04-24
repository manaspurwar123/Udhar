const express = require("express");
const Customer = require("../models/Customer");
const Transaction = require("../models/Transaction");

const router = express.Router();

router.get("/", async (_req, res) => {
    const [stats] = await Customer.aggregate([
        {
            $group: {
                _id: null,
                totalOutstanding: { $sum: "$balance" },
                customersCount: { $sum: 1 },
            },
        },
    ]);

    const grouped = await Transaction.aggregate([
        {
            $group: {
                _id: "$type",
                totalAmount: { $sum: "$amount" },
            },
        },
    ]);

    const totalsByType = grouped.reduce(
        (acc, row) => {
            acc[row._id] = row.totalAmount;
            return acc;
        },
        { credit: 0, debit: 0 }
    );

    return res.json({
        totalOutstanding: stats?.totalOutstanding || 0,
        customersCount: stats?.customersCount || 0,
        totalCreditGiven: totalsByType.credit || 0,
        totalPaymentsReceived: totalsByType.debit || 0,
        totalBillingVolume: (totalsByType.credit || 0) + (totalsByType.debit || 0),
    });
});

module.exports = router;
