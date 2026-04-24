const express = require("express");
const Customer = require("../models/Customer");
const Transaction = require("../models/Transaction");

const router = express.Router();

function sanitizePhone(phone) {
    return String(phone || "").replace(/\s+/g, "").trim();
}

function normalizeIndianPhone(phone) {
    const sanitized = sanitizePhone(phone);
    const digitsOnly = sanitized.replace(/\D/g, "");

    if (digitsOnly.length === 10) {
        return `91${digitsOnly}`;
    }

    if (digitsOnly.length === 12 && digitsOnly.startsWith("91")) {
        return digitsOnly;
    }

    if (sanitized.startsWith("+") && digitsOnly.length >= 10) {
        return `+${digitsOnly}`;
    }

    return digitsOnly;
}

function isValidPhone(phone) {
    const normalized = normalizeIndianPhone(phone).replace(/^\+/, "");
    return /^\d{10,14}$/.test(normalized);
}

function buildReminderMessage(customer) {
    const amount = Math.abs(customer.balance).toFixed(2);
    if (customer.balance > 0) {
        return `Namaste ${customer.name}, aapka udhar Rs ${amount} baki hai. Kripya jaldi payment karein. Dhanyavaad.`;
    }

    return `Namaste ${customer.name}, aapke account ka current balance Rs ${amount} credit mein hai. Dhanyavaad.`;
}

function normalizeItems(rawItems) {
    if (!Array.isArray(rawItems)) {
        return [];
    }

    return rawItems
        .map((item) => {
            const productName = String(item?.productName || "").trim();
            const quantity = Number(item?.quantity);
            const unitPrice = Number(item?.unitPrice);

            if (!productName) {
                return null;
            }

            if (!Number.isFinite(quantity) || quantity <= 0) {
                return null;
            }

            if (!Number.isFinite(unitPrice) || unitPrice < 0) {
                return null;
            }

            const lineTotal = Number((quantity * unitPrice).toFixed(2));

            return {
                productName,
                quantity,
                unitPrice,
                lineTotal,
            };
        })
        .filter(Boolean);
}

router.post("/", async (req, res) => {
    const { name, phoneNumber } = req.body;

    if (!name || !phoneNumber) {
        return res.status(400).json({ message: "name and phoneNumber are required" });
    }

    if (!isValidPhone(phoneNumber)) {
        return res.status(400).json({
            message: "Please enter a valid phone number (10 digits for India)",
        });
    }

    const customer = await Customer.create({
        name: name.trim(),
        phoneNumber: normalizeIndianPhone(phoneNumber),
    });

    return res.status(201).json(customer);
});

router.get("/", async (_req, res) => {
    const customers = await Customer.find().sort({ updatedAt: -1, createdAt: -1 });
    return res.json(customers);
});

router.get("/due-reminders", async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const channel = (req.query.channel || "whatsapp").toString().toLowerCase();

    const dueCustomers = await Customer.find({ balance: { $gt: 0 } })
        .sort({ balance: -1, updatedAt: -1 })
        .limit(limit);

    const reminders = dueCustomers.map((customer) => {
        const message = buildReminderMessage(customer);
        const encodedMessage = encodeURIComponent(message);
        const cleanPhone = normalizeIndianPhone(customer.phoneNumber).replace(/[^\d+]/g, "");

        if (channel === "sms") {
            return {
                customerId: customer._id,
                name: customer.name,
                phoneNumber: customer.phoneNumber,
                balance: customer.balance,
                channel,
                url: `sms:+${cleanPhone.replace(/^\+/, "")}?body=${encodedMessage}`,
                message,
            };
        }

        return {
            customerId: customer._id,
            name: customer.name,
            phoneNumber: customer.phoneNumber,
            balance: customer.balance,
            channel: "whatsapp",
            url: `https://wa.me/${cleanPhone.replace(/^\+/, "")}?text=${encodedMessage}`,
            message,
        };
    });

    return res.json({
        count: reminders.length,
        totalDue: dueCustomers.reduce((sum, customer) => sum + Number(customer.balance || 0), 0),
        reminders,
    });
});

router.get("/:id", async (req, res) => {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }

    const transactions = await Transaction.find({ customer: customer._id }).sort({ createdAt: -1 });

    return res.json({ customer, transactions });
});

router.put("/:id", async (req, res) => {
    const { name, phoneNumber } = req.body;

    const update = {};
    if (name) update.name = name.trim();
    if (phoneNumber) {
        if (!isValidPhone(phoneNumber)) {
            return res.status(400).json({
                message: "Please enter a valid phone number (10 digits for India)",
            });
        }
        update.phoneNumber = normalizeIndianPhone(phoneNumber);
    }

    const customer = await Customer.findByIdAndUpdate(req.params.id, update, { new: true });

    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }

    return res.json(customer);
});

router.delete("/:id", async (req, res) => {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }

    await Transaction.deleteMany({ customer: customer._id });
    await customer.deleteOne();

    return res.status(204).send();
});

router.post("/:id/transactions", async (req, res) => {
    const { type, amount, note, paymentMethod, items } = req.body;

    if (!["credit", "debit"].includes(type)) {
        return res.status(400).json({ message: "type must be credit or debit" });
    }

    const normalizedItems = normalizeItems(items);
    const itemsTotal = Number(
        normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
    );

    const manualAmount = Number(amount);
    const hasManualAmount = Number.isFinite(manualAmount) && manualAmount > 0;
    const numericAmount = hasManualAmount ? manualAmount : itemsTotal;

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({
            message: "amount must be a positive number or provide valid bill items",
        });
    }

    const allowedPaymentMethods = ["cash", "upi", "bank", "card", "other"];
    const normalizedPaymentMethod = String(paymentMethod || "cash").toLowerCase();
    if (!allowedPaymentMethods.includes(normalizedPaymentMethod)) {
        return res.status(400).json({
            message: "paymentMethod must be one of cash, upi, bank, card, other",
        });
    }

    const customer = await Customer.findById(req.params.id);
    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }

    const transaction = await Transaction.create({
        customer: customer._id,
        type,
        amount: numericAmount,
        paymentMethod: normalizedPaymentMethod,
        items: normalizedItems,
        note: note?.trim() || "",
    });

    customer.balance += type === "credit" ? numericAmount : -numericAmount;
    await customer.save();

    return res.status(201).json({ transaction, balance: customer.balance });
});

router.get("/:id/transactions", async (req, res) => {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }

    const transactions = await Transaction.find({ customer: customer._id }).sort({ createdAt: -1 });
    return res.json(transactions);
});

router.get("/:id/reminder-link", async (req, res) => {
    const channel = (req.query.channel || "whatsapp").toString().toLowerCase();
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
    }

    const customMessage = req.query.message?.toString().trim();
    const message = customMessage || buildReminderMessage(customer);
    const encodedMessage = encodeURIComponent(message);
    const cleanPhone = normalizeIndianPhone(customer.phoneNumber).replace(/[^\d+]/g, "");

    if (channel === "sms") {
        return res.json({
            channel,
            url: `sms:+${cleanPhone.replace(/^\+/, "")}?body=${encodedMessage}`,
            message,
        });
    }

    return res.json({
        channel: "whatsapp",
        url: `https://wa.me/${cleanPhone.replace(/^\+/, "")}?text=${encodedMessage}`,
        message,
    });
});

module.exports = router;
