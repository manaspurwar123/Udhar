const express = require("express");
const Product = require("../models/Product");

const router = express.Router();

router.get("/", async (req, res) => {
    const search = String(req.query.search || "").trim();
    const isActive = req.query.isActive;

    const filter = {};

    if (search) {
        filter.name = { $regex: search, $options: "i" };
    }

    if (isActive === "true") {
        filter.isActive = true;
    }

    if (isActive === "false") {
        filter.isActive = false;
    }

    const products = await Product.find(filter).sort({ isActive: -1, name: 1 });
    return res.json(products);
});

router.post("/", async (req, res) => {
    const name = String(req.body.name || "").trim();
    const unit = String(req.body.unit || "pc").trim();
    const unitPrice = Number(req.body.unitPrice);

    if (name.length < 2) {
        return res.status(400).json({ message: "Product name must be at least 2 characters" });
    }

    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return res.status(400).json({ message: "unitPrice must be a valid positive number" });
    }

    try {
        const product = await Product.create({ name, unitPrice, unit: unit || "pc" });
        return res.status(201).json(product);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Product name already exists" });
        }
        throw error;
    }
});

router.put("/:id", async (req, res) => {
    const update = {};

    if (req.body.name !== undefined) {
        const name = String(req.body.name || "").trim();
        if (name.length < 2) {
            return res.status(400).json({ message: "Product name must be at least 2 characters" });
        }
        update.name = name;
    }

    if (req.body.unitPrice !== undefined) {
        const unitPrice = Number(req.body.unitPrice);
        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
            return res.status(400).json({ message: "unitPrice must be a valid positive number" });
        }
        update.unitPrice = unitPrice;
    }

    if (req.body.unit !== undefined) {
        update.unit = String(req.body.unit || "pc").trim() || "pc";
    }

    if (req.body.isActive !== undefined) {
        update.isActive = Boolean(req.body.isActive);
    }

    try {
        const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true });

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.json(product);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Product name already exists" });
        }
        throw error;
    }
});

router.delete("/:id", async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
        return res.status(404).json({ message: "Product not found" });
    }

    return res.status(204).send();
});

module.exports = router;
