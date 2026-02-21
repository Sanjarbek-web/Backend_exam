const { globalError, ClientError } = require("shokhijakhon-error-handler");
const CarModel = require("../models/Car.model");
const CategoryModel = require("../models/Category.model");
const logger = require("../lib/winston.service");

module.exports = {
  async GET_ALL_CARS(req, res) {
    try {
      let cars = await CarModel.find()
        .populate("category", "name")
        .sort({ createdAt: -1 });

      return res.json({
        message: "Barcha mashinalar muvaffaqiyatli olindi",
        status: 200,
        count: cars.length,
        data: cars
      });
    } catch (error) {
      return globalError(error, res);
    }
  },

  async GET_CAR(req, res) {
    try {
      const { id } = req.params;
      const car = await CarModel.findById(id).populate("category", "name");

      if (!car) throw new ClientError("Mashina topilmadi", 404);

      return res.json({
        message: "Mashina ma'lumotlari olindi",
        status: 200,
        data: car
      });
    } catch (error) {
      return globalError(error, res);
    }
  },

  async CREATE_CAR(req, res) {
    try {
      const carData = req.body;

      if (req.file) {
        carData.images = [`/uploads/${req.file.filename}`];
      } else {
        carData.images = [];
      }

      // Muhim: createdBy ni user ID bilan to'ldiramiz
      carData.createdBy = req.user.id;

      const category = await CategoryModel.findById(carData.category);
      if (!category) throw new ClientError("Bunday kategoriya mavjud emas", 400);

      const car = await CarModel.create(carData);

      logger.info(`Yangi mashina qo'shildi: ${car.marka} ${car.model} tomonidan ${req.user.id}`);

      return res.status(201).json({
        message: "Mashina muvaffaqiyatli qo'shildi",
        status: 201,
        data: car
      });
    } catch (error) {
      return globalError(error, res);
    }
  },

  async UPDATE_CAR(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const car = await CarModel.findById(id);
      if (!car) throw new ClientError("Mashina topilmadi", 404);

      // FAKAT O'Z E'LONINI O'ZGARTIRA OLADI
      if (car.createdBy.toString() !== req.user.id) {
        throw new ClientError("Bu e'lon sizga tegishli emas", 403);
      }

      const updatedCar = await CarModel.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true
      }).populate("category", "name");

      logger.info(`Mashina yangilandi: ${updatedCar.marka} ${updatedCar.model} (ID: ${id}) tomonidan ${req.user.id}`);

      return res.json({
        message: "Mashina ma'lumotlari yangilandi",
        status: 200,
        data: updatedCar
      });
    } catch (error) {
      return globalError(error, res);
    }
  },

  async DELETE_CAR(req, res) {
    try {
      const { id } = req.params;

      const car = await CarModel.findById(id);
      if (!car) throw new ClientError("Mashina topilmadi", 404);
      
      if (car.createdBy.toString() !== req.user.id) {
        throw new ClientError("Bu e'lon sizga tegishli emas", 403);
      }

      await CarModel.findByIdAndDelete(id);

      logger.info(`Mashina o'chirildi (ID: ${id}) tomonidan ${req.user.id}`);

      return res.json({
        message: "Mashina muvaffaqiyatli o'chirildi",
        status: 200
      });
    } catch (error) {
      return globalError(error, res);
    }
  },

  async GET_CARS_BY_CATEGORY(req, res) {
    try {
      const { categoryId } = req.params;

      const category = await CategoryModel.findById(categoryId);
      if (!category) throw new ClientError("Kategoriya topilmadi", 404);

      const cars = await CarModel.find({ category: categoryId })
        .populate("category", "name")
        .sort({ createdAt: -1 });

      return res.json({
        message: `${category.name} kategoriyasidagi mashinalar olindi`,
        status: 200,
        count: cars.length,
        data: cars
      });
    } catch (error) {
      return globalError(error, res);
    }
  }
};