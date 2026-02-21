const { globalError, ClientError } = require("shokhijakhon-error-handler");
const CategoryModel = require("../models/Category.model");
const logger = require("../lib/winston.service");

module.exports = {
    async GET_ALL_CATEGORIES(req, res) {
        try {
            let categories = await CategoryModel.find().sort({ createdAt: -1 });

            return res.json({
                message: "Barcha kategoriyalar muvaffaqiyatli olindi",
                status: 200,
                count: categories.length,
                data: categories
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async CREATE_CATEGORY(req, res) {
        try {
            let { name } = req.body;

            if (!name || name.trim() === "") {
                throw new ClientError("Kategoriya nomi majburiy!", 400);
            }

            let existingCategory = await CategoryModel.findOne({ name: name.trim() });
            if (existingCategory) {
                throw new ClientError("Bunday kategoriya allaqachon mavjud!", 400);
            }

            let category = await CategoryModel.create({ name: name.trim() });

            logger.info("Yangi kategoriya yaratildi: " + name);

            return res.status(201).json({
                message: "Kategoriya muvaffaqiyatli qo'shildi!",
                status: 201,
                data: category
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async UPDATE_CATEGORY(req, res) {
        try {
            let { id } = req.params;
            let { name } = req.body;

            if (!name || name.trim() === "") {
                throw new ClientError("Kategoriya nomi majburiy!", 400);
            }

            let category = await CategoryModel.findByIdAndUpdate(
                id,
                { name: name.trim() },
                { new: true, runValidators: true }
            );

            if (!category) {
                throw new ClientError("Kategoriya topilmadi!", 404);
            }

            logger.info("Kategoriya yangilandi: " + name + " (ID: " + id + ")");

            return res.json({
                message: "Kategoriya muvaffaqiyatli yangilandi!",
                status: 200,
                data: category
            });
        } catch (error) {
            return globalError(error, res);
        }
    },

    async DELETE_CATEGORY(req, res) {
        try {
            let { id } = req.params;

            let category = await CategoryModel.findByIdAndDelete(id);

            if (!category) {
                throw new ClientError("Kategoriya topilmadi!", 404);
            }

            logger.info("Kategoriya o'chirildi (ID: " + id + ")");

            return res.json({
                message: "Kategoriya muvaffaqiyatli o'chirildi!",
                status: 200
            });
        } catch (error) {
            return globalError(error, res);
        }
    }
};