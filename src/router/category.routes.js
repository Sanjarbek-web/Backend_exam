const { Router } = require("express");
const authGuard = require("../guard/auth.guard");
const adminGuard = require("../guard/admin.guard");
const categoryController = require("../controller/category.controller");


const categoryRouter = Router();

categoryRouter.get("/", categoryController.GET_ALL_CATEGORIES);
categoryRouter.post("/", authGuard, adminGuard, categoryController.CREATE_CATEGORY);
categoryRouter.put("/:id", authGuard, adminGuard, categoryController.UPDATE_CATEGORY);
categoryRouter.delete("/:id", authGuard, adminGuard, categoryController.DELETE_CATEGORY);

module.exports = categoryRouter;