const { Router } = require("express");
const authGuard = require("../guard/auth.guard");
const upload = require("../lib/upload.service"); 
const carController = require("../controller/car.controller");

const carRouter = Router();

carRouter.get("/", carController.GET_ALL_CARS);
carRouter.get("/:id", carController.GET_CAR);
carRouter.post("/", authGuard, upload.single("image"), carController.CREATE_CAR); 
carRouter.put("/:id", authGuard, carController.UPDATE_CAR);
carRouter.delete("/:id", authGuard, carController.DELETE_CAR);
carRouter.get("/category/:categoryId", carController.GET_CARS_BY_CATEGORY);

module.exports = carRouter;