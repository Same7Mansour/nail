const Post = require("../models/Post");

const EXPIRED_POST_CLEANUP_INTERVAL_MS = 30 * 1000;

const deleteExpiredPosts = async() => {
    const now = new Date();
    const result = await Post.deleteMany({
        expiresAt: {
            $ne: null,
            $lte: now,
        },
    });

    if (result.deletedCount) {
        console.log(`Expired posts cleanup removed ${result.deletedCount} post(s)`);
    }
};

const startExpiredPostCleanup = () => {
    deleteExpiredPosts().catch((error) => {
        console.error("Initial expired posts cleanup failed:", error.message);
    });

    const cleanupTimer = setInterval(() => {
        deleteExpiredPosts().catch((error) => {
            console.error("Expired posts cleanup failed:", error.message);
        });
    }, EXPIRED_POST_CLEANUP_INTERVAL_MS);

    cleanupTimer.unref();

    return cleanupTimer;
};

module.exports = {
    deleteExpiredPosts,
    startExpiredPostCleanup,
};
