const express = require("express");
const router = express.Router();

const {
    createPost,
    getAllPosts,
    getAdminPosts,
    getPostById,
    updatePost,
    deletePost,
} = require("../controllers/postController");
const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validationMiddleware");
const {
    validateCreatePost,
    validateUpdatePost,
} = require("../validators/contentValidators");

router.get("/", getAllPosts);
router.get("/admin/all", protect, authorizeRoles("admin"), getAdminPosts);
router.get("/:id", getPostById);
router.post(
    "/",
    protect,
    authorizeRoles("admin"),
    validate(validateCreatePost),
    createPost
);
router.put(
    "/:id",
    protect,
    authorizeRoles("admin"),
    validate(validateUpdatePost),
    updatePost
);
router.delete(
    "/:id",
    protect,
    authorizeRoles("admin"),
    deletePost
);

module.exports = router;
